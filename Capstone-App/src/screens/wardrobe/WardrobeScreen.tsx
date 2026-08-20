import { useState, useRef, useEffect, useMemo } from 'react';
import { View, Text, FlatList, Pressable, TextInput, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import BottomSheet from '@gorhom/bottom-sheet';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { EmptyState } from '@/components/shared/EmptyState';
import { ClothingCard } from '@/components/wardrobe/ClothingCard';
import { CategoryPill } from '@/components/wardrobe/CategoryPill';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Chip } from '@/components/ui/Chip';
import { AppBottomSheet } from '@/components/ui/BottomSheet';
import { useWardrobeStore } from '@/store/wardrobeStore';
import { useAuthStore } from '@/store/authStore';
import { wardrobeService } from '@/services';
import { useWardrobeItems } from '@/hooks';
import { useToastStore } from '@/components/ui/Toast';
import { COLORS_FILTER, SEASONS } from '@/constants/categories';
import type { ClothingCategory } from '@/types';
import { hapticLight } from '@/utils/haptics';

export function WardrobeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const allItems = useWardrobeStore((s) => s.items);
  const { filters, setFilters, addItem, removeItem, updateItem, setItems } = useWardrobeStore();
  const userId = useAuthStore((s) => s.user?.id) ?? 'demo-user';
  const wardrobeQuery = useWardrobeItems();
  const showToast = useToastStore((s) => s.show);
  const filterSheetRef = useRef<BottomSheet>(null);
  const uploadSheetRef = useRef<BottomSheet>(null);
  const [search, setSearch] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [uploadForm, setUploadForm] = useState({ name: '', category: 'tops', color: 'White', pattern: 'Solid', season: 'all', brand: '' });

  useEffect(() => {
    if (wardrobeQuery.data) setItems(wardrobeQuery.data);
  }, [wardrobeQuery.data, setItems]);

  const items = useMemo(() => {
    return allItems.filter((item) => {
      const f = { ...filters, search };
      if (f.category && f.category !== 'all' && item.category !== f.category) return false;
      if (f.color && item.color.toLowerCase() !== f.color.toLowerCase()) return false;
      if (f.season && item.season !== f.season) return false;
      if (f.brand && !item.brand.toLowerCase().includes(f.brand.toLowerCase())) return false;
      if (f.search) {
        const q = f.search.toLowerCase();
        return item.name.toLowerCase().includes(q) || item.brand.toLowerCase().includes(q) || item.color.toLowerCase().includes(q);
      }
      return true;
    });
  }, [search, filters, allItems]);

  const deleteItem = async (id: string) => {
    try {
      await wardrobeService.deleteItem(userId, id);
      removeItem(id);
      showToast('Item deleted', 'success');
    } catch {
      showToast('Could not delete item', 'error');
    }
  };

  const handleLongPress = (id: string, name: string) => {
    Alert.alert(name, 'Choose an action', [
      { text: 'Edit', onPress: () => navigation.navigate('ClothingDetail', { id }) },
      { text: 'Delete', style: 'destructive', onPress: () => void deleteItem(id) },
      { text: 'Add to Outfit', onPress: () => navigation.navigate('OutfitBuilder') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const pickImage = async (useCamera: boolean) => {
    if (useCamera) {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Camera permission needed', 'Allow camera access to photograph a wardrobe item.');
        return;
      }
    } else {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo permission needed', 'Allow photo access to choose a wardrobe item.');
        return;
      }
    }
    const fn = useCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await fn({ mediaTypes: ['images'], quality: 0.8 });
    if (!result.canceled) {
      try {
        setAnalyzing(true);
        const uploaded = await wardrobeService.upload(userId, result.assets[0]);
        addItem(uploaded);
        setPendingItemId(uploaded.id);
        setUploadForm({
          name: uploaded.name,
          category: uploaded.category,
          color: uploaded.color,
          pattern: uploaded.pattern,
          season: uploaded.season,
          brand: uploaded.brand,
        });
        showToast(
          uploaded.needsReview ? 'CNN prediction ready—please review it' : 'CNN identified and saved your item',
          'success',
        );
      } catch {
        showToast('Upload failed. Check that the backend is running.', 'error');
      } finally {
        setAnalyzing(false);
      }
    }
  };

  const saveItem = async () => {
    if (!pendingItemId) {
      showToast('Choose or photograph an item first', 'error');
      return;
    }
    try {
      const item = await wardrobeService.updateItem(userId, pendingItemId, {
        name: uploadForm.name,
        category: uploadForm.category as ClothingCategory,
        color: uploadForm.color,
        pattern: uploadForm.pattern,
        season: uploadForm.season as 'spring' | 'summer' | 'fall' | 'winter' | 'all',
      });
      updateItem(pendingItemId, item);
      setPendingItemId(null);
      setUploadForm({ name: '', category: 'tops', color: 'White', pattern: 'Solid', season: 'all', brand: '' });
      uploadSheetRef.current?.close();
      showToast('Wardrobe item confirmed', 'success');
    } catch {
      showToast('Could not save corrections', 'error');
    }
  };

  return (
    <ScreenWrapper>
      <View className="flex-row items-center px-4 py-2 gap-2">
        <View className="flex-1 flex-row items-center bg-surface rounded-md border border-border px-3">
          <Ionicons name="search" size={18} color="#8A8A8A" />
          <TextInput
            accessibilityLabel="Search wardrobe"
            value={search}
            onChangeText={setSearch}
            placeholder="Search name, color, brand..."
            placeholderTextColor="#4A4A4A"
            className="flex-1 py-3 px-2 text-text-primary font-body"
          />
        </View>
        <Pressable accessibilityLabel="Filter wardrobe" onPress={() => filterSheetRef.current?.expand()} className="w-11 h-11 items-center justify-center bg-surface rounded-md border border-border">
          <Ionicons name="options-outline" size={22} color="#C8A96E" />
        </Pressable>
        <Pressable
          accessibilityLabel="Add another clothing item"
          onPress={() => uploadSheetRef.current?.expand()}
          className="h-11 px-4 flex-row items-center justify-center bg-accent rounded-md gap-2"
        >
          <Ionicons name="add" size={20} color="#0A0A0A" />
          <Text className="text-background font-body-semibold">Add Item</Text>
        </Pressable>
      </View>

      <CategoryPill
        selected={filters.category ?? 'all'}
        onSelect={(cat) => setFilters({ category: cat })}
      />

      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-2 pb-24"
        ListEmptyComponent={
          <View className="flex-1 min-h-[500px]">
            <EmptyState
              title={search ? 'No matching items' : 'Your wardrobe is empty'}
              message={search ? 'Try another search.' : 'Add your first clothing item to get started'}
              actionLabel={search ? undefined : 'Add Item'}
              onAction={search ? undefined : () => uploadSheetRef.current?.expand()}
            />
          </View>
        }
        renderItem={({ item }) => (
          <ClothingCard
            item={item}
            onPress={() => navigation.navigate('ClothingDetail', { id: item.id })}
            onLongPress={() => handleLongPress(item.id, item.name)}
          />
        )}
      />

      <Pressable
        accessibilityLabel="Add clothing item"
        onPress={() => {
          hapticLight();
          uploadSheetRef.current?.expand();
        }}
        className="absolute bottom-24 right-6 w-14 h-14 rounded-full bg-accent items-center justify-center shadow-lg"
      >
        <Ionicons name="add" size={28} color="#0A0A0A" />
      </Pressable>

      <AppBottomSheet ref={filterSheetRef} title="Filters">
        <Text className="text-text-secondary font-body mb-2">Color</Text>
        <View className="flex-row flex-wrap mb-4">
          {COLORS_FILTER.map((c) => (
            <Chip key={c} label={c} selected={filters.color === c} onPress={() => setFilters({ color: c })} />
          ))}
        </View>
        <Text className="text-text-secondary font-body mb-2">Season</Text>
        <View className="flex-row flex-wrap mb-4">
          {SEASONS.map((s) => (
            <Chip key={s} label={s} selected={filters.season === s} onPress={() => setFilters({ season: s })} />
          ))}
        </View>
        <Button label="Apply Filters" onPress={() => filterSheetRef.current?.close()} />
      </AppBottomSheet>

      <AppBottomSheet ref={uploadSheetRef} title="Add to Wardrobe" snapPoints={['70%', '90%']}>
        {analyzing ? (
          <View className="items-center py-12">
            <Ionicons name="sparkles" size={40} color="#C8A96E" />
            <Text className="text-text-primary font-body mt-4">Analyzing your item...</Text>
          </View>
        ) : (
          <>
            <View className="flex-row gap-3 mb-6">
              <Button variant="secondary" label="Camera" onPress={() => pickImage(true)} className="flex-1" />
              <Button variant="secondary" label="Gallery" onPress={() => pickImage(false)} className="flex-1" />
            </View>
            <Input label="Name" value={uploadForm.name} onChangeText={(t) => setUploadForm((f) => ({ ...f, name: t }))} />
            <Input label="Brand" value={uploadForm.brand} onChangeText={(t) => setUploadForm((f) => ({ ...f, brand: t }))} />
            <Input label="Category" value={uploadForm.category} onChangeText={(t) => setUploadForm((f) => ({ ...f, category: t }))} />
            <Input label="Color" value={uploadForm.color} onChangeText={(t) => setUploadForm((f) => ({ ...f, color: t }))} />
            <Button label="Save to Wardrobe" onPress={saveItem} className="mt-4" />
          </>
        )}
      </AppBottomSheet>
    </ScreenWrapper>
  );
}
