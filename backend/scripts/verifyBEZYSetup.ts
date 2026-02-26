#!/usr/bin/env node

import {
  Connection,
  PublicKey,
  Keypair,
} from '@solana/web3.js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Configuration
const BEZY_MINT = process.env.BEZY_SOLANA_MINT || 'CrrPqpMEPyfgLEkJiuTzzz6eupXtf3asChUxZsbb6zap';
const DESTINATION_ACCOUNT = process.env.BEZY_TOKEN_ACCOUNT || '7MCdhg6sdrP82rTLyRbUM7x31hVXNwehaz4jpLY4D6Mh';
const RPC_ENDPOINT = process.env.SOLANA_RPC_URL || 'http://fra.rpc.orbitflare.com';
const NETWORK = process.env.SOLANA_CLUSTER || 'devnet';
const DEPLOYER_KEYPAIR_PATH = process.env.DEPLOYER_KEYPAIR_PATH ||
  path.resolve(__dirname, '../../keys/deployer.json');

interface CheckResult {
  name: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
}

const results: CheckResult[] = [];

function addResult(name: string, status: 'pass' | 'fail' | 'warning', message: string) {
  results.push({ name, status, message });
}

async function verifySetup() {
  console.log('\n🔍 BEZY Deployment Setup Verification');
  console.log('═══════════════════════════════════════════════════════\n');

  // 1. Check environment variables
  console.log('📝 Checking Environment Variables...');
  if (!BEZY_MINT) {
    addResult('BEZY_SOLANA_MINT', 'fail', 'Not configured in .env');
  } else {
    addResult('BEZY_SOLANA_MINT', 'pass', BEZY_MINT);
  }

  if (!DESTINATION_ACCOUNT) {
    addResult('BEZY_TOKEN_ACCOUNT', 'fail', 'Not configured in .env');
  } else {
    addResult('BEZY_TOKEN_ACCOUNT', 'pass', DESTINATION_ACCOUNT);
  }

  if (!RPC_ENDPOINT) {
    addResult('SOLANA_RPC_URL', 'fail', 'Not configured in .env');
  } else {
    addResult('SOLANA_RPC_URL', 'pass', RPC_ENDPOINT);
  }

  // 2. Check keypair file
  console.log('\n🔑 Checking Deployer Keypair...');
  if (!fs.existsSync(DEPLOYER_KEYPAIR_PATH)) {
    addResult('Keypair File', 'fail', `Not found at ${DEPLOYER_KEYPAIR_PATH}`);
  } else {
    try {
      const keypair = Keypair.fromSecretKey(
        Buffer.from(JSON.parse(fs.readFileSync(DEPLOYER_KEYPAIR_PATH, 'utf-8')))
      );
      addResult('Keypair File', 'pass', `Loaded: ${keypair.publicKey.toString()}`);
    } catch (error) {
      addResult('Keypair File', 'fail', `Invalid keypair: ${(error as Error).message}`);
    }
  }

  // 3. Check RPC connectivity
  console.log('\n🌐 Checking RPC Connectivity...');
  try {
    const connection = new Connection(RPC_ENDPOINT, 'confirmed');
    const version = await connection.getVersion();
    addResult('RPC Connection', 'pass', `Connected to Solana ${version['solana-core']}`);

    // 4. Check Solana accounts
    console.log('\n📊 Checking Solana Accounts...');

    // Verify BEZY mint
    try {
      const mintPublicKey = new PublicKey(BEZY_MINT);
      const mintInfo = await connection.getParsedAccountInfo(mintPublicKey);
      if (mintInfo.value) {
        const supply = (mintInfo.value.data as any).parsed.info.supply;
        const decimals = (mintInfo.value.data as any).parsed.info.decimals;
        addResult(
          'BEZY Mint',
          'pass',
          `Found. Supply: ${(supply / Math.pow(10, decimals)).toLocaleString()} BEZY`
        );
      } else {
        addResult('BEZY Mint', 'fail', 'Account does not exist');
      }
    } catch (error) {
      addResult('BEZY Mint', 'fail', `Error: ${(error as Error).message}`);
    }

    // Verify destination account
    try {
      const destinationPublicKey = new PublicKey(DESTINATION_ACCOUNT);
      const accountInfo = await connection.getParsedAccountInfo(destinationPublicKey);
      if (accountInfo.value) {
        const tokenData = (accountInfo.value.data as any).parsed.info;
        const balance = tokenData.tokenAmount.uiAmount || 0;
        addResult(
          'Destination Account',
          'pass',
          `Found. Balance: ${balance.toLocaleString()} BEZY`
        );
      } else {
        addResult('Destination Account', 'fail', 'Account does not exist');
      }
    } catch (error) {
      addResult('Destination Account', 'fail', `Error: ${(error as Error).message}`);
    }

    // Check deployer balance if keypair exists
    if (fs.existsSync(DEPLOYER_KEYPAIR_PATH)) {
      try {
        const keypair = Keypair.fromSecretKey(
          Buffer.from(JSON.parse(fs.readFileSync(DEPLOYER_KEYPAIR_PATH, 'utf-8')))
        );
        const balance = await connection.getBalance(keypair.publicKey);
        const solBalance = balance / 1e9;
        if (solBalance >= 0.05) {
          addResult('Deployer SOL Balance', 'pass', `${solBalance.toFixed(4)} SOL`);
        } else {
          addResult('Deployer SOL Balance', 'warning', `${solBalance.toFixed(4)} SOL (low balance)`);
        }
      } catch (error) {
        addResult('Deployer SOL Balance', 'fail', `Error: ${(error as Error).message}`);
      }
    }

  } catch (error) {
    addResult('RPC Connection', 'fail', (error as Error).message);
  }

  // Print results
  console.log('\n📋 Verification Results');
  console.log('═══════════════════════════════════════════════════════\n');

  const passes = results.filter(r => r.status === 'pass').length;
  const warnings = results.filter(r => r.status === 'warning').length;
  const failures = results.filter(r => r.status === 'fail').length;

  results.forEach(result => {
    const icon = result.status === 'pass' ? '✅' : result.status === 'warning' ? '⚠️ ' : '❌';
    console.log(`${icon} ${result.name}`);
    console.log(`   ${result.message}\n`);
  });

  // Summary
  console.log('═══════════════════════════════════════════════════════');
  console.log(`✅ Passed: ${passes} | ⚠️  Warnings: ${warnings} | ❌ Failed: ${failures}`);
  console.log('═══════════════════════════════════════════════════════\n');

  if (failures > 0) {
    console.log('🔧 Next Steps:');
    console.log('1. Ensure DEPLOYER_KEYPAIR_PATH points to valid keypair file');
    console.log('2. Verify BEZY_SOLANA_MINT and BEZY_TOKEN_ACCOUNT are correct');
    console.log('3. Check RPC endpoint is accessible');
    console.log('4. Request SOL airdrop if balance is low:\n');
    console.log('   solana airdrop 2 <PUBLIC_KEY> --url https://api.devnet.solana.com\n');
    process.exit(1);
  }

  if (warnings > 0) {
    console.log('⚠️  Warnings detected. Review before deployment.\n');
  } else {
    console.log('✅ Setup verified! Ready for deployment.\n');
    console.log('Run: npm run deploy-bezy\n');
  }
}

verifySetup().catch(error => {
  console.error('❌ Verification failed:', error);
  process.exit(1);
});
