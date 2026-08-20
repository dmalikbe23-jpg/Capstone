import { Image, type ImageProps } from 'expo-image';
import { cn } from '@/utils/helpers';

interface AppImageProps extends ImageProps {
  className?: string;
}

export function AppImage({ className, ...props }: AppImageProps) {
  return (
    <Image
      {...props}
      className={cn('bg-surface', className)}
      placeholder={{ blurhash: 'L6PZfSi_.AyE_3t7t7R**0o#DgR4' }}
      transition={300}
    />
  );
}
