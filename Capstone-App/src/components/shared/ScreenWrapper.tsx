import { View, Text, ActivityIndicator, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { EmptyState } from './EmptyState';
import { appearanceColors, useAppearanceStore } from '@/store/appearanceStore';

interface ScreenWrapperProps {
  children?: React.ReactNode;
  className?: string;
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyTitle?: string;
  emptyMessage?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onRetry?: () => void;
}

export function ScreenWrapper({
  children,
  loading,
  error,
  empty,
  emptyTitle = 'Nothing here yet',
  emptyMessage = 'Start adding items to see them here.',
  emptyActionLabel,
  onEmptyAction,
  onRetry,
  className,
}: ScreenWrapperProps) {
  const systemScheme = useColorScheme();
  const mode = useAppearanceStore((state) => state.mode);
  const resolved = mode === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : mode;
  const palette = appearanceColors[resolved];
  const screenStyle = {
    flex: 1,
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    backgroundColor: palette.background,
  } as const;
  if (loading) {
    return (
      <SafeAreaView style={screenStyle} edges={['top']}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#C8A96E" />
          <Text style={{ color: '#8A8A8A', marginTop: 16 }}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={screenStyle} edges={['top']}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 }}>
          <Text style={{ color: '#E05252', fontSize: 20, marginBottom: 8 }}>Error</Text>
          <Text style={{ color: '#8A8A8A', textAlign: 'center', marginBottom: 24 }}>{error}</Text>
          {onRetry && <Button label="Retry" onPress={onRetry} />}
        </View>
      </SafeAreaView>
    );
  }

  if (empty) {
    return (
      <SafeAreaView style={screenStyle} edges={['top']}>
        <EmptyState
          title={emptyTitle}
          message={emptyMessage}
          actionLabel={emptyActionLabel}
          onAction={onEmptyAction}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={screenStyle} edges={['top']} className={className}>
      {children}
    </SafeAreaView>
  );
}
