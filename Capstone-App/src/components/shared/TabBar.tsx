import { useEffect, useState } from 'react';
import { View, Pressable, Text, Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { hapticLight } from '@/utils/haptics';

const TABS = [
  { name: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { name: 'Wardrobe', icon: 'shirt-outline', activeIcon: 'shirt' },
  { name: 'AIStylist', icon: 'sparkles-outline', activeIcon: 'sparkles' },
  { name: 'AIChat', icon: 'chatbubble-ellipses-outline', activeIcon: 'chatbubble-ellipses' },
  { name: 'Profile', icon: 'person-outline', activeIcon: 'person' },
] as const;

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) return null;

  return (
    <View
      style={{
        paddingBottom: insets.bottom,
        width: '100%',
        maxWidth: 1280,
        alignSelf: 'center',
        left: undefined,
        right: undefined,
      }}
      className="absolute bottom-0 bg-surface border border-border rounded-t-xl"
    >
      <View className="flex-row items-center justify-around px-3 py-2">
        {state.routes.map((route, index) => {
          const tab = TABS.find((t) => t.name === route.name) ?? TABS[0];
          const isFocused = state.index === index;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={tab.name}
              onPress={() => {
                hapticLight();
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
              }}
              className={isFocused ? 'items-center py-2 px-4 rounded-lg bg-accent-soft' : 'items-center py-2 px-4 rounded-lg'}
            >
              <Ionicons
                name={(isFocused ? tab.activeIcon : tab.icon) as keyof typeof Ionicons.glyphMap}
                size={24}
                color={isFocused ? '#C8A96E' : '#8A8A8A'}
              />
              <Text className={`text-xs font-mono mt-1 ${isFocused ? 'text-accent' : 'text-text-secondary'}`}>
                {tab.name === 'AIStylist' ? 'Stylist' : tab.name === 'AIChat' ? 'AI Chat' : tab.name}
              </Text>
              {isFocused ? <View className="w-6 h-0.5 bg-accent mt-1 rounded-full" /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
