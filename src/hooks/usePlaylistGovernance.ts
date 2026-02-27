/**
 * Hook for Playlist Governance Interactions
 * Manages proposals, voting, and governance operations
 */

import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { isDemoMode, generateMockProposals, simulateProposalCreation, simulateVote } from '../utils/mockGovernanceData';

// ============================================
// Types
// ============================================

export interface PlaylistProposal {
  id: string;
  playlistName: string;
  proposer: string;
  state: 'Draft' | 'Voting' | 'Approved' | 'Rejected' | 'Executed';
  createdAt: number;
  votingDeadline: number;
  approveVotes: number;
  rejectVotes: number;
  totalVotes: number;
}

export interface OnChainProposal {
  address: string;
  name: string;
  description: string;
  governance: string;
  proposer: string;
  state: string;
  startTime: number;
  votingDeadline: number;
  voting: {
    yes: number;
    no: number;
    abstain: number;
    totalWeight: number;
  };
}

export interface VotingPower {
  baseVotes: number;
  tokenMultiplier: number;
  totalVotingPower: number;
  heldTokens: Array<{
    tokenId: string;
    amount: number;
    weight: number;
  }>;
}

export interface GovernanceStats {
  totalVotes: number;
  activeVoters: number;
  averageVoteWeight: number;
  votingParticipation: number;
  governanceHealthScore: number;
}

// ============================================
// Hook Implementation
// ============================================

