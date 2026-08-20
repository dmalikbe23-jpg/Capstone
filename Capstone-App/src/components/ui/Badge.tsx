import { View, Text } from 'react-native';
import { cn } from '@/utils/helpers';

interface BadgeProps {
  label: string;
  variant?: 'default' | 'accent' | 'success' | 'destructive';
  className?: string;
}

const variants = {
  default: 'bg-surface-raised border-border',
  accent: 'bg-accent-soft border-accent',
  success: 'bg-success/20 border-success',
  destructive: 'bg-destructive/20 border-destructive',
};

const textVariants = {
  default: 'text-text-secondary',
  accent: 'text-accent',
  success: 'text-success',
  destructive: 'text-destructive',
};

export function Badge({ label, variant = 'default', className }: BadgeProps) {
  return (
    <View className={cn('px-2 py-1 rounded-sm border', variants[variant], className)}>
      <Text className={cn('text-xs font-mono uppercase tracking-wider', textVariants[variant])}>
        {label}
      </Text>
    </View>
  );
}
