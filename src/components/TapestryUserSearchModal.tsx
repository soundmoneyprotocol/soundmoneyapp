/**
 * Tapestry User Search Modal
 * Allows users to search and discover other Tapestry profiles
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  FlatList,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography } from '../theme/colors';
import { useTapestryProfile } from '../hooks/useTapestryProfile';
import { tapestryProfileStorageService } from '../services/tapestryProfileStorageService';

interface TapestryUserSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectUser?: (userId: string) => void;
}

export const TapestryUserSearchModal: React.FC<TapestryUserSearchModalProps> = ({
  visible,
  onClose,
  onSelectUser,
}) => {
  const { searchUsers, followUser, unfollowUser, isFollowing } = useTapestryProfile();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, isSearchingState] = useState(false);
  const [followingStates, setFollowingStates] = useState<Record<string, boolean>>({});
  const [isLoadingFollow, setIsLoadingFollow] = useState<Record<string, boolean>>({});

  /**
   * Handle search
   */
  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      isSearchingState(true);
      console.log(`🔍 Searching for: ${query}`);

      // Try Tapestry service first
      const tapestryResults = await searchUsers(query);

      // Also search Supabase storage
      const supabaseResults = await tapestryProfileStorageService.searchProfiles(query, 20);

      // Merge results, prioritizing Tapestry results
      const allResults = [
        ...tapestryResults,
        ...supabaseResults.filter(
          (sp) => !tapestryResults.some((tr) => tr.id === sp.tapestry_id)
        ),
      ].slice(0, 20);

      setSearchResults(allResults);
      console.log(`✅ Found ${allResults.length} results`);
    } catch (error) {
      console.error('❌ Search failed:', error);
      Alert.alert('Error', 'Failed to search users');
    } finally {
      isSearchingState(false);
    }
  }, [searchUsers]);

  /**
   * Handle follow user
   */
  const handleFollowUser = useCallback(
    async (userId: string) => {
      try {
        setIsLoadingFollow((prev) => ({ ...prev, [userId]: true }));
        console.log(`👥 Following user: ${userId}`);

        const success = await followUser(userId);

        if (success) {
          setFollowingStates((prev) => ({ ...prev, [userId]: true }));
          console.log('✅ User followed');
        } else {
          Alert.alert('Error', 'Failed to follow user');
        }
      } catch (error) {
        console.error('❌ Failed to follow user:', error);
        Alert.alert('Error', 'Failed to follow user');
      } finally {
        setIsLoadingFollow((prev) => ({ ...prev, [userId]: false }));
      }
    },
    [followUser]
  );

  /**
   * Handle unfollow user
   */
  const handleUnfollowUser = useCallback(
    async (userId: string) => {
      try {
        setIsLoadingFollow((prev) => ({ ...prev, [userId]: true }));
        console.log(`👥 Unfollowing user: ${userId}`);

        const success = await unfollowUser(userId);

        if (success) {
          setFollowingStates((prev) => ({ ...prev, [userId]: false }));
          console.log('✅ User unfollowed');
        } else {
          Alert.alert('Error', 'Failed to unfollow user');
        }
      } catch (error) {
        console.error('❌ Failed to unfollow user:', error);
        Alert.alert('Error', 'Failed to unfollow user');
      } finally {
        setIsLoadingFollow((prev) => ({ ...prev, [userId]: false }));
      }
    },
    [unfollowUser]
  );

  /**
   * Check if following
   */
  const checkIsFollowing = useCallback(
    (userId: string): boolean => {
      return followingStates[userId] || isFollowing(userId);
    },
    [followingStates, isFollowing]
  );

  /**
   * Render user item
   */
  const renderUserItem = ({ item }: { item: any }) => {
    const userFollowing = checkIsFollowing(item.id || item.tapestry_id);
    const isLoading = isLoadingFollow[item.id || item.tapestry_id];

    return (
      <View style={styles.userItemContainer}>
        <TouchableOpacity
          style={styles.userItem}
          onPress={() => {
            onSelectUser?.(item.id || item.tapestry_id);
            onClose();
          }}
        >
          {/* Avatar */}
          <View style={styles.avatarContainer}>
            {item.profileImage ? (
              <Image source={{ uri: item.profileImage }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Text style={styles.avatarText}>
                  {(item.username || item.name)?.charAt(0).toUpperCase() || 'U'}
                </Text>
              </View>
            )}
          </View>

          {/* User Info */}
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{item.username || item.name}</Text>
            <Text style={styles.userBio} numberOfLines={1}>
              {item.bio || 'No bio'}
            </Text>
          </View>

          {/* Follow Button */}
          <TouchableOpacity
            style={[
              styles.followButton,
              userFollowing && styles.followingButton,
            ]}
            onPress={() => {
              if (userFollowing) {
                handleUnfollowUser(item.id || item.tapestry_id);
              } else {
                handleFollowUser(item.id || item.tapestry_id);
              }
            }}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator
                size="small"
                color={userFollowing ? colors.text.primary : colors.background.primary}
              />
            ) : (
              <>
                <Ionicons
                  name={userFollowing ? 'checkmark' : 'person-add'}
                  size={16}
                  color={userFollowing ? colors.text.primary : colors.background.primary}
                />
                <Text
                  style={[
                    styles.followButtonText,
                    userFollowing && styles.followingButtonText,
                  ]}
                >
                  {userFollowing ? 'Following' : 'Follow'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Search Users</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Ionicons
              name="search"
              size={20}
              color={colors.text.secondary}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by username or bio..."
              placeholderTextColor={colors.text.secondary}
              value={searchQuery}
              onChangeText={handleSearch}
              returnKeyType="search"
            />
            {searchQuery ? (
              <TouchableOpacity
                onPress={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
              >
                <Ionicons name="close-circle" size={20} color={colors.text.secondary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Results */}
        {isSearching ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={colors.brand.accent} />
            <Text style={styles.loadingText}>Searching...</Text>
          </View>
        ) : searchQuery && searchResults.length === 0 ? (
          <View style={styles.centerContainer}>
            <Ionicons name="search" size={48} color={colors.text.secondary} />
            <Text style={styles.emptyText}>No users found</Text>
            <Text style={styles.emptySubtext}>Try searching with a different query</Text>
          </View>
        ) : searchResults.length > 0 ? (
          <FlatList
            data={searchResults}
            renderItem={renderUserItem}
            keyExtractor={(item) => item.id || item.tapestry_id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <View style={styles.centerContainer}>
            <Ionicons name="people" size={48} color={colors.text.secondary} />
            <Text style={styles.emptyText}>Search for users</Text>
            <Text style={styles.emptySubtext}>Find and follow interesting people</Text>
          </View>
        )}
      </View>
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
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  title: {
    ...typography.h2,
    color: colors.text.primary,
    fontWeight: '700',
  },
  closeButton: {
    padding: spacing.sm,
  },

  // Search
  searchContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border.primary,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.card,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.md,
    color: colors.text.primary,
    ...typography.body,
  },

  // Center Container
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  loadingText: {
    ...typography.body,
    color: colors.text.secondary,
    marginTop: spacing.md,
  },
  emptyText: {
    ...typography.h3,
    color: colors.text.primary,
    marginTop: spacing.lg,
    textAlign: 'center',
  },
  emptySubtext: {
    ...typography.caption,
    color: colors.text.secondary,
    marginTop: spacing.sm,
    textAlign: 'center',
  },

  // User List
  listContent: {
    paddingVertical: spacing.sm,
  },
  userItemContainer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.background.card,
    gap: spacing.md,
  },

  // Avatar
  avatarContainer: {
    marginRight: spacing.sm,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    backgroundColor: colors.brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.background.primary,
  },

  // User Info
  userInfo: {
    flex: 1,
  },
  userName: {
    ...typography.body,
    color: colors.text.primary,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  userBio: {
    ...typography.caption,
    color: colors.text.secondary,
  },

  // Follow Button
  followButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 6,
    backgroundColor: colors.brand.accent,
    gap: spacing.xs,
  },
  followingButton: {
    backgroundColor: colors.background.card,
    borderWidth: 1,
    borderColor: colors.border.primary,
  },
  followButtonText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.background.primary,
  },
  followingButtonText: {
    color: colors.text.primary,
  },
});
