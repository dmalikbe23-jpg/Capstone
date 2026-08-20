import { View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { hapticLight } from '@/utils/haptics';
import { cn } from '@/utils/helpers';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  className?: string;
}

export function Header({ title, subtitle, showBack, onBack, rightAction, className }: HeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className={cn('bg-background px-5 pb-4 border-b border-border', className)}
      style={{ paddingTop: insets.top + 10 }}
    >
      <View className="flex-row items-center justify-between">
        {showBack ? (
          <Pressable
            accessibilityLabel="Go back"
            onPress={() => {
              hapticLight();
              onBack?.();
            }}
            className="w-10 h-10 rounded-full bg-surface border border-border items-center justify-center"
          >
            <Ionicons name="chevron-back" size={24} color="#F5F5F0" />
          </Pressable>
        ) : (
          <View className="w-10" />
        )}
        {title && (
          <View className="flex-1 items-center">
            <Text className="text-text-primary font-display text-xl">{title}</Text>
            {subtitle && <Text className="text-text-secondary font-body text-sm">{subtitle}</Text>}
          </View>
        )}
        {rightAction ?? <View className="w-10" />}
      </View>
    </View>
  );
}
