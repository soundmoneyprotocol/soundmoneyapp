import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme/colors';
import { NewCoinScreen } from './NewCoinScreen';

interface BezyScreenProps {
  navigation?: any;
}

export const BezyScreen: React.FC<BezyScreenProps> = ({ navigation }) => {
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [showNewCoinScreen, setShowNewCoinScreen] = useState(false);
  const [showBuyBezyModal, setShowBuyBezyModal] = useState(false);

  const handleLaunchToken = () => {
    setShowLaunchModal(true);
  };

  const handleLaunchComplete = () => {
    setShowLaunchModal(false);
    setShowNewCoinScreen(true);
  };

  const handleCloseModal = () => {
    setShowLaunchModal(false);
  };

  const handleBackFromNewCoin = () => {
    setShowNewCoinScreen(false);
  };

  const handleBuyBezy = () => {
    setShowBuyBezyModal(true);
  };

  const handleCloseBuyBezy = () => {
    setShowBuyBezyModal(false);
  };

  if (showNewCoinScreen) {
    return <NewCoinScreen navigation={{ ...navigation, goBack: handleBackFromNewCoin }} />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Bitcoin Logo */}
        <View style={styles.header}>
          <View style={styles.logoSection}>
            <View style={styles.logoContainer}>
              <Text style={styles.bitcoinLogo}>₿</Text>
            </View>
            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>A Social Token</Text>
              <Text style={styles.headerSubtitle}>Platform That's{'\n'}Easy Energy</Text>
            </View>
          </View>

          {/* Buy Bezy Button - Top */}
          <TouchableOpacity
            style={styles.buyBezyButton}
            onPress={handleBuyBezy}
          >
            <Text style={styles.buyBezyButtonText}>Buy BEZY</Text>
          </TouchableOpacity>
        </View>

        {/* Token Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0 ETH</Text>
            <Text style={styles.statLabel}>Floor Price</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0.016 ETH</Text>
            <Text style={styles.statLabel}>Last Sale</Text>
          </View>
        </View>

        {/* Price Chart Section */}
        <View style={styles.chartSection}>
          <Text style={styles.chartTitle}>Advanced trading is 24%</Text>
          <View style={styles.chartContainer}>
            <LinearGradient
              colors={['rgba(255,107,53,0.3)', 'rgba(255,0,255,0.2)', 'rgba(0,255,136,0.1)']}
              style={styles.chartGradient}
            >
              <Text style={styles.chartEmoji}>📈</Text>
              <Text style={styles.chartLabel}>$BEZY Performance</Text>
            </LinearGradient>
          </View>
        </View>

        {/* Launch Token Button */}
        <TouchableOpacity style={styles.launchButton} onPress={handleLaunchToken}>
          <Text style={styles.launchButtonText}>Launch Token</Text>
        </TouchableOpacity>

        {/* Token Distribution Donut Chart */}
        <View style={styles.distributionSection}>
          <Text style={styles.distributionTitle}>$BEZY</Text>
          <View style={styles.donutChartContainer}>
            <View style={styles.donutChart}>
              <View style={[styles.donutSegment, { backgroundColor: colors.brand.primary }]} />
              <View style={[styles.donutSegment, { backgroundColor: colors.brand.secondary }]} />
              <View style={[styles.donutSegment, { backgroundColor: colors.brand.accent }]} />
              <View style={[styles.donutSegment, { backgroundColor: colors.brand.orange }]} />
              <View style={[styles.donutSegment, { backgroundColor: colors.brand.yellow }]} />
            </View>
          </View>

          {/* Distribution Legend */}
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.brand.primary }]} />
              <Text style={styles.legendText}>Core Team</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.brand.secondary }]} />
              <Text style={styles.legendText}>Community</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.brand.accent }]} />
              <Text style={styles.legendText}>Liquidity</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.brand.orange }]} />
              <Text style={styles.legendText}>Treasury</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.brand.yellow }]} />
              <Text style={styles.legendText}>Rewards</Text>
            </View>
          </View>
        </View>

        {/* Social Features */}
        <View style={styles.socialSection}>
          <Text style={styles.socialTitle}>Social Token Features</Text>

          <TouchableOpacity style={styles.featureCard}>
            <Text style={styles.featureIcon}>🎵</Text>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Music Rewards</Text>
              <Text style={styles.featureDescription}>Earn tokens for streaming and creating</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.featureCard}>
            <Text style={styles.featureIcon}>👥</Text>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Community Governance</Text>
              <Text style={styles.featureDescription}>Vote on platform decisions</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.featureCard}>
            <Text style={styles.featureIcon}>💰</Text>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Creator Monetization</Text>
              <Text style={styles.featureDescription}>Direct fan-to-artist payments</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Buy Bezy Button - Bottom */}
        <View style={styles.bottomButtonContainer}>
          <TouchableOpacity
            style={[styles.buyBezyButton, styles.buyBezyButtonBottom]}
            onPress={handleBuyBezy}
          >
            <Text style={styles.buyBezyButtonText}>Buy BEZY</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Launch Token Modal */}
      <Modal
        visible={showLaunchModal}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Launch Token</Text>
              <TouchableOpacity style={styles.modalCloseButton} onPress={handleCloseModal}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <ScrollView style={styles.modalBody}>
              <Text style={styles.modalSectionTitle}>How to Launch</Text>
              <Text style={styles.modalDescription}>
                Simply create a token on Farcaster with your token details.
              </Text>

              <Text style={styles.modalSectionTitle}>Required Token Details</Text>
              <View style={styles.modalList}>
                <Text style={styles.modalListItem}>• Token Name (e.g. "Sound Money")</Text>
                <Text style={styles.modalListItem}>• Token Symbol (e.g. "SOUND")</Text>
                <Text style={styles.modalListItem}>• Token Image/Icon (e.g. PNG)</Text>
                <Text style={styles.modalListItem}>• Monthly Farcaster fee</Text>
              </View>

              <Text style={styles.modalSectionTitle}>What Happens Next</Text>
              <Text style={styles.modalDescription}>
                Once you cast, the Sphere AI will process your request and deploy your token. You'll receive a reply from your cast with deployment details.
              </Text>
            </ScrollView>

            {/* Modal Action Button */}
            <TouchableOpacity style={styles.modalActionButton} onPress={handleLaunchComplete}>
              <Text style={styles.modalActionText}>Launch Token on Warpcast</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Buy Bezy Modal */}
      <Modal
        visible={showBuyBezyModal}
        transparent={true}
        animationType="slide"
        onRequestClose={handleCloseBuyBezy}
      >
        <View style={styles.buyBezyModalOverlay}>
          <View style={styles.buyBezyModalContent}>
            {/* Modal Header */}
            <View style={styles.buyBezyModalHeader}>
              <Text style={styles.buyBezyModalTitle}>BEZY</Text>
              <TouchableOpacity style={styles.buyBezyModalCloseButton} onPress={handleCloseBuyBezy}>
                <Text style={styles.buyBezyModalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Menu Items */}
            <View style={styles.buyBezyMenuSection}>
              <TouchableOpacity style={styles.buyBezyMenuItem}>
                <Text style={styles.buyBezyMenuText}>Protocol</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.buyBezyMenuItem}>
                <Text style={styles.buyBezyMenuText}>Token Sale</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.buyBezyMenuItem}>
                <Text style={styles.buyBezyMenuText}>Community</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.buyBezyMenuItem}>
                <Text style={styles.buyBezyMenuText}>Creators</Text>
              </TouchableOpacity>
            </View>

            {/* Language Selector */}
            <View style={styles.languageSection}>
              <TouchableOpacity style={styles.languageSelector}>
                <Text style={styles.languageText}>English</Text>
                <Text style={styles.languageArrow}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Marketing Content */}
            <View style={styles.marketingSection}>
              <Text style={styles.marketingTitle}>A Social Token</Text>
              <Text style={styles.marketingSubtitle}>Platform That's Easy Breezy</Text>
            </View>

            {/* Token Sale Progress */}
            <View style={styles.tokenSaleSection}>
              <View style={styles.progressContainer}>
                <Text style={styles.progressTitle}>Token Sale Progress</Text>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: '20%' }]} />
                </View>
                <View style={styles.progressStats}>
                  <Text style={styles.progressText}>20% Sold</Text>
                  <Text style={styles.progressText}>23 Million Tokens</Text>
                </View>
              </View>
            </View>

            {/* Buy BEZY Button */}
            <TouchableOpacity style={styles.buyBezyMainButton}>
              <Text style={styles.buyBezyMainButtonText}>Buy BEZY</Text>
            </TouchableOpacity>

            {/* Stripe Info */}
            <Text style={styles.stripeInfo}>Payments powered by Stripe</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  header: {
    padding: spacing.xl,
  },
  logoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  logoContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brand.orange,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  bitcoinLogo: {
    fontSize: 32,
    color: colors.background.primary,
    fontWeight: '700',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  headerSubtitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    lineHeight: 28,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
    gap: spacing.lg,
  },
  statItem: {
    flex: 1,
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  chartSection: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
  },
  chartTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  chartContainer: {
    height: 150,
    borderRadius: 16,
    overflow: 'hidden',
  },
  chartGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartEmoji: {
    fontSize: 32,
    marginBottom: spacing.sm,
  },
  chartLabel: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  launchButton: {
    backgroundColor: colors.brand.accent,
    marginHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  launchButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  distributionSection: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  distributionTitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  donutChartContainer: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  donutChart: {
    width: 120,
    height: 120,
    borderRadius: 60,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  donutSegment: {
    flex: 1,
    height: '100%',
  },
  legend: {
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    ...typography.body,
    color: colors.text.primary,
  },
  socialSection: {
    paddingHorizontal: spacing.xl,
  },
  buyBezyButton: {
    backgroundColor: colors.brand.orange,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 8,
    alignItems: 'center',
  },
  buyBezyButtonBottom: {
    marginTop: spacing.lg,
  },
  buyBezyButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  bottomButtonContainer: {
    paddingHorizontal: spacing.xl,
  },
  socialTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.lg,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    marginBottom: spacing.md,
  },
  featureIcon: {
    fontSize: 24,
    marginRight: spacing.md,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  featureDescription: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalContent: {
    backgroundColor: colors.background.primary,
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseText: {
    color: colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  modalBody: {
    padding: spacing.xl,
    maxHeight: 300,
  },
  modalSectionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '700',
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  modalDescription: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  modalList: {
    marginBottom: spacing.md,
  },
  modalListItem: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
    marginBottom: spacing.xs,
  },
  modalActionButton: {
    backgroundColor: colors.brand.accent,
    margin: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalActionText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  // Buy Bezy Modal Styles
  buyBezyModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  buyBezyModalContent: {
    backgroundColor: colors.background.primary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: spacing.xxl,
  },
  buyBezyModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  buyBezyModalTitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '800',
    letterSpacing: 2,
  },
  buyBezyModalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buyBezyModalCloseText: {
    color: colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  buyBezyMenuSection: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  buyBezyMenuItem: {
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  buyBezyMenuText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },
  languageSection: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  languageSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
  },
  languageText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },
  languageArrow: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '300',
  },
  marketingSection: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  marketingTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  marketingSubtitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
    textAlign: 'center',
  },
  tokenSaleSection: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  progressContainer: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
  },
  progressTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.background.tertiary,
    borderRadius: 4,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.brand.accent,
    borderRadius: 4,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '500',
  },
  buyBezyMainButton: {
    backgroundColor: colors.brand.accent,
    marginHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  buyBezyMainButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 18,
  },
  stripeInfo: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    marginHorizontal: spacing.xl,
  },
});