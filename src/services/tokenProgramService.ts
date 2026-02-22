/**
 * Token Program Service
 *
 * Abstraction layer supporting both SPL Token and Token-2022 programs.
 * Reference: https://www.solana-program.com/docs/token-2022/onchain
 *
 * Key Features:
 * - Automatic detection of token program type
 * - Unified API for both Token and Token-2022 operations
 * - Support for Token-2022 extensions (transfer fees, confidential balances, etc.)
 * - Backward compatibility with SPL Token
 */

export type TokenProgramType = 'spl-token' | 'token-2022';

export interface TokenMintInfo {
  programType: TokenProgramType;
  address: string;
  decimals: number;
  supply: string;
  owner: string;
  freezeAuthority?: string;
  isInitialized: boolean;
  // Token-2022 specific
  extensions?: TokenExtensions;
}

export interface TokenExtensions {
  transferFee?: {
    enabled: boolean;
    basisPoints: number; // Fee in basis points (e.g., 50 = 0.5%)
    maxFee: string;
  };
  confidentialBalance?: {
    enabled: boolean;
  };
  customHooks?: {
    enabled: boolean;
    programId: string;
  };
  immutableOwner?: {
    enabled: boolean;
  };
  mintCloseAuthority?: {
    enabled: boolean;
  };
  permanentDelegate?: {
    enabled: boolean;
    delegateAddress: string;
  };
}

export interface TokenAccountInfo {
  programType: TokenProgramType;
  address: string;
  mint: string;
  owner: string;
  amount: string;
  decimals: number;
  isInitialized: boolean;
  isFrozen: boolean;
  // Token-2022 specific
  extensions?: AccountExtensions;
}

export interface AccountExtensions {
  immutableOwner?: {
    enabled: boolean;
  };
  confidentialBalance?: {
    enabled: boolean;
    encryptedBalance?: string;
  };
  transferFeeAmount?: {
    withheldAmount: string;
    transferFeeIncluded: boolean;
  };
}

export interface TransferInstruction {
  programType: TokenProgramType;
  source: string;
  destination: string;
  authority: string;
  amount: string;
  decimals: number;
  // Fee data for Token-2022
  fee?: {
    withheldAmount: string;
    fee: string;
  };
}

export interface TransferWithFeeConfig {
  baseFee: number; // Basis points
  maxFee: string;
  transferFeeAccount?: string; // Where collected fees go
}

class TokenProgramService {
  // Standard SPL Token Program ID
  private readonly SPL_TOKEN_PROGRAM_ID = 'TokenkegQfeZyiNwAJsyFbPVwwQQfKP4xMH6DjJiL7';

  // Token-2022 Program ID
  private readonly TOKEN_2022_PROGRAM_ID = 'TokenzQdBbjWhAr4idvVY6medoc4U2yn27fuNvCtin';

  // Detect if an address is SPL Token or Token-2022
  detectTokenProgram(tokenProgramAddress?: string): TokenProgramType {
    if (!tokenProgramAddress) {
      return 'spl-token'; // Default to SPL Token
    }

    if (tokenProgramAddress === this.TOKEN_2022_PROGRAM_ID) {
      return 'token-2022';
    }

    return 'spl-token';
  }

  // Get the canonical program ID
  getTokenProgramId(type: TokenProgramType): string {
    return type === 'token-2022' ? this.TOKEN_2022_PROGRAM_ID : this.SPL_TOKEN_PROGRAM_ID;
  }

