import { View, Text, Pressable } from 'react-native';
import { AppImage } from '@/components/shared/AppImage';
import { Badge } from '@/components/ui/Badge';
import type { Product } from '@/types';
import { formatCurrency } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';
import { cn } from '@/utils/helpers';

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  onPress?: () => void;
  className?: string;
}

export function ProductCard({ product, compact, onPress, className }: ProductCardProps) {
  return (
    <Pressable
      accessibilityLabel={`${product.title}, ${formatCurrency(product.price)}`}
      onPress={() => {
        hapticLight();
        onPress?.();
      }}
      className={cn('flex-1 m-1', className)}
    >
      <View className="aspect-square rounded-md overflow-hidden bg-surface border border-border relative">
        <AppImage source={{ uri: product.imageUrls[0] }} className="w-full h-full" contentFit="cover" />
        {product.isNew && (
          <View className="absolute top-2 left-2">
            <Badge label="New" variant="accent" />
          </View>
        )}
        <View className="absolute top-2 right-2">
          <Badge label={product.condition.replace('_', ' ')} />
        </View>
      </View>
      <Text className="text-text-primary font-body text-sm mt-2" numberOfLines={1}>
        {product.title}
      </Text>
      <Text className="text-accent font-body-semibold text-base">{formatCurrency(product.price)}</Text>
      {!compact && (
        <Text className="text-text-tertiary font-mono text-xs">
          ★ {product.seller.rating} · {product.seller.name}
        </Text>
      )}
    </Pressable>
  );
}
