import React from 'react';
import { View, Text, StyleSheet, Image, ImageSourcePropType } from 'react-native';
import { colors, borderRadius, spacing, typography, shadows } from '../theme/colors';
import { Card } from './Card';

interface ContentCardProps {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  imageSource?: ImageSourcePropType;
  tags?: string[];
  badge?: string;
  variant?: 'vertical' | 'horizontal';
}

export const ContentCard: React.FC<ContentCardProps> = ({
  title,
  subtitle,
  imageUrl,
  imageSource,
  tags,
  badge,
  variant = 'vertical',
}) => {
  const renderImage = () => {
    if (!imageUrl && !imageSource) return null;

    return (
      <View style={variant === 'vertical' ? styles.imageContainer : styles.imageContainerHorizontal}>
        <Image
          source={imageUrl ? { uri: imageUrl } : imageSource!}
          style={variant === 'vertical' ? styles.image : styles.imageHorizontal}
          resizeMode="cover"
        />
        {badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </View>
    );
  };

  const renderContent = () => (
    <View style={styles.content}>
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      {subtitle && (
        <Text style={styles.subtitle} numberOfLines={1}>
          {subtitle}
        </Text>
      )}
      {tags && tags.length > 0 && (
        <View style={styles.tagsContainer}>
          {tags.map((tag, index) => (
            <View key={index} style={styles.tag}>
              <Text style={styles.tagText}>{tag}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  if (variant === 'horizontal') {
    return (
      <Card variant="elevated" style={styles.cardHorizontal} padding="sm">
        <View style={styles.horizontalLayout}>
          {renderImage()}
          {renderContent()}
        </View>
      </Card>
    );
  }

  return (
    <Card variant="elevated" style={styles.card} padding="none">
      {renderImage()}
      <View style={{ padding: spacing.md }}>
        {renderContent()}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 280,
  },
  cardHorizontal: {
    width: '100%',
  },
  horizontalLayout: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  imageContainer: {
    width: '100%',
    height: 160,
    position: 'relative',
  },
  imageContainerHorizontal: {
    width: 80,
    height: 80,
    marginRight: spacing.md,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
    borderTopLeftRadius: borderRadius.lg,
    borderTopRightRadius: borderRadius.lg,
  },
  imageHorizontal: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.md,
  },
  badge: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: colors.brand.accent,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    ...shadows.small,
  },
  badgeText: {
    ...typography.small,
    color: colors.background.primary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  title: {
    ...typography.h3,
    color: colors.text.primary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  tag: {
    backgroundColor: colors.background.tertiary,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  tagText: {
    ...typography.small,
    color: colors.text.secondary,
  },
});
