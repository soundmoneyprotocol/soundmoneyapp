/**
 * SAGA Chain Service for BEZY Token Burns
 * Handles ERC-20 token operations on SAGA (EVM-compatible chain)
 */

import { ethers } from 'ethers';

interface BurnTransaction {
  hash: string;
  from: string;
  amount: string;
  blockNumber: number;
  gasUsed: string;
  timestamp: number;
}

interface BalanceResult {
  balance: string;
  decimals: number;
  formatted: string;
}

class SagaService {
  private provider: ethers.JsonRpcProvider;
  private bezyContract: ethers.Contract | null = null;
  private adminWallet: ethers.Wallet | null = null;

  // SAGA mainnet configuration
  private readonly SAGA_CONFIG = {
    rpc_url: process.env.SAGA_RPC_URL || 'https://rpc-saga.keplr.app',
    chain_id: 'saga-1',
    bezy_contract_address: process.env.BEZY_SAGA_CONTRACT || '0x67a575c850d4d72d9c66c43ba25b15e8f5db2037',
    burn_amount: 4000, // 4,000 BEZY tokens
  };

  // Standard ERC-20 ABI for token operations
  private readonly ERC20_ABI = [
    // Read functions
    'function name() view returns (string)',
    'function symbol() view returns (string)',
    'function decimals() view returns (uint8)',
    'function totalSupply() view returns (uint256)',
    'function balanceOf(address owner) view returns (uint256)',

    // Write functions
    'function transfer(address to, uint256 amount) returns (bool)',
    'function transferFrom(address from, address to, uint256 amount) returns (bool)',
    'function approve(address spender, uint256 amount) returns (bool)',

    // Burn function (if available)
    'function burn(uint256 amount) returns (bool)',
    'function burnFrom(address from, uint256 amount) returns (bool)',

    // Events
    'event Transfer(address indexed from, address indexed to, uint256 value)',
    'event Burn(address indexed from, uint256 value)'
  ];

  constructor() {
    this.provider = new ethers.JsonRpcProvider(this.SAGA_CONFIG.rpc_url);
    this.initializeContract();
    this.initializeAdminWallet();
  }

  /**
   * Initialize the BEZY token contract
   */
  private initializeContract(): void {
    try {
      this.bezyContract = new ethers.Contract(
        this.SAGA_CONFIG.bezy_contract_address,
        this.ERC20_ABI,
        this.provider
      );
      console.log('✅ SAGA: BEZY contract initialized');
    } catch (error) {
      console.error('❌ SAGA: Failed to initialize contract:', error);
    }
  }

  /**
   * Initialize admin wallet for burn operations
   */
  private initializeAdminWallet(): void {
    try {
      const privateKey = process.env.BEZY_BURN_PRIVATE_KEY;
      if (privateKey) {
        this.adminWallet = new ethers.Wallet(privateKey, this.provider);
        console.log('✅ SAGA: Admin wallet initialized:', this.adminWallet.address);
      } else {
        console.warn('⚠️ SAGA: No admin private key found - burn operations will be simulated');
      }
    } catch (error) {
      console.error('❌ SAGA: Failed to initialize admin wallet:', error);
    }
  }

  /**
   * Check BEZY token balance for a wallet address
   */
  async getBezyBalance(walletAddress: string): Promise<BalanceResult> {
    try {
      if (!this.bezyContract) {
        throw new Error('BEZY contract not initialized');
      }

      if (!ethers.isAddress(walletAddress)) {
        throw new Error('Invalid wallet address format');
      }

      console.log(`🔍 SAGA: Checking BEZY balance for ${walletAddress}`);

      const [balance, decimals] = await Promise.all([
        this.bezyContract.balanceOf(walletAddress),
        this.bezyContract.decimals()
      ]);

      const balanceString = balance.toString();
      const formattedBalance = ethers.formatUnits(balance, decimals);

      console.log(`💰 SAGA: Balance ${formattedBalance} BEZY (${balanceString} wei)`);

      return {
        balance: balanceString,
        decimals: Number(decimals),
        formatted: formattedBalance
      };
    } catch (error) {
      console.error('❌ SAGA: Failed to get BEZY balance:', error);
      throw error;
    }
  }

  /**
   * Check if user is eligible for burn (has >= 4,000 BEZY)
   */
  async checkBurnEligibility(walletAddress: string): Promise<{
    eligible: boolean;
    current_balance: number;
    required_balance: number;
    message: string;
  }> {
    try {
      const balanceResult = await this.getBezyBalance(walletAddress);
      const currentBalance = parseFloat(balanceResult.formatted);
      const required = this.SAGA_CONFIG.burn_amount;

      const eligible = currentBalance >= required;

      return {
        eligible,
        current_balance: currentBalance,
        required_balance: required,
        message: eligible
          ? `Eligible! You have ${currentBalance.toFixed(2)} BEZY tokens`
          : `Need ${required} BEZY tokens (You have ${currentBalance.toFixed(2)})`
      };
    } catch (error) {
      console.error('❌ SAGA: Failed to check burn eligibility:', error);
      return {
        eligible: false,
        current_balance: 0,
        required_balance: this.SAGA_CONFIG.burn_amount,
        message: 'Failed to check balance eligibility'
      };
    }
  }

