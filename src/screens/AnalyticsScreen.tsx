import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import Svg, { Path, Circle, Text as SvgText } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

interface AnalyticsScreenProps {
  navigation?: any;
}

interface AudienceSegment {
  label: string;
  percentage: number;
  count: number;
  color: string;
}

export const AnalyticsScreen: React.FC<AnalyticsScreenProps> = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState<'Overview' | 'Segments' | 'Demograph'>('Segments');

  const totalListeners = 12493;
  const activeAudience = {
    percentage: 33,
    streams: 60,
    merchSales: 80
  };

  const audienceSegments: AudienceSegment[] = [
    {
      label: 'super listeners',
      percentage: 1,
      count: 148,
      color: '#FF6B35'
    },
    {
      label: 'moderate listeners',
      percentage: 18,
      count: 2285,
      color: '#FF00FF'
    },
    {
      label: 'light listeners',
      percentage: 81,
      count: 10060,
      color: '#00FF88'
    }
  ];

  const chartData = [
    { label: 'Active Audience', percentage: 2, color: '#00D9FF' },
    { label: 'Previously Active', percentage: 22, color: '#FF6B35' },
    { label: 'Programmed', percentage: 76, color: '#00FF88' }
  ];

  const createDonutChart = () => {
    const size = 200;
    const strokeWidth = 20;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * Math.PI * 2;
    const center = size / 2;

    let cumulativePercentage = 0;

    return chartData.map((segment, index) => {
      const strokeDasharray = `${(segment.percentage / 100) * circumference} ${circumference}`;
      const strokeDashoffset = -((cumulativePercentage / 100) * circumference);

      cumulativePercentage += segment.percentage;

      return (
        <Circle
          key={index}
          cx={center}
          cy={center}
          r={radius}
          stroke={segment.color}
          strokeWidth={strokeWidth}
          strokeDasharray={strokeDasharray}
          strokeDashoffset={strokeDashoffset}
          fill="transparent"
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
      );
    });
  };

  const renderTabButton = (tab: 'Overview' | 'Segments' | 'Demograph') => (
    <TouchableOpacity
      key={tab}
      style={[
        styles.tabButton,
        activeTab === tab && styles.activeTabButton
      ]}
      onPress={() => setActiveTab(tab)}
    >
      <Text style={[
        styles.tabButtonText,
        activeTab === tab && styles.activeTabButtonText
      ]}>
        {tab}
      </Text>
    </TouchableOpacity>
  );

  const renderIconButton = (icon: string, isActive = false) => (
    <TouchableOpacity
      style={[
        styles.iconButton,
        isActive && styles.activeIconButton
      ]}
    >
      <Text style={[
        styles.iconText,
        isActive && styles.activeIconText
      ]}>
        {icon}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation?.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>AUDIENCE</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Tab Navigation */}
        <View style={styles.tabContainer}>
          {(['Overview', 'Segments', 'Demograph'] as const).map(renderTabButton)}
        </View>

        {/* Active Audience Summary */}
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryText}>
            You have <Text style={styles.summaryNumber}>{totalListeners.toLocaleString()}</Text> listeners in your{' '}
            <Text style={styles.activeAudienceText}>active audience.</Text>
          </Text>
        </View>

        {/* About This Segment */}
        <View style={styles.segmentInfoContainer}>
          <Text style={styles.segmentInfoTitle}>About this segment</Text>
          <Text style={styles.segmentInfoText}>
            These are valuable listeners who have intentionally streamed your music in the past 28
            days from active sources like your artist profile, album and release pages, and their own library
            and playlists.
          </Text>

          {/* Segment Breakdown */}
          <View style={styles.segmentBreakdown}>
            {audienceSegments.map((segment, index) => (
              <View key={index} style={styles.segmentRow}>
                <View style={styles.segmentLeft}>
                  <View style={[styles.segmentDot, { backgroundColor: segment.color }]} />
                  <Text style={styles.segmentLabel}>
                    {segment.percentage}% {segment.label} ({segment.count.toLocaleString()})
                  </Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={styles.segmentFooterText}>
            Listeners in this audience make up {activeAudience.percentage}% of a total audience but about{' '}
            {activeAudience.streams}% of streams and {activeAudience.merchSales}% of merch sales on Spotify, on average.
            It's important to engage them so they keep listening and remain in your active audience.
          </Text>
        </View>

        {/* Icon Navigation */}
        <View style={styles.iconNavigation}>
          {renderIconButton('👥')}
          {renderIconButton('🔊')}
          {renderIconButton('💬')}
          {renderIconButton('📧')}
          {renderIconButton('🔥', true)}
        </View>

        {/* Donut Chart */}
        <View style={styles.chartContainer}>
          <Svg width={200} height={200} style={styles.chart}>
            {createDonutChart()}
          </Svg>

          {/* Chart Legend */}
          <View style={styles.chartLegend}>
            {chartData.map((item, index) => (
              <View key={index} style={styles.legendItem}>
                <Text style={styles.legendPercentage}>{item.percentage}% {item.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xl,
    paddingBottom: spacing.lg,
  },
  headerTitle: {
    ...typography.h1,
    color: colors.text.primary,
    fontWeight: '800',
    letterSpacing: 2,
    flex: 1,
    textAlign: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  tabButton: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    marginRight: spacing.sm,
    borderRadius: 20,
    backgroundColor: colors.background.secondary,
  },
  activeTabButton: {
    backgroundColor: colors.text.primary,
  },
  tabButtonText: {
    ...typography.body,
    color: colors.text.secondary,
    fontWeight: '600',
  },
  activeTabButtonText: {
    color: colors.background.primary,
  },
  summaryContainer: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xl,
  },
  summaryText: {
    ...typography.body,
    color: colors.text.primary,
    lineHeight: 24,
  },
  summaryNumber: {
    color: colors.text.primary,
    fontWeight: '700',
  },
  activeAudienceText: {
    color: colors.brand.accent,
    fontWeight: '600',
  },
  segmentInfoContainer: {
    backgroundColor: colors.background.card,
    margin: spacing.lg,
    borderRadius: 16,
    padding: spacing.xl,
  },
  segmentInfoTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  segmentInfoText: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  segmentBreakdown: {
    marginBottom: spacing.xl,
  },
  segmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  segmentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  segmentDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.md,
  },
  segmentLabel: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  segmentFooterText: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 22,
  },
  iconNavigation: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    marginVertical: spacing.xl,
    gap: spacing.lg,
  },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIconButton: {
    backgroundColor: colors.brand.orange,
  },
  iconText: {
    fontSize: 20,
  },
  activeIconText: {
    fontSize: 20,
  },
  chartContainer: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.lg,
  },
  chart: {
    marginBottom: spacing.lg,
  },
  chartLegend: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  legendPercentage: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
});