import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Circle, Text as SvgText } from 'react-native-svg';
import { colors, spacing, typography } from '../theme/colors';

interface PieSegment {
  label: string;
  percentage: number;
  color: string;
}

interface BezyCoinPieChartProps {
  segments: PieSegment[];
}

const { width } = Dimensions.get('window');

export const BezyCoinPieChart: React.FC<BezyCoinPieChartProps> = ({ segments }) => {
  const chartSize = 200;
  const centerX = chartSize / 2;
  const centerY = chartSize / 2;
  const radius = 80;
  const innerRadius = 50;

  // Calculate the paths for the pie chart
  let currentAngle = -90; // Start from top
  const paths = segments.map((segment) => {
    const sliceAngle = (segment.percentage / 100) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sliceAngle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;

    const x1 = centerX + radius * Math.cos(startRad);
    const y1 = centerY + radius * Math.sin(startRad);
    const x2 = centerX + radius * Math.cos(endRad);
    const y2 = centerY + radius * Math.sin(endRad);

    const innerX1 = centerX + innerRadius * Math.cos(startRad);
    const innerY1 = centerY + innerRadius * Math.sin(startRad);
    const innerX2 = centerX + innerRadius * Math.cos(endRad);
    const innerY2 = centerY + innerRadius * Math.sin(endRad);

    const largeArc = sliceAngle > 180 ? 1 : 0;

    const pathData = `
      M ${innerX1} ${innerY1}
      L ${x1} ${y1}
      A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}
      L ${innerX2} ${innerY2}
      A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerX1} ${innerY1}
      Z
    `;

    // Calculate label position
    const labelAngle = startAngle + sliceAngle / 2;
    const labelRad = (labelAngle * Math.PI) / 180;
    const labelRadius = (radius + innerRadius) / 2;
    const labelX = centerX + labelRadius * Math.cos(labelRad);
    const labelY = centerY + labelRadius * Math.sin(labelRad);

    currentAngle = endAngle;

    return {
      path: pathData,
      color: segment.color,
      label: `${segment.percentage}%`,
      labelX,
      labelY,
    };
  });

  return (
    <View style={styles.container}>
      <Svg width={chartSize} height={chartSize} viewBox={`0 0 ${chartSize} ${chartSize}`}>
        {/* Pie slices */}
        {paths.map((path, index) => (
          <Path key={`slice-${index}`} d={path.path} fill={path.color} />
        ))}

        {/* Center circle for donut effect */}
        <Circle cx={centerX} cy={centerY} r={innerRadius} fill={colors.background.primary} />

        {/* Percentage labels on the chart */}
        {paths.map((path, index) => (
          <SvgText
            key={`label-${index}`}
            x={path.labelX}
            y={path.labelY}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="13"
            fontWeight="700"
            fill={colors.text.primary}
          >
            {path.label}
          </SvgText>
        ))}
      </Svg>

      {/* Legend */}
      <View style={styles.legend}>
        {segments.map((segment, index) => (
          <View key={index} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: segment.color }]} />
            <Text style={styles.legendLabel}>{segment.label}</Text>
            <Text style={styles.legendPercentage}>{segment.percentage}%</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.lg,
  },
  legend: {
    width: '100%',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendLabel: {
    ...typography.body,
    fontWeight: '600',
    color: colors.text.primary,
    flex: 1,
  },
  legendPercentage: {
    ...typography.body,
    fontWeight: '700',
    color: colors.brand.accent,
    minWidth: 40,
    textAlign: 'right',
  },
});
