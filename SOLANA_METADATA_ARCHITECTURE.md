# Solana Dynamic Metadata Architecture

## Overview
This document extends the Solana migration strategy with a comprehensive updateable metadata system that allows for dynamic field updates, schema versioning, and backward compatibility across all SoundMoney programs.

## Core Metadata Principles

### 1. **Extensible Schema Design**
- Support for dynamic field addition without program redeployment
- Backward compatibility for existing metadata
- Version-aware field validation
- Type-safe metadata operations

### 2. **Updateable Field System**
- Granular field-level permissions
- Update authorization mechanisms
- Field validation pipelines
- Audit trail for all changes

### 3. **Cross-Program Metadata Sync**
- Consistent metadata across all programs
- Real-time synchronization
- Conflict resolution mechanisms
- Event-driven updates

## Dynamic Metadata Framework

### Base Metadata Structure
```rust
// packages/contracts/programs/metadata-registry/src/state/metadata.rs
use anchor_lang::prelude::*;
use std::collections::HashMap;

#[account]
pub struct MetadataRegistry {
    /// Unique identifier for this metadata instance
    pub id: Pubkey,

    /// Schema version for this metadata
    pub schema_version: u32,

    /// Authority that can update this metadata
    pub update_authority: Pubkey,

    /// Timestamp of last update
    pub last_updated: i64,

    /// Core immutable fields
    pub core_fields: CoreMetadataFields,

    /// Dynamic extensible fields
    pub dynamic_fields: Vec<DynamicField>,

    /// Field permissions and validation rules
    pub field_permissions: Vec<FieldPermission>,

    /// Update history for audit trail
    pub update_history: Vec<MetadataUpdate>,

    /// Reserved space for future expansion
    pub _reserved: [u8; 256],
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct CoreMetadataFields {
    /// Immutable fields that cannot be changed after creation
    pub created_at: i64,
    pub creator: Pubkey,
    pub program_id: Pubkey,
    pub entity_type: EntityType,
    pub unique_identifier: String,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct DynamicField {
    /// Field identifier
    pub key: String,

    /// Field value (JSON-serialized for flexibility)
    pub value: String,

    /// Field data type
    pub field_type: FieldType,

    /// Field schema version when this field was added
    pub added_in_version: u32,

    /// Whether this field can be updated
    pub is_mutable: bool,

    /// Update authority for this specific field
    pub update_authority: Option<Pubkey>,

    /// Validation rules for this field
    pub validation_rules: Vec<ValidationRule>,

    /// Field creation timestamp
    pub created_at: i64,

    /// Last update timestamp
    pub last_updated: i64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum FieldType {
    String,
    Number,
    Boolean,
    Array,
    Object,
    PublicKey,
    Timestamp,
    Uri,
    Hash,
    Custom(String), // For program-specific types
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct ValidationRule {
    pub rule_type: ValidationType,
    pub parameters: Vec<String>,
    pub error_message: String,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum ValidationType {
    Required,
    MinLength(usize),
    MaxLength(usize),
    Pattern(String), // Regex pattern
    Range(i64, i64),
    OneOf(Vec<String>),
    Custom(String), // Custom validation function
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct FieldPermission {
    pub field_key: String,
    pub permission_type: PermissionType,
    pub authorized_keys: Vec<Pubkey>,
    pub required_signatures: u8,
    pub expiry: Option<i64>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum PermissionType {
    Read,
    Write,
    Delete,
    Admin,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct MetadataUpdate {
    pub field_key: String,
    pub old_value: Option<String>,
    pub new_value: String,
    pub updated_by: Pubkey,
    pub timestamp: i64,
    pub transaction_signature: String,
    pub reason: Option<String>,
}
```

