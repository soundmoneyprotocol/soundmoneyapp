import { Router, Request, Response } from 'express';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

interface SubscriptionRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

// Get subscription plans
router.get('/plans', asyncHandler(async (req: Request, res: Response) => {
  const plans = [
    {
      id: 'free',
      name: 'Creator',
      price: 0,
      currency: 'USD',
      bezyMultiplier: 1.0,
      features: [
        'Full access to all basic features',
        'Standard BEZY earning rates',
        'Basic community features',
        'Standard analytics dashboard',
        'Social media sharing',
        'Basic music discovery'
      ],
      highlights: [
        'Perfect for getting started',
        'No monthly fees',
        'Full creative control'
      ]
    },
    {
      id: 'pro',
      name: 'Pro Artist',
      price: 9.99,
      currency: 'USD',
      bezyMultiplier: 2.0,
      popular: true,
      features: [
        '2x BEZY earning multiplier',
        'Advanced analytics & insights',
        'Priority discovery algorithm placement',
        'Enhanced monetization tools',
        'Community revenue sharing features',
        'Advanced social graph controls',
        'Premium fan engagement tools',
        'Custom referral codes',
        'Priority customer support',
        'Early access to new features'
      ],
      highlights: [
        'Double your BEZY earnings',
        'Priority in discovery',
        'Advanced analytics',
        'Revenue sharing with fans'
      ]
    },
    {
      id: 'team',
      name: 'Team/Label',
      price: 29.99,
      currency: 'USD',
      bezyMultiplier: 3.0,
      features: [
        '3x BEZY earning multiplier',
        'All Pro Artist features',
        'Team collaboration tools',
        'Role-based access controls',
        'Advanced revenue distribution',
        'White-label features',
        'Custom branding options',
        'Bulk referral code generation',
        'Team analytics dashboard',
        'Dedicated account manager'
      ],
      highlights: [
        'Triple BEZY earnings',
        'Team management',
        'Advanced revenue tools',
        'White-label features'
      ],
      teamFeatures: [
        'Add up to 10 team members',
        'Role-based permissions (Manager, Analyst)',
        'Team revenue sharing controls',
        'Collaborative content management',
        'Advanced team analytics',
        'Bulk operations'
      ]
    }
  ];

  res.json({
    success: true,
    data: { plans }
  });
}));

// Get current user subscription
router.get('/current', asyncHandler(async (req: SubscriptionRequest, res: Response) => {
  if (!req.user?.id) {
    throw new AppError('User not authenticated', 401);
  }

  // Mock subscription data for now
  const subscription = {
    tier: 'free',
    startDate: new Date(),
    autoRenew: false,
    paymentMethod: 'stripe',
    teamMembers: [],
    metrics: {
      totalEarnings: 0,
      monthlyRevenue: 0,
      fanSubscriptions: 0,
      communityPoolShare: 0,
      referralEarnings: 0,
      teamEarnings: 0,
      revenueBreakdown: {
        streams: 0,
        subscriptions: 0,
        social: 0,
        referrals: 0,
        community: 0
      }
    },
    fanSubscribers: [],
    communityRevenueShare: true
  };

  res.json({
    success: true,
    data: { subscription }
  });
}));

// Update subscription
router.put('/upgrade', asyncHandler(async (req: SubscriptionRequest, res: Response) => {
  if (!req.user?.id) {
    throw new AppError('User not authenticated', 401);
  }

  const { tier, paymentMethod = 'stripe' } = req.body;

  if (!['free', 'pro', 'team'].includes(tier)) {
    throw new AppError('Invalid subscription tier', 400);
  }

  // Mock upgrade process
  console.log(`Upgrading user ${req.user.id} to ${tier} tier`);

  res.json({
    success: true,
    message: `Successfully upgraded to ${tier} tier`,
    data: {
      tier,
      paymentMethod,
      upgradeDate: new Date()
    }
  });
}));

// Generate referral code
router.post('/referral-code', asyncHandler(async (req: SubscriptionRequest, res: Response) => {
  if (!req.user?.id) {
    throw new AppError('User not authenticated', 401);
  }

  // Generate a random 6-character code
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();

  res.json({
    success: true,
    data: {
      code,
      createdAt: new Date(),
      maxUses: 100,
      uses: 0,
      rewardAmount: 50
    }
  });
}));

// Get subscription analytics
router.get('/analytics', asyncHandler(async (req: SubscriptionRequest, res: Response) => {
  if (!req.user?.id) {
    throw new AppError('User not authenticated', 401);
  }

  const analytics = {
    totalEarnings: 1250.75,
    monthlyRevenue: 89.50,
    fanSubscriptions: 23,
    communityPoolShare: 15.40,
    referralEarnings: 75.00,
    teamEarnings: 0,
    revenueBreakdown: {
      streams: 845.30,
      subscriptions: 225.45,
      social: 89.50,
      referrals: 75.00,
      community: 15.50
    },
    growthMetrics: {
      weeklyGrowth: 12.5,
      monthlyGrowth: 34.2,
      fanGrowth: 8
    }
  };

  res.json({
    success: true,
    data: { analytics }
  });
}));

export default router;