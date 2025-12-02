import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { colors, spacing, typography } from '../theme/colors';
import { StatCard } from '../components/StatCard';

export const AudienceScreen = () => {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Audience</Text>
          <Text style={styles.subtitle}>
            Track your growth and engagement metrics
          </Text>
        </View>

        {/* Overview Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statRow}>
              <StatCard
                title="Total Listeners"
                value="12.5K"
                percentage={15.3}
              />
              <StatCard
                title="New Followers"
                value="847"
                percentage={8.7}
              />
            </View>
            <View style={styles.statRow}>
              <StatCard
                title="Engagement"
                value="4.2K"
                percentage={-2.1}
              />
              <StatCard
                title="Revenue"
                value="$8.9K"
                percentage={23.5}
              />
            </View>
          </View>
        </View>

        {/* Demographics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Demographics</Text>
          
          <StatCard
            title="Age Distribution"
            value="25-34"
            subtitle="Primary age group"
            chartData={[
              { value: 15, color: colors.brand.purple },
              { value: 35, color: colors.brand.primary },
              { value: 30, color: colors.brand.accent },
              { value: 20, color: colors.brand.yellow },
            ]}
          />

          <View style={styles.spacer} />

          <StatCard
            title="Platform Split"
            value="Mobile"
            subtitle="Most active platform"
            chartData={[
              { value: 55, color: colors.brand.accent },
              { value: 30, color: colors.brand.primary },
              { value: 15, color: colors.brand.pink },
            ]}
          />
        </View>

        {/* Engagement Metrics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Engagement</Text>
          
          <View style={styles.metricsList}>
            <View style={styles.metricItem}>
              <View style={styles.metricHeader}>
                <Text style={styles.metricLabel}>Streams</Text>
                <Text style={styles.metricValue}>125.3K</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '85%', backgroundColor: colors.brand.accent }]} />
              </View>
            </View>

            <View style={styles.metricItem}>
              <View style={styles.metricHeader}>
                <Text style={styles.metricLabel}>Likes</Text>
                <Text style={styles.metricValue}>42.7K</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '70%', backgroundColor: colors.brand.pink }]} />
              </View>
            </View>

            <View style={styles.metricItem}>
              <View style={styles.metricHeader}>
                <Text style={styles.metricLabel}>Shares</Text>
                <Text style={styles.metricValue}>8.9K</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '45%', backgroundColor: colors.brand.primary }]} />
              </View>
            </View>

            <View style={styles.metricItem}>
              <View style={styles.metricHeader}>
                <Text style={styles.metricLabel}>Comments</Text>
                <Text style={styles.metricValue}>15.2K</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '60%', backgroundColor: colors.brand.yellow }]} />
              </View>
            </View>
          </View>
        </View>

        {/* Top Locations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Locations</Text>
          
          <View style={styles.locationsList}>
            {[
              { country: 'United States', listeners: '4.2K', flag: '🇺🇸' },
              { country: 'United Kingdom', listeners: '2.8K', flag: '🇬🇧' },
              { country: 'Canada', listeners: '1.9K', flag: '🇨🇦' },
              { country: 'Germany', listeners: '1.5K', flag: '🇩🇪' },
              { country: 'Australia', listeners: '1.2K', flag: '🇦🇺' },
            ].map((location, index) => (
              <View key={index} style={styles.locationItem}>
                <Text style={styles.locationFlag}>{location.flag}</Text>
                <Text style={styles.locationCountry}>{location.country}</Text>
                <Text style={styles.locationListeners}>{location.listeners}</Text>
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
    padding: spacing.xl,
  },
  title: {
    ...typography.h1,
    color: colors.text.primary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.text.secondary,
  },
  section: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.md,
  },
  statsGrid: {
    gap: spacing.md,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  spacer: {
    height: spacing.md,
  },
  metricsList: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  metricItem: {
    gap: spacing.sm,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricLabel: {
    ...typography.body,
    color: colors.text.secondary,
  },
  metricValue: {
    ...typography.bodyBold,
    color: colors.text.primary,
  },
  progressBar: {
    height: 8,
    backgroundColor: colors.background.tertiary,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  locationsList: {
    backgroundColor: colors.background.card,
    borderRadius: 16,
    padding: spacing.lg,
    gap: spacing.md,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  locationFlag: {
    fontSize: 24,
  },
  locationCountry: {
    ...typography.body,
    color: colors.text.primary,
    flex: 1,
  },
  locationListeners: {
    ...typography.bodyBold,
    color: colors.brand.accent,
  },
});
