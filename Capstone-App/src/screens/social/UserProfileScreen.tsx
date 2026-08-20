import { useState } from 'react';
import { View, Text, FlatList } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { socialService } from '@/services';

export function UserProfileScreen() {
  const route = useRoute<RouteProp<{ params: { userId: string } }>>();
  const navigation = useNavigation();
  const [following, setFollowing] = useState(false);
  const { data: user, isLoading, isError, refetch } = useQuery({
    queryKey: ['user', route.params.userId],
    queryFn: () => socialService.getUser(route.params.userId),
  });

  return (
    <ScreenWrapper loading={isLoading} error={isError ? 'User not found' : null} onRetry={refetch}>
      <Header showBack onBack={() => navigation.goBack()} />
      {user && (
        <View className="px-4">
          <View className="items-center py-6">
            <Avatar uri={user.avatarUrl} size="xl" />
            <Text className="text-text-primary font-display text-2xl mt-4">{user.fullName}</Text>
            <View className="flex-row gap-8 mt-4">
              <View className="items-center">
                <Text className="text-text-primary font-display text-xl">{user.itemsCount}</Text>
                <Text className="text-text-secondary font-mono text-xs">Items</Text>
              </View>
              <View className="items-center">
                <Text className="text-text-primary font-display text-xl">{user.followers}</Text>
                <Text className="text-text-secondary font-mono text-xs">Followers</Text>
              </View>
              <View className="items-center">
                <Text className="text-text-primary font-display text-xl">{user.following}</Text>
                <Text className="text-text-secondary font-mono text-xs">Following</Text>
              </View>
            </View>
            <Button
              variant={following ? 'secondary' : 'primary'}
              label={following ? 'Following' : 'Follow'}
              onPress={async () => {
                const result = await socialService.toggleFollow(route.params.userId);
                setFollowing(result.following);
              }}
              className="mt-6 w-40"
            />
          </View>
          <Text className="text-text-primary font-display text-lg mb-3">Shared Wardrobe</Text>
          <Text className="text-text-secondary font-body">This user has not shared wardrobe items publicly.</Text>
        </View>
      )}
    </ScreenWrapper>
  );
}
