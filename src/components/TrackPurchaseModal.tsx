import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

interface Track {
  id: string;
  title: string;
  price: number;
  duration: string;
  icon: string;
}

interface TrackPurchaseModalProps {
  visible: boolean;
  onClose: () => void;
  artistName: string;
  artistHandle: string;
  tracks: Track[];
  onPurchase: (trackId: string, amount: number) => void;
}

export const TrackPurchaseModal: React.FC<TrackPurchaseModalProps> = ({
  visible,
  onClose,
  artistName,
  artistHandle,
  tracks,
  onPurchase,
}) => {
  const [selectedTrack, setSelectedTrack] = useState<Track | null>(tracks[0] || null);
  const [loading, setLoading] = useState(false);

  const handlePurchase = async () => {
    if (!selectedTrack) {
      Alert.alert('Select Track', 'Please select a track to purchase');
      return;
    }

    setLoading(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      console.log(`🎵 Purchased track: ${selectedTrack.title} for $${selectedTrack.price}`);

      Alert.alert(
        'Purchase Complete! 🎵',
        `${selectedTrack.title} has been downloaded to your library.\n\n$${selectedTrack.price} has been sent to ${artistName}'s streaming pool.`,
        [
          {
            text: 'Awesome!',
            onPress: () => {
              onPurchase(selectedTrack.id, selectedTrack.price);
              onClose();
            },
          },
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const totalPrice = selectedTrack?.price || 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="formSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[colors.background.primary, colors.background.secondary]}
          style={styles.gradient}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Buy Tracks</Text>
              <TouchableOpacity
                onPress={onClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={24} color={colors.text.primary} />
              </TouchableOpacity>
            </View>

            {/* Artist Info */}
            <View style={styles.artistCard}>
              <View style={styles.artistAvatar}>
                <Text style={styles.avatarEmoji}>🎤</Text>
              </View>
              <View style={styles.artistInfo}>
                <Text style={styles.artistName}>{artistName}</Text>
                <Text style={styles.artistHandle}>{artistHandle}</Text>
                <Text style={styles.trackCount}>{tracks.length} tracks available</Text>
              </View>
            </View>

            {/* Description */}
            <View style={styles.descriptionCard}>
              <Ionicons name="download" size={20} color={colors.brand.accent} />
              <Text style={styles.descriptionText}>
                Support {artistName.split(' ')[0]} by purchasing their tracks. Direct downloads + instant streaming pool contribution
              </Text>
            </View>

            {/* Track List */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Available Tracks</Text>
              <View style={styles.trackList}>
                {tracks.map((track) => (
                  <TouchableOpacity
                    key={track.id}
                    style={[
                      styles.trackCard,
                      selectedTrack?.id === track.id && styles.trackCardSelected,
                    ]}
                    onPress={() => setSelectedTrack(track)}
                  >
                    <View style={styles.trackIcon}>
                      <Text style={styles.trackIconEmoji}>{track.icon}</Text>
                    </View>
                    <View style={styles.trackInfo}>
                      <Text style={styles.trackTitle}>{track.title}</Text>
                      <Text style={styles.trackDuration}>{track.duration}</Text>
                    </View>
                    <View style={styles.trackPrice}>
                      <Text style={styles.trackPriceText}>${track.price.toFixed(2)}</Text>
                      {selectedTrack?.id === track.id && (
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color={colors.brand.accent}
                        />
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Selected Track Details */}
            {selectedTrack && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Track Details</Text>
                <View style={styles.detailsCard}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Track:</Text>
                    <Text style={styles.detailValue}>{selectedTrack.title}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Duration:</Text>
                    <Text style={styles.detailValue}>{selectedTrack.duration}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Format:</Text>
                    <Text style={styles.detailValue}>MP3 (320kbps)</Text>
                  </View>
                </View>
              </View>
            )}

            {/* Price Breakdown */}
            <View style={styles.pricingCard}>
              <View style={styles.pricingRow}>
                <Text style={styles.pricingLabel}>Track Price:</Text>
                <Text style={styles.pricingValue}>${totalPrice.toFixed(2)}</Text>
              </View>
              <View style={styles.pricingRow}>
                <Text style={styles.pricingLabel}>Processing Fee:</Text>
                <Text style={styles.pricingValue}>FREE</Text>
              </View>
              <View style={styles.pricingRow}>
                <Text style={styles.pricingLabel}>Artist Gets:</Text>
                <Text style={styles.pricingValue}>${(totalPrice * 0.95).toFixed(2)}</Text>
              </View>
              <View style={[styles.pricingRow, styles.pricingTotal]}>
                <Text style={styles.pricingTotalLabel}>Total:</Text>
                <Text style={styles.pricingTotalValue}>${totalPrice.toFixed(2)}</Text>
              </View>
            </View>

            {/* Info */}
            <View style={styles.infoCard}>
              <Ionicons name="information-circle" size={20} color={colors.brand.accent} />
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>How It Works</Text>
                <Text style={styles.infoText}>
                  Your payment goes directly to the artist's streaming pool, contributing to their liquidity and rewards distribution.
                </Text>
              </View>
            </View>

            {/* Purchase Button */}
            <TouchableOpacity
              style={[styles.purchaseButton, loading && styles.purchaseButtonDisabled]}
              onPress={handlePurchase}
              disabled={loading || !selectedTrack}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.background.primary} />
              ) : (
                <>
                  <Ionicons name="download" size={20} color={colors.background.primary} />
                  <Text style={styles.purchaseButtonText}>
                    Buy & Download ${totalPrice.toFixed(2)}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  gradient: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  headerTitle: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.text.primary,
  },
  artistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  artistAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: 32,
  },
  artistInfo: {
    flex: 1,
  },
  artistName: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  artistHandle: {
    ...typography.small,
    color: colors.text.secondary,
  },
  trackCount: {
    ...typography.small,
    color: colors.brand.accent,
    fontWeight: '600',
  },
  descriptionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    backgroundColor: colors.brand.accent + '10',
    borderRadius: 12,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  descriptionText: {
    ...typography.body,
    color: colors.text.secondary,
    flex: 1,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  trackList: {
    gap: spacing.md,
  },
  trackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  trackCardSelected: {
    backgroundColor: colors.brand.accent + '15',
    borderColor: colors.brand.accent,
  },
  trackIcon: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: colors.brand.accent + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackIconEmoji: {
    fontSize: 24,
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  trackDuration: {
    ...typography.small,
    color: colors.text.secondary,
  },
  trackPrice: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  trackPriceText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  detailsCard: {
    padding: spacing.md,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    ...typography.body,
    color: colors.text.secondary,
  },
  detailValue: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  pricingCard: {
    padding: spacing.lg,
    backgroundColor: colors.background.card,
    borderRadius: 12,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border.primary,
    gap: spacing.md,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricingLabel: {
    ...typography.body,
    color: colors.text.secondary,
  },
  pricingValue: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
  },
  pricingTotal: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  pricingTotalLabel: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
  },
  pricingTotalValue: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.brand.accent,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    backgroundColor: colors.brand.secondary + '10',
    borderRadius: 12,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    ...typography.body,
    fontWeight: '700',
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  infoText: {
    ...typography.small,
    color: colors.text.secondary,
  },
  purchaseButton: {
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  purchaseButtonDisabled: {
    opacity: 0.6,
  },
  purchaseButtonText: {
    ...typography.body,
    fontWeight: '700',
    color: colors.background.primary,
  },
});
