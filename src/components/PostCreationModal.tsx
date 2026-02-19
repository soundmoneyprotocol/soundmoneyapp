import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { colors, spacing, typography } from '../theme/colors';
import { PostType, PostCategory, CommunityPost } from '../services/communityService';

interface PostCreationModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (post: Omit<CommunityPost, 'id' | 'user' | 'reactions' | 'comments' | 'comment_count' | 'engagement_score' | 'created_at'>) => void;
}

export const PostCreationModal: React.FC<PostCreationModalProps> = ({
  visible,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedType, setSelectedType] = useState<PostType>(PostType.ARTIST_DISCOVERY);
  const [selectedCategory, setSelectedCategory] = useState<PostCategory>(PostCategory.EMERGING_ARTISTS);
  const [artistName, setArtistName] = useState('');
  const [artistPlatform, setArtistPlatform] = useState('');
  const [hashtags, setHashtags] = useState('');

  const postTypes = [
    {
      type: PostType.ARTIST_DISCOVERY,
      label: '🎤 Artist Discovery',
      description: 'Share emerging artists and hidden gems'
    },
    {
      type: PostType.CONTENT_CREATOR,
      label: '📱 Content Creator',
      description: 'Highlight music content creators and producers'
    },
    {
      type: PostType.RECOMMENDATION,
      label: '💡 Recommendation',
      description: 'Recommend music, playlists, or artists'
    },
    {
      type: PostType.COLLABORATION,
      label: '🤝 Collaboration',
      description: 'Looking for music collaborations'
    },
    {
      type: PostType.MUSIC_NEWS,
      label: '📰 Music News',
      description: 'Share music industry news and updates'
    },
    {
      type: PostType.GENERAL_DISCUSSION,
      label: '💬 General Discussion',
      description: 'General music discussion and topics'
    },
  ];

  const postCategories = [
    { category: PostCategory.EMERGING_ARTISTS, label: '🌟 Emerging Artists', emoji: '🌟' },
    { category: PostCategory.ESTABLISHED_ARTISTS, label: '🎵 Established Artists', emoji: '🎵' },
    { category: PostCategory.PRODUCERS, label: '🎛️ Producers & Beatmakers', emoji: '🎛️' },
    { category: PostCategory.INDIE_MUSICIANS, label: '🎸 Indie Musicians', emoji: '🎸' },
    { category: PostCategory.STREAMING_ARTISTS, label: '📺 Streaming Artists', emoji: '📺' },
    { category: PostCategory.MUSIC_CONTENT_CREATORS, label: '🎬 Content Creators', emoji: '🎬' },
  ];

  const handleSubmit = () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Error', 'Please fill in both title and content');
      return;
    }

    if ((selectedType === PostType.ARTIST_DISCOVERY || selectedType === PostType.CONTENT_CREATOR) && !artistName.trim()) {
      Alert.alert('Error', 'Please provide the artist/creator name');
      return;
    }

    const featuredArtist = (selectedType === PostType.ARTIST_DISCOVERY || selectedType === PostType.CONTENT_CREATOR)
      ? {
          name: artistName.trim(),
          platform: artistPlatform.trim() || undefined,
          is_content_creator: selectedType === PostType.CONTENT_CREATOR,
        }
      : undefined;

    const hashtagsArray = hashtags
      .split(',')
      .map(tag => tag.trim().replace('#', ''))
      .filter(tag => tag.length > 0)
      .map(tag => `#${tag}`);

    const newPost = {
      type: selectedType,
      category: selectedCategory,
      title: title.trim(),
      content: content.trim(),
      featured_artist: featuredArtist,
      hashtags: hashtagsArray,
    };

    onSubmit(newPost);

    // Reset form
    setTitle('');
    setContent('');
    setSelectedType(PostType.ARTIST_DISCOVERY);
    setSelectedCategory(PostCategory.EMERGING_ARTISTS);
    setArtistName('');
    setArtistPlatform('');
    setHashtags('');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>New Post</Text>
          <TouchableOpacity onPress={handleSubmit} style={styles.submitButton}>
            <Text style={styles.submitText}>Post</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Post Type Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Post Type</Text>
            <View style={styles.typeGrid}>
              {postTypes.map((type) => (
                <TouchableOpacity
                  key={type.type}
                  style={[
                    styles.typeCard,
                    selectedType === type.type && styles.selectedType,
                  ]}
                  onPress={() => setSelectedType(type.type)}
                >
                  <Text style={styles.typeLabel}>{type.label}</Text>
                  <Text style={styles.typeDescription}>{type.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              {postCategories.map((category) => (
                <TouchableOpacity
                  key={category.category}
                  style={[
                    styles.categoryChip,
                    selectedCategory === category.category && styles.selectedCategory,
                  ]}
                  onPress={() => setSelectedCategory(category.category)}
                >
                  <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                  <Text style={[
                    styles.categoryLabel,
                    selectedCategory === category.category && styles.selectedCategoryLabel,
                  ]}>
                    {category.label.replace(category.emoji, '').trim()}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Title */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Title</Text>
            <TextInput
              style={styles.titleInput}
              value={title}
              onChangeText={setTitle}
              placeholder="What's your post about?"
              placeholderTextColor={colors.text.secondary}
              maxLength={100}
            />
            <Text style={styles.characterCount}>{title.length}/100</Text>
          </View>

          {/* Artist/Creator Information (conditional) */}
          {(selectedType === PostType.ARTIST_DISCOVERY || selectedType === PostType.CONTENT_CREATOR) && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                {selectedType === PostType.ARTIST_DISCOVERY ? 'Artist Information' : 'Creator Information'}
              </Text>
              <TextInput
                style={styles.input}
                value={artistName}
                onChangeText={setArtistName}
                placeholder={selectedType === PostType.ARTIST_DISCOVERY ? "Artist name" : "Creator name"}
                placeholderTextColor={colors.text.secondary}
              />
              <TextInput
                style={styles.input}
                value={artistPlatform}
                onChangeText={setArtistPlatform}
                placeholder="Platform (Spotify, SoundCloud, YouTube, etc.)"
                placeholderTextColor={colors.text.secondary}
              />
            </View>
          )}

          {/* Content */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Content</Text>
            <TextInput
              style={styles.contentInput}
              value={content}
              onChangeText={setContent}
              placeholder={
                selectedType === PostType.ARTIST_DISCOVERY
                  ? "Tell us about this amazing artist! What makes them special? Share their story..."
                  : selectedType === PostType.CONTENT_CREATOR
                  ? "What makes this content creator unique? Share their content style and what you love about them..."
                  : "Share your thoughts, experiences, or insights with the community..."
              }
              placeholderTextColor={colors.text.secondary}
              multiline
              textAlignVertical="top"
              maxLength={2000}
            />
            <Text style={styles.characterCount}>{content.length}/2000</Text>
          </View>

          {/* Hashtags */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Hashtags (Optional)</Text>
            <TextInput
              style={styles.input}
              value={hashtags}
              onChangeText={setHashtags}
              placeholder="indie, hiphop, electronic (comma separated)"
              placeholderTextColor={colors.text.secondary}
            />
            <Text style={styles.helperText}>
              Separate hashtags with commas. Don't include the # symbol.
            </Text>
          </View>

          {/* Preview */}
          {title && content && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Preview</Text>
              <View style={styles.previewCard}>
                <Text style={styles.previewType}>
                  {postTypes.find(t => t.type === selectedType)?.label}
                </Text>
                <Text style={styles.previewCategory}>
                  {postCategories.find(c => c.category === selectedCategory)?.label}
                </Text>
                <Text style={styles.previewTitle}>{title}</Text>
                {(selectedType === PostType.ARTIST_DISCOVERY || selectedType === PostType.CONTENT_CREATOR) && artistName && (
                  <View style={styles.previewArtist}>
                    <Text style={styles.previewArtistName}>🎤 {artistName}</Text>
                    {artistPlatform && <Text style={styles.previewPlatform}>📱 {artistPlatform}</Text>}
                  </View>
                )}
                <Text style={styles.previewContent} numberOfLines={3}>
                  {content}
                </Text>
                {hashtags && (
                  <View style={styles.previewHashtags}>
                    {hashtags.split(',').map((tag, index) => (
                      <Text key={index} style={styles.previewHashtag}>
                        #{tag.trim().replace('#', '')}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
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
    backgroundColor: colors.background.card,
  },
  cancelButton: {
    padding: spacing.sm,
  },
  cancelText: {
    ...typography.body,
    color: colors.text.secondary,
  },
  headerTitle: {
    ...typography.h3,
    color: colors.text.primary,
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: colors.brand.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 20,
  },
  submitText: {
    ...typography.body,
    color: colors.text.inverse,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    ...typography.h4,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  typeGrid: {
    gap: spacing.md,
  },
  typeCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedType: {
    borderColor: colors.brand.accent,
    backgroundColor: colors.brand.accent + '10',
  },
  typeLabel: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  typeDescription: {
    ...typography.caption,
    color: colors.text.secondary,
  },
  categoryScroll: {
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background.card,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 20,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  selectedCategory: {
    backgroundColor: colors.brand.accent,
    borderColor: colors.brand.accent,
  },
  categoryEmoji: {
    fontSize: 16,
    marginRight: spacing.xs,
  },
  categoryLabel: {
    ...typography.caption,
    color: colors.text.primary,
    fontWeight: '500',
  },
  selectedCategoryLabel: {
    color: colors.text.inverse,
  },
  titleInput: {
    ...typography.body,
    color: colors.text.primary,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.xs,
  },
  input: {
    ...typography.body,
    color: colors.text.primary,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 8,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  contentInput: {
    ...typography.body,
    color: colors.text.primary,
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
    borderRadius: 8,
    padding: spacing.md,
    height: 120,
    marginBottom: spacing.xs,
  },
  characterCount: {
    ...typography.caption,
    color: colors.text.secondary,
    textAlign: 'right',
  },
  helperText: {
    ...typography.caption,
    color: colors.text.secondary,
    fontStyle: 'italic',
  },
  previewCard: {
    backgroundColor: colors.background.card,
    padding: spacing.lg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  previewType: {
    ...typography.caption,
    color: colors.brand.accent,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  previewCategory: {
    ...typography.small,
    color: colors.text.secondary,
    marginBottom: spacing.sm,
  },
  previewTitle: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  previewArtist: {
    backgroundColor: colors.background.tertiary,
    padding: spacing.sm,
    borderRadius: 8,
    marginBottom: spacing.sm,
  },
  previewArtistName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
  },
  previewPlatform: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.xs,
  },
  previewContent: {
    ...typography.body,
    color: colors.text.primary,
    marginBottom: spacing.sm,
    lineHeight: 20,
  },
  previewHashtags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  previewHashtag: {
    ...typography.caption,
    color: colors.brand.accent,
    backgroundColor: colors.brand.accent + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
});