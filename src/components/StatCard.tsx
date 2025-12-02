import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, borderRadius, spacing, typography } from '../theme/colors';
import { Card } from './Card';
import Svg, { Circle } from 'react-native-svg';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  percentage?: number;
  chartData?: Array<{ value: number; color: string }>;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  percentage,
  chartData,
}) => {
  const renderDonutChart = () => {
    if (!chartData) return null;

    const size = 120;
    const strokeWidth = 12;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const center = size / 2;

    let currentRotation = -90; // Start from top

    return (
      <View style={styles.chartContainer}>
        <Svg width={size} height={size}>
          {chartData.map((segment, index) => {
            const segmentCircumference = (segment.value / 100) * circumference;
            const strokeDashoffset = circumference - segmentCircumference;
            const rotation = currentRotation;
            currentRotation += (segment.value / 100) * 360;

            return (
              <Circle
                key={index}
                cx={center}
                cy={center}
                r={radius}
                stroke={segment.color}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={`${segmentCircumference} ${circumference}`}
                strokeDashoffset={-strokeDashoffset}
                rotation={rotation}
                origin={`${center}, ${center}`}
                strokeLinecap="round"
              />
            );
          })}
        </Svg>
        <View style={styles.chartCenter}>
          <Text style={styles.chartValue}>{value}</Text>
        </View>
      </View>
    );
  };

  return (
    <Card variant="elevated" style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      
      {chartData ? (
        renderDonutChart()
      ) : (
        <Text style={styles.value}>{value}</Text>
      )}
      
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      
      {percentage !== undefined && (
        <View style={styles.percentageContainer}>
          <Text style={[styles.percentage, percentage >= 0 ? styles.positive : styles.negative]}>
            {percentage >= 0 ? '+' : ''}{percentage}%
          </Text>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
  },
  title: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  value: {
    ...typography.h1,
    color: colors.text.primary,
    marginVertical: spacing.md,
  },
  subtitle: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.sm,
  },
  percentageContainer: {
    marginTop: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.background.tertiary,
    borderRadius: borderRadius.sm,
  },
  percentage: {
    ...typography.small,
    fontWeight: '600',
  },
  positive: {
    color: colors.success,
  },
  negative: {
    color: colors.error,
  },
  chartContainer: {
    marginVertical: spacing.md,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chartValue: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
  },
});
