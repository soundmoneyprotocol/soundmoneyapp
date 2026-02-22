/**
 * Custom Pool Service
 *
 * Allows users to define custom pool types with custom parameters and configurations
 * Manages validation, storage, and retrieval of custom pool definitions
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export type ParameterType = 'string' | 'number' | 'boolean' | 'array' | 'object';

export interface CustomPoolParameter {
  name: string;
  label: string;
  type: ParameterType;
  required: boolean;
  default?: any;
  description?: string;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    enum?: any[];
  };
}

export interface CustomPoolType {
  id: string;
  name: string;
  description: string;
  baseType: 'streaming' | 'staking' | 'liquidity' | 'custom';
  parameters: CustomPoolParameter[];
  features: string[];
  feePercentage: number;
  minimumMembers: number;
  maximumMembers?: number;
  createdBy: string;
  createdAt: string;
  isPublic: boolean;
}

export interface CustomPoolConfiguration {
  poolTypeId: string;
  values: Record<string, any>;
}

export interface CustomPoolValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PoolTypeTemplate {
  name: string;
  icon: string;
  color: string;
  description: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

class CustomPoolService {
  private customPoolTypes: Map<string, CustomPoolType> = new Map();
  private userConfigurations: Map<string, CustomPoolConfiguration> = new Map();
  private presetTemplates: CustomPoolType[] = [];

  constructor() {
    this.initializeService();
    this.createPresetTemplates();
  }

  /**
   * Initialize service and load saved custom pools
   */
  private async initializeService(): Promise<void> {
    try {
      const saved = await AsyncStorage.getItem('customPoolTypes');
      if (saved) {
        const data = JSON.parse(saved);
        this.customPoolTypes = new Map(data);
      }
    } catch (error) {
      console.error('Failed to load custom pool types:', error);
    }
  }

  /**
   * Create preset pool type templates for common use cases
   */
  private createPresetTemplates(): void {
    // Revenue Share Pool
    const revenueSharePool: CustomPoolType = {
      id: 'preset_revenue_share',
      name: 'Revenue Share Pool',
      description:
        'Distribute revenue among members based on predefined percentages',
      baseType: 'streaming',
      parameters: [
        {
          name: 'revenueSplitMethod',
          label: 'Revenue Split Method',
          type: 'string',
          required: true,
          default: 'equal',
          validation: { enum: ['equal', 'weighted', 'tiered'] },
        },
        {
          name: 'minimumPayout',
          label: 'Minimum Payout (SOL)',
          type: 'number',
          required: true,
          default: 0.1,
          validation: { min: 0.01 },
        },
        {
          name: 'payoutFrequency',
          label: 'Payout Frequency',
          type: 'string',
          required: true,
          default: 'weekly',
          validation: { enum: ['daily', 'weekly', 'monthly'] },
        },
      ],
      features: ['Auto-distribution', 'Weighted sharing', 'Minimum thresholds'],
      feePercentage: 1,
      minimumMembers: 2,
      createdBy: 'system',
      createdAt: new Date().toISOString(),
      isPublic: true,
    };

    // Loyalty Rewards Pool
    const loyaltyRewardsPool: CustomPoolType = {
      id: 'preset_loyalty_rewards',
      name: 'Loyalty Rewards Pool',
      description:
        'Reward member loyalty with tier-based incentives and bonuses',
      baseType: 'staking',
      parameters: [
        {
          name: 'tierCount',
          label: 'Number of Tiers',
          type: 'number',
          required: true,
          default: 3,
          validation: { min: 1, max: 10 },
        },
        {
          name: 'multiplierPerTier',
          label: 'Multiplier Per Tier',
          type: 'number',
          required: true,
          default: 1.5,
          validation: { min: 1, max: 10 },
        },
        {
          name: 'lockupPeriod',
          label: 'Lockup Period (days)',
          type: 'number',
          required: true,
          default: 30,
          validation: { min: 1, max: 365 },
        },
      ],
      features: ['Tier-based rewards', 'Loyalty tracking', 'Bonus multipliers'],
      feePercentage: 1.5,
      minimumMembers: 1,
      createdBy: 'system',
      createdAt: new Date().toISOString(),
      isPublic: true,
    };

    // Artist Collaboration Pool
    const artistCollaborationPool: CustomPoolType = {
      id: 'preset_artist_collab',
      name: 'Artist Collaboration Pool',
      description:
        'Split earnings between collaborating artists based on contribution',
      baseType: 'liquidity',
      parameters: [
        {
          name: 'splitType',
          label: 'Split Type',
          type: 'string',
          required: true,
          default: 'equal',
          validation: { enum: ['equal', 'custom', 'hybrid'] },
        },
        {
          name: 'minimumContribution',
          label: 'Minimum Contribution (%)',
          type: 'number',
          required: true,
          default: 5,
          validation: { min: 1, max: 100 },
        },
        {
          name: 'platformFee',
          label: 'Platform Fee (%)',
          type: 'number',
          required: true,
          default: 2,
          validation: { min: 0, max: 10 },
        },
      ],
      features: ['Contribution tracking', 'Automatic splits', 'Platform fees'],
      feePercentage: 2,
      minimumMembers: 2,
      createdBy: 'system',
      createdAt: new Date().toISOString(),
      isPublic: true,
    };

    // Community Treasury Pool
    const communityTreasuryPool: CustomPoolType = {
      id: 'preset_community_treasury',
      name: 'Community Treasury Pool',
      description:
        'Manage community funds with governance and voting on distributions',
      baseType: 'custom',
      parameters: [
        {
          name: 'governanceType',
          label: 'Governance Model',
          type: 'string',
          required: true,
          default: 'voting',
          validation: { enum: ['voting', 'weighted', 'delegation'] },
        },
        {
          name: 'votingThreshold',
          label: 'Voting Threshold (%)',
          type: 'number',
          required: true,
          default: 50,
          validation: { min: 30, max: 100 },
        },
        {
          name: 'proposalCooldown',
          label: 'Proposal Cooldown (hours)',
          type: 'number',
          required: true,
          default: 24,
          validation: { min: 1, max: 168 },
        },
      ],
      features: ['Governance voting', 'Proposal system', 'Fund management'],
      feePercentage: 0.5,
      minimumMembers: 5,
      createdBy: 'system',
      createdAt: new Date().toISOString(),
      isPublic: true,
    };

    this.presetTemplates = [
      revenueSharePool,
      loyaltyRewardsPool,
      artistCollaborationPool,
      communityTreasuryPool,
    ];

    // Add presets to custom pool types
    this.presetTemplates.forEach((template) => {
      this.customPoolTypes.set(template.id, template);
    });
  }

  /**
   * Create a new custom pool type
   */
  createCustomPoolType(
    name: string,
    description: string,
    baseType: 'streaming' | 'staking' | 'liquidity' | 'custom',
    parameters: CustomPoolParameter[],
    createdBy: string,
    options?: {
      features?: string[];
      feePercentage?: number;
      minimumMembers?: number;
      maximumMembers?: number;
      isPublic?: boolean;
    }
  ): CustomPoolType {
    const poolType: CustomPoolType = {
      id: `custom_${Date.now()}`,
      name,
      description,
      baseType,
      parameters,
      features: options?.features || [],
      feePercentage: options?.feePercentage || 0.5,
      minimumMembers: options?.minimumMembers || 1,
      maximumMembers: options?.maximumMembers,
      createdBy,
      createdAt: new Date().toISOString(),
      isPublic: options?.isPublic || false,
    };

    this.customPoolTypes.set(poolType.id, poolType);
    this.saveCustomPoolTypes();

    return poolType;
  }

  /**
   * Get custom pool type by ID
   */
  getPoolType(poolTypeId: string): CustomPoolType | undefined {
    return this.customPoolTypes.get(poolTypeId);
  }

  /**
   * Get all custom pool types
   */
  getAllPoolTypes(): CustomPoolType[] {
    return Array.from(this.customPoolTypes.values());
  }

  /**
   * Get public pool types (presets and shared)
   */
  getPublicPoolTypes(): CustomPoolType[] {
    return Array.from(this.customPoolTypes.values()).filter(
      (type) => type.isPublic
    );
  }

  /**
   * Get user's custom pool types
   */
  getUserPoolTypes(userId: string): CustomPoolType[] {
    return Array.from(this.customPoolTypes.values()).filter(
      (type) => type.createdBy === userId
    );
  }

  /**
   * Validate pool configuration against pool type definition
   */
  validateConfiguration(
    poolTypeId: string,
    values: Record<string, any>
  ): CustomPoolValidation {
    const poolType = this.customPoolTypes.get(poolTypeId);
    if (!poolType) {
      return {
        isValid: false,
        errors: ['Pool type not found'],
        warnings: [],
      };
    }

    const errors: string[] = [];
    const warnings: string[] = [];

    // Check required parameters
    poolType.parameters.forEach((param) => {
      if (param.required && !(param.name in values)) {
        errors.push(`Missing required parameter: ${param.label}`);
      }

      if (param.name in values) {
        const value = values[param.name];

        // Type validation
        const actualType = Array.isArray(value) ? 'array' : typeof value;
        if (actualType !== param.type) {
          errors.push(
            `Parameter ${param.label}: expected ${param.type}, got ${actualType}`
          );
        }

        // Value validation
        if (param.validation) {
          if (
            param.type === 'number' &&
            param.validation.min !== undefined &&
            value < param.validation.min
          ) {
            errors.push(
              `${param.label}: value must be >= ${param.validation.min}`
            );
          }

          if (
            param.type === 'number' &&
            param.validation.max !== undefined &&
            value > param.validation.max
          ) {
            errors.push(
              `${param.label}: value must be <= ${param.validation.max}`
            );
          }

          if (
            param.validation.enum &&
            !param.validation.enum.includes(value)
          ) {
            errors.push(
              `${param.label}: must be one of ${param.validation.enum.join(', ')}`
            );
          }
        }
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Create configuration from pool type
   */
  createConfiguration(
    poolTypeId: string,
    values: Record<string, any>
  ): CustomPoolConfiguration | null {
    const validation = this.validateConfiguration(poolTypeId, values);

    if (!validation.isValid) {
      console.error('Invalid configuration:', validation.errors);
      return null;
    }

    const configuration: CustomPoolConfiguration = {
      poolTypeId,
      values,
    };

    return configuration;
  }

  /**
   * Get preset templates
   */
  getPresetTemplates(): CustomPoolType[] {
    return this.presetTemplates;
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(category: string): CustomPoolType[] {
    return this.presetTemplates.filter((template) => {
      const features = template.features || [];
      return (
        template.name.toLowerCase().includes(category) ||
        features.some((f) => f.toLowerCase().includes(category))
      );
    });
  }

  /**
   * Clone existing pool type
   */
  clonePoolType(
    sourcePoolTypeId: string,
    userId: string,
    newName?: string
  ): CustomPoolType | null {
    const source = this.customPoolTypes.get(sourcePoolTypeId);
    if (!source) return null;

    return this.createCustomPoolType(
      newName || `${source.name} (Clone)`,
      source.description,
      source.baseType,
      JSON.parse(JSON.stringify(source.parameters)), // Deep copy
      userId,
      {
        features: [...source.features],
        feePercentage: source.feePercentage,
        minimumMembers: source.minimumMembers,
        maximumMembers: source.maximumMembers,
        isPublic: false, // Cloned pools are private by default
      }
    );
  }

  /**
   * Update custom pool type
   */
  updatePoolType(
    poolTypeId: string,
    updates: Partial<CustomPoolType>
  ): CustomPoolType | null {
    const existing = this.customPoolTypes.get(poolTypeId);
    if (!existing) return null;

    const updated: CustomPoolType = {
      ...existing,
      ...updates,
      id: existing.id, // Don't allow ID changes
      createdAt: existing.createdAt, // Don't allow creation date changes
    };

    this.customPoolTypes.set(poolTypeId, updated);
    this.saveCustomPoolTypes();

    return updated;
  }

  /**
   * Delete custom pool type
   */
  deletePoolType(poolTypeId: string): boolean {
    return this.customPoolTypes.delete(poolTypeId);
  }

  /**
   * Search pool types
   */
  searchPoolTypes(query: string): CustomPoolType[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.customPoolTypes.values()).filter(
      (type) =>
        type.name.toLowerCase().includes(lowerQuery) ||
        type.description.toLowerCase().includes(lowerQuery) ||
        type.features.some((f) => f.toLowerCase().includes(lowerQuery))
    );
  }

  /**
   * Get statistics about custom pool types
   */
  getPoolTypeStatistics() {
    const allTypes = Array.from(this.customPoolTypes.values());

    return {
      totalTypes: allTypes.length,
      presetTypes: this.presetTemplates.length,
      customTypes: allTypes.length - this.presetTemplates.length,
      publicTypes: allTypes.filter((t) => t.isPublic).length,
      baseTypeDistribution: {
        streaming: allTypes.filter((t) => t.baseType === 'streaming').length,
        staking: allTypes.filter((t) => t.baseType === 'staking').length,
        liquidity: allTypes.filter((t) => t.baseType === 'liquidity').length,
        custom: allTypes.filter((t) => t.baseType === 'custom').length,
      },
    };
  }

  /**
   * Save custom pool types to storage
   */
  private async saveCustomPoolTypes(): Promise<void> {
    try {
      const data = Array.from(this.customPoolTypes.entries());
      await AsyncStorage.setItem('customPoolTypes', JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save custom pool types:', error);
    }
  }
}

export const customPoolService = new CustomPoolService();
