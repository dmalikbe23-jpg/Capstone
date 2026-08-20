import { View, Text, Pressable } from 'react-native';
import { AppImage } from '@/components/shared/AppImage';
import { Badge } from '@/components/ui/Badge';
import type { ClothingItem } from '@/types';
import { hapticLight, hapticMedium } from '@/utils/haptics';
import { cn } from '@/utils/helpers';

interface ClothingCardProps {
  item: ClothingItem;
  onPress?: () => void;
  onLongPress?: () => void;
  className?: string;
}

export function ClothingCard({ item, onPress, onLongPress, className }: ClothingCardProps) {
  return (
    <Pressable
      accessibilityLabel={`${item.name} by ${item.brand}`}
      onPress={() => {
        hapticLight();
        onPress?.();
      }}
      onLongPress={() => {
        hapticMedium();
        onLongPress?.();
      }}
      className={cn('w-[48%] max-w-72 m-1', className)}
    >
      <View className="aspect-square rounded-md overflow-hidden bg-surface border border-border">
        <AppImage source={{ uri: item.imageUrl }} className="w-full h-full" contentFit="cover" />
        <View className="absolute top-2 left-2">
          <Badge label={item.category} variant="accent" />
        </View>
        <View
          className="absolute bottom-2 right-2 w-3 h-3 rounded-full border border-border"
          style={{ backgroundColor: item.colorHex }}
        />
      </View>
      <Text className="text-text-primary font-body text-sm mt-2" numberOfLines={1}>
        {item.name}
      </Text>
      <Text className="text-text-tertiary font-mono text-xs">{item.brand}</Text>
    </Pressable>
  );
}
