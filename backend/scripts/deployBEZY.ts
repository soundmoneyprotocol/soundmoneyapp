#!/usr/bin/env node

import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  sendAndConfirmTransaction,
  clusterApiUrl,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  getOrCreateAssociatedTokenAccount,
  mintToChecked,
  createMint,
} from '@solana/spl-token';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Configuration
const BEZY_MINT = 'CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap';
const DESTINATION_ACCOUNT = '7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh';
const AMOUNT_TO_MINT = 27_000_000; // 27 million BEZY
const DECIMALS = 6;
const RPC_ENDPOINT = process.env.SOLANA_RPC_URL || 'http://fra.rpc.orbitflare.com';
const NETWORK = process.env.SOLANA_CLUSTER || 'devnet';

// Keypair configuration - this should be your deployer keypair
const DEPLOYER_KEYPAIR_PATH = process.env.DEPLOYER_KEYPAIR_PATH ||
  path.resolve(__dirname, '../../keys/deployer.json');

async function deployBEZY() {
  try {
    console.log('\n🚀 BEZY Token Deployment Script');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`📊 Network:                ${NETWORK}`);
    console.log(`🌐 RPC Endpoint:           ${RPC_ENDPOINT}`);
    console.log(`💰 BEZY Mint Address:      ${BEZY_MINT}`);
    console.log(`📬 Destination Account:    ${DESTINATION_ACCOUNT}`);
    console.log(`📈 Amount to Mint:         ${AMOUNT_TO_MINT.toLocaleString()} BEZY`);
    console.log(`🔢 Decimals:               ${DECIMALS}`);
    console.log('═══════════════════════════════════════════════════════\n');

    // Initialize connection
    const connection = new Connection(RPC_ENDPOINT, 'confirmed');

    // Verify connection
    console.log('🔌 Testing RPC connection...');
    const version = await connection.getVersion();
    console.log(`✅ Connected to Solana ${version['solana-core']}`);

    // Load deployer keypair
    console.log(`\n🔑 Loading deployer keypair from: ${DEPLOYER_KEYPAIR_PATH}`);
    if (!fs.existsSync(DEPLOYER_KEYPAIR_PATH)) {
      throw new Error(`Keypair file not found at ${DEPLOYER_KEYPAIR_PATH}`);
    }

    const deployerKeypair = Keypair.fromSecretKey(
      Buffer.from(JSON.parse(fs.readFileSync(DEPLOYER_KEYPAIR_PATH, 'utf-8')))
    );
    console.log(`✅ Loaded deployer: ${deployerKeypair.publicKey.toString()}`);

    // Get deployer balance
    const balance = await connection.getBalance(deployerKeypair.publicKey);
    console.log(`💸 Deployer balance: ${(balance / 1e9).toFixed(4)} SOL`);

    if (balance < 5_000_000) {
      console.warn(
        `\n⚠️  Warning: Low balance (${(balance / 1e9).toFixed(4)} SOL). You may need more SOL.`
      );
    }

    // Verify mint exists
    console.log(`\n🔍 Verifying BEZY mint: ${BEZY_MINT}`);
    const mintPublicKey = new PublicKey(BEZY_MINT);
    try {
      const mintInfo = await connection.getParsedAccountInfo(mintPublicKey);
      if (!mintInfo.value) {
        throw new Error('Mint account not found');
      }
      console.log(`✅ Mint verified`);
      console.log(`   Supply: ${(mintInfo.value.data as any).parsed.info.supply / Math.pow(10, DECIMALS)} BEZY`);
    } catch (error) {
      console.error(`❌ Failed to verify mint: ${error}`);
      process.exit(1);
    }

    // Verify destination account exists
    console.log(`\n🔍 Verifying destination account: ${DESTINATION_ACCOUNT}`);
    const destinationPublicKey = new PublicKey(DESTINATION_ACCOUNT);
    try {
      const accountInfo = await connection.getParsedAccountInfo(destinationPublicKey);
      if (!accountInfo.value) {
        throw new Error('Destination account not found');
      }
      console.log(`✅ Destination account verified`);
      const tokenData = (accountInfo.value.data as any).parsed.info;
      if (tokenData.mint !== BEZY_MINT) {
        throw new Error(`Destination account is for wrong mint. Expected ${BEZY_MINT}, got ${tokenData.mint}`);
      }
      console.log(`   Current balance: ${tokenData.tokenAmount.uiAmount} BEZY`);
    } catch (error) {
      console.error(`❌ Failed to verify destination account: ${error}`);
      process.exit(1);
    }

    // Mint tokens
    console.log(`\n💎 Minting ${AMOUNT_TO_MINT.toLocaleString()} BEZY tokens...`);

    const tx = await mintToChecked(
      connection,
      deployerKeypair,
      mintPublicKey,
      destinationPublicKey,
      deployerKeypair,
      AMOUNT_TO_MINT * Math.pow(10, DECIMALS),
      DECIMALS
    );

    console.log(`✅ Mint transaction signed: ${tx}`);

    // Verify the mint
    console.log(`\n🔍 Verifying mint...`);
    await new Promise(resolve => setTimeout(resolve, 2000)); // Wait for finalization

    const finalBalance = await connection.getTokenAccountBalance(destinationPublicKey);
    console.log(`✅ Final balance: ${finalBalance.value.uiAmount} BEZY`);

    console.log('\n🎉 Deployment successful!');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`Transaction Signature: ${tx}`);
    console.log(`Explorer: https://explorer.solana.com/tx/${tx}?cluster=${NETWORK}`);
    console.log('═══════════════════════════════════════════════════════\n');

  } catch (error) {
    console.error('\n❌ Deployment failed:');
    console.error(error);
    process.exit(1);
  }
}

// Run deployment
deployBEZY();
