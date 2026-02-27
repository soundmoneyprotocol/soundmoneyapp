#!/usr/bin/env node

/**
 * Register BEZY Token Metadata on Metaplex
 * Uses UMI Framework to create metadata for existing token
 */

import {
  mplTokenMetadata,
  createV1,
} from '@metaplex-foundation/mpl-token-metadata';
import {
  keypairIdentity,
  publicKey,
} from '@metaplex-foundation/umi';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Configuration
const BEZY_MINT = process.env.BEZY_SOLANA_MINT || '846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV';
const RPC_ENDPOINT = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const NETWORK = process.env.SOLANA_CLUSTER || 'devnet';
const DEPLOYER_KEYPAIR_PATH = process.env.DEPLOYER_KEYPAIR_PATH ||
  path.resolve(__dirname, '../../keys/deployer.json');

// Metadata details
const TOKEN_NAME = 'BEZY';
const TOKEN_SYMBOL = 'BZY';
const TOKEN_URI = 'https://raw.githubusercontent.com/soundmoneyprotocol/soundmoneyapp/main/backend/metadata/bezy-metadata.json';

async function registerMetadata() {
  try {
    console.log('\n🎨 BEZY Token Metadata Registration (UMI Framework)');
    console.log('═══════════════════════════════════════════════════════\n');

    // Initialize UMI with RPC endpoint
    console.log('🔌 Initializing UMI framework...');
    const umi = createUmi(RPC_ENDPOINT).use(mplTokenMetadata());
    console.log(`✅ Connected to ${NETWORK} cluster\n`);

    // Load deployer keypair
    console.log('📖 Loading deployer keypair...');
    if (!fs.existsSync(DEPLOYER_KEYPAIR_PATH)) {
      throw new Error(`Keypair file not found at ${DEPLOYER_KEYPAIR_PATH}`);
    }

    const secretKey = JSON.parse(fs.readFileSync(DEPLOYER_KEYPAIR_PATH, 'utf-8'));
    const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(secretKey));
    umi.use(keypairIdentity(keypair));
    console.log(`✅ Deployer: ${keypair.publicKey}\n`);

    // Convert mint address to PublicKey
    const mintAddress = publicKey(BEZY_MINT);
    console.log(`📍 BEZY Mint: ${BEZY_MINT}\n`);

    // Prepare metadata
    console.log('📝 Metadata Details:');
    console.log(`   Name: ${TOKEN_NAME}`);
    console.log(`   Symbol: ${TOKEN_SYMBOL}`);
    console.log(`   URI: ${TOKEN_URI}\n`);

    // Create metadata for the token
    console.log('📤 Creating metadata on-chain...\n');
    const tx = await createV1(umi, {
      mint: mintAddress,
      authority: keypair,
      name: TOKEN_NAME,
      symbol: TOKEN_SYMBOL,
      uri: TOKEN_URI,
      sellerFeeBasisPoints: 0,
      creators: null,
      isMutable: true, // Allow future updates
    }).sendAndConfirm(umi);

    const signature = tx.signature;
    console.log('✅ Metadata successfully created!');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`📝 Token Name:              ${TOKEN_NAME}`);
    console.log(`🏷️  Token Symbol:            ${TOKEN_SYMBOL}`);
    console.log(`🔗 Metadata URI:            ${TOKEN_URI}`);
    console.log(`📊 Transaction Signature:   ${signature}`);
    console.log('═══════════════════════════════════════════════════════');
    console.log(`\n🔍 View on Explorer (wait 30 seconds for indexing):`);
    console.log(`   Mint: https://explorer.solana.com/address/${BEZY_MINT}?cluster=${NETWORK}`);
    console.log(`   TX: https://explorer.solana.com/tx/${signature}?cluster=${NETWORK}\n`);

    console.log('✨ BEZY token metadata registered successfully!');
    console.log('💡 Token will now display as "BEZY ($BZY)" in wallets and explorers\n');

  } catch (error) {
    console.error('\n❌ Failed to register metadata:');
    console.error(error);
    process.exit(1);
  }
}

// Run metadata registration
registerMetadata();
