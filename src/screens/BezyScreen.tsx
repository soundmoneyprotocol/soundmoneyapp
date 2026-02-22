import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  Dimensions,
  Alert,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { NewCoinScreen } from './NewCoinScreen';
import { useBlockchain } from '../hooks/useBlockchain';
import { useCurrentUser, useBezyPrice, useBezyBalance, useHealthCheck } from '../hooks/useApi';
import { useSolanaBurnAirdrop } from '../hooks/useSolana';
import { StripePaymentModal } from '../components/StripePaymentModal';
import { EnhancedPaymentModal } from '../components/EnhancedPaymentModal';
import { LoginRequiredModal } from '../components/LoginRequiredModal';
import { poolAddressService, PoolAddress } from '../services/poolAddressService';

interface BezyScreenProps {
  navigation?: any;
  route?: any;
}

export const BezyScreen: React.FC<BezyScreenProps> = ({ navigation, route }) => {
  const [showLaunchModal, setShowLaunchModal] = useState(false);
  const [showNewCoinScreen, setShowNewCoinScreen] = useState(false);
  const [showBuyBezyModal, setShowBuyBezyModal] = useState(false);
  const [showStripeModal, setShowStripeModal] = useState(false);
  const [purchaseAmount, setPurchaseAmount] = useState('100');
  const [generatedPool, setGeneratedPool] = useState<PoolAddress | null>(null);
  const [poolCopied, setPoolCopied] = useState(false);
  const [memberCopied, setMemberCopied] = useState(false);
  const [isGuidedMode, setIsGuidedMode] = useState(false);
  const [showLoginRequired, setShowLoginRequired] = useState(false);
  const [showEnhancedPaymentModal, setShowEnhancedPaymentModal] = useState(false);
  const glowAnimation = useRef(new Animated.Value(0)).current;

  // Blockchain integration
  const {
    wallet,
    connectWallet,
    disconnectWallet,
    createStream,
    streams,
    analytics,
    loading: blockchainLoading,
    error: blockchainError
  } = useBlockchain();

  // Backend API integration
  const { user, loading: userLoading } = useCurrentUser();
  const { data: bezyPrice, loading: priceLoading } = useBezyPrice();
  const { data: bezyBalance, loading: balanceLoading, refetch: refetchBalance } = useBezyBalance(user?.id);
  const { isHealthy } = useHealthCheck();

  // Solana burn/airdrop integration
  const {
    solanaWallet,
    connecting: connectingSolana,
    connectSolanaWallet,
    disconnectSolanaWallet,
    processing: processingBurnAirdrop,
    lastResult: burnAirdropResult,
    initiateBurnAirdrop,
    clearBurnAirdropResult,
    eligible: burnEligible,
    currentBalance: sagaBalance,
    requiredBalance,
    eligibilityMessage,
    checkingEligibility,
    refetchEligibility,
    error: burnAirdropError
  } = useSolanaBurnAirdrop(wallet?.address);

  useEffect(() => {
    // Initialize blockchain service when component mounts
    console.log('🔗 BezyScreen: Blockchain service available');
    console.log('💼 Wallet status:', { connected: wallet.connected, address: wallet.address });
  }, [wallet]);

  useEffect(() => {
    // Detect if coming from StreamingPayments guided workflow
    if (route?.params?.fromStreamingPayments) {
      setIsGuidedMode(true);
      // Start glow animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnimation, {
            toValue: 1,
            duration: 1500,
            useNativeDriver: false,
          }),
          Animated.timing(glowAnimation, {
            toValue: 0,
            duration: 1500,
            useNativeDriver: false,
          }),
        ])
      ).start();
    } else {
      setIsGuidedMode(false);
      glowAnimation.setValue(0);
    }
  }, [route?.params?.fromStreamingPayments]);

  const handleLaunchPool = () => {
    // Generate a new streaming pool address with member address
    const newPool = poolAddressService.createStreamingPool('SoundMoney Streaming Pool', 'token-2022');
    setGeneratedPool(newPool);
    setPoolCopied(false);
    setMemberCopied(false);
    setShowLaunchModal(true);
  };

  const handleLaunchComplete = () => {
    // If in guided mode, navigate back to StreamingPayments instead of NewCoinScreen
    if (isGuidedMode) {
      console.log('✅ Guided mode complete - navigating back to StreamingPayments');
      setShowLaunchModal(false);
      
      // Navigate back to StreamingPayments with the appropriate address
      const addressType = route?.params?.addressType;
      if (generatedPool) {
        if (addressType === 'pool') {
          navigation?.navigate('Support', {
            screen: 'StreamingPayments',
            params: {
              poolAddressFromBezy: generatedPool.address,
            },
          });
        } else if (addressType === 'member') {
          navigation?.navigate('Support', {
            screen: 'StreamingPayments',
            params: {
              memberAddressFromBezy: generatedPool.memberAddress,
            },
          });
        } else {
          navigation?.navigate('Support', {
            screen: 'StreamingPayments',
          });
        }
      }
    } else {
      // Not in guided mode, show NewCoinScreen as normal
      setShowLaunchModal(false);
      setShowNewCoinScreen(true);
    }
  };

  const handleCloseModal = () => {
    setShowLaunchModal(false);
  };

  const handleBackFromNewCoin = () => {
    setShowNewCoinScreen(false);
  };

    const handleBuyBezy = async () => {
    // Check if user is authenticated
    if (!user) {
      console.log('🔐 User not authenticated - showing login modal');
      setShowLoginRequired(true);
      return;
    }

    console.log('✅ User authenticated - showing enhanced payment modal');
    setShowEnhancedPaymentModal(true);
  };

  const handleLoginComplete = () => {
    console.log('✅ User logged in - closing login modal and showing payment modal');
    setShowLoginRequired(false);
    // Give a brief moment for the modal to close before opening the payment modal
    setTimeout(() => {
      setShowEnhancedPaymentModal(true);
    }, 300);
  };

  const handlePaymentSuccess = async (purchaseData: { bezyTokens: number; transactionId: string }) => {
    console.log('🎉 Payment successful:', purchaseData);
    setShowEnhancedPaymentModal(false);

    // Refetch balance to get updated data
    if (refetchBalance) {
      await refetchBalance();
    }

    Alert.alert(
      'Purchase Successful! 🎉',
      `You've successfully purchased ${purchaseData.bezyTokens} BEZY tokens!

Transaction ID: ${purchaseData.transactionId}`,
      [
        {
          text: 'Great!',
          style: 'default',
        },
      ]
    );
  };

  const handleConnectWallet = async () => {
    try {
      console.log('🔗 Connecting wallet...');
      const address = await connectWallet('polygon');

      Alert.alert(
        'Wallet Connected! ✅',
        `Connected to: ${address.slice(0, 6)}...${address.slice(-4)}`,
        [
          {
            text: 'Great!',
            style: 'default',
          },
        ]
      );
    } catch (error) {
      console.error('❌ Failed to connect wallet:', error);
      Alert.alert(
        'Connection Failed',
        'Failed to connect wallet. Please try again.',
        [
          {
            text: 'OK',
            style: 'default',
          },
        ]
      );
    }
  };

  const handleCloseBuyBezy = () => {
    setShowBuyBezyModal(false);
  };

  const handleCloseStripeModal = () => {
    setShowStripeModal(false);
  };

  const handleStripePaymentSuccess = async (result: { transaction_id?: string; bezy_tokens?: number }) => {
    setShowStripeModal(false);

    // Refetch balance to get updated data
    if (refetchBalance) {
      await refetchBalance();
    }

    Alert.alert(
      'Payment Successful! 🎉',
      `You've successfully purchased ${result.bezy_tokens || parseInt(purchaseAmount)} BEZY tokens!\n\nTransaction ID: ${result.transaction_id}`,
      [
        {
          text: 'Great!',
          style: 'default',
        },
      ]
    );
  };

  const handlePurchaseBezy = async () => {
    if (!wallet.connected || !wallet.address) {
      Alert.alert('Error', 'Wallet not connected');
      return;
    }

    try {
      console.log('💰 Creating payment stream for BEZY purchase...');

      // Create a payment stream to the BEZY treasury
      // This simulates buying BEZY tokens with USDC
      const treasuryAddress = '0x742d35cc6c3c7532c5c7eb1fd8e8cf7e7c7c8c8c'; // Mock treasury address
      const tokenAmount = parseFloat(purchaseAmount);
      const pricePerToken = 0.01; // 1 BEZY = 0.01 USDC
      const totalCost = tokenAmount * pricePerToken;

      // Create payment stream for the purchase
      await createStream(
        'bezy_purchase', // content_id
        treasuryAddress, // artist/treasury address
        totalCost / 60, // price per second (assume 1 minute transaction)
        60 // duration in seconds
      );

      setShowBuyBezyModal(false);

      Alert.alert(
        'Purchase Initiated! 🚀',
        `Payment stream created for ${tokenAmount} BEZY tokens (${totalCost.toFixed(4)} USDC).\n\nTokens will be credited to your wallet shortly.`,
        [
          {
            text: 'View Transaction',
            onPress: () => {
              // In production, this would open a block explorer
              console.log('View transaction details');
            },
          },
          {
            text: 'Done',
            style: 'default',
          },
        ]
      );
    } catch (error) {
      console.error('❌ Failed to purchase BEZY:', error);
      Alert.alert(
        'Purchase Failed',
        'Failed to create payment stream. Please try again.',
        [
          {
            text: 'OK',
            style: 'default',
          },
        ]
      );
    }
  };

  const handleCopyPoolAddress = async () => {
    if (generatedPool) {
      try {
        setPoolCopied(true);
        // In a real app, this would use React Native Clipboard API
        setTimeout(() => setPoolCopied(false), 2000);

        // If coming from StreamingPayments guided mode, navigate back with pool address
        if (isGuidedMode && route?.params?.addressType === 'pool') {
          console.log('📍 Navigating back to StreamingPayments with pool address');
          navigation?.navigate('Support', {
            screen: 'StreamingPayments',
            params: {
              poolAddressFromBezy: generatedPool.address,
            },
          });
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to copy address');
      }
    }
  };

  const handleCopyMemberAddress = async () => {
    if (generatedPool) {
      try {
        setMemberCopied(true);
        // In a real app, this would use React Native Clipboard API
        setTimeout(() => setMemberCopied(false), 2000);

        // If coming from StreamingPayments guided mode, navigate back with member address
        if (isGuidedMode && route?.params?.addressType === 'member') {
          console.log('📍 Navigating back to StreamingPayments with member address');
          navigation?.navigate('Support', {
            screen: 'StreamingPayments',
            params: {
              memberAddressFromBezy: generatedPool.memberAddress,
            },
          });
        }
      } catch (error) {
        Alert.alert('Error', 'Failed to copy address');
      }
    }
  };

  const glowStyle = {
    opacity: glowAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 0.6],
    }),
    shadowOpacity: glowAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 0.8],
    }),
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
            style={[
              styles.buyBezyButton,
              !user && styles.buyBezyButtonDisconnected
            ]}
            onPress={handleBuyBezy}
            disabled={userLoading}
          >
            {userLoading ? (
              <ActivityIndicator size="small" color={colors.background.primary} />
            ) : (
              <Text style={styles.buyBezyButtonText}>
                {user ? 'Buy BEZY' : 'Login to Buy BEZY'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Token Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0 SOL</Text>
            <Text style={styles.statLabel}>Floor Price</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>0.016 SOL</Text>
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

        {/* Launch Pool Button */}
        <Animated.View style={[isGuidedMode && glowStyle]}>
          <TouchableOpacity
            style={[
              styles.launchButton,
              isGuidedMode && styles.launchButtonGlowing
            ]}
            onPress={handleLaunchPool}
          >
            <Text style={styles.launchButtonText}>
              {isGuidedMode ? '✨ Launch Pool' : 'Launch Pool'}
            </Text>
          </TouchableOpacity>
        </Animated.View>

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

        {/* User Status & BEZY Balance */}
        {user && (
          <View style={styles.walletStatusContainer}>
            <Text style={styles.walletStatusTitle}>
              {isHealthy ? '🟢 Connected to Backend' : '🔴 Backend Offline'}
            </Text>
            <Text style={styles.walletStatusAddress}>
              {user.email || user.username || 'User'}
            </Text>
            {bezyBalance && !balanceLoading && (
              <View style={styles.balanceInfo}>
                <Text style={styles.walletStatusBalance}>
                  BEZY Balance: {bezyBalance.balance.toFixed(2)}
                </Text>
                <Text style={styles.walletStatusSubtext}>
                  Total Earned: {bezyBalance.total_earned.toFixed(2)} | Spent: {bezyBalance.total_spent.toFixed(2)}
                </Text>
              </View>
            )}
            {balanceLoading && (
              <ActivityIndicator size="small" color={colors.brand.accent} style={{ marginTop: 8 }} />
            )}
            {bezyPrice && (
              <Text style={styles.walletStatusSubtext}>
                Current Price: ${bezyPrice.price_usd.toFixed(2)} per BEZY
              </Text>
            )}
          </View>
        )}

        {/* Buy Bezy Button - Bottom */}
        <View style={styles.bottomButtonContainer}>
          <TouchableOpacity
            style={[
              styles.buyBezyButton,
              styles.buyBezyButtonBottom,
              !user && styles.buyBezyButtonDisconnected
            ]}
            onPress={handleBuyBezy}
            disabled={userLoading}
          >
            {userLoading ? (
              <ActivityIndicator size="small" color={colors.background.primary} />
            ) : (
              <Text style={styles.buyBezyButtonText}>
                {user ? 'Buy BEZY' : 'Login to Buy BEZY'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Launch Pool Modal */}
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
              <Text style={styles.modalTitle}>Launch Pool</Text>
              <TouchableOpacity style={styles.modalCloseButton} onPress={handleCloseModal}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <ScrollView style={styles.modalBody}>
              {/* Pool Address Section */}
              {generatedPool && (
                <View style={styles.poolAddressSection}>
                  <Text style={styles.modalSectionTitle}>🏊 Generated Pool Addresses</Text>
                  <Text style={styles.modalDescription}>
                    Your streaming pool and member addresses have been generated and are ready to use in the Streaming Payments module.
                  </Text>

                  {/* Pool Address Card */}
                  <View style={[styles.poolAddressCard, { backgroundColor: colors.background.card }]}>
                    <View style={styles.poolAddressHeader}>
                      <View>
                        <Text style={[styles.poolAddressLabel, { color: colors.text.secondary }]}>Pool Address</Text>
                        <Text style={[styles.poolAddressType, { color: colors.brand.accent }]}>
                          {generatedPool.tokenProgram === 'token-2022' ? '⭐ Token-2022' : '💰 SPL Token'}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.copyButton, { backgroundColor: poolCopied ? colors.brand.success : colors.brand.accent }]}
                        onPress={handleCopyPoolAddress}
                      >
                        <Ionicons
                          name={poolCopied ? 'checkmark' : 'copy'}
                          size={16}
                          color={colors.background.primary}
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.addressBox, { backgroundColor: colors.background.tertiary }]}>
                      <Text style={[styles.poolAddress, { color: colors.text.primary }]} selectable>
                        {generatedPool.address}
                      </Text>
                    </View>
                  </View>

                  {/* Member Address Card */}
                  <View style={[styles.poolAddressCard, { backgroundColor: colors.background.card, marginTop: spacing.md }]}>
                    <View style={styles.poolAddressHeader}>
                      <View>
                        <Text style={[styles.poolAddressLabel, { color: colors.text.secondary }]}>Member Address</Text>
                        <Text style={[styles.poolAddressType, { color: colors.brand.secondary }]}>
                          👤 Creator
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.copyButton, { backgroundColor: memberCopied ? colors.brand.success : colors.brand.secondary }]}
                        onPress={handleCopyMemberAddress}
                      >
                        <Ionicons
                          name={memberCopied ? 'checkmark' : 'copy'}
                          size={16}
                          color={colors.background.primary}
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={[styles.addressBox, { backgroundColor: colors.background.tertiary }]}>
                      <Text style={[styles.poolAddress, { color: colors.text.primary }]} selectable>
                        {generatedPool.memberAddress}
                      </Text>
                    </View>
                  </View>

                  {/* Pool Metadata */}
                  <View style={styles.poolMeta}>
                    <View style={styles.metaItem}>
                      <Text style={[styles.metaLabel, { color: colors.text.secondary }]}>Type</Text>
                      <Text style={[styles.metaValue, { color: colors.text.primary }]}>
                        {generatedPool.type.charAt(0).toUpperCase() + generatedPool.type.slice(1)}
                      </Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Text style={[styles.metaLabel, { color: colors.text.secondary }]}>Status</Text>
                      <Text style={[styles.metaValue, { color: colors.brand.success }]}>
                        {generatedPool.status}
                      </Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Text style={[styles.metaLabel, { color: colors.text.secondary }]}>Created</Text>
                      <Text style={[styles.metaValue, { color: colors.text.primary }]}>
                        {new Date(generatedPool.createdAt).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Divider */}
              <View style={styles.divider} />

              {/* How to Use Instructions */}
              <View style={styles.instructionsSection}>
                <Text style={styles.modalSectionTitle}>📋 How to Use Your Addresses</Text>
                <Text style={styles.modalDescription}>
                  Follow these steps to use your pool and member addresses in Streaming Payments:
                </Text>

                <View style={styles.instructionStep}>
                  <View style={[styles.stepNumber, { backgroundColor: colors.brand.accent }]}>
                    <Text style={styles.stepNumberText}>1</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={[styles.stepTitle, { color: colors.text.primary }]}>Copy Addresses</Text>
                    <Text style={[styles.stepDescription, { color: colors.text.secondary }]}>
                      Use the copy buttons above to copy both addresses to clipboard
                    </Text>
                  </View>
                </View>

                <View style={styles.instructionStep}>
                  <View style={[styles.stepNumber, { backgroundColor: colors.brand.accent }]}>
                    <Text style={styles.stepNumberText}>2</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={[styles.stepTitle, { color: colors.text.primary }]}>Go to Streaming Payments</Text>
                    <Text style={[styles.stepDescription, { color: colors.text.secondary }]}>
                      Navigate to Support Screen → Streaming Payments
                    </Text>
                  </View>
                </View>

                <View style={styles.instructionStep}>
                  <View style={[styles.stepNumber, { backgroundColor: colors.brand.accent }]}>
                    <Text style={styles.stepNumberText}>3</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={[styles.stepTitle, { color: colors.text.primary }]}>Paste Pool Address</Text>
                    <Text style={[styles.stepDescription, { color: colors.text.secondary }]}>
                      Paste the pool address into the Pool Address field
                    </Text>
                  </View>
                </View>

                <View style={styles.instructionStep}>
                  <View style={[styles.stepNumber, { backgroundColor: colors.brand.accent }]}>
                    <Text style={styles.stepNumberText}>4</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={[styles.stepTitle, { color: colors.text.primary }]}>Connect to Pool</Text>
                    <Text style={[styles.stepDescription, { color: colors.text.secondary }]}>
                      Click "Connect to Pool" to activate streaming payments
                    </Text>
                  </View>
                </View>

                {/* Address Info Card */}
                <View style={[styles.infoCard, { backgroundColor: colors.brand.accent + '15' }]}>
                  <View style={{ flexDirection: 'row', marginBottom: spacing.sm }}>
                    <Text style={{ fontSize: 20, marginRight: spacing.sm }}>🏊</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.infoCardTitle, { color: colors.text.primary }]}>Pool Address</Text>
                      <Text style={[styles.infoCardText, { color: colors.text.secondary }]}>
                        Unique identifier for your streaming pool
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.infoCard, { backgroundColor: colors.brand.secondary + '15' }]}>
                  <View style={{ flexDirection: 'row' }}>
                    <Text style={{ fontSize: 20, marginRight: spacing.sm }}>👤</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.infoCardTitle, { color: colors.text.primary }]}>Member Address</Text>
                      <Text style={[styles.infoCardText, { color: colors.text.secondary }]}>
                        Identifies you as the creator/pool manager
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Divider */}
              <View style={styles.divider} />

              {/* BEZY Burn/Airdrop Section */}
              <View style={styles.burnAirdropSection}>
                <Text style={styles.modalSectionTitle}>🔥 BEZY Burn → Solana Airdrop</Text>
                <Text style={styles.modalDescription}>
                  Burn 4,000 BEZY tokens on SAGA and receive 40,000 BEZY tokens on Solana (10x multiplier!)
                </Text>

                {/* Eligibility Status */}
                {burnEligible ? (
                  <View style={[styles.eligibilityCard, { backgroundColor: colors.brand.success + '20' }]}>
                    <Text style={[styles.eligibilityText, { color: colors.brand.success }]}>
                      ✅ Eligible! You have {sagaBalance} BEZY tokens
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.eligibilityCard, { backgroundColor: colors.brand.orange + '20' }]}>
                    <Text style={[styles.eligibilityText, { color: colors.brand.orange }]}>
                      ❌ Need {requiredBalance} BEZY tokens (You have {sagaBalance})
                    </Text>
                  </View>
                )}

                {/* Solana Wallet Connection */}
                <View style={styles.walletSection}>
                  <Text style={styles.walletSectionTitle}>Connect Solana Wallet</Text>
                  {solanaWallet ? (
                    <View style={styles.connectedWallet}>
                      <Text style={styles.walletAddress}>
                        Connected: {solanaWallet.address.slice(0, 8)}...{solanaWallet.address.slice(-6)}
                      </Text>
                      <TouchableOpacity
                        style={styles.disconnectButton}
                        onPress={disconnectSolanaWallet}
                      >
                        <Text style={styles.disconnectText}>Disconnect</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.connectWalletButton, connectingSolana && styles.connectingButton]}
                      onPress={connectSolanaWallet}
                      disabled={connectingSolana}
                    >
                      <Text style={styles.connectWalletText}>
                        {connectingSolana ? 'Connecting...' : '📱 Connect Solana Wallet'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Burn/Airdrop Button */}
                <TouchableOpacity
                  style={[
                    styles.burnAirdropButton,
                    (!burnEligible || !solanaWallet || processingBurnAirdrop) && styles.disabledButton
                  ]}
                  onPress={async () => {
                    if (burnEligible && solanaWallet && wallet?.address) {
                      try {
                        await initiateBurnAirdrop(wallet.address, solanaWallet.address);
                      } catch (error) {
                        console.error('Burn/airdrop failed:', error);
                      }
                    }
                  }}
                  disabled={!burnEligible || !solanaWallet || processingBurnAirdrop}
                >
                  <Text style={styles.burnAirdropButtonText}>
                    {processingBurnAirdrop
                      ? '🔥 Processing Burn/Airdrop...'
                      : '🔥 Burn 4,000 BEZY → Airdrop 40,000 BEZY'
                    }
                  </Text>
                </TouchableOpacity>

                {/* Result Display */}
                {burnAirdropResult && (
                  <View style={[
                    styles.resultCard,
                    { backgroundColor: burnAirdropResult.success ? colors.brand.success + '20' : colors.brand.error + '20' }
                  ]}>
                    {burnAirdropResult.success ? (
                      <>
                        <Text style={[styles.resultTitle, { color: colors.brand.success }]}>
                          🎉 Burn/Airdrop Successful!
                        </Text>
                        <Text style={styles.resultText}>
                          Burn TX: {burnAirdropResult.burn_transaction_id?.slice(0, 20)}...
                        </Text>
                        <Text style={styles.resultText}>
                          Airdrop TX: {burnAirdropResult.airdrop_transaction_id?.slice(0, 20)}...
                        </Text>
                      </>
                    ) : (
                      <>
                        <Text style={[styles.resultTitle, { color: colors.brand.error }]}>
                          ❌ Burn/Airdrop Failed
                        </Text>
                        <Text style={styles.resultText}>
                          {burnAirdropResult.error}
                        </Text>
                      </>
                    )}
                    <TouchableOpacity
                      style={styles.clearResultButton}
                      onPress={clearBurnAirdropResult}
                    >
                      <Text style={styles.clearResultText}>Clear</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Divider */}
              <View style={styles.divider} />

              {/* Launch Pools on SoundMoney Section */}
              <View style={styles.farcasterSection}>
                <Text style={styles.modalSectionTitle}>Launch Pools on SoundMoney</Text>
                <Text style={styles.modalDescription}>
                  Create a Pool on SoundMoney with your Pool Address and Member Address.
                </Text>

                <Text style={styles.modalSectionTitle}>Your Pool Information</Text>
                <View style={styles.modalList}>
                  <Text style={styles.modalListItem}>• Pool Address (copied above)</Text>
                  <Text style={styles.modalListItem}>• Member Address (copied above)</Text>
                  <Text style={styles.modalListItem}>• Pool Type (Streaming, Staking, or Liquidity)</Text>
                  <Text style={styles.modalListItem}>• Token Program (SPL Token or Token-2022)</Text>
                </View>

                <Text style={styles.modalSectionTitle}>What Happens Next</Text>
                <Text style={styles.modalDescription}>
                  Use your Pool Address in the Streaming Payments section to connect and start streaming payments. Your Member Address identifies you as the pool creator and manager.
                </Text>
              </View>
            </ScrollView>

            {/* Modal Action Button */}
            <TouchableOpacity style={styles.modalActionButton} onPress={handleLaunchComplete}>
              <Text style={styles.modalActionText}>Launch Pool on SoundMoney</Text>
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

            {/* Purchase Amount Selection */}
            <View style={styles.purchaseSection}>
              <Text style={styles.purchaseSectionTitle}>Purchase Amount</Text>
              <View style={styles.amountInputContainer}>
                <TouchableOpacity
                  style={[styles.amountButton, purchaseAmount === '50' && styles.amountButtonActive]}
                  onPress={() => setPurchaseAmount('50')}
                >
                  <Text style={[styles.amountButtonText, purchaseAmount === '50' && styles.amountButtonTextActive]}>50 BEZY</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.amountButton, purchaseAmount === '100' && styles.amountButtonActive]}
                  onPress={() => setPurchaseAmount('100')}
                >
                  <Text style={[styles.amountButtonText, purchaseAmount === '100' && styles.amountButtonTextActive]}>100 BEZY</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.amountButton, purchaseAmount === '500' && styles.amountButtonActive]}
                  onPress={() => setPurchaseAmount('500')}
                >
                  <Text style={[styles.amountButtonText, purchaseAmount === '500' && styles.amountButtonTextActive]}>500 BEZY</Text>
                </TouchableOpacity>
              </View>

              {/* Cost Display */}
              <View style={styles.costDisplayContainer}>
                <Text style={styles.costDisplayText}>
                  Total Cost: {(parseFloat(purchaseAmount) * 0.01).toFixed(4)} USDC
                </Text>
                <Text style={styles.costDisplaySubtext}>
                  1 BEZY = 0.01 USDC
                </Text>
              </View>
            </View>

            {/* Wallet Status in Modal */}
            {wallet.connected ? (
              <View style={styles.modalWalletSection}>
                <Text style={styles.modalWalletTitle}>Connected Wallet</Text>
                <Text style={styles.modalWalletAddress}>
                  {wallet.address?.slice(0, 8)}...{wallet.address?.slice(-6)}
                </Text>
              </View>
            ) : (
              <View style={styles.modalWalletSection}>
                <Text style={styles.modalWalletDisconnected}>Wallet not connected</Text>
              </View>
            )}

            {/* Buy BEZY Button */}
            <TouchableOpacity
              style={[
                styles.buyBezyMainButton,
                (!wallet.connected || blockchainLoading) && styles.buyBezyMainButtonDisabled
              ]}
              onPress={handlePurchaseBezy}
              disabled={!wallet.connected || blockchainLoading}
            >
              {blockchainLoading ? (
                <ActivityIndicator size="small" color={colors.background.primary} />
              ) : (
                <Text style={styles.buyBezyMainButtonText}>
                  {wallet.connected ? `Buy ${purchaseAmount} BEZY` : 'Connect Wallet First'}
                </Text>
              )}
            </TouchableOpacity>

            {/* Payment Method Info */}
            <Text style={styles.stripeInfo}>
              {wallet.connected
                ? 'Payments via Superfluid streaming on Polygon'
                : 'Connect wallet to enable crypto payments'
              }
            </Text>
          </View>
        </View>
      </Modal>

      {/* Stripe Payment Modal */}
      <StripePaymentModal
        visible={showStripeModal}
        onClose={handleCloseStripeModal}
        onSuccess={handleStripePaymentSuccess}
        amount={parseFloat(purchaseAmount)}
        userEmail={user?.email || ''}
      />

      {/* Login Required Modal */}
      <LoginRequiredModal
        visible={showLoginRequired}
        onClose={() => setShowLoginRequired(false)}
        onLoginPress={handleLoginComplete}
        title="Login to Buy BEZY"
        message="Create an account to purchase BEZY tokens and unlock all premium features."
      />

      {/* Enhanced Payment Modal */}
      <EnhancedPaymentModal
        visible={showEnhancedPaymentModal}
        onClose={() => setShowEnhancedPaymentModal(false)}
        onSuccess={handlePaymentSuccess}
        userEmail={user?.email || ''}
      />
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
  launchButtonGlowing: {
    shadowColor: colors.brand.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 12,
    elevation: 8,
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
    maxHeight: 400,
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
  poolAddressSection: {
    marginBottom: spacing.lg,
  },
  poolAddressCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  poolAddressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  poolAddressLabel: {
    ...typography.caption,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  poolAddressType: {
    ...typography.body,
    fontWeight: '700',
  },
  copyButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressBox: {
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  poolAddress: {
    ...typography.body,
    fontFamily: 'monospace',
    fontWeight: '600',
    fontSize: 12,
  },
  poolMeta: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
    paddingTop: spacing.md,
  },
  metaItem: {
    alignItems: 'center',
  },
  metaLabel: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  metaValue: {
    ...typography.body,
    fontWeight: '600',
  },
  // Instructions Section Styles
  instructionsSection: {
    marginBottom: spacing.lg,
  },
  instructionStep: {
    flexDirection: 'row',
    marginBottom: spacing.lg,
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    marginTop: spacing.xs,
  },
  stepNumberText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  stepDescription: {
    ...typography.caption,
    lineHeight: 20,
  },
  infoCard: {
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.md,
  },
  infoCardTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  infoCardText: {
    ...typography.caption,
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
  // Wallet Status Styles
  walletStatusContainer: {
    backgroundColor: colors.background.card,
    marginHorizontal: spacing.xl,
    marginBottom: spacing.lg,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
  },
  walletStatusTitle: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  walletStatusAddress: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  walletStatusStreams: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '400',
  },
  // Button Variants
  buyBezyButtonDisconnected: {
    backgroundColor: colors.background.tertiary,
  },
  buyBezyMainButtonDisabled: {
    backgroundColor: colors.background.tertiary,
    opacity: 0.6,
  },
  // Purchase Section Styles
  purchaseSection: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  purchaseSectionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  amountInputContainer: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  amountButton: {
    flex: 1,
    backgroundColor: colors.background.card,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  amountButtonActive: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  amountButtonText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
    fontSize: 14,
  },
  amountButtonTextActive: {
    color: colors.background.primary,
    fontWeight: '700',
  },
  costDisplayContainer: {
    backgroundColor: colors.background.tertiary,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  costDisplayText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  costDisplaySubtext: {
    ...typography.caption,
    color: colors.text.secondary,
    fontWeight: '400',
  },
  // Modal Wallet Section
  modalWalletSection: {
    backgroundColor: colors.background.card,
    marginHorizontal: spacing.xl,
    marginVertical: spacing.md,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalWalletTitle: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  modalWalletAddress: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '500',
  },
  modalWalletDisconnected: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '400',
  },
  // Balance Info Styles
  balanceInfo: {
    marginTop: spacing.sm,
    alignItems: 'center',
  },
  walletStatusBalance: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  walletStatusSubtext: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  // Burn/Airdrop Styles
  burnAirdropSection: {
    marginBottom: spacing.lg,
  },
  eligibilityCard: {
    padding: spacing.md,
    borderRadius: 8,
    marginVertical: spacing.sm,
  },
  eligibilityText: {
    ...typography.body,
    fontWeight: '600',
    textAlign: 'center',
  },
  walletSection: {
    marginVertical: spacing.md,
  },
  walletSectionTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  connectedWallet: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background.card,
    padding: spacing.md,
    borderRadius: 8,
  },
  walletAddress: {
    ...typography.body,
    color: colors.brand.accent,
    fontWeight: '500',
    flex: 1,
  },
  disconnectButton: {
    backgroundColor: colors.brand.orange,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  disconnectText: {
    ...typography.caption,
    color: colors.background.primary,
    fontWeight: '600',
  },
  connectWalletButton: {
    backgroundColor: colors.brand.primary,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  connectingButton: {
    backgroundColor: colors.brand.primary,
    opacity: 0.6,
  },
  connectWalletText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '600',
  },
  burnAirdropButton: {
    backgroundColor: colors.brand.accent,
    padding: spacing.lg,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  disabledButton: {
    backgroundColor: colors.background.tertiary,
    opacity: 0.5,
  },
  burnAirdropButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
    fontSize: 16,
    textAlign: 'center',
  },
  resultCard: {
    padding: spacing.lg,
    borderRadius: 8,
    marginVertical: spacing.sm,
  },
  resultTitle: {
    ...typography.body,
    fontWeight: '700',
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  resultText: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  clearResultButton: {
    backgroundColor: colors.background.tertiary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    alignSelf: 'center',
    marginTop: spacing.sm,
  },
  clearResultText: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border.primary,
    marginVertical: spacing.lg,
    opacity: 0.3,
  },
  farcasterSection: {
    marginTop: spacing.md,
  },
});
