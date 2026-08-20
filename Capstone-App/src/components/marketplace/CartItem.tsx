import { View, Text, Pressable } from 'react-native';
import { AppImage } from '@/components/shared/AppImage';
import { Ionicons } from '@expo/vector-icons';
import type { Product } from '@/types';
import { formatCurrency } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

interface CartItemRowProps {
  product: Product;
  quantity: number;
  onUpdateQty: (qty: number) => void;
  onRemove: () => void;
}

export function CartItemRow({ product, quantity, onUpdateQty, onRemove }: CartItemRowProps) {
  return (
    <View className="flex-row items-center py-3 border-b border-border">
      <AppImage source={{ uri: product.imageUrls[0] }} className="w-16 h-16 rounded-md" contentFit="cover" />
      <View className="flex-1 ml-3">
        <Text className="text-text-primary font-body text-base" numberOfLines={1}>
          {product.title}
        </Text>
        <Text className="text-accent font-body-semibold">{formatCurrency(product.price)}</Text>
      </View>
      <View className="flex-row items-center gap-2">
        <Pressable
          accessibilityLabel="Decrease quantity"
          onPress={() => {
            hapticLight();
            onUpdateQty(quantity - 1);
          }}
          className="w-8 h-8 rounded-sm border border-border items-center justify-center"
        >
          <Ionicons name="remove" size={16} color="#F5F5F0" />
        </Pressable>
        <Text className="text-text-primary font-mono w-6 text-center">{quantity}</Text>
        <Pressable
          accessibilityLabel="Increase quantity"
          onPress={() => {
            hapticLight();
            onUpdateQty(quantity + 1);
          }}
          className="w-8 h-8 rounded-sm border border-border items-center justify-center"
        >
          <Ionicons name="add" size={16} color="#F5F5F0" />
        </Pressable>
        <Pressable
          accessibilityLabel="Remove item"
          onPress={() => {
            hapticLight();
            onRemove();
          }}
          className="ml-2"
        >
          <Ionicons name="trash-outline" size={20} color="#E05252" />
        </Pressable>
      </View>
    </View>
  );
}
