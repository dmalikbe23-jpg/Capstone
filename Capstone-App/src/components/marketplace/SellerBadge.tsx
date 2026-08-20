import { View, Text } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import type { Seller } from '@/types';

interface SellerBadgeProps {
  seller: Seller;
}

export function SellerBadge({ seller }: SellerBadgeProps) {
  return (
    <View className="flex-row items-center gap-3">
      <Avatar uri={seller.avatarUrl} size="md" />
      <View>
        <Text className="text-text-primary font-body-semibold text-base">{seller.name}</Text>
        <Text className="text-text-secondary font-mono text-xs">
          ★ {seller.rating} · Responds {seller.responseTime}
        </Text>
      </View>
    </View>
  );
}
