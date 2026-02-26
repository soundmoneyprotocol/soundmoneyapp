/**
 * KydLabs Ticketing Display Component
 *
 * Displays recommended events from KydLabs in a carousel format
 * Allows users to view event details, RSVP, and purchase tickets
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { kydlabsService, KydLabsEvent } from '../services/kydlabsService';
import { TicketPurchaseModal } from './TicketPurchaseModal';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - spacing.lg * 2;

interface KydLabsTicketingDisplayProps {
  limit?: number;
  onEventPress?: (event: KydLabsEvent) => void;
}

export const KydLabsTicketingDisplay: React.FC<KydLabsTicketingDisplayProps> = ({
  limit = 6,
  onEventPress,
}) => {
  const [events, setEvents] = useState<KydLabsEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [purchaseModalVisible, setPurchaseModalVisible] = useState(false);
  const [selectedEventForPurchase, setSelectedEventForPurchase] = useState<KydLabsEvent | null>(null);

  useEffect(() => {
    loadRecommendedEvents();
  }, []);

  const loadRecommendedEvents = async () => {
    try {
      setLoading(true);
      console.log('🎫 Loading KydLabs recommended events...');
      const recommendedEvents = await kydlabsService.getRecommendedEvents(limit);
      setEvents(recommendedEvents);
      console.log(`✅ Loaded ${recommendedEvents.length} events`);
    } catch (error) {
      console.error('❌ Failed to load events:', error);
      Alert.alert('Error', 'Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const handleEventPress = (event: KydLabsEvent) => {
    console.log('🎫 Event pressed:', event.title);
    if (onEventPress) {
      onEventPress(event);
    } else {
      // Default: Show event details alert
      Alert.alert(
        event.title,
        `${event.venue.name}, ${event.venue.city}\n\n$${event.ticketInfo.price} ${event.ticketInfo.currency}`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Get Tickets', onPress: () => handleGetTickets(event) },
        ]
      );
    }
  };

  const handleGetTickets = (event: KydLabsEvent) => {
    console.log('🎫 Opening ticket purchase for:', event.title);
    setSelectedEventForPurchase(event);
    setPurchaseModalVisible(true);
  };
  const handleRsvp = (event: KydLabsEvent) => {
    console.log('🎫 RSVP to event:', event.title);
    Alert.alert(
      'RSVP',
      `RSVP to ${event.title}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'RSVP',
          onPress: () => {
            // TODO: Implement RSVP tracking
            Alert.alert('Success', `You have RSVPed to ${event.title}`);
          },
        },
      ]
    );
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (time?: string) => {
    return time || 'Time TBA';
  };

  const renderEventCard = (event: KydLabsEvent, index: number) => (
    <TouchableOpacity
      key={event.id}
      style={[
        styles.eventCard,
        {
          backgroundColor: colors.background.card,
          width: CARD_WIDTH,
          marginRight: spacing.md,
        },
      ]}
      onPress={() => handleEventPress(event)}
      activeOpacity={0.9}
    >
      {/* Event Image */}
      <View style={styles.imageContainer}>
        <Image
          source={{ uri: event.image.url }}
          style={styles.eventImage}
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.8)']}
          style={styles.imageGradient}
        />

        {/* Status Badge */}
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                event.status === 'upcoming'
                  ? colors.brand.accent
                  : event.status === 'live'
                  ? colors.brand.secondary
                  : colors.text.secondary,
            },
          ]}
        >
          <Text style={styles.statusText}>
            {event.status === 'upcoming'
              ? '📅 Upcoming'
              : event.status === 'live'
              ? '🔴 Live'
              : '✓ Past'}
          </Text>
        </View>

        {/* Ticket Availability */}
        <View style={[styles.ticketsBadge, { backgroundColor: colors.brand.primary + '99' }]}>
          <Ionicons name="ticket" size={14} color={colors.background.primary} />
          <Text style={styles.ticketsText}>
            {event.ticketInfo.available} tickets
          </Text>
        </View>
      </View>

      {/* Event Details */}
      <View style={[styles.detailsContainer, { paddingHorizontal: spacing.md, paddingTop: spacing.md }]}>
        {/* Date and Time */}
        <View style={styles.dateTimeRow}>
          <View style={styles.dateTimeContent}>
            <Text style={[styles.dateText, { color: colors.text.secondary }]}>
              <Ionicons name="calendar" size={14} color={colors.brand.accent} /> {formatDate(event.date)}
            </Text>
            <Text style={[styles.timeText, { color: colors.text.secondary }]}>
              {formatTime(event.time)}
            </Text>
          </View>
          <Text style={[styles.priceText, { color: colors.brand.accent }]}>
            ${event.ticketInfo.price}
          </Text>
        </View>

        {/* Event Title */}
        <Text style={[styles.eventTitle, { color: colors.text.primary }]} numberOfLines={2}>
          {event.title}
        </Text>

        {/* Venue */}
        <View style={styles.venueRow}>
          <Ionicons name="location" size={14} color={colors.brand.accent} />
          <Text style={[styles.venueText, { color: colors.text.secondary }]} numberOfLines={1}>
            {event.venue.name}, {event.venue.city}
          </Text>
        </View>

        {/* Artist and Genre */}
        {event.artistName && (
          <View style={styles.artistRow}>
            <Ionicons name="person" size={14} color={colors.text.secondary} />
            <Text style={[styles.artistText, { color: colors.text.secondary }]} numberOfLines={1}>
              {event.artistName}
            </Text>
          </View>
        )}

        {event.genre && event.genre.length > 0 && (
          <View style={styles.genreContainer}>
            {event.genre.slice(0, 2).map((g) => (
              <View
                key={g}
                style={[styles.genreTag, { backgroundColor: colors.background.tertiary }]}
              >
                <Text style={[styles.genreTagText, { color: colors.text.secondary }]}>
                  {g}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={[styles.buttonsContainer, { paddingHorizontal: spacing.md, paddingBottom: spacing.md, marginTop: spacing.md }]}>
        <TouchableOpacity
          style={[styles.button, styles.rsvpButton, { borderColor: colors.brand.accent }]}
          onPress={() => handleRsvp(event)}
        >
          <Ionicons name="heart-outline" size={16} color={colors.brand.accent} />
          <Text style={[styles.rsvpButtonText, { color: colors.brand.accent }]}>
            RSVP
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.ticketsButton, { backgroundColor: colors.brand.accent }]}
          onPress={() => handleGetTickets(event)}
        >
          <Ionicons name="ticket" size={16} color={colors.background.primary} />
          <Text style={[styles.ticketsButtonText, { color: colors.background.primary }]}>
            Get Tickets
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.brand.accent} />
        <Text style={[styles.loadingText, { color: colors.text.secondary }]}>
          Loading events...
        </Text>
      </View>
    );
  }

  if (events.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={[styles.emptyText, { color: colors.text.secondary }]}>
          No events available at this time
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text.primary }]}>
          🎫 Recommended Events
        </Text>
        <Text style={[styles.headerSubtitle, { color: colors.text.secondary }]}>
          Discover live music and experiences
        </Text>
      </View>

      {/* Carousel */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.carousel}
        scrollEventThrottle={16}
        onScroll={(event) => {
          const index = Math.round(event.nativeEvent.contentOffset.x / (CARD_WIDTH + spacing.md));
          setActiveIndex(Math.min(index, events.length - 1));
        }}
      >
        {events.map((event, index) => renderEventCard(event, index))}
      </ScrollView>

      {/* Carousel Indicators */}
      {events.length > 1 && (
        <View style={styles.indicatorsContainer}>
          {events.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                {
                  backgroundColor:
                    index === activeIndex ? colors.brand.accent : colors.text.secondary,
                  opacity: index === activeIndex ? 1 : 0.4,
                },
              ]}
            />
          ))}
        </View>
      )}

      {/* Powered by KydLabs */}
      <View style={styles.poweredByContainer}>
        <Text style={[styles.poweredByText, { color: colors.text.secondary }]}>
          Powered by{' '}
          <Text style={{ fontWeight: '600', color: colors.brand.accent }}>KydLabs</Text>
        </Text>
      </View>

      <TicketPurchaseModal
        visible={purchaseModalVisible}
        event={selectedEventForPurchase}
        onClose={() => {
          setPurchaseModalVisible(false);
          setSelectedEventForPurchase(null);
        }}
        onPurchaseSuccess={() => {
          // TODO: Navigate to My Tickets
          setPurchaseModalVisible(false);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  header: {
    marginBottom: spacing.md,
  },
  headerTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    ...typography.small,
  },
  carousel: {
    paddingRight: spacing.lg,
    gap: spacing.md,
  },
  eventCard: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border.primary,
    elevation: 3,
    shadowColor: 'rgba(0,0,0,0.2)',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
    backgroundColor: colors.background.tertiary,
  },
  eventImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  statusBadge: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 16,
  },
  statusText: {
    ...typography.small,
    fontWeight: '600',
    color: colors.background.primary,
    fontSize: 11,
  },
  ticketsBadge: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    gap: spacing.xs,
  },
  ticketsText: {
    ...typography.small,
    color: colors.background.primary,
    fontSize: 11,
    fontWeight: '500',
  },
  detailsContainer: {
    gap: spacing.sm,
  },
  dateTimeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  dateTimeContent: {
    flex: 1,
  },
  dateText: {
    ...typography.small,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  timeText: {
    ...typography.small,
    fontSize: 11,
  },
  priceText: {
    ...typography.h3,
    fontWeight: '700',
    marginLeft: spacing.md,
  },
  eventTitle: {
    ...typography.button,
    fontWeight: '700',
    lineHeight: 18,
    marginVertical: spacing.xs,
  },
  venueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  venueText: {
    ...typography.small,
    flex: 1,
  },
  artistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  artistText: {
    ...typography.small,
    flex: 1,
  },
  genreContainer: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.xs,
    flexWrap: 'wrap',
  },
  genreTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  genreTagText: {
    ...typography.small,
    fontSize: 10,
    fontWeight: '500',
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: 8,
    gap: spacing.xs,
  },
  rsvpButton: {
    borderWidth: 1.5,
    backgroundColor: colors.background.card,
  },
  rsvpButtonText: {
    ...typography.button,
    fontWeight: '600',
    fontSize: 12,
  },
  ticketsButton: {
    borderWidth: 0,
  },
  ticketsButtonText: {
    ...typography.button,
    fontWeight: '600',
    fontSize: 12,
  },
  indicatorsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginVertical: spacing.md,
    marginHorizontal: spacing.lg,
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  poweredByContainer: {
    alignItems: 'center',
    paddingTop: spacing.sm,
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  poweredByText: {
    ...typography.small,
    fontSize: 10,
  },
  loadingContainer: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...typography.small,
    marginTop: spacing.md,
  },
  emptyContainer: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...typography.body,
  },
});
