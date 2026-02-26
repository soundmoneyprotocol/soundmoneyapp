/**
 * My Tickets Screen
 *
 * View, organize, and manage cNFT tickets
 * Shows upcoming events and past ticket history
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  RefreshControl,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { cnftTicketingService, TicketNFT } from '../services/cnftTicketingService';
import { walletManagementService } from '../services/walletManagementService';

interface MyTicketsScreenProps {
  navigation?: any;
  route?: any;
}

export const MyTicketsScreen: React.FC<MyTicketsScreenProps> = ({ navigation, route }) => {
  const [tickets, setTickets] = useState<TicketNFT[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const [filterTab, setFilterTab] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [walletAddress, setWalletAddress] = useState<string | null>(null);

  useEffect(() => {
    loadWalletAndTickets();
  }, []);

  const loadWalletAndTickets = async () => {
    try {
      // First, get the wallet address
      const primaryWallet = await walletManagementService.getPrimaryWallet();
      const wallet = primaryWallet?.address || '7h5Ky7n3Z2x9Q4w1p6m8L9v3c5d1e7f9g2h4j5k6l'; // Fallback to demo wallet
      setWalletAddress(wallet);

      // Then load tickets
      await loadTickets(wallet);
    } catch (error) {
      console.error('Failed to load wallet:', error);
      // Fallback to demo wallet
      await loadTickets('7h5Ky7n3Z2x9Q4w1p6m8L9v3c5d1e7f9g2h4j5k6l');
    }
  };

  const loadTickets = async (wallet: string) => {
    try {
      setLoading(true);
      console.log('🎫 Loading tickets...');

      // Initialize service if needed
      await cnftTicketingService.initialize();

      // Get tickets and stats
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

  const handleViewDetails = (ticket: TicketNFT) => {
    console.log('🎫 View ticket details:', ticket.id);
    Alert.alert(
      ticket.eventTitle,
      `Type: ${ticket.ticketType.toUpperCase()}\nVenue: ${ticket.eventVenue}\nDate: ${ticket.eventDate}\nPrice: ${ticket.price} ${ticket.currency}\nMint: ${ticket.mint.substring(0, 20)}...`,
      [
        {
          text: 'Transfer',
          onPress: () => handleTransferTicket(ticket),
        },
        {
          text: 'Resell',
          onPress: () => handleResellTicket(ticket),
        },
        { text: 'Close', style: 'cancel' },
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
        onPress={() => handleViewDetails(ticket)}
        activeOpacity={0.7}
      >
        {/* Ticket Image */}
        <Image source={{ uri: ticket.metadata.image }} style={styles.ticketImage} />

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: isUpcoming ? colors.brand.accent : colors.text.secondary,
            },
          ]}
        >
          <Text style={styles.statusText}>{isUpcoming ? '📅 Upcoming' : '✓ Attended'}</Text>
        </View>

        {/* Ticket Info */}
        <View style={styles.ticketInfo}>
          <Text style={[styles.eventTitle, { color: colors.text.primary }]} numberOfLines={2}>
            {ticket.eventTitle}
          </Text>

          <View style={styles.detailRow}>
            <Ionicons name="calendar" size={14} color={colors.brand.accent} />
            <Text style={[styles.detailText, { color: colors.text.secondary }]}>
              {dateString}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="location" size={14} color={colors.brand.accent} />
            <Text
              style={[styles.detailText, { color: colors.text.secondary }]}
              numberOfLines={1}
            >
              {ticket.eventVenue}
            </Text>
          </View>

          <View style={styles.ticketTypeRow}>
            <View
              style={[
                styles.typeTag,
                {
                  backgroundColor:
                    ticket.ticketType === 'vip'
                      ? '#FFD700'
                      : ticket.ticketType === 'premium'
                      ? colors.brand.secondary
                      : colors.brand.accent,
                },
              ]}
            >
              <Text
                style={[
                  styles.typeTagText,
                  {
                    color:
                      ticket.ticketType === 'vip' ? '#000' : colors.background.primary,
                  },
                ]}
              >
                {ticket.ticketType.toUpperCase()}
              </Text>
            </View>

            <Text style={[styles.priceText, { color: colors.brand.accent }]}>
              {ticket.price} {ticket.currency}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, { borderColor: colors.brand.accent }]}
              onPress={() => handleTransferTicket(ticket)}
            >
              <Ionicons name="send" size={14} color={colors.brand.accent} />
              <Text style={[styles.actionButtonText, { color: colors.brand.accent }]}>
                Transfer
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { borderColor: colors.brand.secondary }]}
              onPress={() => handleResellTicket(ticket)}
            >
              <Ionicons name="swap-horizontal" size={14} color={colors.brand.secondary} />
              <Text style={[styles.actionButtonText, { color: colors.brand.secondary }]}>
                Resell
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const filteredTickets = getFilteredTickets();

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.brand.accent} />
          <Text style={[styles.loadingText, { color: colors.text.secondary }]}>
            Loading tickets...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background.primary }]}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text.primary }]}>🎫 My Tickets</Text>
          <Text style={[styles.headerSubtitle, { color: colors.text.secondary }]}>
            Manage your event tickets
          </Text>
        </View>

        {/* Stats */}
        {stats && (
          <View style={styles.statsContainer}>
            {renderStatCard('📊', 'Total', stats.totalTickets)}
            {renderStatCard('📅', 'Upcoming', stats.upcomingEvents)}
            {renderStatCard('✓', 'Attended', stats.pastEvents)}
            {renderStatCard('💰', 'Spent', `$${stats.totalSpent.toFixed(0)}`)}
          </View>
        )}

        {/* Filter Tabs */}
        <View style={styles.filterTabs}>
          {(['upcoming', 'past', 'all'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[
                styles.filterTab,
                {
                  borderBottomColor:
                    filterTab === tab ? colors.brand.accent : 'transparent',
                  borderBottomWidth: filterTab === tab ? 2 : 0,
                },
              ]}
              onPress={() => setFilterTab(tab)}
            >
              <Text
                style={[
                  styles.filterTabText,
                  {
                    color:
                      filterTab === tab ? colors.brand.accent : colors.text.secondary,
                    fontWeight: filterTab === tab ? '700' : '500',
                  },
                ]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tickets List */}
        {filteredTickets.length > 0 ? (
          <View style={styles.ticketsList}>
            {filteredTickets.map(renderTicketCard)}
          </View>
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyIcon, { fontSize: 48 }]}>🎫</Text>
            <Text style={[styles.emptyTitle, { color: colors.text.primary }]}>
              No {filterTab} tickets
            </Text>
            <Text style={[styles.emptyText, { color: colors.text.secondary }]}>
              {filterTab === 'upcoming'
                ? 'Discover and buy tickets for upcoming events'
                : 'Your past event tickets will appear here'}
            </Text>
            {filterTab === 'upcoming' && (
              <TouchableOpacity
                style={[styles.discoverButton, { backgroundColor: colors.brand.accent }]}
                onPress={() => navigation?.navigate('Seasons')}
              >
                <Text style={[styles.discoverButtonText, { color: colors.background.primary }]}>
                  Discover Events
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
  headerTitle: {
    ...typography.h1,
    marginBottom: spacing.sm,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.body,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  statIcon: {
    fontSize: 20,
    marginBottom: spacing.xs,
  },
  statValue: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.small,
    fontSize: 10,
  },
  filterTabs: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.lg,
  },
  filterTab: {
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
  },
  filterTabText: {
    ...typography.body,
  },
  ticketsList: {
    paddingHorizontal: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  ticketCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.primary,
    elevation: 3,
    shadowColor: 'rgba(0,0,0,0.1)',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  ticketImage: {
    width: '100%',
    height: 120,
    backgroundColor: colors.background.tertiary,
  },
  statusBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  statusText: {
    ...typography.small,
    fontWeight: '600',
    color: colors.background.primary,
    fontSize: 10,
  },
  ticketInfo: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  eventTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  detailText: {
    ...typography.small,
    flex: 1,
  },
  ticketTypeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  typeTag: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  typeTagText: {
    ...typography.small,
    fontWeight: '600',
    fontSize: 10,
  },
  priceText: {
    ...typography.body,
    fontWeight: '700',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: 8,
    borderWidth: 1.5,
    gap: spacing.xs,
  },
  actionButtonText: {
    ...typography.small,
    fontWeight: '600',
    fontSize: 11,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.h2,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  emptyText: {
    ...typography.body,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  discoverButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
  },
  discoverButtonText: {
    ...typography.button,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...typography.body,
    marginTop: spacing.md,
  },
});
