/**
 * Pool Testing & Diagnostics Screen
 *
 * Runs comprehensive tests on the pool address service and displays results.
 * Useful for debugging and validating address generation.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { poolAddressValidator, PoolGenerationTest } from '../services/poolAddressValidator';

interface TestResults {
  streamingTest: PoolGenerationTest;
  stakingTest: PoolGenerationTest;
  liquidityTest: PoolGenerationTest;
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    allValid: boolean;
  };
}

export const PoolTestingScreen: React.FC<{ navigation?: any }> = ({ navigation }) => {
  const [testResults, setTestResults] = useState<TestResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedTest, setExpandedTest] = useState<string | null>(null);

  const runTests = async () => {
    setLoading(true);
    try {
      const results = poolAddressValidator.runAllTests();
      setTestResults(results);
    } catch (error) {
      Alert.alert('Error', `Failed to run tests: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const downloadReport = () => {
    try {
      const report = poolAddressValidator.generateTestReport();
      Alert.alert('Test Report Generated', report);
    } catch (error) {
      Alert.alert('Error', 'Failed to generate report');
    }
  };

  const TestCard = ({ test, index }: { test: PoolGenerationTest; index: number }) => {
    const isExpanded = expandedTest === test.testName;
    const isValid = test.validation.isValid;

    return (
      <TouchableOpacity
        style={[
          styles.testCard,
          {
            backgroundColor: colors.background.card,
            borderLeftColor: isValid ? colors.brand.success : colors.brand.error,
            borderLeftWidth: 4,
          },
        ]}
        onPress={() => setExpandedTest(isExpanded ? null : test.testName)}
      >
        <View style={styles.testCardHeader}>
          <View style={styles.testCardTitle}>
            <Text style={[styles.testNumber, { color: colors.text.secondary }]}>#{index + 1}</Text>
            <View>
              <Text style={[styles.testName, { color: colors.text.primary }]}>{test.testName}</Text>
              <Text style={[styles.poolType, { color: colors.text.secondary }]}>
                Type: {test.poolType.charAt(0).toUpperCase() + test.poolType.slice(1)}
              </Text>
            </View>
          </View>
          <View style={styles.testStatus}>
            <Text style={[styles.statusIcon, { color: isValid ? colors.brand.success : colors.brand.error }]}>
              {isValid ? '✅' : '❌'}
            </Text>
            <Ionicons
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={colors.text.secondary}
            />
          </View>
        </View>

        {isExpanded && test.result && (
          <View style={styles.testCardDetails}>
            {/* Address Display */}
            <View style={styles.detailSection}>
              <Text style={[styles.detailTitle, { color: colors.text.primary }]}>Pool Address</Text>
              <View style={[styles.codeBlock, { backgroundColor: colors.background.tertiary }]}>
                <Text style={[styles.codeText, { color: colors.text.primary }]} selectable>
                  {test.result.address}
                </Text>
              </View>
            </View>

            {/* Member Address Display */}
            <View style={styles.detailSection}>
              <Text style={[styles.detailTitle, { color: colors.text.primary }]}>Member Address</Text>
              <View style={[styles.codeBlock, { backgroundColor: colors.background.tertiary }]}>
                <Text style={[styles.codeText, { color: colors.text.primary }]} selectable>
                  {test.result.memberAddress}
                </Text>
              </View>
            </View>

            {/* Validation Errors */}
            {test.validation.errors.length > 0 && (
              <View style={styles.detailSection}>
                <Text style={[styles.errorTitle, { color: colors.brand.error }]}>❌ Errors</Text>
                {test.validation.errors.map((error, i) => (
                  <Text key={i} style={[styles.errorText, { color: colors.brand.error }]}>
                    • {error}
                  </Text>
                ))}
              </View>
            )}

            {/* Validation Warnings */}
            {test.validation.warnings.length > 0 && (
              <View style={styles.detailSection}>
                <Text style={[styles.warningTitle, { color: colors.brand.orange }]}>⚠️ Warnings</Text>
                {test.validation.warnings.map((warning, i) => (
                  <Text key={i} style={[styles.warningText, { color: colors.brand.orange }]}>
                    • {warning}
                  </Text>
                ))}
              </View>
            )}

            {/* Passed Checks */}
            {test.passedChecks.length > 0 && (
              <View style={styles.detailSection}>
                <Text style={[styles.checkTitle, { color: colors.brand.success }]}>✅ Passed Checks</Text>
                {test.passedChecks.map((check, i) => (
                  <Text key={i} style={[styles.checkText, { color: colors.brand.success }]}>
                    {check}
                  </Text>
                ))}
              </View>
            )}

            {/* Pool Details */}
            <View style={styles.detailSection}>
              <Text style={[styles.detailTitle, { color: colors.text.primary }]}>Pool Details</Text>
              <View style={styles.detailsGrid}>
                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>ID</Text>
                  <Text style={[styles.detailValue, { color: colors.text.primary }]} numberOfLines={1}>
                    {test.result.id.substring(0, 16)}...
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>Status</Text>
                  <Text style={[styles.detailValue, { color: colors.text.primary }]}>{test.result.status}</Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>Program</Text>
                  <Text style={[styles.detailValue, { color: colors.text.primary }]}>
                    {test.result.tokenProgram === 'token-2022' ? '⭐' : '💰'}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={[styles.detailLabel, { color: colors.text.secondary }]}>Created</Text>
                  <Text style={[styles.detailValue, { color: colors.text.primary }]}>
                    {new Date(test.result.createdAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation?.goBack()}
        >
          <Ionicons name="chevron-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Pool Testing</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Test Controls */}
        <View style={styles.controlsSection}>
          <TouchableOpacity
            style={[styles.runButton, loading && styles.runButtonDisabled]}
            onPress={runTests}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.background.primary} />
            ) : (
              <>
                <Ionicons name="play" size={16} color={colors.background.primary} />
                <Text style={styles.runButtonText}>Run All Tests</Text>
              </>
            )}
          </TouchableOpacity>

          {testResults && (
            <TouchableOpacity
              style={[styles.reportButton, { backgroundColor: colors.brand.secondary }]}
              onPress={downloadReport}
            >
              <Ionicons name="document-text" size={16} color={colors.background.primary} />
              <Text style={styles.reportButtonText}>Generate Report</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Results Summary */}
        {testResults && (
          <>
            <View
              style={[
                styles.summaryCard,
                {
                  backgroundColor: testResults.summary.allValid
                    ? colors.brand.success + '20'
                    : colors.brand.error + '20',
                },
              ]}
            >
              <Text
                style={[
                  styles.summaryTitle,
                  { color: testResults.summary.allValid ? colors.brand.success : colors.brand.error },
                ]}
              >
                {testResults.summary.allValid ? '🎉 All Tests Passed!' : '⚠️ Some Tests Failed'}
              </Text>

              <View style={styles.summaryGrid}>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: colors.text.primary }]}>
                    {testResults.summary.totalTests}
                  </Text>
                  <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>Total Tests</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: colors.brand.success }]}>
                    {testResults.summary.passedTests}
                  </Text>
                  <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>Passed</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={[styles.summaryValue, { color: colors.brand.error }]}>
                    {testResults.summary.failedTests}
                  </Text>
                  <Text style={[styles.summaryLabel, { color: colors.text.secondary }]}>Failed</Text>
                </View>
              </View>
            </View>

            {/* Individual Test Results */}
            <View style={styles.testsSection}>
              <Text style={[styles.sectionTitle, { color: colors.text.primary }]}>Test Results</Text>

              <TestCard test={testResults.streamingTest} index={0} />
              <TestCard test={testResults.stakingTest} index={1} />
              <TestCard test={testResults.liquidityTest} index={2} />
            </View>
          </>
        )}

        {/* Empty State */}
        {!testResults && !loading && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🧪</Text>
            <Text style={[styles.emptyTitle, { color: colors.text.primary }]}>Ready to Test</Text>
            <Text style={[styles.emptyDescription, { color: colors.text.secondary }]}>
              Click the "Run All Tests" button to validate pool address generation
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  controlsSection: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  runButton: {
    flex: 1,
    backgroundColor: colors.brand.accent,
    borderRadius: 8,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  runButtonDisabled: {
    opacity: 0.6,
  },
  runButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  reportButton: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  reportButtonText: {
    ...typography.body,
    color: colors.background.primary,
    fontWeight: '700',
  },
  summaryCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  summaryTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    ...typography.h2,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  summaryLabel: {
    ...typography.caption,
  },
  testsSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  testCard: {
    borderRadius: 12,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  testCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  testCardTitle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  testNumber: {
    ...typography.body,
    fontWeight: '700',
    marginRight: spacing.sm,
  },
  testName: {
    ...typography.body,
    fontWeight: '700',
  },
  poolType: {
    ...typography.caption,
    marginTop: spacing.xs,
  },
  testStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusIcon: {
    fontSize: 18,
  },
  testCardDetails: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border.primary,
  },
  detailSection: {
    marginBottom: spacing.lg,
  },
  detailTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  codeBlock: {
    borderRadius: 6,
    padding: spacing.md,
  },
  codeText: {
    ...typography.body,
    fontFamily: 'monospace',
    fontSize: 10,
  },
  errorTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  errorText: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  warningTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  warningText: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  checkTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  checkText: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  detailItem: {
    width: '48%',
    backgroundColor: colors.background.tertiary,
    padding: spacing.md,
    borderRadius: 6,
  },
  detailLabel: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  detailValue: {
    ...typography.body,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  emptyDescription: {
    ...typography.body,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
});