### Music NFT Metadata Implementation
```rust
// packages/contracts/programs/nft-marketplace/src/state/music_metadata.rs
use crate::metadata::*;

#[account]
pub struct MusicNFTMetadata {
    /// Base metadata registry
    pub base: MetadataRegistry,

    /// Music-specific core fields (immutable)
    pub music_core: MusicCoreFields,

    /// Dynamic music-specific fields
    pub music_fields: Vec<MusicDynamicField>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct MusicCoreFields {
    /// Original audio fingerprint (immutable)
    pub audio_fingerprint: String,

    /// ISRC code (if available)
    pub isrc: Option<String>,

    /// Original upload timestamp
    pub uploaded_at: i64,

    /// Audio file hash for integrity verification
    pub audio_hash: String,

    /// Original file format
    pub original_format: AudioFormat,

    /// Duration in milliseconds
    pub duration_ms: u32,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct MusicDynamicField {
    pub base: DynamicField,
    pub music_specific: MusicFieldType,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum MusicFieldType {
    // Basic metadata
    Title,
    Artist,
    Album,
    Genre,
    ReleaseDate,

    // Rights and licensing
    Composer,
    Lyricist,
    Producer,
    Publisher,
    Label,
    CopyrightOwner,
    LicenseType,
    RoyaltySplit,

    // Technical metadata
    BPM,
    Key,
    Mood,
    Energy,
    Danceability,
    Instrumentalness,

    // Streaming and performance
    StreamCount,
    DownloadCount,
    LikeCount,
    PlaysThisWeek,
    Revenue,

    // AI-generated metadata
    AIGeneratedTags,
    SimilarTracks,
    RecommendationScore,
    ContentAnalysis,

    // Social and community
    UserTags,
    Comments,
    Remixes,
    Collaborations,

    // Platform-specific
    SpotifyId,
    AppleMusicId,
    YoutubeId,
    SoundCloudId,

    // Marketplace
    ListPrice,
    LastSalePrice,
    BidHistory,
    OwnershipHistory,

    // Custom fields for future expansion
    Custom(String),
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum AudioFormat {
    MP3,
    WAV,
    FLAC,
    AAC,
    OGG,
    M4A,
}
```

## Dynamic Field Update Instructions

### Core Update Instruction
```rust
// packages/contracts/programs/metadata-registry/src/instructions/update_metadata.rs
use anchor_lang::prelude::*;
use crate::state::*;
use crate::errors::*;

#[derive(Accounts)]
pub struct UpdateMetadata<'info> {
    #[account(
        mut,
        has_one = update_authority @ MetadataError::Unauthorized
    )]
    pub metadata: Account<'info, MetadataRegistry>,

    #[account(signer)]
    pub update_authority: AccountInfo<'info>,

    #[account(
        seeds = [b"schema", metadata.schema_version.to_le_bytes().as_ref()],
        bump,
    )]
    pub schema_registry: Account<'info, SchemaRegistry>,

    pub system_program: Program<'info, System>,
}

pub fn update_metadata(
    ctx: Context<UpdateMetadata>,
    field_updates: Vec<FieldUpdate>,
    reason: Option<String>,
) -> Result<()> {
    let metadata = &mut ctx.accounts.metadata;
    let schema = &ctx.accounts.schema_registry;

    // Validate all updates before applying any
    for update in &field_updates {
        validate_field_update(metadata, schema, update)?;
    }

    // Apply updates and record history
    for update in field_updates {
        apply_field_update(metadata, &update, ctx.accounts.update_authority.key(), reason.clone())?;
    }

    metadata.last_updated = Clock::get()?.unix_timestamp;

    emit!(MetadataUpdatedEvent {
        metadata_id: metadata.id,
        updated_by: ctx.accounts.update_authority.key(),
        timestamp: metadata.last_updated,
        fields_updated: field_updates.len() as u32,
    });

    Ok(())
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct FieldUpdate {
    pub field_key: String,
    pub new_value: String,
    pub update_type: UpdateType,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum UpdateType {
    Set,        // Replace value
    Append,     // Add to array/list
    Remove,     // Remove from array/list
    Increment,  // Numerical increment
    Decrement,  // Numerical decrement
}

fn validate_field_update(
    metadata: &MetadataRegistry,
    schema: &SchemaRegistry,
    update: &FieldUpdate,
) -> Result<()> {
    // Check if field exists or can be created
    let field = metadata.dynamic_fields.iter()
        .find(|f| f.key == update.field_key);

    match field {
        Some(existing_field) => {
            // Validate update to existing field
            if !existing_field.is_mutable {
                return Err(MetadataError::FieldNotMutable.into());
            }

            // Check permissions
            validate_field_permissions(metadata, &update.field_key)?;

            // Validate against rules
            validate_field_rules(existing_field, &update.new_value)?;
        },
        None => {
            // Check if new field can be added in current schema version
            if !schema.allows_new_fields {
                return Err(MetadataError::NewFieldsNotAllowed.into());
            }

            // Validate new field against schema
            validate_new_field_against_schema(schema, update)?;
        }
    }

    Ok(())
}

fn apply_field_update(
    metadata: &mut MetadataRegistry,
    update: &FieldUpdate,
    updated_by: &Pubkey,
    reason: Option<String>,
) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;

    // Find existing field or create new one
    if let Some(field) = metadata.dynamic_fields.iter_mut()
        .find(|f| f.key == update.field_key) {

        // Record old value for history
        let old_value = field.value.clone();

        // Apply update based on type
        match update.update_type {
            UpdateType::Set => {
                field.value = update.new_value.clone();
            },
            UpdateType::Append => {
                // Parse as array and append
                append_to_field_array(field, &update.new_value)?;
            },
            UpdateType::Remove => {
                // Parse as array and remove
                remove_from_field_array(field, &update.new_value)?;
            },
            UpdateType::Increment => {
                increment_field_value(field, &update.new_value)?;
            },
            UpdateType::Decrement => {
                decrement_field_value(field, &update.new_value)?;
            },
        }

        field.last_updated = now;

        // Add to update history
        metadata.update_history.push(MetadataUpdate {
            field_key: update.field_key.clone(),
            old_value: Some(old_value),
            new_value: field.value.clone(),
            updated_by: *updated_by,
            timestamp: now,
            transaction_signature: "".to_string(), // TODO: Get actual signature
            reason,
        });
    } else {
        // Create new field
        let new_field = DynamicField {
            key: update.field_key.clone(),
            value: update.new_value.clone(),
            field_type: infer_field_type(&update.new_value),
            added_in_version: metadata.schema_version,
            is_mutable: true,
            update_authority: Some(*updated_by),
            validation_rules: vec![],
            created_at: now,
            last_updated: now,
        };

        metadata.dynamic_fields.push(new_field);

        // Add to update history
        metadata.update_history.push(MetadataUpdate {
            field_key: update.field_key.clone(),
            old_value: None,
            new_value: update.new_value.clone(),
            updated_by: *updated_by,
            timestamp: now,
            transaction_signature: "".to_string(),
            reason,
        });
    }

    Ok(())
}
```

