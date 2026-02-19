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
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  transaction_type: 'purchase' | 'stream' | 'reward' | 'withdrawal';
  payment_method?: Record<string, any>;
  metadata?: Record<string, any>;
  error_message?: string;
  processed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface BezyBalance {
  id: string;
  user_id: string;
  balance: number;
  locked_balance: number;
  total_earned: number;
  total_spent: number;
  last_updated: string;
}

export interface StreamingSession {
  id: string;
  user_id: string;
  artist_id?: string;
  track_id?: string;
  track_name?: string;
  artist_name?: string;
  stream_rate_per_second: number;
  total_streamed: number;
  session_duration: number;
  superfluid_stream_id?: string;
  status: string;
  started_at: string;
  ended_at?: string;
  created_at: string;
}

export interface PaymentMethod {
  id: string;
  user_id: string;
  stripe_payment_method_id: string;
  type: string;
  last_four?: string;
  brand?: string;
  exp_month?: number;
  exp_year?: number;
  is_default: boolean;
  created_at: string;
}

export interface BurnTransaction {
  id: string;
  user_id: string;
  saga_wallet_address: string;
  saga_tx_hash: string;
  burn_amount: number;
  status: 'pending' | 'confirmed' | 'failed';
  block_number?: number;
  gas_used?: string;
  gas_price?: string;
  error_message?: string;
  verified_at?: string;
  created_at: string;
  updated_at: string;
}

export interface AirdropTransaction {
  id: string;
  user_id: string;
  burn_transaction_id: string;
  solana_wallet_address: string;
  solana_tx_signature?: string;
  airdrop_amount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  mint_address?: string;
  token_account_address?: string;
  fees_paid?: number;
  error_message?: string;
  executed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface BurnAirdropSession {
  id: string;
  user_id: string;
  burn_transaction_id?: string;
  airdrop_transaction_id?: string;
  saga_wallet_address: string;
  solana_wallet_address: string;
  status: 'initiated' | 'burn_pending' | 'burn_confirmed' | 'airdrop_pending' | 'completed' | 'failed';
  burn_amount: number;
  airdrop_amount: number;
  session_data?: Record<string, any>;
  error_message?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

// Database service functions
export const db = {
  // User operations
  async getUser(userId: string) {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  },

  async createUser(userData: Partial<User>) {
    const { data, error } = await supabase
      .from('users')
      .insert([userData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateUser(userId: string, updates: Partial<User>) {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Transaction operations
  async createTransaction(transactionData: Omit<Transaction, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('transactions')
      .insert([transactionData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateTransaction(transactionId: string, updates: Partial<Transaction>) {
    const { data, error } = await supabase
      .from('transactions')
      .update(updates)
      .eq('id', transactionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getTransaction(transactionId: string) {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .single();

    if (error) throw error;
    return data;
  },

  async getTransactionByStripeId(stripePaymentIntentId: string) {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('stripe_payment_intent_id', stripePaymentIntentId)
      .single();

    if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows returned
    return data;
  },

  async getUserTransactions(userId: string, limit = 50, offset = 0) {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return data;
  },

  // Balance operations
  async getBezyBalance(userId: string) {
    const { data, error } = await supabase
      .from('bezy_balances')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error) throw error;
    return data;
  },

  async updateBezyBalance(userId: string, updates: Partial<BezyBalance>) {
    const { data, error } = await supabase
      .from('bezy_balances')
      .update(updates)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async createBezyBalance(userId: string) {
    const { data, error } = await supabase
      .from('bezy_balances')
      .insert([{
        user_id: userId,
        balance: 0,
        locked_balance: 0,
        total_earned: 0,
        total_spent: 0,
      }])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Streaming session operations
  async createStreamingSession(sessionData: Omit<StreamingSession, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('streaming_sessions')
      .insert([sessionData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateStreamingSession(sessionId: string, updates: Partial<StreamingSession>) {
    const { data, error } = await supabase
      .from('streaming_sessions')
      .update(updates)
      .eq('id', sessionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getUserStreamingSessions(userId: string, limit = 20) {
    const { data, error } = await supabase
      .from('streaming_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  // Payment method operations
  async createPaymentMethod(paymentMethodData: Omit<PaymentMethod, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('payment_methods')
      .insert([paymentMethodData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getUserPaymentMethods(userId: string) {
    const { data, error } = await supabase
      .from('payment_methods')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async deletePaymentMethod(paymentMethodId: string, userId: string) {
    const { error } = await supabase
      .from('payment_methods')
      .delete()
      .eq('id', paymentMethodId)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  },

  // Analytics
  async getUserStats(userId: string) {
    const { data, error } = await supabase
      .from('user_stats')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  },

  async getTransactionSummary(days = 30) {
    const { data, error } = await supabase
      .from('transaction_summary')
      .select('*')
      .gte('date', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
      .order('date', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Burn/Airdrop operations
  async createBurnAirdropSession(sessionData: Omit<BurnAirdropSession, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('burn_airdrop_sessions')
      .insert([sessionData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateBurnAirdropSession(sessionId: string, updates: Partial<BurnAirdropSession>) {
    const { data, error } = await supabase
      .from('burn_airdrop_sessions')
      .update(updates)
      .eq('id', sessionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getBurnAirdropSession(sessionId: string) {
    const { data, error } = await supabase
      .from('burn_airdrop_sessions')
      .select('*')
      .eq('id', sessionId)
      .single();

    if (error) throw error;
    return data;
  },

  async getUserBurnAirdropSessions(userId: string, limit = 10) {
    const { data, error } = await supabase
      .from('burn_airdrop_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  async createBurnTransaction(burnData: Omit<BurnTransaction, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('burn_transactions')
      .insert([burnData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateBurnTransaction(transactionId: string, updates: Partial<BurnTransaction>) {
    const { data, error } = await supabase
      .from('burn_transactions')
      .update(updates)
      .eq('id', transactionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getBurnTransaction(transactionId: string) {
    const { data, error } = await supabase
      .from('burn_transactions')
      .select('*')
      .eq('id', transactionId)
      .single();

    if (error) throw error;
    return data;
  },

  async getBurnTransactionByHash(txHash: string) {
    const { data, error } = await supabase
      .from('burn_transactions')
      .select('*')
      .eq('saga_tx_hash', txHash)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async createAirdropTransaction(airdropData: Omit<AirdropTransaction, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('airdrop_transactions')
      .insert([airdropData])
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateAirdropTransaction(transactionId: string, updates: Partial<AirdropTransaction>) {
    const { data, error } = await supabase
      .from('airdrop_transactions')
      .update(updates)
      .eq('id', transactionId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getAirdropTransaction(transactionId: string) {
    const { data, error } = await supabase
      .from('airdrop_transactions')
      .select('*')
      .eq('id', transactionId)
      .single();

    if (error) throw error;
    return data;
  },

  async getAirdropTransactionBySignature(signature: string) {
    const { data, error } = await supabase
      .from('airdrop_transactions')
      .select('*')
      .eq('solana_tx_signature', signature)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async getUserBurnTransactions(userId: string, limit = 20) {
    const { data, error } = await supabase
      .from('burn_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  async getUserAirdropTransactions(userId: string, limit = 20) {
    const { data, error } = await supabase
      .from('airdrop_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data;
  },

  // Cross-chain verification
  async getBurnAirdropPair(burnTxHash: string) {
    const { data, error } = await supabase
      .from('burn_airdrop_sessions')
      .select(`
        *,
        burn_transactions!inner (*),
        airdrop_transactions (*)
      `)
      .eq('burn_transactions.saga_tx_hash', burnTxHash)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },
};