  /**
   * Parse mint information from on-chain data
   * Handles both SPL Token and Token-2022 formats
   */
  parseMintInfo(
    data: Buffer,
    address: string,
    programType: TokenProgramType
  ): TokenMintInfo {
    // First 165 bytes are standard for both programs
    const isInitialized = data[0] === 1;

    if (!isInitialized) {
      return {
        programType,
        address,
        decimals: 0,
        supply: '0',
        owner: '',
        isInitialized: false,
      };
    }

    // Parse standard mint data (first 165 bytes)
    const decimals = data[8];
    const ownerOffset = 44;
    const freezeAuthorityOffset = 92;
    const supplyOffset = 16;

    const supply = this.readU64(data, supplyOffset).toString();
    const owner = this.readPubkey(data, ownerOffset);
    const freezeAuthority = this.readPubkey(data, freezeAuthorityOffset);

    let extensions: TokenExtensions | undefined;

    // Parse Token-2022 extensions if applicable
    if (programType === 'token-2022' && data.length > 165) {
      extensions = this.parseTokenExtensions(data, 165);
    }

    return {
      programType,
      address,
      decimals,
      supply,
      owner,
      freezeAuthority: freezeAuthority !== '11111111111111111111111111111111' ? freezeAuthority : undefined,
      isInitialized: true,
      extensions,
    };
  }

  /**
   * Parse token account information
   * Handles both SPL Token and Token-2022 formats
   */
  parseAccountInfo(
    data: Buffer,
    address: string,
    programType: TokenProgramType
  ): TokenAccountInfo {
    const isInitialized = data[0] === 1;

    if (!isInitialized) {
      return {
        programType,
        address,
        mint: '',
        owner: '',
        amount: '0',
        decimals: 0,
        isInitialized: false,
        isFrozen: false,
      };
    }

    const mint = this.readPubkey(data, 0);
    const owner = this.readPubkey(data, 32);
    const amount = this.readU64(data, 64).toString();
    const delegatedAmount = this.readU64(data, 72);
    const state = data[108];
    const isNative = data[109];
    const isFrozen = state === 2; // 2 = Frozen

    let extensions: AccountExtensions | undefined;

    // Parse Token-2022 extensions if applicable
    if (programType === 'token-2022' && data.length > 165) {
      extensions = this.parseAccountExtensions(data, 165);
    }

    return {
      programType,
      address,
      mint,
      owner,
      amount,
      decimals: 0, // Would come from mint info
      isInitialized: true,
      isFrozen,
      extensions,
    };
  }

  /**
   * Parse Token-2022 extensions from account data
   * Extensions start after the first 165 bytes
   */
  private parseTokenExtensions(data: Buffer, extensionStartOffset: number): TokenExtensions {
    const extensions: TokenExtensions = {};

    // Parse extension data
    // Each extension has a type discriminator
    let offset = extensionStartOffset;

    while (offset < data.length) {
      const extensionType = data.readUInt16LE(offset);
      const extensionLength = data.readUInt16LE(offset + 2);
      const extensionData = data.slice(offset + 4, offset + 4 + extensionLength);

      // 0: TransferFee
      if (extensionType === 0) {
        extensions.transferFee = this.parseTransferFeeExtension(extensionData);
      }
      // 1: ConfidentialBalance
      else if (extensionType === 1) {
        extensions.confidentialBalance = { enabled: true };
      }
      // 2: ConfidentialTransferFee
      else if (extensionType === 2) {
        // Additional confidential fee info
      }
      // 3: CpiGuard
      else if (extensionType === 3) {
        // Guards against certain CPI calls
      }
      // Add more extension types as needed

      offset += 4 + extensionLength;
    }

    return extensions;
  }

  /**
   * Parse account extensions for Token-2022
   */
  private parseAccountExtensions(data: Buffer, extensionStartOffset: number): AccountExtensions {
    const extensions: AccountExtensions = {};

    // Similar parsing as mint extensions
    let offset = extensionStartOffset;

    while (offset < data.length) {
      const extensionType = data.readUInt16LE(offset);
      const extensionLength = data.readUInt16LE(offset + 2);

      // 0: ImmutableOwner
      if (extensionType === 0) {
        extensions.immutableOwner = { enabled: true };
      }
      // 1: ConfidentialBalance
      else if (extensionType === 1) {
        extensions.confidentialBalance = { enabled: true };
      }
      // 2: TransferFeeAmount
      else if (extensionType === 2) {
        const withheldAmount = this.readU64(data, offset + 4).toString();
        extensions.transferFeeAmount = {
          withheldAmount,
          transferFeeIncluded: data[offset + 12] === 1,
        };
      }

      offset += 4 + extensionLength;
    }

    return extensions;
  }

