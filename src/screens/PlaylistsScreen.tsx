import React, { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlaylistModal } from '../components/PlaylistModal';

interface PlaylistsScreenProps {
  navigation?: any;
}

export const PlaylistsScreen: React.FC<PlaylistsScreenProps> = ({ navigation }) => {
  // Always show the playlist modal when this screen is opened
  return (
    <SafeAreaView style={{ flex: 1 }}>
      <PlaylistModal visible={true} onClose={() => navigation?.goBack()} />
    </SafeAreaView>
  );
};