### Music-Specific Metadata Updates
```rust
// packages/contracts/programs/nft-marketplace/src/instructions/update_music_metadata.rs
use anchor_lang::prelude::*;
use crate::state::*;

#[derive(Accounts)]
pub struct UpdateMusicMetadata<'info> {
    #[account(
        mut,
        has_one = update_authority @ MusicMetadataError::Unauthorized
    )]
    pub music_metadata: Account<'info, MusicNFTMetadata>,

    #[account(signer)]
    pub update_authority: AccountInfo<'info>,

    /// Cross-program invocation to metadata registry
    #[account(mut)]
    pub metadata_registry: Account<'info, MetadataRegistry>,

    /// Metadata registry program
    pub metadata_program: AccountInfo<'info>,

    pub system_program: Program<'info, System>,
}

pub fn update_music_metadata(
    ctx: Context<UpdateMusicMetadata>,
    music_updates: Vec<MusicFieldUpdate>,
    sync_to_platforms: bool,
) -> Result<()> {
    let music_metadata = &mut ctx.accounts.music_metadata;

    for update in &music_updates {
        apply_music_field_update(music_metadata, update)?;
    }

    // Sync to base metadata registry via CPI
    let cpi_accounts = metadata_registry::cpi::accounts::UpdateMetadata {
        metadata: ctx.accounts.metadata_registry.to_account_info(),
        update_authority: ctx.accounts.update_authority.clone(),
        schema_registry: ctx.accounts.metadata_registry.to_account_info(), // TODO: Get proper schema account
        system_program: ctx.accounts.system_program.to_account_info(),
    };

    let cpi_ctx = CpiContext::new(
        ctx.accounts.metadata_program.clone(),
        cpi_accounts,
    );

    // Convert music updates to base field updates
    let field_updates = music_updates_to_field_updates(music_updates);

    metadata_registry::cpi::update_metadata(
        cpi_ctx,
        field_updates,
        Some("Music metadata sync".to_string()),
    )?;

    // Optionally sync to external platforms
    if sync_to_platforms {
        emit!(MusicMetadataSyncEvent {
            music_nft: music_metadata.key(),
            updated_fields: music_updates.len() as u32,
            sync_to_platforms,
        });
    }

    Ok(())
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct MusicFieldUpdate {
    pub field_type: MusicFieldType,
    pub value: String,
    pub update_type: UpdateType,
    pub requires_verification: bool,
}

fn apply_music_field_update(
    music_metadata: &mut MusicNFTMetadata,
    update: &MusicFieldUpdate,
) -> Result<()> {
    // Validate music-specific rules
    validate_music_field_update(music_metadata, update)?;

    // Find or create music field
    if let Some(field) = music_metadata.music_fields.iter_mut()
        .find(|f| f.music_specific == update.field_type) {

        // Apply update
        apply_update_to_music_field(field, update)?;
    } else {
        // Create new music field
        let new_field = MusicDynamicField {
            base: DynamicField {
                key: format!("{:?}", update.field_type),
                value: update.value.clone(),
                field_type: infer_music_field_type(&update.field_type),
                added_in_version: music_metadata.base.schema_version,
                is_mutable: is_music_field_mutable(&update.field_type),
                update_authority: Some(music_metadata.base.update_authority),
                validation_rules: get_music_field_validation_rules(&update.field_type),
                created_at: Clock::get()?.unix_timestamp,
                last_updated: Clock::get()?.unix_timestamp,
            },
            music_specific: update.field_type.clone(),
        };

        music_metadata.music_fields.push(new_field);
    }

    Ok(())
}

fn validate_music_field_update(
    _music_metadata: &MusicNFTMetadata,
    update: &MusicFieldUpdate,
) -> Result<()> {
    // Music-specific validation logic
    match update.field_type {
        MusicFieldType::AudioFingerprint => {
            // Audio fingerprint should never be updated
            return Err(MusicMetadataError::ImmutableField.into());
        },
        MusicFieldType::StreamCount | MusicFieldType::DownloadCount => {
            // These should only increment
            if update.update_type != UpdateType::Increment {
                return Err(MusicMetadataError::InvalidUpdateType.into());
            }
        },
        MusicFieldType::RoyaltySplit => {
            // Validate royalty percentages add up to 100%
            validate_royalty_split(&update.value)?;
        },
        _ => {} // Other fields can be updated freely
    }

    Ok(())
}
```

