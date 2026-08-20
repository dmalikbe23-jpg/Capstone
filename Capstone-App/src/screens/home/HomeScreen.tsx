import { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { AppImage } from '@/components/shared/AppImage';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { OutfitCard } from '@/components/outfits/OutfitCard';
import { OCCASIONS } from '@/constants/categories';
import { useOutfitRecommendations, useWeather, useWardrobeStats, useSocialFeed } from '@/hooks';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { getGreeting, formatDate } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';
import type { Occasion } from '@/types';

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const user = useAuthStore((s) => s.user);
  const cartCount = useCartStore((s) => s.itemCount());
  const { data: weather, isLoading: weatherLoading, refetch: refetchWeather, isError: weatherError } = useWeather();
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useWardrobeStats();
  const { data: feed, isLoading: feedLoading, refetch: refetchFeed } = useSocialFeed();
  const [selectedOccasion, setSelectedOccasion] = useState<Occasion>('casual');
  const { data: recommendations, refetch: refetchRecommendations } = useOutfitRecommendations(selectedOccasion);

  const loading = weatherLoading || statsLoading || feedLoading;
  const todayOutfit = recommendations?.[0];

  return (
    <ScreenWrapper>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => { refetchWeather(); refetchStats(); refetchFeed(); }} tintColor="#C8A96E" />
        }
      >
        <View className="mx-4 mt-4 mb-6 p-6 rounded-xl bg-surface border border-border overflow-hidden">
          <View className="absolute -right-12 -top-16 w-52 h-52 rounded-full bg-accent-soft" />
          <Text className="text-accent font-mono text-xs uppercase tracking-widest">AURA · Personal wardrobe</Text>
          <Text className="text-text-primary font-display text-3xl mt-3">
            {getGreeting()}, {user?.fullName?.split(' ')[0] ?? 'there'}
          </Text>
          <Text className="text-text-secondary font-body mt-2">{formatDate(new Date())}</Text>
          {weather && (
            <View className="flex-row items-center self-start mt-5 px-3 py-2 rounded-full bg-surface-raised border border-border gap-2">
              <Ionicons name="sunny" size={16} color="#C8A96E" />
              <Text className="text-text-primary font-mono text-sm">
                {weather.temperature}°C · {weather.condition} · {weather.location}
              </Text>
            </View>
          )}
          {weatherError && (
            <Text className="text-text-tertiary font-body text-sm mt-4">Add a valid city in Profile to enable live weather styling.</Text>
          )}
          <View className="flex-row gap-3 mt-6">
            <Button label="Ask AI Stylist" onPress={() => navigation.navigate('Chat')} className="flex-1" />
            <Button label="Analyze wardrobe" variant="secondary" onPress={() => navigation.navigate('StyleAnalysis')} className="flex-1" />
          </View>
        </View>

        <View className="px-4 mb-6">
          <View className="flex-row items-end justify-between mb-3">
            <View>
              <Text className="text-accent font-mono text-xs uppercase tracking-widest">Curated for you</Text>
              <Text className="text-text-primary font-display text-2xl mt-1">Today’s Look</Text>
            </View>
            {todayOutfit && <Text className="text-accent font-display text-xl">{todayOutfit.compatibilityScore}%</Text>}
          </View>
          {todayOutfit ? <Pressable
            accessibilityLabel="Today's recommended outfit"
            onPress={() => hapticLight()}
            className="rounded-xl overflow-hidden h-80 border border-border"
          >
            <AppImage source={{ uri: todayOutfit.imageUrl }} className="w-full h-full" contentFit="cover" />
            <View className="absolute inset-0 bg-black/50 justify-end p-6">
              <View className="self-start bg-accent rounded-full px-3 py-1 mb-3">
                <Text className="text-background font-body-semibold text-xs uppercase">{selectedOccasion}</Text>
              </View>
              <Text className="text-white font-display text-3xl">{todayOutfit.name}</Text>
              <Text className="text-white/80 font-body mt-2" numberOfLines={2}>{todayOutfit.explanation}</Text>
            </View>
          </Pressable> : (
            <Card>
              <Text className="text-text-primary font-body-semibold">Build your real wardrobe first</Text>
              <Text className="text-text-secondary font-body mt-1">Upload a dress, or a top and bottom, to generate today's look.</Text>
            </Card>
          )}
        </View>

        <Text className="text-text-primary font-display text-2xl px-4 mb-3">Dress for the moment</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 mb-6">
          {OCCASIONS.map((o) => (
            <Chip
              key={o.key}
              label={o.label}
              selected={selectedOccasion === o.key}
              onPress={() => setSelectedOccasion(o.key)}
            />
          ))}
        </ScrollView>

        <Text className="text-text-primary font-display text-2xl px-4 mb-3">Wardrobe snapshot</Text>
        <View className="flex-row px-4 gap-3 mb-6">
          {stats && (
            <>
              <Card className="flex-1 items-center py-4">
                <Text className="text-accent font-display text-2xl">{stats.totalItems}</Text>
                <Text className="text-text-secondary font-mono text-xs">Items</Text>
              </Card>
              <Card className="flex-1 items-center py-4">
                <Text className="text-text-primary font-body text-sm text-center" numberOfLines={1}>{stats.mostWorn.name}</Text>
                <Text className="text-text-secondary font-mono text-xs">Most Worn ({stats.mostWorn.count}x)</Text>
              </Card>
              <Card className="flex-1 items-center py-4">
                <Text className="text-text-primary font-body text-sm text-center" numberOfLines={1}>{stats.leastWorn.name}</Text>
                <Text className="text-text-secondary font-mono text-xs">Least Worn</Text>
              </Card>
            </>
          )}
        </View>

        <View className="flex-row items-center justify-between px-4 mb-3">
          <Text className="text-text-primary font-display text-xl">Trending Now</Text>
          <Pressable accessibilityLabel="View social feed" onPress={() => navigation.navigate('SocialFeed')}>
            <Text className="text-accent font-body text-sm">See all</Text>
          </Pressable>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 mb-6">
          {(feed ?? []).slice(0, 3).map((post) => (
            <View key={post.id} className="w-64 mr-3">
              <OutfitCard
                outfit={{
                  id: post.id,
                  name: post.caption,
                  occasion: 'casual',
                  compatibilityScore: 90,
                  imageUrl: post.outfitImageUrl,
                  itemIds: [],
                  explanation: post.caption,
                }}
                compact
              />
            </View>
          ))}
        </ScrollView>

        {cartCount > 0 && (
          <View className="px-4 mb-8">
            <Card pressable onPress={() => navigation.navigate('Cart')} className="flex-row items-center justify-between">
              <View>
                <Text className="text-text-primary font-body-semibold">Continue Shopping</Text>
                <Text className="text-text-secondary font-body text-sm">{cartCount} items in cart</Text>
              </View>
              <Ionicons name="cart-outline" size={24} color="#C8A96E" />
            </Card>
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}
