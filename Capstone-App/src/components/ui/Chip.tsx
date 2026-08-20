import { Pressable, Text } from 'react-native';
import { cn } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  className?: string;
}

export function Chip({ label, selected, onPress, className }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => {
        hapticLight();
        onPress?.();
      }}
      className={cn(
        'px-4 py-2 rounded-full border mr-2 mb-2',
        selected ? 'bg-accent-soft border-accent' : 'bg-surface border-border',
        className,
      )}
    >
      <Text className={cn('text-sm font-mono', selected ? 'text-accent' : 'text-text-secondary')}>
        {label}
      </Text>
    </Pressable>
  );
}
