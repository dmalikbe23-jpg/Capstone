import { ScrollView } from 'react-native';
import { Chip } from '@/components/ui/Chip';
import { CLOTHING_CATEGORIES } from '@/constants/categories';
import type { ClothingCategory } from '@/types';

interface CategoryPillProps {
  selected: ClothingCategory | 'all';
  onSelect: (category: ClothingCategory | 'all') => void;
}

export function CategoryPill({ selected, onSelect }: CategoryPillProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 py-2">
      {CLOTHING_CATEGORIES.map((cat) => (
        <Chip
          key={cat.key}
          label={cat.label}
          selected={selected === cat.key}
          onPress={() => onSelect(cat.key)}
        />
      ))}
    </ScrollView>
  );
}
