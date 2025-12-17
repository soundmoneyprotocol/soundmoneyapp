import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';

interface AllGenresScreenProps {
  navigation: any;
}

interface Genre {
  id: string;
  name: string;
  emoji: string;
  color: string;
  trackCount: number;
  description: string;
  category: 'popular' | 'electronic' | 'urban' | 'alternative' | 'world' | 'classic';
}

const { width } = Dimensions.get('window');
const itemWidth = (width - spacing.lg * 3) / 2;

export const AllGenresScreen: React.FC<AllGenresScreenProps> = ({ navigation }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const handleBack = () => {
    navigation.goBack();
  };

  const categories = [
    { id: 'all', name: 'All Genres', count: 24 },
    { id: 'popular', name: 'Popular', count: 6 },
    { id: 'electronic', name: 'Electronic', count: 4 },
    { id: 'urban', name: 'Urban', count: 5 },
    { id: 'alternative', name: 'Alternative', count: 4 },
    { id: 'world', name: 'World', count: 3 },
    { id: 'classic', name: 'Classic', count: 2 },
  ];

  const allGenres: Genre[] = [
    // Popular
    { id: 'pop', name: 'Pop', emoji: '🎤', color: '#FF6B9D', trackCount: 1250, description: 'Mainstream hits', category: 'popular' },
    { id: 'hiphop', name: 'Hip Hop', emoji: '🎤', color: '#FFD93D', trackCount: 890, description: 'Rap & Urban beats', category: 'popular' },
    { id: 'rock', name: 'Rock', emoji: '🎸', color: '#FF4757', trackCount: 720, description: 'Classic & Modern rock', category: 'popular' },
    { id: 'indie', name: 'Indie', emoji: '🌿', color: '#3742FA', trackCount: 650, description: 'Independent artists', category: 'popular' },
    { id: 'rnb', name: 'R&B', emoji: '💫', color: '#8E44AD', trackCount: 580, description: 'Rhythm & Blues', category: 'popular' },
    { id: 'country', name: 'Country', emoji: '🤠', color: '#F39C12', trackCount: 420, description: 'Folk & Country', category: 'popular' },

    // Electronic
    { id: 'edm', name: 'EDM', emoji: '⚡', color: '#00D2FF', trackCount: 890, description: 'Electronic Dance Music', category: 'electronic' },
    { id: 'synthwave', name: 'Synthwave', emoji: '🌆', color: '#FF6B9D', trackCount: 340, description: 'Retro synth sounds', category: 'electronic' },
    { id: 'dubstep', name: 'Dubstep', emoji: '🔥', color: '#7B68EE', trackCount: 280, description: 'Heavy electronic bass', category: 'electronic' },
    { id: 'ambient', name: 'Ambient', emoji: '🌌', color: '#20B2AA', trackCount: 190, description: 'Atmospheric sounds', category: 'electronic' },

    // Urban
    { id: 'trap', name: 'Trap', emoji: '💎', color: '#FF4757', trackCount: 670, description: 'Modern hip hop', category: 'urban' },
    { id: 'drill', name: 'Drill', emoji: '🔥', color: '#2F3542', trackCount: 450, description: 'Street rap', category: 'urban' },
    { id: 'reggaeton', name: 'Reggaeton', emoji: '🌴', color: '#00D2FF', trackCount: 380, description: 'Latin urban', category: 'urban' },
    { id: 'afrobeat', name: 'Afrobeat', emoji: '🥁', color: '#FF7675', trackCount: 320, description: 'African rhythms', category: 'urban' },
    { id: 'dancehall', name: 'Dancehall', emoji: '🌺', color: '#FDCB6E', trackCount: 240, description: 'Jamaican dance', category: 'urban' },

    // Alternative
    { id: 'metal', name: 'Metal', emoji: '⚡', color: '#2D3436', trackCount: 560, description: 'Heavy metal', category: 'alternative' },
    { id: 'punk', name: 'Punk', emoji: '💥', color: '#E17055', trackCount: 290, description: 'Punk rock', category: 'alternative' },
    { id: 'grunge', name: 'Grunge', emoji: '🖤', color: '#636E72', trackCount: 180, description: '90s alternative', category: 'alternative' },
    { id: 'shoegaze', name: 'Shoegaze', emoji: '👟', color: '#A29BFE', trackCount: 120, description: 'Dreamy guitar sounds', category: 'alternative' },

    // World
    { id: 'reggae', name: 'Reggae', emoji: '🇯🇲', color: '#00B894', trackCount: 340, description: 'Jamaican reggae', category: 'world' },
    { id: 'latin', name: 'Latin', emoji: '💃', color: '#FF7675', trackCount: 420, description: 'Latin American', category: 'world' },
    { id: 'kpop', name: 'K-Pop', emoji: '🇰🇷', color: '#FD79A8', trackCount: 680, description: 'Korean pop', category: 'world' },

    // Classic
    { id: 'jazz', name: 'Jazz', emoji: '🎺', color: '#FDCB6E', trackCount: 280, description: 'Classic jazz', category: 'classic' },
    { id: 'blues', name: 'Blues', emoji: '🎷', color: '#6C5CE7', trackCount: 190, description: 'Traditional blues', category: 'classic' },
  ];

  const filteredGenres = selectedCategory === 'all'
    ? allGenres
    : allGenres.filter(genre => genre.category === selectedCategory);

  const handleGenrePress = (genre: Genre) => {
    // Navigate back to MusicGenresScreen with the selected genre
    navigation.navigate('MusicGenres', { selectedGenreId: genre.id });
  };

  const renderCategoryTab = (category: typeof categories[0]) => (
    <TouchableOpacity
      key={category.id}
      style={[
        styles.categoryTab,
        selectedCategory === category.id && styles.activeCategoryTab
      ]}
      onPress={() => setSelectedCategory(category.id)}
    >
      <Text style={[
        styles.categoryTabText,
        selectedCategory === category.id && styles.activeCategoryTabText
      ]}>
        {category.name}
      </Text>
      <Text style={[
        styles.categoryCount,
        selectedCategory === category.id && styles.activeCategoryCount
      ]}>
        {category.count}
      </Text>
    </TouchableOpacity>
  );

  const renderGenreCard = ({ item }: { item: Genre }) => (
    <TouchableOpacity
      style={[styles.genreCard, { backgroundColor: item.color + '15' }]}
      onPress={() => handleGenrePress(item)}
      activeOpacity={0.7}
    >
      <View style={[styles.genreIcon, { backgroundColor: item.color }]}>
        <Text style={styles.genreEmoji}>{item.emoji}</Text>
      </View>
      <View style={styles.genreInfo}>
        <Text style={styles.genreName}>{item.name}</Text>
        <Text style={styles.genreDescription}>{item.description}</Text>
        <Text style={[styles.genreTrackCount, { color: item.color }]}>
          {item.trackCount.toLocaleString()} tracks
        </Text>
      </View>
      <View style={styles.genreArrow}>
        <Ionicons name="chevron-forward" size={16} color={colors.text.secondary} />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>All Genres</Text>
        <TouchableOpacity style={styles.searchButton}>
          <Ionicons name="search" size={24} color={colors.text.primary} />
        </TouchableOpacity>
      </View>

      {/* Category Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesContainer}
        contentContainerStyle={styles.categoriesContent}
      >
        {categories.map(renderCategoryTab)}
      </ScrollView>

      {/* Genre Stats */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsText}>
          {filteredGenres.length} genres • {filteredGenres.reduce((sum, g) => sum + g.trackCount, 0).toLocaleString()} total tracks
        </Text>
      </View>

      {/* Genres Grid */}
      <FlatList
        data={filteredGenres}
        renderItem={renderGenreCard}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.genreRow}
        contentContainerStyle={styles.genresList}
        showsVerticalScrollIndicator={false}
      />

      {/* Superfluid Info */}
      <View style={styles.infoContainer}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>💫 Powered by Superfluid</Text>
          <Text style={styles.infoText}>
            Every genre streams real-time payments to artists. Choose your favorite genres and support creators directly.
          </Text>
        </View>
      </View>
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
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  backButton: {
    padding: spacing.sm,
    marginLeft: -spacing.sm,
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
  },
  searchButton: {
    padding: spacing.sm,
    marginRight: -spacing.sm,
  },
  categoriesContainer: {
    maxHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  categoriesContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    backgroundColor: colors.background.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  activeCategoryTab: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  categoryTabText: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
  activeCategoryTabText: {
    color: colors.background.primary,
  },
  categoryCount: {
    ...typography.caption,
    color: colors.text.secondary,
    backgroundColor: colors.background.tertiary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    fontSize: 11,
    fontWeight: '600',
  },
  activeCategoryCount: {
    color: colors.brand.accent,
    backgroundColor: colors.background.primary,
  },
  statsContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  statsText: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'center',
  },
  genresList: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  genreRow: {
    justifyContent: 'space-between',
  },
  genreCard: {
    width: itemWidth,
    padding: spacing.md,
    borderRadius: 16,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.border.primary,
    flexDirection: 'row',
    alignItems: 'center',
  },
  genreIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  genreEmoji: {
    fontSize: 20,
  },
  genreInfo: {
    flex: 1,
  },
  genreName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  genreDescription: {
    ...typography.caption,
    color: colors.text.secondary,
    marginBottom: spacing.xs,
  },
  genreTrackCount: {
    ...typography.caption,
    fontWeight: '600',
    fontSize: 11,
  },
  genreArrow: {
    marginLeft: spacing.xs,
  },
  infoContainer: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  infoCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  infoTitle: {
    ...typography.h4,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  infoText: {
    ...typography.body,
    color: colors.text.secondary,
    lineHeight: 20,
  },
});