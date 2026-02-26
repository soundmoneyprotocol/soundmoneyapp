#!/usr/bin/env node

/**
 * Add Metadata to BEZY Token
 * Uses Metaplex Metadata Program to register token symbol, name, and image
 */

import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
  SystemProgram,
} from '@solana/web3.js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Configuration
const BEZY_MINT = process.env.BEZY_SOLANA_MINT || '846HrwHruEsGqQ23Uf8REPvhX9en2vByGadkJameQksV';
const DECIMALS = 6;
const RPC_ENDPOINT = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const NETWORK = process.env.SOLANA_CLUSTER || 'devnet';
const DEPLOYER_KEYPAIR_PATH = process.env.DEPLOYER_KEYPAIR_PATH ||
  path.resolve(__dirname, '../../keys/deployer.json');

// Metaplex Token Metadata Program ID
const TOKEN_METADATA_PROGRAM_ID = new PublicKey('metaqbxxUerdq8pPCLPEL0SmVK1QrG5gamVvstZLvq');

// Metadata details
const TOKEN_NAME = 'BEZY';
const TOKEN_SYMBOL = 'BZY';
const TOKEN_URI = 'https://raw.githubusercontent.com/soundmoneyprotocol/soundmoneyapp/main/backend/metadata/bezy-metadata.json';

async function addMetadata() {
  try {
    console.log('\n🎨 Adding BEZY Token Metadata');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`📊 Network:                ${NETWORK}`);
    console.log(`🌐 RPC Endpoint:           ${RPC_ENDPOINT}`);
    console.log(`💎 BEZY Mint:              ${BEZY_MINT}`);
    console.log(`📝 Token Name:             ${TOKEN_NAME}`);
    console.log(`🏷️  Token Symbol:           ${TOKEN_SYMBOL}`);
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
    console.log(`✅ Deployer: ${deployerKeypair.publicKey.toString()}\n`);

    // Check balance
    const balance = await connection.getBalance(deployerKeypair.publicKey);
    const solBalance = balance / 1e9;
    console.log(`💸 Deployer balance: ${solBalance.toFixed(4)} SOL\n`);

    // Get metadata PDA
    const mint = new PublicKey(BEZY_MINT);
    const [metadataAccount] = PublicKey.findProgramAddressSync(
      [
        Buffer.from('metadata'),
        TOKEN_METADATA_PROGRAM_ID.toBuffer(),
        mint.toBuffer(),
      ],
      TOKEN_METADATA_PROGRAM_ID
    );

    console.log(`📍 Metadata Account: ${metadataAccount.toString()}\n`);

    // Check if metadata already exists
    const metadataExists = await connection.getAccountInfo(metadataAccount);
    if (metadataExists) {
      console.log('⚠️  Metadata already exists for this token.');
      console.log('✨ Token metadata is already configured!\n');
      process.exit(0);
    }

    // Create metadata instruction using raw data
    console.log('📌 Creating metadata instruction...');

    // Build metadata data buffer
    const nameBuffer = Buffer.from(TOKEN_NAME);
    const symbolBuffer = Buffer.from(TOKEN_SYMBOL);
    const uriBuffer = Buffer.from(TOKEN_URI);

    const nameLen = Buffer.alloc(4);
    nameLen.writeUInt32LE(nameBuffer.length, 0);

    const symbolLen = Buffer.alloc(4);
    symbolLen.writeUInt32LE(symbolBuffer.length, 0);

    const uriLen = Buffer.alloc(4);
    uriLen.writeUInt32LE(uriBuffer.length, 0);

    const sellerFeeBasisPoints = Buffer.alloc(2);
    sellerFeeBasisPoints.writeUInt16LE(0, 0); // 0% fee

    const creatorsByte = Buffer.from([0]); // None

    const data = Buffer.concat([
      Buffer.from([33, 4, 0, 0, 0]), // version and type
      nameLen,
      nameBuffer,
      symbolLen,
      symbolBuffer,
      uriLen,
      uriBuffer,
      sellerFeeBasisPoints,
      creatorsByte,
    ]);

    const instruction = new TransactionInstruction({
      programId: TOKEN_METADATA_PROGRAM_ID,
      keys: [
        { pubkey: metadataAccount, isSigner: false, isWritable: true },
        { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: deployerKeypair.publicKey, isSigner: true, isWritable: true },
        { pubkey: deployerKeypair.publicKey, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ],
      data,
    });

    // Create and send transaction
    console.log('📤 Sending metadata transaction...\n');
    const transaction = new Transaction().add(instruction);

    const txSignature = await sendAndConfirmTransaction(
      connection,
      transaction,
      [deployerKeypair],
      { commitment: 'confirmed' }
    );

    console.log('✅ Metadata successfully added!');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`📝 Token Name:             ${TOKEN_NAME}`);
    console.log(`🏷️  Token Symbol:           ${TOKEN_SYMBOL}`);
    console.log(`🔗 Metadata URI:           ${TOKEN_URI}`);
    console.log(`📍 Metadata Account:       ${metadataAccount.toString()}`);
    console.log(`📊 Transaction:            ${txSignature}`);
    console.log('═══════════════════════════════════════════════════════');
    console.log(`\n🔍 View on Explorer (wait 30 seconds for indexing):`);
    console.log(`   Mint: https://explorer.solana.com/address/${BEZY_MINT}?cluster=${NETWORK}`);
    console.log(`   TX: https://explorer.solana.com/tx/${txSignature}?cluster=${NETWORK}\n`);

    console.log('✨ BEZY token metadata registered successfully!\n');

  } catch (error) {
    console.error('\n❌ Failed to add metadata:');
    console.error(error);
    process.exit(1);
  }
}

// Run metadata addition
addMetadata();