export function usePlaylistGovernance() {
  const { user } = useAuth();
  const [proposals, setProposals] = useState<PlaylistProposal[]>([]);
  const [onChainProposals, setOnChainProposals] = useState<OnChainProposal[]>([]);
  const [votingPower, setVotingPower] = useState<VotingPower | null>(null);
  const [stats, setStats] = useState<GovernanceStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoMode] = useState(isDemoMode());

  const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3001';

  // Debug logging
  useEffect(() => {
    const mode = demoMode ? '🎬 DEMO MODE' : 'Production';
    console.log(`🏛️ Governance Hook Initialized [${mode}]:`, {
      API_BASE_URL,
      hasUser: !!user,
      userId: user?.id,
      hasToken: !!user?.token,
      tokenLength: user?.token?.length || 0,
      demoMode,
    });
  }, [API_BASE_URL, user, demoMode]);

  // Load mock proposals on first load in demo mode
  useEffect(() => {
    if (demoMode) {
      console.log('🎬 Loading mock proposals for demo');
      setProposals(generateMockProposals());
    }
  }, [demoMode]);

  // ============================================
  // Governance Proposals
  // ============================================

  const createProposal = useCallback(
    async (config: {
      playlistName: string;
      description?: string;
      tokenRequirements?: string[];
      votingPeriodHours?: number;
      payolaEnabled?: boolean;
      minVoteThreshold?: number;
      curatorOverride?: boolean;
      autoRanking?: boolean;
    }) => {
      try {
        setLoading(true);
        setError(null);

        // Demo mode: simulate proposal creation
        if (demoMode) {
          console.log('🎬 Demo Mode: Creating mock proposal:', config);
          const mockProposal = await simulateProposalCreation({
            playlistName: config.playlistName,
            description: config.description,
            votingPeriodHours: config.votingPeriodHours,
          });
          // Add to proposals list
          setProposals(prev => [...prev, mockProposal]);
          console.log('✅ Mock proposal created successfully');
          return mockProposal;
        }

        // Production mode: real API call
        const url = `${API_BASE_URL}/api/playlists/governance/create-proposal`;
        console.log('📤 Creating proposal:', { url, config, token: user?.token?.substring(0, 20) + '...' });

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify(config),
        });

        console.log('📥 Response:', { status: response.status, ok: response.ok });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error('❌ Create proposal error:', errorData);
          throw new Error(errorData.error || `HTTP ${response.status}: Failed to create proposal`);
        }

        const data = await response.json();
        console.log('✅ Proposal created:', data);
        return data.data.proposal;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        console.error('❌ Create proposal exception:', message);
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.token, API_BASE_URL, user?.id, demoMode]
  );

  const fetchProposals = useCallback(
    async (filters?: {
      state?: string;
      limit?: number;
    }) => {
      try {
        setLoading(true);
        setError(null);

        // Demo mode: return mock proposals
        if (demoMode) {
          console.log('🎬 Demo Mode: Fetching mock proposals');
          const mockProposals = generateMockProposals();
          if (filters?.state && filters.state !== 'All') {
            const filtered = mockProposals.filter(p => p.state === filters.state);
            setProposals(filtered);
            return filtered;
          }
          setProposals(mockProposals);
          return mockProposals;
        }

        // Production mode: real API call
        const query = new URLSearchParams();
        if (filters?.state) query.append('state', filters.state);
        if (filters?.limit) query.append('limit', filters.limit.toString());

        const url = `${API_BASE_URL}/api/playlists/governance/proposals?${query}`;
        console.log('📤 Fetching proposals:', {
          url,
          token: user?.token ? user.token.substring(0, 20) + '...' : 'NO TOKEN',
          userId: user?.id,
        });

        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user?.token}`,
          },
        });

        console.log('📥 Fetch response:', { status: response.status, ok: response.ok });

        if (!response.ok) {
          // Handle 408 as expected "no proposals yet" state, not an error
          if (response.status === 408) {
            console.log('ℹ️ No proposals yet (expected until user creates one)');
            setProposals([]);
            return [];
          }

          const errorText = await response.text();
          console.error('❌ HTTP Error:', { status: response.status, body: errorText.substring(0, 200) });
          let errorData;
          try {
            errorData = JSON.parse(errorText);
          } catch {
            errorData = { error: errorText };
          }
          throw new Error(errorData.error?.message || errorData.error || `HTTP ${response.status}: Failed to fetch proposals`);
        }

        const data = await response.json();
        console.log('✅ Proposals fetched:', { count: data.data?.proposals?.length || 0 });
        setProposals(data.data.proposals);
        return data.data.proposals;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        console.error('❌ Fetch proposals exception:', message);
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.token, API_BASE_URL, user?.id, demoMode]
  );

  const getProposalDetail = useCallback(
    async (proposalId: string) => {
      try {
        setLoading(true);
        setError(null);

        // Demo mode: find mock proposal
        if (demoMode) {
          console.log('🎬 Demo Mode: Getting mock proposal details');
          const mockProposals = generateMockProposals();
          const found = mockProposals.find(p => p.id === proposalId);
          if (found) return found;
          throw new Error('Proposal not found');
        }

        // Production mode: real API call
        const url = `${API_BASE_URL}/api/playlists/governance/${proposalId}`;
        console.log('📤 Getting proposal detail:', { url });

        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${user?.token}`,
          },
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `HTTP ${response.status}: Failed to fetch proposal`);
        }

        const data = await response.json();
        return data.data.proposal;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.token, API_BASE_URL, demoMode]
  );

  // ============================================
  // Voting
  // ============================================

  const submitVote = useCallback(
    async (proposalId: string, choice: 'approve' | 'reject' | 'abstain') => {
      try {
        setLoading(true);
        setError(null);

        // Demo mode: simulate vote
        if (demoMode) {
          console.log('🎬 Demo Mode: Submitting mock vote');
          await simulateVote(proposalId, choice === 'approve' ? 'approve' : 'reject', 1);
          return { voteId: `vote-${Date.now()}` };
        }

        // Production mode: real API call
        const url = `${API_BASE_URL}/api/playlists/governance/${proposalId}/vote`;
        console.log('📤 Submitting vote:', { url, choice });

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify({ choice }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || `HTTP ${response.status}: Failed to submit vote`);
        }

        const data = await response.json();
        console.log('✅ Vote submitted');
        return data.data.vote;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.token, API_BASE_URL, demoMode]
  );

  const getProposalStats = useCallback(
    async (proposalId: string) => {
      try {
        if (demoMode) {
          const mockProposals = generateMockProposals();
          const proposal = mockProposals.find(p => p.id === proposalId);
          if (proposal) {
            return {
              totalVotes: proposal.totalVotes,
              approveVotes: proposal.approveVotes,
              rejectVotes: proposal.rejectVotes,
              abstainVotes: 0,
              totalWeight: proposal.totalVotes,
            };
          }
        }

        const url = `${API_BASE_URL}/api/playlists/governance/${proposalId}/stats`;
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${user?.token}`,
          },
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to fetch stats');
        }

        const data = await response.json();
        return data.data.stats;
      } catch (err) {
        console.error('Error fetching stats:', err);
        throw err;
      }
    },
    [user?.token, API_BASE_URL, demoMode]
  );

  // ============================================
  // Realms Integration
  // ============================================

  const initializeRealm = useCallback(
    async (playlistId: string, playlistName: string) => {
      try {
        setLoading(true);
        setError(null);

        if (demoMode) {
          console.log('🎬 Demo Mode: Initializing mock realm');
          return {
            realmAddress: `realm-${Date.now()}`,
            name: playlistName,
          };
        }

        const response = await fetch(`${API_BASE_URL}/api/realms/initialize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify({ playlistId, playlistName }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to initialize realm');
        }

        const data = await response.json();
        return data.data.realm;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.token, API_BASE_URL, demoMode]
  );

  const createOnChainProposal = useCallback(
    async (governance: string, proposalName: string, description: string) => {
      try {
        setLoading(true);
        setError(null);

        if (demoMode) {
          console.log('🎬 Demo Mode: Creating mock on-chain proposal');
          return {
            address: `proposal-${Date.now()}`,
            name: proposalName,
          };
        }

        const response = await fetch(`${API_BASE_URL}/api/realms/proposals/create`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify({ governance, proposalName, description, proposer: user?.id }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to create on-chain proposal');
        }

        const data = await response.json();
        return data.data.proposal;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.id, user?.token, API_BASE_URL, demoMode]
  );

  const submitOnChainVote = useCallback(
    async (proposalAddress: string, choice: 'yes' | 'no' | 'abstain') => {
      try {
        setLoading(true);
        setError(null);

        if (demoMode) {
          console.log('🎬 Demo Mode: Submitting mock on-chain vote');
          return { transactionSignature: `tx-${Date.now()}` };
        }

        const response = await fetch(`${API_BASE_URL}/api/realms/vote`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify({ proposalAddress, choice }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to submit on-chain vote');
        }

        const data = await response.json();
        return data.data.vote;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.token, API_BASE_URL, demoMode]
  );

  const executeProposal = useCallback(
    async (proposalAddress: string) => {
      try {
        setLoading(true);
        setError(null);

        if (demoMode) {
          console.log('🎬 Demo Mode: Executing mock proposal');
          return { transactionSignature: `tx-${Date.now()}` };
        }

        const response = await fetch(`${API_BASE_URL}/api/realms/execute`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${user?.token}`,
          },
          body: JSON.stringify({ proposalAddress }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to execute proposal');
        }

        const data = await response.json();
        return data.data.execution;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [user?.token, API_BASE_URL, demoMode]
  );

  // ============================================
  // Voting Power
  // ============================================

  const fetchVotingPower = useCallback(
    async (playlistId: string) => {
      try {
        if (demoMode) {
          const mockPower: VotingPower = {
            baseVotes: 100,
            tokenMultiplier: 2.5,
            totalVotingPower: 250,
            heldTokens: [
              { tokenId: 'governance', amount: 100, weight: 1 },
              { tokenId: 'community', amount: 50, weight: 1.5 },
            ],
          };
          setVotingPower(mockPower);
          return mockPower;
        }

        const response = await fetch(
          `${API_BASE_URL}/api/playlists/governance/${playlistId}/voting-power`,
          {
            headers: {
              Authorization: `Bearer ${user?.token}`,
            },
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to fetch voting power');
        }

        const data = await response.json();
        setVotingPower(data.data.votingPower);
        return data.data.votingPower;
      } catch (err) {
        console.error('Error fetching voting power:', err);
      }
    },
    [user?.token, API_BASE_URL, demoMode]
  );

  const getOnChainVotingPower = useCallback(
    async (wallet: string) => {
      try {
        if (demoMode) {
          return { votingPower: 1000, delegatedPower: 500 };
        }

        const response = await fetch(
          `${API_BASE_URL}/api/realms/voting-power/${wallet}`,
          {
            headers: {
              Authorization: `Bearer ${user?.token}`,
            },
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to fetch voting power');
        }

        const data = await response.json();
        return data.data.votingPower;
      } catch (err) {
        console.error('Error fetching voting power:', err);
        throw err;
      }
    },
    [user?.token, API_BASE_URL, demoMode]
  );

  return {
    // State
    proposals,
    onChainProposals,
    votingPower,
    stats,
    loading,
    error,
    demoMode,

    // Governance proposals
    createProposal,
    fetchProposals,
    getProposalDetail,

    // Voting
    submitVote,
    getProposalStats,

    // Realms integration
    initializeRealm,
    createOnChainProposal,
    submitOnChainVote,
    executeProposal,

    // Voting power
    fetchVotingPower,
    getOnChainVotingPower,
  };
}
