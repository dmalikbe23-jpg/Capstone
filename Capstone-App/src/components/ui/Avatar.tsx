import { View } from 'react-native';
import { AppImage } from '@/components/shared/AppImage';
import { cn } from '@/utils/helpers';

interface AvatarProps {
  uri?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizes = { sm: 'w-8 h-8', md: 'w-12 h-12', lg: 'w-16 h-16', xl: 'w-24 h-24' };

export function Avatar({ uri, size = 'md', className }: AvatarProps) {
  return (
    <View className={cn('rounded-full overflow-hidden border-2 border-accent bg-surface', sizes[size], className)}>
      <AppImage
        source={{ uri: uri ?? 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop' }}
        className="w-full h-full"
        contentFit="cover"
      />
    </View>
  );
}