## Schema Versioning System

### Schema Registry
```rust
// packages/contracts/programs/metadata-registry/src/state/schema.rs
use anchor_lang::prelude::*;

#[account]
pub struct SchemaRegistry {
    /// Schema version number
    pub version: u32,

    /// Previous schema version (for migration)
    pub previous_version: Option<u32>,

    /// Whether new fields can be added in this version
    pub allows_new_fields: bool,

    /// Whether existing fields can be modified
    pub allows_field_modifications: bool,

    /// Schema creation timestamp
    pub created_at: i64,

    /// Schema upgrade authority
    pub upgrade_authority: Pubkey,

    /// Available field types in this version
    pub supported_field_types: Vec<FieldType>,

    /// Field type definitions
    pub field_definitions: Vec<FieldDefinition>,

    /// Migration instructions from previous version
    pub migration_instructions: Vec<MigrationInstruction>,

    /// Schema validation rules
    pub schema_rules: Vec<SchemaRule>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct FieldDefinition {
    pub field_type: FieldType,
    pub type_name: String,
    pub description: String,
    pub default_validation_rules: Vec<ValidationRule>,
    pub is_deprecated: bool,
    pub deprecated_in_version: Option<u32>,
    pub replacement_field: Option<String>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct MigrationInstruction {
    pub instruction_type: MigrationType,
    pub source_field: Option<String>,
    pub target_field: String,
    pub transformation_function: Option<String>,
    pub is_required: bool,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum MigrationType {
    AddField,
    RemoveField,
    RenameField,
    ChangeFieldType,
    SplitField,
    MergeFields,
    CustomMigration(String),
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct SchemaRule {
    pub rule_name: String,
    pub rule_type: SchemaRuleType,
    pub applies_to: Vec<String>, // Field names or types
    pub parameters: Vec<String>,
    pub error_message: String,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum SchemaRuleType {
    RequiredFields,
    ConditionalRequirement,
    MutuallyExclusive,
    DependentFields,
    CrossFieldValidation,
}
```

