/**
 * AI Recommendation Card
 * Displays AI-powered trading recommendations and analysis
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, typography } from '../theme/colors';
import {
  ArtistCoinAnalysis,
  TradeParameters,
  TradingSignals,
} from '../services/aiTradingService';

interface AIRecommendationCardProps {
  analysis: ArtistCoinAnalysis | null;
  parameters: TradeParameters | null;
  signals: TradingSignals | null;
  loading?: boolean;
}

export const AIRecommendationCard: React.FC<AIRecommendationCardProps> = ({
  analysis,
  parameters,
  signals,
  loading = false,
}) => {
  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background.card }]}>
        <ActivityIndicator size="large" color={colors.brand.accent} />
        <Text style={[styles.loadingText, { color: colors.text.secondary }]}>
          Analyzing market conditions...
        </Text>
      </View>
    );
  }

  if (!analysis) {
    return null;
  }

  const sentimentColor =
    analysis.sentiment === 'bullish'
      ? '#00D9FF'
      : analysis.sentiment === 'bearish'
      ? '#FF6B6B'
      : '#FFB800';

  const actionColor = analysis.recommendation.action === 'buy' ? '#00D9FF' : '#FF6B6B';

  return (
    <View style={[styles.container, { backgroundColor: colors.background.card }]}>
      {/* Header */}
      <LinearGradient
        colors={[sentimentColor + '30', sentimentColor + '10']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={[styles.headerLabel, { color: colors.text.secondary }]}>
            🤖 AI Analysis
          </Text>
          <Text style={[styles.sentimentBadge, { color: sentimentColor }]}>
            {analysis.sentiment.toUpperCase()}
          </Text>
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Recommendation Section */}
        <View style={styles.section}>
          <View style={styles.recommendationBox}>
            <Text style={[styles.action, { color: actionColor }]}>
              {analysis.recommendation.action === 'buy' ? '📈' : '📉'}{' '}
              {analysis.recommendation.action.toUpperCase()}
            </Text>
            <Text style={[styles.confidence, { color: colors.text.secondary }]}>
              Confidence: {Math.round(analysis.recommendation.confidence * 100)}%
            </Text>
          </View>

          <Text
            style={[
              styles.reasoning,
              { color: colors.text.primary, marginTop: spacing.md },
            ]}
          >
            {analysis.recommendation.reasoning}
          </Text>
        </View>

        {/* Market Metrics */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
            Market Metrics
          </Text>

          <View style={styles.metricsGrid}>
            <MetricBox
              label="Volatility"
              value={`${(analysis.volatility * 100).toFixed(1)}%`}
              color={analysis.volatility > 0.7 ? '#FF6B6B' : colors.brand.accent}
            />
            <MetricBox
              label="Buy Pressure"
              value={`${Math.round(analysis.buyPressure)}%`}
              color={colors.brand.accent}
            />
            <MetricBox
              label="Sell Pressure"
              value={`${Math.round(analysis.sellPressure)}%`}
              color="#FF6B6B"
            />
            <MetricBox
              label="Liquidity"
              value={`$${(analysis.liquidity / 1000).toFixed(0)}k`}
              color={colors.brand.accent}
            />
          </View>
        </View>

        {/* Trading Signals */}
        {signals && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Trading Signals
            </Text>

            {signals.signals.map((signal, index) => (
              <View key={index} style={styles.signalItem}>
                <View style={styles.signalHeader}>
                  <Text style={[styles.signalName, { color: colors.text.primary }]}>
                    {signal.name}
                  </Text>
                  <Text style={[styles.signalValue, { color: colors.brand.accent }]}>
                    {signal.value.toFixed(1)}%
                  </Text>
                </View>
                <View style={styles.signalBar}>
                  <View
                    style={[
                      styles.signalProgress,
                      {
                        width: `${signal.value}%`,
                        backgroundColor: colors.brand.accent,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.signalInterpretation, { color: colors.text.secondary }]}>
                  {signal.interpretation}
                </Text>
              </View>
            ))}

            <View style={styles.overallScoreBox}>
              <Text style={[styles.overallLabel, { color: colors.text.secondary }]}>
                Overall Score
              </Text>
              <Text
                style={[
                  styles.overallScore,
                  { color: signals.overallScore > 60 ? colors.brand.accent : '#FFB800' },
                ]}
              >
                {signals.overallScore.toFixed(1)}/100
              </Text>
            </View>
          </View>
        )}

        {/* Trade Parameters */}
        {parameters && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>
              Recommended Parameters
            </Text>

            <ParameterRow
              label="Position Size"
              value={`$${parameters.recommendedPositionSize}`}
            />
            <ParameterRow
              label="Slippage Tolerance"
              value={`${(parameters.recommendedSlippage * 100).toFixed(2)}%`}
            />
            <ParameterRow
              label="Entry Price"
              value={`$${parameters.entryPrice.toFixed(6)}`}
            />
            <ParameterRow
              label="Exit Price"
              value={`$${parameters.exitPrice.toFixed(6)}`}
            />
            <ParameterRow
              label="Stop Loss"
              value={`$${parameters.stopLoss.toFixed(6)}`}
            />
            <ParameterRow
              label="Risk/Reward Ratio"
              value={`1:${parameters.riskRewardRatio.toFixed(2)}`}
              color={parameters.riskRewardRatio > 2 ? colors.brand.accent : '#FFB800'}
            />
          </View>
        )}

        {/* Disclaimer */}
        <View style={[styles.disclaimerBox, { backgroundColor: '#FFB80015' }]}>
          <Text style={[styles.disclaimerText, { color: colors.text.secondary }]}>
            ⚠️ AI recommendations are based on market analysis and should not be considered
            financial advice. Always do your own research and consider your risk tolerance
            before trading.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

