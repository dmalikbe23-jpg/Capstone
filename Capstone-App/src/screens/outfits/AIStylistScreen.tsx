import { useEffect, useState } from 'react';
import { View, Text, Dimensions, Pressable } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  interpolate,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { AppImage } from '@/components/shared/AppImage';
import { CompatibilityRing } from '@/components/outfits/CompatibilityRing';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';
import { OCCASIONS } from '@/constants/categories';
import { useOutfitAI, useOutfitRecommendations, useWeather } from '@/hooks';
import { useToastStore } from '@/components/ui/Toast';
import { useWardrobeStore } from '@/store/wardrobeStore';
import type { Occasion, Outfit } from '@/types';
import { hapticLight, hapticMedium } from '@/utils/haptics';

const { width } = Dimensions.get('window');

export function AIStylistScreen() {
  const navigation = useNavigation();
  const [occasion, setOccasion] = useState<Occasion>('casual');
  const { data: outfits, isLoading, isError, error, refetch } = useOutfitRecommendations(occasion);
  const { data: weather } = useWeather();
  const showToast = useToastStore((s) => s.show);
  const { feedbackMutation } = useOutfitAI();
  const [deck, setDeck] = useState<Outfit[]>([]);

  useEffect(() => {
    if (outfits) setDeck(outfits);
  }, [outfits]);

  const currentOutfits = deck.length ? deck : outfits ?? [];

  const handleAction = async (action: 'skip' | 'save' | 'wear') => {
    const current = currentOutfits[0];
    if (!current) return;
    hapticMedium();
    try {
      await feedbackMutation.mutateAsync({ outfit: current, action });
      const msg = action === 'skip' ? 'Skipped—your taste profile was updated' : action === 'save' ? 'Outfit saved!' : 'Marked as worn today';
      showToast(msg, 'success');
      setDeck((d) => d.slice(1));
    } catch {
      showToast('Could not save your feedback', 'error');
    }
  };

  return (
    <ScreenWrapper
      loading={isLoading}
      error={isError
        ? ((error as { response?: { data?: { detail?: string } } })?.response?.data?.detail
          ?? 'Failed to load recommendations')
        : null}
      onRetry={refetch}
      empty={!currentOutfits.length}
      emptyTitle="No outfits found"
      emptyMessage="Try a different occasion"
      emptyActionLabel="Build My Own"
      onEmptyAction={() => navigation.navigate('OutfitBuilder' as never)}
    >
      <View className="px-4 pt-2">
        {weather && (
          <View className="flex-row items-center self-start mb-4 px-3 py-2 rounded-full bg-surface border border-border gap-2">
            <Ionicons name="sunny" size={16} color="#C8A96E" />
            <Text className="text-text-primary font-mono text-sm">{weather.temperature}°C · {weather.condition}</Text>
          </View>
        )}
        <View className="flex-row flex-wrap mb-4">
          {OCCASIONS.map((o) => (
            <Chip key={o.key} label={o.label} selected={occasion === o.key} onPress={() => setOccasion(o.key)} />
          ))}
        </View>
      </View>

      <View className="flex-1 items-center justify-center">
        {!!currentOutfits.length && (
          <View className="absolute top-0 left-4 z-20 rounded-full bg-background/90 border border-border px-3 py-2">
            <Text className="text-accent font-mono text-xs">
              Combination {(outfits?.length ?? currentOutfits.length) - currentOutfits.length + 1} of {outfits?.length ?? currentOutfits.length}
            </Text>
          </View>
        )}
        {currentOutfits.slice(0, 3).map((outfit, index) => (
          <SwipeCard
            key={outfit.id}
            outfit={outfit}
            index={index}
            onSkip={() => void handleAction('skip')}
            onSave={() => void handleAction('save')}
            onWear={() => void handleAction('wear')}
          />
        ))}
      </View>

      <View className="px-4 pb-6">
        <Button variant="secondary" label="Build My Own" onPress={() => navigation.navigate('OutfitBuilder' as never)} />
      </View>
    </ScreenWrapper>
  );
}

function SwipeCard({
  outfit,
  index,
  onSkip,
  onSave,
  onWear,
}: {
  outfit: Outfit;
  index: number;
  onSkip: () => void;
  onSave: () => void;
  onWear: () => void;
}) {
  const items = useWardrobeStore((s) => s.items);
  const outfitItems = items.filter((i) => outfit.itemIds.includes(i.id));
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(index * 8);

  const gesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
    })
    .onEnd((e) => {
      if (e.translationX > 120) runOnJS(onSave)();
      else if (e.translationX < -120) runOnJS(onSkip)();
      translateX.value = withSpring(0);
    });

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${interpolate(translateX.value, [-200, 0, 200], [-15, 0, 15])}deg` },
      { scale: 1 - index * 0.05 },
    ],
    zIndex: 10 - index,
  }));

  if (index > 0) return null;

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[style, { width: width - 32 }]} className="absolute">
        <View className="bg-surface rounded-lg border border-border overflow-hidden">
          <View className="h-80 relative bg-background flex-row flex-wrap">
            {outfitItems.length ? outfitItems.slice(0, 4).map((item) => {
              const visibleCount = Math.min(outfitItems.length, 4);
              return (
                <View
                  key={item.id}
                  style={{
                    width: visibleCount === 1 ? '100%' : '50%',
                    height: visibleCount <= 2 ? '100%' : '50%',
                  }}
                  className="p-1"
                >
                  <AppImage source={{ uri: item.imageUrl }} className="w-full h-full rounded-sm" contentFit="cover" />
                  <View className="absolute bottom-2 left-2 rounded-full bg-black/75 px-2 py-1">
                    <Text className="text-white text-xs font-mono">{item.name}</Text>
                  </View>
                </View>
              );
            }) : (
              <AppImage source={{ uri: outfit.imageUrl }} className="w-full h-full" contentFit="cover" />
            )}
            <View className="absolute top-4 right-4">
              <CompatibilityRing score={outfit.compatibilityScore} size={72} />
            </View>
          </View>
          <View className="p-4">
            <Text className="text-text-primary font-display text-xl">{outfit.name}</Text>
            <Text className="text-text-secondary font-body text-sm mt-1">{outfit.explanation}</Text>
            <Text className="text-text-secondary font-mono text-xs mt-3">
              {outfitItems.map((item) => item.name).join(' + ')}
            </Text>
            <View className="flex-row justify-around mt-4 pt-4 border-t border-border">
              <Pressable accessibilityLabel="Skip outfit" onPress={onSkip} className="items-center">
                <Ionicons name="close" size={28} color="#E05252" />
              </Pressable>
              <Pressable accessibilityLabel="Save outfit" onPress={onSave} className="items-center">
                <Ionicons name="heart" size={28} color="#C8A96E" />
              </Pressable>
              <Pressable accessibilityLabel="Wear today" onPress={onWear} className="items-center">
                <Ionicons name="checkmark-circle" size={28} color="#52C99A" />
              </Pressable>
            </View>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}
