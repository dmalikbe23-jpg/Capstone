import { useState } from 'react';
import { View, Text, FlatList, Pressable, RefreshControl, Share } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { AppImage } from '@/components/shared/AppImage';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { useSocialFeed } from '@/hooks';
import { socialService } from '@/services';
import { hapticLight } from '@/utils/haptics';

export function SocialFeedScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const { data: feed, isLoading, isError, refetch } = useSocialFeed();
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  const toggleLike = async (id: string) => {
    setLiked((prev) => ({ ...prev, [id]: !prev[id] }));
    await socialService.toggleLike(id);
  };

  return (
    <ScreenWrapper loading={isLoading} error={isError ? 'Failed to load feed' : null} onRetry={refetch} empty={!feed?.length} emptyTitle="No posts yet" emptyMessage="Follow stylists to see their outfits">
      <Header title="Explore" showBack onBack={() => navigation.goBack()} />
      <FlatList
        data={feed}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor="#C8A96E" />}
        renderItem={({ item }) => (
          <View className="mb-6 border-b border-border pb-4">
            <View className="flex-row items-center px-4 py-3">
              <Pressable
                accessibilityLabel={`View ${item.user.fullName}'s profile`}
                onPress={() => navigation.navigate('UserProfile', { userId: item.user.id })}
                className="flex-row items-center flex-1"
              >
                <Avatar uri={item.user.avatarUrl} size="sm" />
                <Text className="text-text-primary font-body-semibold ml-3">{item.user.fullName}</Text>
              </Pressable>
              <Button variant="secondary" size="sm" label="Follow" onPress={() => socialService.toggleFollow(item.user.id)} />
            </View>
            <Pressable accessibilityLabel="View outfit">
              <AppImage source={{ uri: item.outfitImageUrl }} className="w-full h-96" contentFit="cover" />
            </Pressable>
            <View className="flex-row items-center px-4 py-3 gap-4">
              <Pressable accessibilityLabel="Like" onPress={() => toggleLike(item.id)} className="flex-row items-center gap-1">
                <Ionicons name={liked[item.id] ?? item.liked ? 'heart' : 'heart-outline'} size={24} color="#C8A96E" />
                <Text className="text-text-secondary font-mono text-sm">{item.likes + (liked[item.id] ? 1 : 0)}</Text>
              </Pressable>
              <Pressable accessibilityLabel="Comment" className="flex-row items-center gap-1">
                <Ionicons name="chatbubble-outline" size={22} color="#8A8A8A" />
                <Text className="text-text-secondary font-mono text-sm">{item.comments}</Text>
              </Pressable>
              <Pressable accessibilityLabel="Share" onPress={() => Share.share({ message: item.caption })}>
                <Ionicons name="share-outline" size={22} color="#8A8A8A" />
              </Pressable>
            </View>
            <Text className="text-text-primary font-body px-4 mb-3">{item.caption}</Text>
            {item.shopProductIds.length > 0 && (
              <Pressable
                accessibilityLabel="Shop this look"
                onPress={() => { hapticLight(); navigation.navigate('Marketplace'); }}
                className="mx-4 py-2 px-4 rounded-full border border-accent self-start"
              >
                <Text className="text-accent font-mono text-sm">Shop this look →</Text>
              </Pressable>
            )}
          </View>
        )}
      />
    </ScreenWrapper>
  );
}
