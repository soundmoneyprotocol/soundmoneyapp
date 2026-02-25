import React, { useState, useEffect } from 'react';
import {
  View,
  Modal,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Text,
  RefreshControl,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme/colors';
import { cnftTicketingService, TicketNFT } from '../services/cnftTicketingService';
import { walletManagementService } from '../services/walletManagementService';

interface MyTicketsModalProps {
  visible: boolean;
  onClose: () => void;
}

export const MyTicketsModal: React.FC<MyTicketsModalProps> = ({
  visible,
  onClose,
}) => {
  const [tickets, setTickets] = useState<TicketNFT[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [filterTab, setFilterTab] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      loadWalletAndTickets();
    }
  }, [visible]);

  const loadWalletAndTickets = async () => {
    try {
      const primaryWallet = await walletManagementService.getPrimaryWallet();
      const wallet = primaryWallet?.address || '7h5Ky7n3Z2x9Q4w1p6m8L9v3c5d1e7f9g2h4j5k6l';
      setWalletAddress(wallet);
      await loadTickets(wallet);
    } catch (error) {
      console.error('Failed to load wallet:', error);
      await loadTickets('7h5Ky7n3Z2x9Q4w1p6m8L9v3c5d1e7f9g2h4j5k6l');
    }
  };

  const loadTickets = async (wallet: string) => {
    try {
      setLoading(true);
      console.log('🎫 Loading tickets...');
      await cnftTicketingService.initialize();
      const userTickets = await cnftTicketingService.getUserTickets(wallet);
      const ticketStats = await cnftTicketingService.getTicketStats(wallet);
      setTickets(userTickets);
      setStats(ticketStats);
      console.log(`✅ Loaded ${userTickets.length} tickets`);
    } catch (error) {
      console.error('❌ Failed to load tickets:', error);
      Alert.alert('Error', 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    if (walletAddress) {
      await loadTickets(walletAddress);
    }
    setRefreshing(false);
  };

  const getFilteredTickets = () => {
    const now = new Date();
    switch (filterTab) {
      case 'upcoming':
        return tickets.filter((t) => new Date(t.eventDate) > now);
      case 'past':
        return tickets.filter((t) => new Date(t.eventDate) <= now);
      default:
        return tickets;
    }
  };

  const handleTransferTicket = (ticket: TicketNFT) => {
    if (!walletAddress) {
      Alert.alert('Error', 'Wallet not connected');
      return;
    }

    console.log('🎫 Transfer ticket:', ticket.id);
    Alert.prompt(
      'Transfer Ticket',
      'Enter recipient wallet address:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Transfer',
          onPress: async (toWallet) => {
            if (toWallet && toWallet.trim()) {
              const success = await cnftTicketingService.transferTicket(
                ticket.id,
                walletAddress,
                toWallet.trim()
              );
              if (success) {
                Alert.alert('Success', 'Ticket transferred successfully');
                await loadTickets(walletAddress);
              } else {
                Alert.alert('Error', 'Failed to transfer ticket');
              }
            }
          },
        },
      ]
    );
  };

  const handleResellTicket = (ticket: TicketNFT) => {
    if (!walletAddress) {
      Alert.alert('Error', 'Wallet not connected');
      return;
    }

    console.log('🎫 Resell ticket:', ticket.id);
    Alert.prompt(
      'List for Resale',
      `Current price: ${ticket.price} ${ticket.currency}\n\nEnter resale price:`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'List',
          onPress: async (price) => {
            if (price && !isNaN(parseFloat(price))) {
              const success = await cnftTicketingService.listTicketForResale(
                ticket.id,
                walletAddress,
                parseFloat(price)
              );
              if (success) {
                Alert.alert('Success', `Ticket listed for ${price} SOL`);
              } else {
                Alert.alert('Error', 'Failed to list ticket');
              }
            }
          },
        },
      ]
    );
  };

  const renderStatCard = (icon: string, label: string, value: number | string) => (
    <View style={[styles.statCard, { backgroundColor: colors.background.card }]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={[styles.statValue, { color: colors.text.primary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.text.secondary }]}>{label}</Text>
    </View>
  );

  const renderTicketCard = (ticket: TicketNFT) => {
    const eventDate = new Date(ticket.eventDate);
    const isUpcoming = eventDate > new Date();
    const dateString = eventDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    return (
      <TouchableOpacity
        key={ticket.id}
        style={[styles.ticketCard, { backgroundColor: colors.background.card }]}
        onPress={() => handleTransferTicket(ticket)}
      >
        <Image source={{ uri: ticket.metadata?.image || 'https://via.placeholder.com/300' }} style={styles.ticketImage} />
        <LinearGradient
          colors={['transparent', colors.background.card]}
          style={styles.ticketGradient}
        />
        <View style={styles.ticketContent}>
          <Text style={[styles.ticketTitle, { color: colors.text.primary }]} numberOfLines={1}>
            {ticket.eventTitle}
          </Text>
          <Text style={[styles.ticketDate, { color: colors.text.secondary }]}>
            {dateString}
          </Text>
          <View style={styles.ticketFooter}>
            <View
              style={[
                styles.ticketTypeBadge,
                {
                  backgroundColor:
                    ticket.ticketType === 'premium'
                      ? '#FFD700'
                      : ticket.ticketType === 'vip'
                      ? '#FF69B4'
                      : colors.brand.accent,
                },
              ]}
            >
              <Text style={styles.ticketTypeText}>{ticket.ticketType.toUpperCase()}</Text>
            </View>
            <Text style={[styles.ticketPrice, { color: colors.brand.accent }]}>
              {ticket.price} {ticket.currency}
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.ticketActionButton}
          onPress={() => handleResellTicket(ticket)}
        >
          <Ionicons name="swap-horizontal" size={18} color={colors.brand.accent} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const filteredTickets = getFilteredTickets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border.primary }]}>
          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>My Tickets</Text>
          <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Stats */}
          {stats && (
            <View style={styles.statsContainer}>
              {renderStatCard('🎫', 'Total Tickets', stats.totalTickets)}
              {renderStatCard('📅', 'Upcoming', stats.upcomingEvents)}
              {renderStatCard('✅', 'Attended', stats.pastEvents)}
              {renderStatCard('💰', 'Total Spent', `${stats.totalSpent} SOL`)}
            </View>
          )}

          {/* Filter Tabs */}
          <View style={styles.filterContainer}>
            {(['upcoming', 'past', 'all'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.filterTab,
                  filterTab === tab && { borderBottomColor: colors.brand.accent, borderBottomWidth: 2 },
                ]}
                onPress={() => setFilterTab(tab)}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    { color: filterTab === tab ? colors.brand.accent : colors.text.secondary },
                  ]}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Tickets List */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.brand.accent} />
            </View>
          ) : filteredTickets.length > 0 ? (
            <View style={styles.ticketsContainer}>
              {filteredTickets.map((ticket) => renderTicketCard(ticket))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: colors.text.secondary }]}>
                No {filterTab === 'all' ? '' : filterTab} tickets yet
              </Text>
              <Text style={[styles.emptySubText, { color: colors.text.secondary }]}>
                Tap "Get Tickets" on events to start collecting
              </Text>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '700',
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    width: '48%',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statIcon: {
    fontSize: 24,
  },
  statValue: {
    ...typography.h3,
    fontWeight: '700',
  },
  statLabel: {
    ...typography.small,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  filterTab: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  filterTabText: {
    ...typography.body,
    fontWeight: '600',
  },
  ticketsContainer: {
    gap: spacing.md,
  },
  ticketCard: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: spacing.md,
    height: 200,
  },
  ticketImage: {
    width: '100%',
    height: '100%',
  },
  ticketGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
  },
  ticketContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
  },
  ticketTitle: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  ticketDate: {
    ...typography.small,
    marginBottom: spacing.sm,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ticketTypeBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
  },
  ticketTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#000',
  },
  ticketPrice: {
    ...typography.body,
    fontWeight: '700',
  },
  ticketActionButton: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    backgroundColor: '#0000003a',
    padding: spacing.sm,
    borderRadius: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 300,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 300,
    gap: spacing.md,
  },
  emptyText: {
    ...typography.body,
    fontWeight: '600',
  },
  emptySubText: {
    ...typography.small,
  },
});
