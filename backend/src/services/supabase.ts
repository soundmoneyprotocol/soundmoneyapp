// Load environment variables first
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Try multiple possible paths for .env
const possiblePaths = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), 'backend/.env'),
];

let envPath: string | null = null;
for (const p of possiblePaths) {
  if (fs.existsSync(p)) {
    envPath = p;
    console.log(`✅ Found .env at: ${envPath}`);
    break;
  }
}

if (!envPath) {
  console.error('❌ Could not find .env file at any of these locations:');
  possiblePaths.forEach(p => console.error(`   - ${p}`));
  throw new Error('Missing .env file');
}

dotenv.config({ path: envPath });

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

// Debug logging
console.log('🔍 Supabase Service Debug:');
console.log('SUPABASE_URL:', supabaseUrl ? '✅ Set' : '❌ Missing');
console.log('SUPABASE_SERVICE_KEY:', supabaseServiceKey ? '✅ Set' : '❌ Missing');

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Supabase environment variables missing!');
  console.error('SUPABASE_URL:', supabaseUrl);
  console.error('SUPABASE_SERVICE_KEY length:', supabaseServiceKey?.length || 0);
  throw new Error('Missing Supabase configuration. Please check SUPABASE_URL and SUPABASE_SERVICE_KEY environment variables.');
}

// Create Supabase client with service role key for backend operations
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Types for database tables
export interface User {
  id: string;
  wallet_address?: string;
  email?: string;
  username?: string;
  full_name?: string;
  avatar_url?: string;
  bio?: string;
  website?: string;
  social_links?: Record<string, any>;
  preferences?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  stripe_payment_intent_id?: string;
  stripe_charge_id?: string;
  superfluid_stream_id?: string;
  blockchain_tx_hash?: string;
  amount_usd: number;
  bezy_tokens: number;
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
}

export interface StreamingSession {
  id: string;
  user_id: string;
  track_id: string;
  artist_id: string;
  started_at: string;
  ended_at?: string;
  duration_seconds: number;
  bezy_earned: number;
  created_at: string;
}

export default supabase;