// Helper Components

const MetricBox: React.FC<{ label: string; value: string; color: string }> = ({
  label,
  value,
  color,
}) => (
  <View style={[styles.metricBox, { backgroundColor: color + '20', borderColor: color }]}>
    <Text style={[styles.metricLabel, { color: colors.text.secondary }]}>{label}</Text>
    <Text style={[styles.metricValue, { color }]}>{value}</Text>
  </View>
);

const ParameterRow: React.FC<{ label: string; value: string; color?: string }> = ({
  label,
  value,
  color,
}) => (
  <View style={styles.parameterRow}>
    <Text style={[styles.parameterLabel, { color: colors.text.secondary }]}>{label}</Text>
    <Text style={[styles.parameterValue, { color: color || colors.brand.accent }]}>
      {value}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    marginVertical: spacing.md,
  },
  header: {
    padding: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLabel: {
    ...typography.body,
    fontWeight: '600',
  },
  sentimentBadge: {
    ...typography.small,
    fontWeight: '700',
  },
  content: {
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  recommendationBox: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.background.primary + '50',
    borderRadius: 8,
    alignItems: 'center',
  },
  action: {
    ...typography.h2,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  confidence: {
    ...typography.small,
  },
  reasoning: {
    ...typography.body,
    lineHeight: 20,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metricBox: {
    flex: 1,
    minWidth: '45%',
    padding: spacing.md,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  metricLabel: {
    ...typography.small,
    marginBottom: spacing.xs,
  },
  metricValue: {
    ...typography.h3,
    fontWeight: '700',
  },
  signalItem: {
    marginBottom: spacing.lg,
  },
  signalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  signalName: {
    ...typography.body,
    fontWeight: '600',
  },
  signalValue: {
    ...typography.small,
    fontWeight: '700',
  },
  signalBar: {
    height: 6,
    backgroundColor: colors.background.primary,
    borderRadius: 3,
    marginBottom: spacing.sm,
    overflow: 'hidden',
  },
  signalProgress: {
    height: '100%',
    borderRadius: 3,
  },
  signalInterpretation: {
    ...typography.small,
  },
  overallScoreBox: {
    padding: spacing.md,
    backgroundColor: colors.background.primary,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  overallLabel: {
    ...typography.small,
    marginBottom: spacing.xs,
  },
  overallScore: {
    ...typography.h2,
    fontWeight: '700',
  },
  parameterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  parameterLabel: {
    ...typography.body,
  },
  parameterValue: {
    ...typography.body,
    fontWeight: '700',
  },
  disclaimerBox: {
    padding: spacing.md,
    borderRadius: 8,
    marginVertical: spacing.lg,
  },
  disclaimerText: {
    ...typography.small,
    lineHeight: 18,
  },
  loadingText: {
    ...typography.body,
    marginTop: spacing.md,
    textAlign: 'center',
  },
});
