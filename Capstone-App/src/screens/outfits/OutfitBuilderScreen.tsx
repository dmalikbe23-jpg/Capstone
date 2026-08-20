import { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { AppImage } from '@/components/shared/AppImage';
import { CompatibilityRing } from '@/components/outfits/CompatibilityRing';
import { useWardrobeStore } from '@/store/wardrobeStore';
import { calculateCompatibility } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

export function OutfitBuilderScreen() {
  const navigation = useNavigation();
  const items = useWardrobeStore((s) => s.items);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleItem = (id: string) => {
    hapticLight();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 4 ? [...prev, id] : prev,
    );
  };

  const score = selectedIds.length > 1 ? calculateCompatibility(selectedIds) : 0;

  return (
    <ScreenWrapper>
      <Header title="Outfit Builder" showBack onBack={() => navigation.goBack()} />
      <View className="flex-1 px-4">
        <View className="h-64 bg-surface-raised rounded-lg border border-border items-center justify-center mb-4 relative">
          <Text className="text-text-tertiary font-body mb-4">Drag items to build your look</Text>
          <View className="flex-row flex-wrap justify-center gap-2 px-4">
            {selectedIds.map((id) => {
              const item = items.find((i) => i.id === id);
              if (!item) return null;
              return (
                <AppImage key={id} source={{ uri: item.imageUrl }} className="w-20 h-24 rounded-md" contentFit="cover" />
              );
            })}
          </View>
          {score > 0 && (
            <View className="absolute top-4 right-4">
              <CompatibilityRing score={score} size={64} />
            </View>
          )}
        </View>

        {score > 0 && (
          <Text className="text-text-secondary font-body text-center mb-4">
            {score >= 80 ? 'Excellent color harmony and style match!' : score >= 60 ? 'Good combo — consider adding an accessory.' : 'Try mixing complementary colors.'}
          </Text>
        )}

        <Text className="text-text-primary font-display text-lg mb-3">Your Wardrobe</Text>
        <ScrollView className="flex-1">
          <View className="flex-row flex-wrap">
            {items.map((item) => (
              <Pressable
                key={item.id}
                accessibilityLabel={`Select ${item.name}`}
                onPress={() => toggleItem(item.id)}
                className={`w-1/3 p-1 ${selectedIds.includes(item.id) ? 'opacity-100' : 'opacity-70'}`}
              >
                <View className={`rounded-md overflow-hidden border-2 ${selectedIds.includes(item.id) ? 'border-accent' : 'border-transparent'}`}>
                  <AppImage source={{ uri: item.imageUrl }} className="aspect-square" contentFit="cover" />
                </View>
                <Text className="text-text-secondary font-mono text-xs mt-1 text-center" numberOfLines={1}>{item.name}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
    </ScreenWrapper>
  );
}
