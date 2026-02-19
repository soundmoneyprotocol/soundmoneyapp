# 👥 Music NFT Account User Association System

This guide explains how users are associated with Music NFT accounts in the SoundMoney Universal Account Manager system.

## 📋 Overview

The user association system enables multiple stakeholders to access and manage Music NFT accounts with role-based permissions. This ensures proper access control while maintaining transparency and accountability.

## 🏗️ System Architecture

### Core Components

1. **`nft_account_managers` Table** - Stores user-to-NFT account relationships
2. **`NFTAccountAssociationService`** - Business logic for managing associations
3. **API Endpoints** - RESTful interface for frontend interactions
4. **React Hook** - `useNFTAccountAccess` for frontend state management
5. **UI Components** - User management interfaces

## 👤 User Roles & Permissions

### Role Hierarchy

```
Owner > Admin > Rights Holder > Viewer
```

### Role Definitions

#### 🔹 **Owner**
- **Primary controller** of the Music NFT account
- **Full permissions** to all features
- Can **manage all users** and their roles
- Typically the **NFT creator** or **update authority**

**Permissions:**
- ✅ Manage users and roles
- ✅ Update rights holders
- ✅ Trigger distributions
- ✅ Manage platform integrations
- ✅ View all analytics
- ✅ Export all data

#### 🔹 **Admin**
- **Secondary managers** with operational control
- Can **invite and manage lower-level users**
- Cannot modify Owner permissions

**Permissions:**
- ✅ Manage platform integrations
- ✅ Trigger manual distributions
- ✅ View comprehensive analytics
- ✅ Export operational data
- ✅ Invite Users, Rights Holders
- ❌ Modify Owner permissions

#### 🔹 **Rights Holder**
- **Artists, producers, songwriters**, etc.
- Can **view their own earnings** and analytics
- Limited to **self-service features**

**Permissions:**
- ✅ View personal analytics
- ✅ Export personal earnings data
- ✅ Update personal information
- ❌ Manage other users
- ❌ Trigger distributions
- ❌ Manage platforms

#### 🔹 **Viewer**
- **Basic read-only access**
- Suitable for **accountants, managers**, or **investors**

**Permissions:**
- ✅ View basic analytics
- ❌ Export sensitive data
- ❌ Manage anything
- ❌ Access financial details

## 🔗 Association Methods

### 1. Wallet-Based Association

**Automatic detection** based on Solana wallet address:

```typescript
// User connects their wallet
const result = await associateByWallet(walletAddress, nftMint);

// System automatically detects:
// - If wallet is NFT update authority → Owner role
// - If wallet is in rights_holders table → Rights Holder role
// - Otherwise → Viewer role (if manually invited)
```

**Detection Logic:**
1. Check if wallet is NFT `update_authority` → **Owner**
2. Check if wallet exists in `rights_holders` → **Rights Holder**
3. Default to **Viewer** if manually invited

### 2. Email Invitation

**Manual invitation** by Owners/Admins:

```typescript
// Admin invites user by email
const result = await inviteUser({
  accountId: 'nft-account-id',
  email: 'user@example.com',
  role: 'rights_holder',
  walletAddress: 'optional-wallet-address'
});

// System sends invitation email (TODO: implement)
```

### 3. Rights Holder Sync

**Automatic association** when adding rights holders:

```typescript
// When adding a rights holder
const rightsHolder = {
  nft_account_id: accountId,
  wallet_address: userWallet,
  role: 'Artist',
  percentage_bps: 4000 // 40%
};

// User is automatically associated as 'rights_holder'
```

## 🔧 Implementation Guide

### Backend Service Usage

```typescript
import { serverNftAccountAssociation } from '@/lib/services/nftAccountAssociation';

// Associate user with NFT account
const result = await serverNftAccountAssociation.associateUserWithNFTAccount({
  userId: 'user-uuid',
  nftAccountId: 'account-uuid',
  role: 'admin',
  customPermissions: {
    can_export_data: false // Override default permission
  }
});

// Check user access
const access = await serverNftAccountAssociation.checkUserAccess(
  userId,
  nftAccountId
);

// Update user role
await serverNftAccountAssociation.updateUserRole({
  userId: targetUserId,
  nftAccountId,
  newRole: 'admin',
  updatedBy: currentUserId
});
```

### Frontend Hook Usage

```typescript
import { useNFTAccountAccess } from '@/hooks/useNFTAccountAccess';

function NFTDashboard({ nftMint }) {
  const {
    access,
    userNFTAccounts,
    loading,
    associateByWallet,
    inviteUser,
    canManageUsers,
    isOwner
  } = useNFTAccountAccess({ nftMint });

  // Check if user has specific permission
  if (access.hasAccess && canManageUsers) {
    // Show user management UI
  }

  // Associate current user with wallet
  const handleWalletConnect = async (walletAddress) => {
    const result = await associateByWallet(walletAddress, nftMint);
    if (result.success) {
      console.log(`Associated as: ${result.role}`);
    }
  };
}
```

