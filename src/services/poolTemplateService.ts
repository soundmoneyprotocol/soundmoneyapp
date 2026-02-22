/**
 * Pool Template Service
 *
 * Manages pre-configured pool templates for quick-start deployment
 * Templates provide predefined settings, member configurations, and best practices
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PoolTemplate {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  category: 'business' | 'creator' | 'community' | 'investment' | 'gaming';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  poolType: 'streaming' | 'staking' | 'liquidity';
  configuration: {
    tokenProgram: 'spl-token' | 'token-2022';
    feePercentage?: number;
    lockupPeriod?: number;
    votingThreshold?: number;
    [key: string]: any;
  };
  defaultMembers?: {
    role: 'creator' | 'participant' | 'liquidity_provider';
    count: number;
  }[];
  bestPractices: string[];
  useCases: string[];
  estimatedSetupTime: number; // in minutes
  estimatedGas?: number; // in SOL
  tags: string[];
  ratings?: {
    totalRatings: number;
    averageRating: number;
  };
}

export interface TemplateInstance {
  id: string;
  templateId: string;
  name: string;
  createdAt: string;
  createdBy: string;
  poolId?: string;
  status: 'draft' | 'deployed' | 'active' | 'archived';
  customization: Record<string, any>;
}

export interface QuickStartGuide {
  title: string;
  steps: QuickStartStep[];
  estimatedTime: number;
  resources: string[];
}

export interface QuickStartStep {
  order: number;
  title: string;
  description: string;
  action?: string;
  tips?: string[];
}

export interface TemplateRecommendation {
  templateId: string;
  score: number;
  reason: string;
  features: string[];
}

class PoolTemplateService {
  private templates: Map<string, PoolTemplate> = new Map();
  private instances: Map<string, TemplateInstance> = new Map();
  private userPreferences: Map<string, string[]> = new Map(); // userId -> template IDs

  constructor() {
    this.initializeTemplates();
  }

  /**
   * Initialize built-in pool templates
   */
  private initializeTemplates(): void {
    // Template 1: Simple Artist Split
    const artistSplitTemplate: PoolTemplate = {
      id: 'template_artist_split',
      name: 'Artist Split Pool',
      description: 'Distribute streaming revenue among collaborating artists',
      icon: '🎵',
      color: '#FF6B6B',
      category: 'creator',
      difficulty: 'beginner',
      poolType: 'streaming',
      configuration: {
        tokenProgram: 'token-2022',
        feePercentage: 2,
      },
      defaultMembers: [
        { role: 'creator', count: 1 },
        { role: 'participant', count: 2 },
      ],
      bestPractices: [
        'Set clear revenue split percentages upfront',
        'Use equal distribution for simplicity',
        'Regular payments encourage participation',
        'Document contribution agreements',
      ],
      useCases: [
        'Music collaboration splits',
        'Band member payments',
        'Featured artist collaborations',
      ],
      estimatedSetupTime: 5,
      estimatedGas: 0.001,
      tags: ['music', 'collaboration', 'revenue-share', 'streaming'],
      ratings: {
        totalRatings: 145,
        averageRating: 4.8,
      },
    };

    // Template 2: Community Fundraiser
    const communityFundraiser: PoolTemplate = {
      id: 'template_community_fundraiser',
      name: 'Community Fundraiser',
      description:
        'Pool funds from community members for a shared cause or project',
      icon: '🤝',
      color: '#4ECDC4',
      category: 'community',
      difficulty: 'intermediate',
      poolType: 'staking',
      configuration: {
        tokenProgram: 'spl-token',
        lockupPeriod: 30,
        votingThreshold: 60,
      },
      defaultMembers: [
        { role: 'creator', count: 1 },
        { role: 'participant', count: 10 },
      ],
      bestPractices: [
        'Create transparent fund usage guidelines',
        'Implement voting on fund distribution',
        'Provide regular updates to contributors',
        'Set clear funding milestones',
      ],
      useCases: [
        'Community projects',
        'Charity fundraising',
        'Game development funds',
        'Open source funding',
      ],
      estimatedSetupTime: 15,
      estimatedGas: 0.002,
      tags: [
        'community',
        'fundraising',
        'governance',
        'transparency',
      ],
      ratings: {
        totalRatings: 98,
        averageRating: 4.6,
      },
    };

    // Template 3: Investor Pool
    const investorPool: PoolTemplate = {
      id: 'template_investor_pool',
      name: 'Investment Pool',
      description:
        'Manage shared investments with proportional returns to investors',
      icon: '💰',
      color: '#FFD93D',
      category: 'investment',
      difficulty: 'advanced',
      poolType: 'liquidity',
      configuration: {
        tokenProgram: 'token-2022',
        feePercentage: 1,
        lockupPeriod: 90,
      },
      defaultMembers: [
        { role: 'creator', count: 1 },
        { role: 'liquidity_provider', count: 5 },
      ],
      bestPractices: [
        'Set clear investment terms and conditions',
        'Implement regular performance reporting',
        'Use tiered fee structures',
        'Maintain transparent accounting',
      ],
      useCases: [
        'Investment syndicates',
        'Startup funding pools',
        'Venture capital groups',
        'DeFi yield farming groups',
      ],
      estimatedSetupTime: 30,
      estimatedGas: 0.005,
      tags: [
        'investment',
        'defi',
        'yield-farming',
        'high-risk',
      ],
      ratings: {
        totalRatings: 56,
        averageRating: 4.3,
      },
    };

    // Template 4: Team Salary Pool
    const teamSalaryPool: PoolTemplate = {
      id: 'template_team_salary',
      name: 'Team Salary Pool',
      description: 'Automated salary and payment distribution for team members',
      icon: '👥',
      color: '#A8DADC',
      category: 'business',
      difficulty: 'beginner',
      poolType: 'streaming',
      configuration: {
        tokenProgram: 'token-2022',
        feePercentage: 0.5,
      },
      defaultMembers: [
        { role: 'creator', count: 1 },
        { role: 'participant', count: 5 },
      ],
      bestPractices: [
        'Set up recurring payment schedules',
        'Use consistent payment periods',
        'Document all salary agreements',
        'Enable automated payments',
      ],
      useCases: [
        'Startup team payments',
        'Contractor payments',
        'Freelancer networks',
        'DAO member compensation',
      ],
      estimatedSetupTime: 10,
      estimatedGas: 0.001,
      tags: [
        'payroll',
        'business',
        'automation',
        'streaming',
      ],
      ratings: {
        totalRatings: 203,
        averageRating: 4.7,
      },
    };

    // Template 5: Gaming Rewards
    const gamingRewards: PoolTemplate = {
      id: 'template_gaming_rewards',
      name: 'Gaming Rewards Pool',
      description: 'Distribute rewards to gaming community members and players',
      icon: '🎮',
      color: '#FF006E',
      category: 'gaming',
      difficulty: 'intermediate',
      poolType: 'staking',
      configuration: {
        tokenProgram: 'token-2022',
        feePercentage: 2,
      },
      defaultMembers: [
        { role: 'creator', count: 1 },
        { role: 'participant', count: 20 },
      ],
      bestPractices: [
        'Set tiered reward levels by performance',
        'Update leaderboards regularly',
        'Make rewards transparent',
        'Enable competitive gameplay',
      ],
      useCases: [
        'Gaming tournament prizes',
        'Community event rewards',
        'Player loyalty programs',
        'NFT gaming rewards',
      ],
      estimatedSetupTime: 20,
      estimatedGas: 0.003,
      tags: [
        'gaming',
        'rewards',
        'nft',
        'community',
      ],
      ratings: {
        totalRatings: 89,
        averageRating: 4.5,
      },
    };

    // Template 6: Startup Equity Pool
    const startupEquity: PoolTemplate = {
      id: 'template_startup_equity',
      name: 'Startup Equity Pool',
      description:
        'Manage equity shares and vesting schedules for startup team members',
      icon: '🚀',
      color: '#8338EC',
      category: 'business',
      difficulty: 'advanced',
      poolType: 'liquidity',
      configuration: {
        tokenProgram: 'token-2022',
        feePercentage: 0.1,
        lockupPeriod: 365,
      },
      defaultMembers: [
        { role: 'creator', count: 1 },
        { role: 'liquidity_provider', count: 8 },
      ],
      bestPractices: [
        'Define clear vesting schedules',
        'Use cliff periods to prevent gaming',
        'Document equity agreements',
        'Track vesting milestones',
      ],
      useCases: [
        'Startup equity distribution',
        'Employee stock option pools',
        'Advisor compensation',
        'Co-founder agreements',
      ],
      estimatedSetupTime: 40,
      estimatedGas: 0.01,
      tags: [
        'startup',
        'equity',
        'vesting',
        'legal',
      ],
      ratings: {
        totalRatings: 67,
        averageRating: 4.4,
      },
    };

    // Add all templates
    [
      artistSplitTemplate,
      communityFundraiser,
      investorPool,
      teamSalaryPool,
      gamingRewards,
      startupEquity,
    ].forEach((template) => {
      this.templates.set(template.id, template);
    });
  }

  /**
   * Get all available templates
   */
  getAllTemplates(): PoolTemplate[] {
    return Array.from(this.templates.values());
  }

  /**
   * Get template by ID
   */
  getTemplate(templateId: string): PoolTemplate | undefined {
    return this.templates.get(templateId);
  }

  /**
   * Get templates by category
   */
  getTemplatesByCategory(
    category: 'business' | 'creator' | 'community' | 'investment' | 'gaming'
  ): PoolTemplate[] {
    return Array.from(this.templates.values()).filter(
      (t) => t.category === category
    );
  }

  /**
   * Get templates by difficulty level
   */
  getTemplatesByDifficulty(
    difficulty: 'beginner' | 'intermediate' | 'advanced'
  ): PoolTemplate[] {
    return Array.from(this.templates.values()).filter(
      (t) => t.difficulty === difficulty
    );
  }

  /**
   * Search templates
   */
  searchTemplates(query: string): PoolTemplate[] {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.templates.values()).filter(
      (template) =>
        template.name.toLowerCase().includes(lowerQuery) ||
        template.description.toLowerCase().includes(lowerQuery) ||
        template.tags.some((tag) => tag.toLowerCase().includes(lowerQuery)) ||
        template.useCases.some((useCase) =>
          useCase.toLowerCase().includes(lowerQuery)
        )
    );
  }

  /**
   * Get recommended templates based on use case
   */
  getRecommendedTemplates(useCase: string): TemplateRecommendation[] {
    const lowerUseCase = useCase.toLowerCase();
    const recommendations: TemplateRecommendation[] = [];

    Array.from(this.templates.values()).forEach((template) => {
      let score = 0;

      // Check use cases
      if (
        template.useCases.some((uc) =>
          uc.toLowerCase().includes(lowerUseCase)
        )
      ) {
        score += 40;
      }

      // Check tags
      if (template.tags.some((tag) => tag.includes(lowerUseCase))) {
        score += 30;
      }

      // Check name/description
      if (template.name.toLowerCase().includes(lowerUseCase)) {
        score += 20;
      }

      if (score > 0) {
        recommendations.push({
          templateId: template.id,
          score,
          reason: `Good match for ${useCase}`,
          features: template.bestPractices,
        });
      }
    });

    return recommendations.sort((a, b) => b.score - a.score);
  }

  /**
   * Create instance from template
   */
  createInstance(
    templateId: string,
    name: string,
    userId: string,
    customization?: Record<string, any>
  ): TemplateInstance | null {
    const template = this.templates.get(templateId);
    if (!template) return null;

    const instance: TemplateInstance = {
      id: `instance_${Date.now()}`,
      templateId,
      name,
      createdAt: new Date().toISOString(),
      createdBy: userId,
      status: 'draft',
      customization: customization || {},
    };

    this.instances.set(instance.id, instance);
    return instance;
  }

  /**
   * Get instance
   */
  getInstance(instanceId: string): TemplateInstance | undefined {
    return this.instances.get(instanceId);
  }

  /**
   * Get user's instances
   */
  getUserInstances(userId: string): TemplateInstance[] {
    return Array.from(this.instances.values()).filter(
      (i) => i.createdBy === userId
    );
  }

  /**
   * Update instance
   */
  updateInstance(
    instanceId: string,
    updates: Partial<TemplateInstance>
  ): TemplateInstance | null {
    const instance = this.instances.get(instanceId);
    if (!instance) return null;

    const updated: TemplateInstance = {
      ...instance,
      ...updates,
      id: instance.id, // Don't allow ID change
      createdAt: instance.createdAt, // Don't allow creation date change
    };

    this.instances.set(instanceId, updated);
    return updated;
  }

  /**
   * Deploy instance (move from draft to active)
   */
  deployInstance(instanceId: string, poolId: string): boolean {
    const instance = this.instances.get(instanceId);
    if (!instance) return false;

    instance.status = 'deployed';
    instance.poolId = poolId;

    return true;
  }

  /**
   * Get quick start guide for template
   */
  getQuickStartGuide(templateId: string): QuickStartGuide | null {
    const template = this.templates.get(templateId);
    if (!template) return null;

    const steps: QuickStartStep[] = [
      {
        order: 1,
        title: 'Review Template Details',
        description: `Review the ${template.name} template configuration and best practices`,
        tips: template.bestPractices,
      },
      {
        order: 2,
        title: 'Customize Settings',
        description:
          'Adjust pool parameters, fees, and member configurations as needed',
        action: 'open_customization',
      },
      {
        order: 3,
        title: 'Add Members',
        description: `Add ${template.defaultMembers?.[0]?.count || 0} or more members to your pool`,
        tips: ['Define clear roles and responsibilities'],
      },
      {
        order: 4,
        title: 'Review Configuration',
        description: 'Double-check all settings before deployment',
        tips: ['Ensure all required fields are filled', 'Verify member addresses'],
      },
      {
        order: 5,
        title: 'Deploy Pool',
        description: 'Submit your pool configuration for deployment on Solana',
        action: 'deploy_pool',
      },
    ];

    return {
      title: `Quick Start: ${template.name}`,
      steps,
      estimatedTime: template.estimatedSetupTime,
      resources: [
        'https://docs.soundmoney.io/pools',
        'https://docs.soundmoney.io/templates',
      ],
    };
  }

  /**
   * Get template statistics
   */
  getTemplateStatistics() {
    const templates = Array.from(this.templates.values());

    return {
      totalTemplates: templates.length,
      categoryBreakdown: {
        business: templates.filter((t) => t.category === 'business').length,
        creator: templates.filter((t) => t.category === 'creator').length,
        community: templates.filter((t) => t.category === 'community').length,
        investment: templates.filter((t) => t.category === 'investment').length,
        gaming: templates.filter((t) => t.category === 'gaming').length,
      },
      difficultyBreakdown: {
        beginner: templates.filter((t) => t.difficulty === 'beginner').length,
        intermediate: templates.filter((t) => t.difficulty === 'intermediate')
          .length,
        advanced: templates.filter((t) => t.difficulty === 'advanced').length,
      },
      averageRating:
        templates.reduce((sum, t) => sum + (t.ratings?.averageRating || 0), 0) /
        templates.length,
      mostPopular: templates.sort(
        (a, b) => (b.ratings?.totalRatings || 0) - (a.ratings?.totalRatings || 0)
      )[0],
    };
  }

  /**
   * Track template usage
   */
  trackTemplateUsage(templateId: string, userId: string): void {
    const preferences = this.userPreferences.get(userId) || [];
    if (!preferences.includes(templateId)) {
      preferences.push(templateId);
    }
    this.userPreferences.set(userId, preferences);
  }

  /**
   * Get user's template preferences
   */
  getUserTemplatePreferences(userId: string): string[] {
    return this.userPreferences.get(userId) || [];
  }
}

export const poolTemplateService = new PoolTemplateService();
