import { View, Text, Pressable } from 'react-native';
import { AppImage } from '@/components/shared/AppImage';
import { CompatibilityRing } from '@/components/outfits/CompatibilityRing';
import type { Outfit } from '@/types';
import { useWardrobeStore } from '@/store/wardrobeStore';
import { hapticLight } from '@/utils/haptics';
import { cn } from '@/utils/helpers';

interface OutfitCardProps {
  outfit: Outfit;
  compact?: boolean;
  onPress?: () => void;
  className?: string;
}

export function OutfitCard({ outfit, compact, onPress, className }: OutfitCardProps) {
  const items = useWardrobeStore((s) => s.items);
  const outfitItems = items.filter((i) => outfit.itemIds.includes(i.id));
  const imageUrls = outfit.imageUrls?.length
    ? outfit.imageUrls
    : outfitItems.length
      ? outfitItems.map((item) => item.imageUrl)
      : [outfit.imageUrl];
  const visibleImages = imageUrls.slice(0, 4);

  return (
    <Pressable
      accessibilityLabel={`${outfit.name}, ${outfit.compatibilityScore}% match`}
      onPress={() => {
        hapticLight();
        onPress?.();
      }}
      className={cn('bg-surface rounded-md border border-border overflow-hidden', className)}
    >
      <View className={cn('relative flex-row flex-wrap bg-background', compact ? 'h-40' : 'h-64')}>
        {visibleImages.map((imageUrl, index) => (
          <View
            key={`${imageUrl}-${index}`}
            style={{
              width: visibleImages.length === 1 ? '100%' : '50%',
              height: visibleImages.length <= 2 ? '100%' : '50%',
            }}
            className="p-0.5"
          >
            <AppImage source={{ uri: imageUrl }} className="w-full h-full" contentFit="cover" />
          </View>
        ))}
        <View className="absolute inset-0 bg-black/40" />
        <View className="absolute top-3 right-3">
          <CompatibilityRing score={outfit.compatibilityScore} size={compact ? 56 : 72} />
        </View>
        <View className="absolute bottom-3 left-3 right-3">
          <Text className="text-text-primary font-display text-lg">{outfit.name}</Text>
          {!compact && (
            <Text className="text-text-secondary font-body text-sm mt-1" numberOfLines={1}>
              {outfit.explanation}
            </Text>
          )}
        </View>
      </View>
      {!compact && (
        <View className="flex-row p-3 gap-2">
          {outfitItems.slice(0, 4).map((item) => (
            <AppImage
              key={item.id}
              source={{ uri: item.imageUrl }}
              className="w-10 h-10 rounded-sm"
              contentFit="cover"
            />
          ))}
        </View>
      )}
    </Pressable>
  );
}