### API Endpoints

#### Associate User
```
POST /api/nft-accounts/associate
Content-Type: application/json

{
  "nftMint": "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
  "walletAddress": "7xKX...9mNz"
}
```

#### Check Access
```
GET /api/nft-accounts/associate?nftMint=9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM

Response:
{
  "hasAccess": true,
  "role": "owner",
  "permissions": {
    "can_update_rights_holders": true,
    "can_trigger_distributions": true,
    ...
  }
}
```

#### Manage Users
```
POST /api/nft-accounts/{nftAccountId}/users
PUT /api/nft-accounts/{nftAccountId}/users
DELETE /api/nft-accounts/{nftAccountId}/users?userId={userId}
```

## 🔐 Security & Access Control

### Row Level Security (RLS)

All database access is protected by **Supabase RLS policies**:

```sql
-- Users can only access NFT accounts they're associated with
CREATE POLICY "NFT account access" ON music_nft_universal_accounts FOR SELECT USING (
  EXISTS (SELECT 1 FROM nft_account_managers
          WHERE nft_account_id = id AND user_id = auth.uid())
);

-- Only owners/admins can modify user associations
CREATE POLICY "User management" ON nft_account_managers FOR ALL USING (
  EXISTS (SELECT 1 FROM nft_account_managers
          WHERE nft_account_id = nft_account_managers.nft_account_id
          AND user_id = auth.uid()
          AND role IN ('owner', 'admin'))
);
```

### Permission Validation

```typescript
// Server-side permission checking
const userAccess = await checkUserAccess(userId, nftAccountId);
if (!userAccess.hasAccess || !['owner', 'admin'].includes(userAccess.role)) {
  return NextResponse.json(
    { error: 'Insufficient permissions' },
    { status: 403 }
  );
}
```

### Audit Trail

All user actions are logged in the `audit_log` table:

```sql
INSERT INTO audit_log (
  table_name,
  record_id,
  operation,
  user_id,
  old_values,
  new_values,
  timestamp
) VALUES (...);
```

## 🚀 Usage Examples

### Example 1: Artist Self-Association

```typescript
// Artist connects their wallet to discover their NFT accounts
const walletAddress = "7xKX...9mNz";
const nftMint = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

// System checks if wallet is a rights holder
const result = await associateByWallet(walletAddress, nftMint);

if (result.success && result.role === 'rights_holder') {
  console.log("Welcome back! You're a rights holder for this NFT.");
  // Show rights holder dashboard
}
```

### Example 2: Label Manager Invitation

```typescript
// Record label owner invites their manager
const result = await inviteUser({
  accountId: nftAccountId,
  email: 'manager@recordlabel.com',
  role: 'admin',
  customPermissions: {
    can_update_rights_holders: true,
    can_trigger_distributions: false // Restrict distribution control
  }
});

if (result.success) {
  // Send email notification
  await sendInvitationEmail({
    email: 'manager@recordlabel.com',
    nftTitle: 'Digital Dreams',
    role: 'admin',
    inviteLink: `https://app.soundmoney.com/invite/${inviteToken}`
  });
}
```

### Example 3: Multi-Role User

```typescript
// User might be a rights holder on multiple NFTs with different roles
const userAccounts = await getUserNFTAccounts(userId);

userAccounts.forEach(account => {
  console.log(`${account.title}: ${account.user_role}`);
  // "Beat Symphony": "rights_holder"
  // "Jazz Collection": "owner"
  // "Pop Hits Vol 1": "admin"
});
```

## 🛠️ Database Schema

### `nft_account_managers` Table

```sql
CREATE TABLE nft_account_managers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    nft_account_id UUID REFERENCES music_nft_universal_accounts(id) ON DELETE CASCADE,

    -- Role and permissions
    role TEXT CHECK (role IN ('owner', 'admin', 'viewer', 'rights_holder')),
    permissions JSONB DEFAULT '{}',

    -- Preferences
    email_notifications BOOLEAN DEFAULT true,
    notification_frequency TEXT DEFAULT 'daily',

    -- Timestamps
    added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_active_at TIMESTAMP WITH TIME ZONE,

    UNIQUE(user_id, nft_account_id)
);
```

## 📊 Analytics & Monitoring

### User Activity Tracking

```sql
-- Track user activity
UPDATE nft_account_managers
SET last_active_at = NOW()
WHERE user_id = $1 AND nft_account_id = $2;