  /**
   * Parse transfer fee extension
   */
  private parseTransferFeeExtension(data: Buffer) {
    const basisPoints = data.readUInt16LE(0);
    const maxFee = this.readU64(data, 2).toString();

    return {
      enabled: true,
      basisPoints,
      maxFee,
    };
  }

  /**
   * Calculate transfer fee for Token-2022
   */
  calculateTransferFee(amount: string, config: TransferWithFeeConfig): string {
    const amountNum = parseFloat(amount);
    const feeNum = (amountNum * config.baseFee) / 10000; // Convert basis points to decimal

    const maxFeeNum = parseFloat(config.maxFee);
    const actualFee = Math.min(feeNum, maxFeeNum);

    return actualFee.toFixed(8);
  }

  /**
   * Get transfer instruction data
   * Handles differences between SPL Token and Token-2022
   */
  getTransferInstruction(
    transfer: TransferInstruction,
    feeConfig?: TransferWithFeeConfig
  ): {
    instruction: string;
    params: Record<string, any>;
  } {
    if (transfer.programType === 'token-2022' && feeConfig) {
      // Use transfer_checked with fee handling
      const fee = this.calculateTransferFee(transfer.amount, feeConfig);

      return {
        instruction: 'transfer_checked_with_fee',
        params: {
          source: transfer.source,
          destination: transfer.destination,
          authority: transfer.authority,
          amount: transfer.amount,
          decimals: transfer.decimals,
          fee,
          maxFee: feeConfig.maxFee,
        },
      };
    } else if (transfer.programType === 'token-2022') {
      // Use transfer_checked (recommended for Token-2022)
      return {
        instruction: 'transfer_checked',
        params: {
          source: transfer.source,
          destination: transfer.destination,
          authority: transfer.authority,
          amount: transfer.amount,
          decimals: transfer.decimals,
        },
      };
    } else {
      // Use standard transfer for SPL Token
      return {
        instruction: 'transfer',
        params: {
          source: transfer.source,
          destination: transfer.destination,
          authority: transfer.authority,
          amount: transfer.amount,
        },
      };
    }
  }

  /**
   * Helper: Read U64 from buffer
   */
  private readU64(buffer: Buffer, offset: number): bigint {
    return buffer.readBigUInt64LE(offset);
  }

  /**
   * Helper: Read public key from buffer
   */
  private readPubkey(buffer: Buffer, offset: number): string {
    // Convert 32 bytes to base58 address (simplified)
    return buffer.slice(offset, offset + 32).toString('hex');
  }

  /**
   * Get program ID constants
   */
  getProgramIds() {
    return {
      SPL_TOKEN: this.SPL_TOKEN_PROGRAM_ID,
      TOKEN_2022: this.TOKEN_2022_PROGRAM_ID,
    };
  }

  /**
   * Check if Token-2022 features should be used
   * Strategy: Use Token-2022 if available and beneficial
   */
  shouldUseToken2022(features: {
    needsTransferFee?: boolean;
    needsConfidentialBalance?: boolean;
    needsCustomHooks?: boolean;
  }): boolean {
    return !!(
      features.needsTransferFee ||
      features.needsConfidentialBalance ||
      features.needsCustomHooks
    );
  }

  /**
   * Get compatible token program for operation
   */
  getCompatibleProgram(
    tokens: Array<{ address: string; detectedProgram: TokenProgramType }>
  ): TokenProgramType {
    // If all tokens use same program, use that
    const programs = new Set(tokens.map(t => t.detectedProgram));

    if (programs.size === 1) {
      return Array.from(programs)[0];
    }

    // Mixed programs - need separate transactions or Token-2022 interop
    // Token-2022 can handle both, but requires explicit support
    return 'token-2022';
  }
}

export const tokenProgramService = new TokenProgramService();
