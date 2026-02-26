#!/usr/bin/env node

/**
 * Complete BEZY Deployment Setup Script
 * Creates mint, token account, and deploys 27M BEZY tokens
 */

import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  sendAndConfirmTransaction,
  SystemProgram,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getOrCreateAssociatedTokenAccount,
  mintToChecked,
  createMint,
  getMint,
} from '@solana/spl-token';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Configuration
const AMOUNT_TO_MINT = 27_000_000; // 27 million BEZY
const DECIMALS = 6;
const RPC_ENDPOINT = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const NETWORK = process.env.SOLANA_CLUSTER || 'devnet';
const DEPLOYER_KEYPAIR_PATH = process.env.DEPLOYER_KEYPAIR_PATH ||
  path.resolve(__dirname, '../../keys/deployer.json');

async function setupAndDeploy() {
  try {
    console.log('\n🚀 BEZY Complete Deployment Setup');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`📊 Network:                ${NETWORK}`);
    console.log(`🌐 RPC Endpoint:           ${RPC_ENDPOINT}`);
    console.log(`📈 Amount to Mint:         ${AMOUNT_TO_MINT.toLocaleString()} BEZY`);
    console.log(`🔢 Decimals:               ${DECIMALS}`);
    console.log('═══════════════════════════════════════════════════════\n');

    // Initialize connection
    console.log('🔌 Connecting to Solana...');
    const connection = new Connection(RPC_ENDPOINT, 'confirmed');

    // Test connection
    const version = await connection.getVersion();
    console.log(`✅ Connected to Solana ${version['solana-core']}\n`);

    // Load deployer keypair
    console.log(`📖 Loading deployer keypair...`);
    if (!fs.existsSync(DEPLOYER_KEYPAIR_PATH)) {
      throw new Error(`Keypair file not found at ${DEPLOYER_KEYPAIR_PATH}`);
    }

    const deployerKeypair = Keypair.fromSecretKey(
      Buffer.from(JSON.parse(fs.readFileSync(DEPLOYER_KEYPAIR_PATH, 'utf-8')))
    );
    const deployerAddress = deployerKeypair.publicKey.toString();
    console.log(`✅ Deployer: ${deployerAddress}`);

    // Check balance
    const balance = await connection.getBalance(deployerKeypair.publicKey);
    const solBalance = balance / 1e9;
    console.log(`💸 Deployer balance: ${solBalance.toFixed(4)} SOL\n`);

    if (solBalance < 0.5) {
      throw new Error(`⚠️ Insufficient SOL balance. Need at least 0.5 SOL, have ${solBalance.toFixed(4)} SOL`);
    }

    // Step 1: Create BEZY Mint
    console.log('📌 Step 1: Creating BEZY Mint...');
    let bezyMintAddress: string;

    try {
      const bezyMint = await createMint(
        connection,
        deployerKeypair,
        deployerKeypair.publicKey, // Mint authority
        null, // No freeze authority
        DECIMALS
      );
      bezyMintAddress = bezyMint.toString();
      console.log(`✅ BEZY Mint created: ${bezyMintAddress}\n`);
    } catch (error) {
      throw new Error(`Failed to create BEZY mint: ${error}`);
    }

    // Step 2: Create or get associated token account
    console.log('📌 Step 2: Creating token account...');
    let tokenAccount;

    try {
      tokenAccount = await getOrCreateAssociatedTokenAccount(
        connection,
        deployerKeypair,
        new PublicKey(bezyMintAddress),
        deployerKeypair.publicKey
      );
      console.log(`✅ Token account: ${tokenAccount.address.toString()}\n`);
    } catch (error) {
      throw new Error(`Failed to create token account: ${error}`);
    }

    // Step 3: Mint tokens
    console.log(`📌 Step 3: Minting ${AMOUNT_TO_MINT.toLocaleString()} BEZY tokens...`);
    let mintTx: string;

    try {
      mintTx = await mintToChecked(
        connection,
        deployerKeypair,
        new PublicKey(bezyMintAddress),
        tokenAccount.address,
        deployerKeypair,
        AMOUNT_TO_MINT * Math.pow(10, DECIMALS),
        DECIMALS
      );
      console.log(`✅ Tokens minted! Transaction: ${mintTx}\n`);
    } catch (error) {
      throw new Error(`Failed to mint tokens: ${error}`);
    }

    // Step 4: Verify
    console.log('📌 Step 4: Verifying deployment...');
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait for finalization

    const finalBalance = await connection.getTokenAccountBalance(tokenAccount.address);
    console.log(`✅ Token account balance: ${finalBalance.value.uiAmount} BEZY\n`);

    // Success summary
    console.log('🎉 BEZY Deployment Complete!');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`📋 Summary:`);
    console.log(`   BEZY Mint Address:    ${bezyMintAddress}`);
    console.log(`   Token Account:        ${tokenAccount.address.toString()}`);
    console.log(`   Total Minted:         ${AMOUNT_TO_MINT.toLocaleString()} BEZY`);
    console.log(`   Current Balance:      ${finalBalance.value.uiAmount?.toLocaleString()} BEZY`);
    console.log(`   Mint Transaction:     ${mintTx}`);
    console.log('═══════════════════════════════════════════════════════');
    console.log(`\n🔗 View on Solana Explorer:`);
    console.log(`   Mint: https://explorer.solana.com/address/${bezyMintAddress}?cluster=${NETWORK}`);
    console.log(`   Account: https://explorer.solana.com/address/${tokenAccount.address.toString()}?cluster=${NETWORK}`);
    console.log(`   TX: https://explorer.solana.com/tx/${mintTx}?cluster=${NETWORK}\n`);

    // Update environment file
    console.log('📝 Updating environment variables...');
    const envPath = path.resolve(__dirname, '../.env');
    let envContent = fs.readFileSync(envPath, 'utf-8');

    // Update or add BEZY_SOLANA_MINT
    if (envContent.includes('BEZY_SOLANA_MINT=')) {
      envContent = envContent.replace(/BEZY_SOLANA_MINT=.*/, `BEZY_SOLANA_MINT=${bezyMintAddress}`);
    } else {
      envContent += `\nBEZY_SOLANA_MINT=${bezyMintAddress}`;
    }

    // Update or add BEZY_TOKEN_ACCOUNT
    if (envContent.includes('BEZY_TOKEN_ACCOUNT=')) {
      envContent = envContent.replace(/BEZY_TOKEN_ACCOUNT=.*/, `BEZY_TOKEN_ACCOUNT=${tokenAccount.address.toString()}`);
    } else {
      envContent += `\nBEZY_TOKEN_ACCOUNT=${tokenAccount.address.toString()}`;
    }

    fs.writeFileSync(envPath, envContent, 'utf-8');
    console.log(`✅ Environment updated\n`);

    console.log('✨ Ready for use! Run: npm run verify-bezy-setup\n');

  } catch (error) {
    console.error('\n❌ Setup failed:');
    console.error(error);
    process.exit(1);
  }
}

// Run setup and deployment
setupAndDeploy();
