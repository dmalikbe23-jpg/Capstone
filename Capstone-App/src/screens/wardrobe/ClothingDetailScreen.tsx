import { View, Text, ScrollView, Alert, Platform, Pressable } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { AppImage } from '@/components/shared/AppImage';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useWardrobeStore } from '@/store/wardrobeStore';
import { useToastStore } from '@/components/ui/Toast';
import { useAuthStore } from '@/store/authStore';
import { wardrobeService } from '@/services';
import { CLOTHING_CATEGORIES } from '@/constants/categories';
import type { ClothingCategory } from '@/types';

export function ClothingDetailScreen() {
  const route = useRoute<RouteProp<{ params: { id: string } }>>();
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const { id } = route.params;
  const item = useWardrobeStore((s) => s.items.find((i) => i.id === id));
  const { removeItem, incrementWearCount, updateItem } = useWardrobeStore();
  const showToast = useToastStore((s) => s.show);
  const userId = useAuthStore((s) => s.user?.id) ?? 'demo-user';

  if (!item) {
    return <ScreenWrapper error="Item not found" onRetry={() => navigation.goBack()} />;
  }

  const performDelete = async () => {
    try {
      await wardrobeService.deleteItem(userId, id);
      removeItem(id);
      showToast('Item deleted', 'success');
      navigation.goBack();
    } catch {
      showToast('Could not delete item', 'error');
    }
  };

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Delete ${item.name}? This cannot be undone.`)) {
        void performDelete();
      }
      return;
    }
    Alert.alert('Delete Item', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => void performDelete(),
      },
    ]);
  };

  const correctCategory = async (category: ClothingCategory) => {
    try {
      const updated = await wardrobeService.updateItem(userId, id, { category });
      updateItem(id, updated);
      showToast(`Category changed to ${category}`, 'success');
    } catch {
      showToast('Could not update category', 'error');
    }
  };

  return (
    <ScreenWrapper>
      <ScrollView className="flex-1">
        <AppImage source={{ uri: item.imageUrl }} className="w-full h-96" contentFit="cover" />
        <View className="px-4 py-6">
          <Text className="text-text-primary font-display text-2xl mb-1">{item.name}</Text>
          <Text className="text-text-secondary font-body text-base mb-4">{item.brand}</Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            <Badge label={item.category} variant="accent" />
            <Badge label={item.color} />
            <Badge label={item.pattern} />
            <Badge label={item.season} />
          </View>
          <Text className="text-text-tertiary font-mono text-xs mb-6">
            Worn {item.wearCount} times{item.lastWorn ? ` · Last worn ${item.lastWorn}` : ''}
          </Text>
          <Text className="text-text-primary font-display text-lg mb-2">Correct category</Text>
          <Text className="text-text-secondary font-body text-sm mb-3">
            Change this when the CNN prediction is incorrect.
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            {CLOTHING_CATEGORIES.filter((category) => category.key !== 'all').map((category) => (
              <Pressable
                key={category.key}
                onPress={() => void correctCategory(category.key as ClothingCategory)}
                className={`px-4 py-2 rounded-full border ${
                  item.category === category.key
                    ? 'border-accent bg-accent-soft'
                    : 'border-border bg-surface'
                }`}
              >
                <Text className={item.category === category.key ? 'text-accent' : 'text-text-secondary'}>
                  {category.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <Button label="Create Outfit" onPress={() => navigation.navigate('OutfitBuilder')} className="mb-3" />
          <Button
            variant="secondary"
            label="Wear Today"
            onPress={() => {
              incrementWearCount(id);
              showToast('Logged to wear history', 'success');
            }}
            className="mb-3"
          />
          <Button variant="ghost" label="Delete" onPress={handleDelete} />
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}
