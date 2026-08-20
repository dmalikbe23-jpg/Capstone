import { useEffect, useRef, useState } from 'react';
import { View, Text, FlatList, Dimensions, Pressable } from 'react-native';
import Animated, { useAnimatedStyle, withSpring, useSharedValue } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Button } from '@/components/ui/Button';
import { hapticLight } from '@/utils/haptics';
import { ONBOARDING_KEY } from '@/constants/storage';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Your AI Stylist',
    subtitle: 'Get personalized outfit recommendations powered by AI that knows your wardrobe.',
    emoji: '✨',
  },
  {
    id: '2',
    title: 'Outfits for Every Occasion',
    subtitle: 'From boardroom to brunch — looks tailored to your calendar and weather.',
    emoji: '👔',
  },
  {
    id: '3',
    title: 'Buy & Sell Fashion',
    subtitle: 'Discover pre-loved pieces and sell items you no longer wear.',
    emoji: '🛍️',
  },
];

interface OnboardingScreenProps {
  onComplete: () => void;
  onLogin: () => void;
}

export function OnboardingScreen({ onComplete, onLogin }: OnboardingScreenProps) {
  const [index, setIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const finish = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    onComplete();
  };

  const skip = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    onLogin();
  };

  return (
    <View className="flex-1 bg-background">
      <Pressable
        accessibilityLabel="Skip onboarding"
        onPress={() => {
          hapticLight();
          skip();
        }}
        className="absolute top-14 right-6 z-10"
      >
        <Text className="text-text-secondary font-body text-base">Skip</Text>
      </Pressable>

      <FlatList
        ref={flatListRef}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
        }}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={{ width }} className="flex-1 items-center justify-center px-8">
            <View className="w-32 h-32 rounded-full bg-accent-soft items-center justify-center mb-8">
              <Text className="text-5xl">{item.emoji}</Text>
            </View>
            <Text className="text-text-primary font-display text-3xl text-center mb-4">
              {item.title}
            </Text>
            <Text className="text-text-secondary font-body text-base text-center leading-6">
              {item.subtitle}
            </Text>
          </View>
        )}
      />

      <View className="flex-row justify-center mb-4">
        {SLIDES.map((_, i) => (
          <Dot key={i} active={i === index} />
        ))}
      </View>

      <View className="px-6 pb-10">
        {index < SLIDES.length - 1 ? (
          <Button
            label="Next"
            onPress={() => {
              flatListRef.current?.scrollToIndex({ index: index + 1 });
              setIndex(index + 1);
            }}
          />
        ) : (
          <Button label="Get Started" onPress={finish} />
        )}
      </View>
    </View>
  );
}

function Dot({ active }: { active: boolean }) {
  const scale = useSharedValue(active ? 1.2 : 1);
  useEffect(() => {
    scale.value = withSpring(active ? 1.2 : 1);
  }, [active, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View
      style={style}
      className={`w-2 h-2 rounded-full mx-1 ${active ? 'bg-accent' : 'bg-border'}`}
    />
  );
}