  /**
   * Burn BEZY tokens from user's wallet
   */
  async burnBezyTokens(
    walletAddress: string,
    amount: number,
    userSignature?: string
  ): Promise<BurnTransaction> {
    try {
      if (!this.bezyContract || !this.adminWallet) {
        throw new Error('Contract or admin wallet not initialized');
      }

      if (!ethers.isAddress(walletAddress)) {
        throw new Error('Invalid wallet address format');
      }

      console.log(`🔥 SAGA: Initiating burn of ${amount} BEZY for ${walletAddress}`);

      // Check eligibility first
      const eligibility = await this.checkBurnEligibility(walletAddress);
      if (!eligibility.eligible) {
        throw new Error(`Burn not eligible: ${eligibility.message}`);
      }

      // Connect contract with admin wallet for transaction signing
      const contractWithSigner = this.bezyContract.connect(this.adminWallet);

      // Calculate amount in wei (assuming 18 decimals)
      const decimals = await this.bezyContract.decimals();
      const burnAmountWei = ethers.parseUnits(amount.toString(), decimals);

      console.log(`🔥 SAGA: Burning ${amount} BEZY (${burnAmountWei.toString()} wei)`);

      // For development: simulate burn transaction
      // In production: implement actual burn logic based on BEZY contract methods
      const tx = await this.simulateBurnTransaction(walletAddress, burnAmountWei);

      /*
      // Production burn implementation (choose based on contract interface):

      // Option 1: Direct burn from user (requires user approval)
      const tx = await contractWithSigner.burnFrom(walletAddress, burnAmountWei);

      // Option 2: Transfer to burn address
      const burnAddress = '0x000000000000000000000000000000000000dEaD';
      const tx = await contractWithSigner.transferFrom(walletAddress, burnAddress, burnAmountWei);

      // Option 3: Admin-controlled burn (if contract has admin burn function)
      const tx = await contractWithSigner.adminBurn(walletAddress, burnAmountWei);
      */

      const receipt = await this.provider.waitForTransaction(tx.hash);
      if (!receipt) {
        throw new Error('Transaction receipt not found');
      }

      const burnResult: BurnTransaction = {
        hash: tx.hash,
        from: walletAddress,
        amount: amount.toString(),
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        timestamp: Date.now()
      };

      console.log('✅ SAGA: Burn transaction completed:', burnResult);
      return burnResult;

    } catch (error) {
      console.error('❌ SAGA: Burn transaction failed:', error);
      throw error;
    }
  }

  /**
   * Get transaction details by hash
   */
  async getTransactionDetails(txHash: string): Promise<any> {
    try {
      const [tx, receipt] = await Promise.all([
        this.provider.getTransaction(txHash),
        this.provider.getTransactionReceipt(txHash)
      ]);

      return {
        transaction: tx,
        receipt: receipt,
        confirmed: receipt ? receipt.status === 1 : false
      };
    } catch (error) {
      console.error('❌ SAGA: Failed to get transaction details:', error);
      throw error;
    }
  }

  /**
   * Get current gas price and estimate gas for burn transaction
   */
  async estimateBurnGas(walletAddress: string, amount: number): Promise<{
    gasPrice: string;
    gasLimit: string;
    estimatedCost: string;
  }> {
    try {
      if (!this.bezyContract) {
        throw new Error('Contract not initialized');
      }

      const gasPrice = await this.provider.getFeeData();
      const decimals = await this.bezyContract.decimals();
      const burnAmountWei = ethers.parseUnits(amount.toString(), decimals);

      // Estimate gas for burn transaction
      const gasLimit = await this.bezyContract.burn.estimateGas(burnAmountWei);

      const estimatedCost = gasLimit * (gasPrice.gasPrice || BigInt(0));

      return {
        gasPrice: (gasPrice.gasPrice || BigInt(0)).toString(),
        gasLimit: gasLimit.toString(),
        estimatedCost: ethers.formatEther(estimatedCost)
      };
    } catch (error) {
      console.error('❌ SAGA: Failed to estimate gas:', error);
      throw error;
    }
  }

  /**
   * Simulate burn transaction for development
   */
  private async simulateBurnTransaction(walletAddress: string, amount: bigint): Promise<{ hash: string }> {
    console.log('🔄 SAGA: Simulating burn transaction...');

    // Generate mock transaction hash
    const mockTxHash = ethers.keccak256(
      ethers.toUtf8Bytes(`${walletAddress}-${amount.toString()}-${Date.now()}`)
    );

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log(`✅ SAGA: Simulated burn transaction: ${mockTxHash}`);
    return { hash: mockTxHash };
  }

  /**
   * Validate transaction signature (for user-authorized burns)
   */
  validateBurnSignature(
    walletAddress: string,
    amount: number,
    signature: string,
    message: string
  ): boolean {
    try {
      const recoveredAddress = ethers.verifyMessage(message, signature);
      return recoveredAddress.toLowerCase() === walletAddress.toLowerCase();
    } catch (error) {
      console.error('❌ SAGA: Invalid signature:', error);
      return false;
    }
  }

  /**
   * Get network status and connection info
   */
  async getNetworkInfo(): Promise<{
    chainId: number;
    blockNumber: number;
    gasPrice: string;
    connected: boolean;
  }> {
    try {
      const [network, blockNumber, feeData] = await Promise.all([
        this.provider.getNetwork(),
        this.provider.getBlockNumber(),
        this.provider.getFeeData()
      ]);

      return {
        chainId: Number(network.chainId),
        blockNumber,
        gasPrice: (feeData.gasPrice || BigInt(0)).toString(),
        connected: true
      };
    } catch (error) {
      console.error('❌ SAGA: Failed to get network info:', error);
      return {
        chainId: 0,
        blockNumber: 0,
        gasPrice: '0',
        connected: false
      };
    }
  }
}

export const sagaService = new SagaService();
export default sagaService;
export type { BurnTransaction, BalanceResult };