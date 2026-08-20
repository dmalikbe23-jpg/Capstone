import { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { KeyboardAwareScroll } from '@/components/shared/KeyboardAwareScroll';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { useCartStore } from '@/store/cartStore';
import { marketplaceService } from '@/services';
import { formatCurrency } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

const PAYMENT_METHODS = [
  { id: 'card', label: 'Credit/Debit Card', icon: 'card-outline' as const },
  { id: 'upi', label: 'UPI', icon: 'phone-portrait-outline' as const },
  { id: 'wallet', label: 'Wallet', icon: 'wallet-outline' as const },
];

export function CheckoutScreen() {
  const navigation = useNavigation();
  const { items, total, clearCart } = useCartStore();
  const [payment, setPayment] = useState('card');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [address, setAddress] = useState({ line1: '', city: 'New Delhi', pincode: '' });

  const handlePlaceOrder = async () => {
    setLoading(true);
    await marketplaceService.placeOrder(items.map((item) => item.product.id));
    setLoading(false);
    clearCart();
    setSuccess(true);
  };

  if (success) {
    return (
      <ScreenWrapper className="items-center justify-center">
        <Animated.View entering={ZoomIn} className="items-center px-6">
          <View className="w-24 h-24 rounded-full bg-success/20 items-center justify-center mb-4">
            <Ionicons name="checkmark-circle" size={56} color="#52C99A" />
          </View>
          <Text className="text-text-primary font-display text-2xl mb-2">Order Placed!</Text>
          <Text className="text-text-secondary font-body text-center mb-8">
            Your order is confirmed. You'll receive a confirmation email shortly.
          </Text>
          <Button label="Back to Home" onPress={() => navigation.navigate('Main' as never)} />
        </Animated.View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <Header title="Checkout" showBack onBack={() => navigation.goBack()} />
      <KeyboardAwareScroll className="px-4">
        <Text className="text-text-primary font-display text-lg mb-4">Shipping Address</Text>
        <Input label="Address Line" value={address.line1} onChangeText={(t) => setAddress((a) => ({ ...a, line1: t }))} />
        <Input label="City" value={address.city} onChangeText={(t) => setAddress((a) => ({ ...a, city: t }))} />
        <Input label="Pincode" value={address.pincode} onChangeText={(t) => setAddress((a) => ({ ...a, pincode: t }))} keyboardType="numeric" />

        <Text className="text-text-primary font-display text-lg mb-4 mt-4">Payment Method</Text>
        {PAYMENT_METHODS.map((m) => (
          <Pressable
            key={m.id}
            accessibilityLabel={m.label}
            onPress={() => { hapticLight(); setPayment(m.id); }}
            className={`flex-row items-center p-4 rounded-md border mb-2 ${payment === m.id ? 'border-accent bg-accent-soft' : 'border-border bg-surface'}`}
          >
            <Ionicons name={m.icon} size={24} color={payment === m.id ? '#C8A96E' : '#8A8A8A'} />
            <Text className="text-text-primary font-body ml-3">{m.label}</Text>
          </Pressable>
        ))}

        <View className="mt-6 p-4 bg-surface rounded-md border border-border mb-6">
          <Text className="text-text-secondary font-body mb-1">{items.length} items</Text>
          <Text className="text-accent font-display text-2xl">{formatCurrency(total() + 99)}</Text>
        </View>
      </KeyboardAwareScroll>

      <View className="px-4 pb-6">
        <Button label="Place Order" onPress={handlePlaceOrder} loading={loading} />
      </View>
    </ScreenWrapper>
  );
}
