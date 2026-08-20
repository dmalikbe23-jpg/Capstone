import { Pressable, ActivityIndicator, Text, type PressableProps } from 'react-native';
import { cn } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends PressableProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  label: string;
  className?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-accent',
  secondary: 'border border-accent bg-transparent',
  ghost: 'bg-transparent',
  destructive: 'bg-destructive',
};

const textVariantClasses: Record<ButtonVariant, string> = {
  primary: 'text-background',
  secondary: 'text-accent',
  ghost: 'text-text-primary',
  destructive: 'text-text-primary',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 rounded-sm',
  md: 'px-5 py-3 rounded-md',
  lg: 'px-6 py-4 rounded-md',
};

const textSizeClasses: Record<ButtonSize, string> = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-md',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  label,
  className,
  disabled,
  onPress,
  ...props
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      onPress={(e) => {
        hapticLight();
        onPress?.(e);
      }}
      className={cn(
        'items-center justify-center flex-row',
        variantClasses[variant],
        sizeClasses[size],
        (disabled || loading) && 'opacity-50',
        className,
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#0A0A0A' : '#C8A96E'} />
      ) : (
        <Text className={cn('font-body-semibold', textVariantClasses[variant], textSizeClasses[size])}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