-- Monitor association patterns
SELECT
  role,
  COUNT(*) as user_count,
  AVG(EXTRACT(days FROM NOW() - added_at)) as avg_days_since_added
FROM nft_account_managers
GROUP BY role;
```

### Access Pattern Analysis

```sql
-- Most active users across all NFT accounts
SELECT
  u.email,
  COUNT(nam.id) as nft_count,
  MAX(nam.last_active_at) as last_seen
FROM auth.users u
JOIN nft_account_managers nam ON u.id = nam.user_id
GROUP BY u.id, u.email
ORDER BY last_seen DESC;
```

## 🔄 Workflow Examples

### Workflow 1: New Artist Onboarding

1. **Artist creates NFT** → Becomes **Owner** automatically
2. **Artist invites producer** → Producer gets **Rights Holder** role
3. **Artist invites label rep** → Rep gets **Admin** role
4. **Label rep invites accountant** → Accountant gets **Viewer** role

### Workflow 2: Rights Holder Discovery

1. **User connects wallet** → System checks rights_holders table
2. **Match found** → User automatically becomes **Rights Holder**
3. **No match** → User can request access or wait for invitation
4. **Owner approves** → User gets appropriate role

### Workflow 3: Role Updates

1. **User role changes** (e.g., Viewer → Admin)
2. **Permissions update** automatically based on new role
3. **Audit log entry** created
4. **User notification** sent (email/webhook)

## 🧪 Testing Guide

### Unit Tests

```typescript
describe('NFTAccountAssociation', () => {
  it('should associate user by wallet address', async () => {
    const result = await nftAccountAssociation.associateByWalletAddress({
      walletAddress: 'test-wallet',
      nftMint: 'test-nft',
      userId: 'test-user'
    });

    expect(result.success).toBe(true);
    expect(result.role).toBeDefined();
  });

  it('should enforce role hierarchy', async () => {
    // Viewer should not be able to invite Admin
    const result = await nftAccountAssociation.updateUserRole({
      userId: 'target-user',
      nftAccountId: 'account-id',
      newRole: 'admin',
      updatedBy: 'viewer-user-id'
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('Insufficient permissions');
  });
});
```

### Integration Tests

```typescript
describe('User Association API', () => {
  it('should handle wallet-based association', async () => {
    const response = await fetch('/api/nft-accounts/associate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        walletAddress: 'test-wallet',
        nftMint: 'test-nft'
      })
    });

    const data = await response.json();
    expect(data.success).toBe(true);
  });
});
```

## 🚨 Troubleshooting

### Common Issues

#### 1. User Can't Access NFT Account
```sql
-- Check if user is in nft_account_managers
SELECT * FROM nft_account_managers
WHERE user_id = 'user-id' AND nft_account_id = 'account-id';

-- Check if wallet matches rights holder
SELECT * FROM rights_holders
WHERE wallet_address = 'wallet-address'
AND nft_account_id = 'account-id';
```

#### 2. Permission Denied Errors
```typescript
// Verify user permissions
const access = await checkUserAccess(userId, nftAccountId);
console.log('User access:', access);

// Check RLS policies
const { data, error } = await supabase
  .from('music_nft_universal_accounts')
  .select('*')
  .eq('id', nftAccountId);
```

#### 3. Role Updates Not Working
```sql
-- Check audit log
SELECT * FROM audit_log
WHERE table_name = 'nft_account_managers'
AND record_id = 'manager-record-id'
ORDER BY timestamp DESC;
```

## 🔮 Future Enhancements

### Planned Features

1. **Multi-signature Role Changes** - Require multiple owners to approve role changes
2. **Time-limited Access** - Temporary permissions that expire automatically
3. **Role Templates** - Predefined permission sets for common roles
4. **Integration with Solana Programs** - On-chain role verification
5. **Advanced Analytics** - User behavior and access patterns

### Roadmap

- **Phase 1**: Basic role-based access ✅
- **Phase 2**: Wallet integration and auto-detection ✅
- **Phase 3**: Email invitations and notifications
- **Phase 4**: Advanced permissions and time-based access
- **Phase 5**: On-chain integration and multi-sig support

---

## 🎯 Summary

The User Association System provides:

✅ **Flexible role-based access control**
✅ **Multiple association methods** (wallet, email, auto-detection)
✅ **Comprehensive permission management**
✅ **Secure database-level access control**
✅ **Complete audit trail**
✅ **Easy-to-use APIs and React components**

This system ensures that **all stakeholders** can access Music NFT accounts with **appropriate permissions** while maintaining **security** and **transparency**.

**Next Steps**: Implement email notifications, enhance the UI components, and add integration tests.

For questions or support, refer to the API documentation or check the troubleshooting section above.