### Schema Migration Instructions
```rust
// packages/contracts/programs/metadata-registry/src/instructions/migrate_schema.rs
use anchor_lang::prelude::*;

#[derive(Accounts)]
pub struct MigrateMetadataSchema<'info> {
    #[account(
        mut,
        constraint = metadata.schema_version < target_schema.version @ MetadataError::InvalidSchemaVersion
    )]
    pub metadata: Account<'info, MetadataRegistry>,

    #[account(
        seeds = [b"schema", metadata.schema_version.to_le_bytes().as_ref()],
        bump,
    )]
    pub current_schema: Account<'info, SchemaRegistry>,

    #[account(
        seeds = [b"schema", target_version.to_le_bytes().as_ref()],
        bump,
    )]
    pub target_schema: Account<'info, SchemaRegistry>,

    #[account(signer)]
    pub migration_authority: AccountInfo<'info>,

    pub system_program: Program<'info, System>,
}

pub fn migrate_metadata_schema(
    ctx: Context<MigrateMetadataSchema>,
    target_version: u32,
    force_migration: bool,
) -> Result<()> {
    let metadata = &mut ctx.accounts.metadata;
    let target_schema = &ctx.accounts.target_schema;

    // Validate migration path
    validate_migration_path(metadata.schema_version, target_version)?;

    // Apply migration instructions
    for instruction in &target_schema.migration_instructions {
        apply_migration_instruction(metadata, instruction, force_migration)?;
    }

    // Update schema version
    metadata.schema_version = target_version;
    metadata.last_updated = Clock::get()?.unix_timestamp;

    // Add migration record to history
    metadata.update_history.push(MetadataUpdate {
        field_key: "__schema_version".to_string(),
        old_value: Some(metadata.schema_version.to_string()),
        new_value: target_version.to_string(),
        updated_by: ctx.accounts.migration_authority.key(),
        timestamp: metadata.last_updated,
        transaction_signature: "".to_string(),
        reason: Some(format!("Schema migration to version {}", target_version)),
    });

    emit!(SchemaMigrationEvent {
        metadata_id: metadata.id,
        from_version: metadata.schema_version,
        to_version: target_version,
        migrated_by: ctx.accounts.migration_authority.key(),
    });

    Ok(())
}

fn apply_migration_instruction(
    metadata: &mut MetadataRegistry,
    instruction: &MigrationInstruction,
    force: bool,
) -> Result<()> {
    match instruction.instruction_type {
        MigrationType::AddField => {
            if let Some(target_field) = &instruction.target_field {
                // Add new field with default value
                let new_field = DynamicField {
                    key: target_field.clone(),
                    value: "".to_string(), // TODO: Get default value
                    field_type: FieldType::String, // TODO: Get from schema
                    added_in_version: metadata.schema_version,
                    is_mutable: true,
                    update_authority: Some(metadata.update_authority),
                    validation_rules: vec![],
                    created_at: Clock::get()?.unix_timestamp,
                    last_updated: Clock::get()?.unix_timestamp,
                };

                metadata.dynamic_fields.push(new_field);
            }
        },

        MigrationType::RenameField => {
            if let (Some(source), target) = (&instruction.source_field, &instruction.target_field) {
                if let Some(field) = metadata.dynamic_fields.iter_mut()
                    .find(|f| f.key == *source) {
                    field.key = target.clone();
                }
            }
        },

        MigrationType::RemoveField => {
            if let Some(source) = &instruction.source_field {
                metadata.dynamic_fields.retain(|f| f.key != *source);
            }
        },

        MigrationType::ChangeFieldType => {
            // TODO: Implement field type conversion
            if !force && instruction.is_required {
                return Err(MetadataError::MigrationRequiresForce.into());
            }
        },

        MigrationType::CustomMigration(ref migration_name) => {
            // TODO: Execute custom migration logic
            apply_custom_migration(metadata, migration_name)?;
        },

        _ => {
            // Handle other migration types
        }
    }

    Ok(())
}
```

## Cross-Platform Metadata Synchronization

