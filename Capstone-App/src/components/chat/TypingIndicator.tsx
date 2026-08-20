import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

export function TypingIndicator() {
  const dot1 = useSharedValue(0.3);
  const dot2 = useSharedValue(0.3);
  const dot3 = useSharedValue(0.3);

  useEffect(() => {
    const animate = (sv: SharedValue<number>) => {
      sv.value = withRepeat(
        withSequence(withTiming(1, { duration: 400 }), withTiming(0.3, { duration: 400 })),
        -1,
        false,
      );
    };
    const t1 = setTimeout(() => animate(dot1), 0);
    const t2 = setTimeout(() => animate(dot2), 150);
    const t3 = setTimeout(() => animate(dot3), 300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [dot1, dot2, dot3]);

  const style1 = useAnimatedStyle(() => ({ opacity: dot1.value }));
  const style2 = useAnimatedStyle(() => ({ opacity: dot2.value }));
  const style3 = useAnimatedStyle(() => ({ opacity: dot3.value }));

  return (
    <View className="flex-row items-center gap-1 px-4 py-3 bg-surface rounded-lg border border-border self-start ml-12 mb-3">
      <Animated.View style={style1} className="w-2 h-2 rounded-full bg-text-secondary" />
      <Animated.View style={style2} className="w-2 h-2 rounded-full bg-text-secondary" />
      <Animated.View style={style3} className="w-2 h-2 rounded-full bg-text-secondary" />
    </View>
  );
}
