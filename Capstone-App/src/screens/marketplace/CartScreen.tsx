import { View, Text, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { CartItemRow } from '@/components/marketplace/CartItem';
import { Button } from '@/components/ui/Button';
import { useCartStore } from '@/store/cartStore';
import { formatCurrency } from '@/utils/helpers';

export function CartScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const { items, updateQty, removeFromCart, total } = useCartStore();
  const subtotal = total();
  const shipping = items.length ? 99 : 0;

  return (
    <ScreenWrapper empty={!items.length} emptyTitle="Your cart is empty" emptyMessage="Browse the marketplace to find something you love" emptyActionLabel="Shop Now" onEmptyAction={() => navigation.goBack()}>
      <Header title="Shopping Cart" showBack onBack={() => navigation.goBack()} />
      <ScrollView className="flex-1 px-4">
        {items.map(({ product, quantity }) => (
          <CartItemRow
            key={product.id}
            product={product}
            quantity={quantity}
            onUpdateQty={(qty) => updateQty(product.id, qty)}
            onRemove={() => removeFromCart(product.id)}
          />
        ))}

        <View className="mt-6 p-4 bg-surface rounded-md border border-border">
          <View className="flex-row justify-between mb-2">
            <Text className="text-text-secondary font-body">Subtotal</Text>
            <Text className="text-text-primary font-body">{formatCurrency(subtotal)}</Text>
          </View>
          <View className="flex-row justify-between mb-2">
            <Text className="text-text-secondary font-body">Shipping</Text>
            <Text className="text-text-primary font-body">{formatCurrency(shipping)}</Text>
          </View>
          <View className="flex-row justify-between pt-2 border-t border-border">
            <Text className="text-text-primary font-body-semibold">Total</Text>
            <Text className="text-accent font-display text-xl">{formatCurrency(subtotal + shipping)}</Text>
          </View>
        </View>
      </ScrollView>

      <View className="px-4 pb-6">
        <Button label="Checkout" onPress={() => navigation.navigate('Checkout')} />
      </View>
    </ScreenWrapper>
  );
}