### Platform Sync Manager
```rust
// packages/contracts/programs/platform-sync/src/lib.rs
use anchor_lang::prelude::*;

#[program]
pub mod platform_sync {
    use super::*;

    pub fn sync_metadata_to_platforms(
        ctx: Context<SyncMetadataToPlatforms>,
        target_platforms: Vec<Platform>,
        field_mappings: Vec<PlatformFieldMapping>,
    ) -> Result<()> {
        let metadata = &ctx.accounts.metadata;

        for platform in target_platforms {
            sync_to_platform(metadata, &platform, &field_mappings)?;
        }

        emit!(MetadataSyncEvent {
            metadata_id: metadata.id,
            platforms_synced: target_platforms.len() as u32,
            sync_timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }
}

#[derive(Accounts)]
pub struct SyncMetadataToPlatforms<'info> {
    #[account()]
    pub metadata: Account<'info, MetadataRegistry>,

    #[account(signer)]
    pub sync_authority: AccountInfo<'info>,

    #[account(
        seeds = [b"platform_config"],
        bump,
    )]
    pub platform_config: Account<'info, PlatformSyncConfig>,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum Platform {
    Spotify,
    AppleMusic,
    YouTube,
    SoundCloud,
    Bandcamp,
    TikTok,
    Instagram,
    Twitter,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct PlatformFieldMapping {
    pub soundmoney_field: String,
    pub platform_field: String,
    pub transformation: Option<FieldTransformation>,
    pub is_bidirectional: bool,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub enum FieldTransformation {
    Direct,                    // No transformation
    Truncate(usize),          // Truncate to max length
    Format(String),           // Apply format string
    Split(String),            // Split on delimiter
    Join(String),             // Join array with delimiter
    Custom(String),           // Custom transformation function
}

#[account]
pub struct PlatformSyncConfig {
    pub supported_platforms: Vec<Platform>,
    pub sync_intervals: Vec<PlatformSyncInterval>,
    pub field_mappings: Vec<PlatformFieldMapping>,
    pub sync_authority: Pubkey,
    pub last_sync: i64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Debug)]
pub struct PlatformSyncInterval {
    pub platform: Platform,
    pub interval_seconds: u32,
    pub retry_count: u8,
    pub is_real_time: bool,
}
```

## Events and Monitoring

### Metadata Events
```rust
// packages/contracts/programs/metadata-registry/src/events.rs
use anchor_lang::prelude::*;

#[event]
pub struct MetadataCreatedEvent {
    #[index]
    pub metadata_id: Pubkey,
    pub creator: Pubkey,
    pub entity_type: EntityType,
    pub schema_version: u32,
    pub created_at: i64,
}

#[event]
pub struct MetadataUpdatedEvent {
    #[index]
    pub metadata_id: Pubkey,
    #[index]
    pub updated_by: Pubkey,
    pub timestamp: i64,
    pub fields_updated: u32,
}

#[event]
pub struct FieldAddedEvent {
    #[index]
    pub metadata_id: Pubkey,
    pub field_key: String,
    pub field_type: FieldType,
    pub added_by: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct SchemaMigrationEvent {
    #[index]
    pub metadata_id: Pubkey,
    pub from_version: u32,
    pub to_version: u32,
    pub migrated_by: Pubkey,
}

#[event]
pub struct MetadataSyncEvent {
    #[index]
    pub metadata_id: Pubkey,
    pub platforms_synced: u32,
    pub sync_timestamp: i64,
}

#[event]
pub struct ValidationFailureEvent {
    #[index]
    pub metadata_id: Pubkey,
    pub field_key: String,
    pub validation_error: String,
    pub attempted_value: String,
    pub timestamp: i64,
}
```

This comprehensive metadata architecture provides:

1. **Dynamic Field Management**: Add, update, and remove fields without program redeployment
2. **Schema Versioning**: Backward-compatible schema evolution with migration support
3. **Cross-Program Sync**: Consistent metadata across all SoundMoney programs
4. **Platform Integration**: Automatic synchronization with external music platforms
5. **Audit Trails**: Complete history of all metadata changes
6. **Validation System**: Flexible field validation with custom rules
7. **Permission Management**: Granular control over field update permissions
8. **Event Monitoring**: Comprehensive event system for real-time monitoring

The system allows for continuous evolution of metadata structures while maintaining backward compatibility and data integrity across the entire SoundMoney ecosystem.