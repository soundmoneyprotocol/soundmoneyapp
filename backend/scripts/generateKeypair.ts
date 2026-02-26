#!/usr/bin/env node

import { Keypair } from '@solana/web3.js';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Utility script to generate and manage Solana keypairs
 *
 * Usage:
 * 1. Generate new keypair:
 *    npx ts-node scripts/generateKeypair.ts
 *
 * 2. Generate from existing keypair bytes:
 *    npx ts-node scripts/generateKeypair.ts --from-secret <secret_key_base58>
 */

async function generateKeypair() {
  const args = process.argv.slice(2);
  const keysDir = path.resolve(__dirname, '../../keys');

  // Create keys directory if it doesn't exist
  if (!fs.existsSync(keysDir)) {
    fs.mkdirSync(keysDir, { recursive: true });
    console.log(`✅ Created keys directory: ${keysDir}`);
  }

  let keypair: Keypair;
  let filename = 'deployer.json';

  if (args[0] === '--from-secret' && args[1]) {
    // Import from secret key (if provided)
    console.log('📝 Note: To import from secret, provide the full keypair JSON or secret bytes');
    console.log('For now, generating a new keypair instead...\n');
    keypair = Keypair.generate();
    filename = `deployer-${Date.now()}.json`;
  } else {
    // Generate new keypair
    keypair = Keypair.generate();
  }

  const keypairPath = path.join(keysDir, filename);
  const secretKey = Array.from(keypair.secretKey);

  // Save keypair to file
  fs.writeFileSync(keypairPath, JSON.stringify(secretKey), { mode: 0o600 });

  console.log('🔑 Keypair Generated Successfully');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`📍 File:       ${keypairPath}`);
  console.log(`🔐 Public Key: ${keypair.publicKey.toString()}`);
  console.log(`🔒 Secret Key: ${Buffer.from(keypair.secretKey).toString('base64')}`);
  console.log('═══════════════════════════════════════════════════════');
  console.log('\n⚠️  SECURITY WARNING:');
  console.log('- Keep this keypair file PRIVATE and SECURE');
  console.log('- Never commit it to version control');
  console.log('- Never share the secret key');
  console.log(`- File permissions: 600 (${keypairPath})`);
  console.log('\n✅ Set DEPLOYER_KEYPAIR_PATH in .env to:');
  console.log(`   DEPLOYER_KEYPAIR_PATH=${keypairPath}`);
  console.log('\nOr use the default path and copy to:');
  console.log(`   ./keys/deployer.json`);
}

generateKeypair().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
