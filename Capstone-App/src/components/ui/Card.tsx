import { Pressable, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { cn } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface CardProps extends PressableProps {
  children: React.ReactNode;
  className?: string;
  pressable?: boolean;
}

export function Card({ children, className, pressable = false, onPress, ...props }: CardProps) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  if (!pressable) {
    return (
      <Animated.View className={cn('bg-surface rounded-md border border-border p-4', className)}>
        {children}
      </Animated.View>
    );
  }

  return (
    <AnimatedPressable
      style={animStyle}
      onPressIn={() => {
        scale.value = withSpring(0.97);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      onPress={(e) => {
        hapticLight();
        onPress?.(e);
      }}
      className={cn('bg-surface rounded-md border border-border p-4', className)}
      {...props}
    >
      {children}
    </AnimatedPressable>
  );
}
