import { useState, useRef } from 'react';
import { View, Text, ScrollView, Dimensions, FlatList } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { AppImage } from '@/components/shared/AppImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SellerBadge } from '@/components/marketplace/SellerBadge';
import { useProduct } from '@/hooks';
import { useCartStore } from '@/store/cartStore';
import { useToastStore } from '@/components/ui/Toast';
import { formatCurrency } from '@/utils/helpers';

const { width } = Dimensions.get('window');

export function ProductDetailScreen() {
  const route = useRoute<RouteProp<{ params: { id: string } }>>();
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const { data: product, isLoading, isError, refetch } = useProduct(route.params.id);
  const addToCart = useCartStore((s) => s.addToCart);
  const showToast = useToastStore((s) => s.show);
  const [imageIndex, setImageIndex] = useState(0);

  if (isLoading) return <ScreenWrapper loading />;
  if (isError || !product) return <ScreenWrapper error="Product not found" onRetry={refetch} />;

  return (
    <ScreenWrapper>
      <Header showBack onBack={() => navigation.goBack()} />
      <ScrollView className="flex-1">
        <FlatList
          horizontal
          pagingEnabled
          data={product.imageUrls}
          keyExtractor={(_, i) => String(i)}
          onMomentumScrollEnd={(e) => setImageIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <AppImage source={{ uri: item }} style={{ width }} className="h-96" contentFit="cover" />
          )}
        />
        <View className="flex-row justify-center gap-1 py-2">
          {product.imageUrls.map((_, i) => (
            <View key={i} className={`w-2 h-2 rounded-full ${i === imageIndex ? 'bg-accent' : 'bg-border'}`} />
          ))}
        </View>

        <View className="px-4 py-4">
          <Text className="text-accent font-display text-3xl mb-2">{formatCurrency(product.price)}</Text>
          <Text className="text-text-primary font-display text-xl mb-2">{product.title}</Text>
          <Badge label={product.condition.replace('_', ' ')} variant="accent" className="self-start mb-4" />
          <SellerBadge seller={product.seller} />
          <Text className="text-text-secondary font-body text-base mt-6 leading-6">{product.description}</Text>

          <Text className="text-text-primary font-display text-lg mt-8 mb-3">Reviews</Text>
          <Text className="text-text-secondary font-body">
            ★ {product.rating} ({product.reviewCount} reviews)
          </Text>
        </View>
      </ScrollView>

      <View className="px-4 pb-6 gap-3 border-t border-border pt-4">
        <Button
          label="Add to Cart"
          onPress={() => {
            addToCart(product);
            showToast('Added to cart', 'success');
          }}
        />
        <Button variant="secondary" label="Message Seller" onPress={() => showToast('Message sent', 'info')} />
      </View>
    </ScreenWrapper>
  );
}
