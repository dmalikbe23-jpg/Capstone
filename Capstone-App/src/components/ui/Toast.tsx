import { create } from 'zustand';
import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cn } from '@/utils/helpers';

type ToastVariant = 'success' | 'error' | 'info';

interface ToastState {
  message: string;
  variant: ToastVariant;
  visible: boolean;
  show: (message: string, variant?: ToastVariant) => void;
  hide: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  message: '',
  variant: 'info',
  visible: false,
  show: (message, variant = 'info') => set({ message, variant, visible: true }),
  hide: () => set({ visible: false }),
}));

const variantClasses: Record<ToastVariant, string> = {
  success: 'border-success bg-success/20',
  error: 'border-destructive bg-destructive/20',
  info: 'border-accent bg-accent-soft',
};

const textClasses: Record<ToastVariant, string> = {
  success: 'text-success',
  error: 'text-destructive',
  info: 'text-accent',
};

export function Toast() {
  const { message, variant, visible, hide } = useToastStore();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (visible) {
      const timer = setTimeout(hide, 3000);
      return () => clearTimeout(timer);
    }
  }, [visible, hide]);

  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeInDown}
      exiting={FadeOutDown}
      className={cn(
        'absolute left-4 right-4 rounded-md border px-4 py-3 z-50',
        variantClasses[variant],
      )}
      style={{ bottom: insets.bottom + 80 }}
    >
      <Text className={cn('font-body text-base text-center', textClasses[variant])}>{message}</Text>
    </Animated.View>
  );
}
