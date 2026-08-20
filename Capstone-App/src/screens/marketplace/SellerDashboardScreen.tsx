import { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { AppImage } from '@/components/shared/AppImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { marketplaceService } from '@/services';
import { formatCurrency } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

type Tab = 'listings' | 'orders' | 'earnings';

export function SellerDashboardScreen() {
  const [tab, setTab] = useState<Tab>('listings');
  const { data: stats } = useQuery({ queryKey: ['seller-stats'], queryFn: () => marketplaceService.getSellerStats() });
  const { data: listings } = useQuery({ queryKey: ['seller-listings'], queryFn: () => marketplaceService.getSellerListings() });
  const { data: orders } = useQuery({ queryKey: ['seller-orders'], queryFn: () => marketplaceService.getSellerOrders() });

  return (
    <ScreenWrapper>
      <Header title="Seller Dashboard" showBack />
      <ScrollView className="flex-1 px-4">
        {stats && (
          <View className="flex-row gap-3 mb-6">
            <View className="flex-1 bg-surface p-4 rounded-md border border-border items-center">
              <Text className="text-accent font-display text-2xl">{stats.totalSales}</Text>
              <Text className="text-text-secondary font-mono text-xs">Total Sales</Text>
            </View>
            <View className="flex-1 bg-surface p-4 rounded-md border border-border items-center">
              <Text className="text-accent font-display text-lg">{formatCurrency(stats.revenue)}</Text>
              <Text className="text-text-secondary font-mono text-xs">Revenue</Text>
            </View>
            <View className="flex-1 bg-surface p-4 rounded-md border border-border items-center">
              <Text className="text-accent font-display text-2xl">{stats.activeListings}</Text>
              <Text className="text-text-secondary font-mono text-xs">Active</Text>
            </View>
          </View>
        )}

        <View className="flex-row mb-4">
          {(['listings', 'orders', 'earnings'] as Tab[]).map((t) => (
            <Pressable
              key={t}
              onPress={() => { hapticLight(); setTab(t); }}
              className={`flex-1 py-3 items-center border-b-2 ${tab === t ? 'border-accent' : 'border-transparent'}`}
            >
              <Text className={`font-body capitalize ${tab === t ? 'text-accent' : 'text-text-secondary'}`}>{t}</Text>
            </Pressable>
          ))}
        </View>

        {tab === 'listings' && listings?.map((l) => (
          <View key={l.id} className="flex-row items-center bg-surface p-3 rounded-md border border-border mb-2">
            <AppImage source={{ uri: l.imageUrl }} className="w-14 h-14 rounded-md" contentFit="cover" />
            <View className="flex-1 ml-3">
              <Text className="text-text-primary font-body">{l.title}</Text>
              <Text className="text-accent font-body-semibold">{formatCurrency(l.price)}</Text>
            </View>
            <Badge label={l.status} variant={l.status === 'active' ? 'success' : 'default'} />
          </View>
        ))}

        {tab === 'orders' && orders?.map((o) => (
          <View key={o.id} className="bg-surface p-4 rounded-md border border-border mb-2">
            <View className="flex-row justify-between">
              <Text className="text-text-primary font-body">{o.productTitle}</Text>
              <Badge label={o.status} />
            </View>
            <Text className="text-text-secondary font-mono text-xs mt-1">{o.date} · {formatCurrency(o.amount)}</Text>
          </View>
        ))}

        {tab === 'earnings' && stats && (
          <View className="items-center py-8">
            <Text className="text-text-secondary font-body mb-2">Total Earnings</Text>
            <Text className="text-accent font-display text-4xl mb-6">{formatCurrency(stats.revenue)}</Text>
            <View className="w-full h-32 bg-surface-raised rounded-md border border-border items-center justify-center mb-6">
              <Text className="text-text-tertiary font-mono text-sm">Earnings chart</Text>
            </View>
            <Button label="Request Payout" onPress={() => {}} />
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}
