import { useState } from 'react';
import { View, TextInput, Text, Pressable, type TextInputProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { cn } from '@/utils/helpers';

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
  isPassword?: boolean;
  containerClassName?: string;
}

export function Input({
  label,
  error,
  isPassword,
  containerClassName,
  value,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const labelY = useSharedValue(value ? -12 : 0);
  const labelScale = useSharedValue(value ? 0.85 : 1);

  const labelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: labelY.value }, { scale: labelScale.value }],
  }));

  const animateLabel = (up: boolean) => {
    labelY.value = withTiming(up ? -12 : 0, { duration: 200 });
    labelScale.value = withTiming(up ? 0.85 : 1, { duration: 200 });
  };

  return (
    <View className={cn('mb-4', containerClassName)}>
      <View
        className={cn(
          'border rounded-md px-4 pt-5 pb-3 bg-surface',
          error ? 'border-destructive' : focused ? 'border-accent' : 'border-border',
        )}
      >
        <Animated.Text
          style={labelStyle}
          className="absolute left-4 top-4 text-text-secondary font-body text-base"
        >
          {label}
        </Animated.Text>
        <TextInput
          accessibilityLabel={label}
          value={value}
          secureTextEntry={isPassword && !showPassword}
          onFocus={(e) => {
            setFocused(true);
            animateLabel(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            if (!value) animateLabel(false);
            onBlur?.(e);
          }}
          className="text-text-primary font-body text-base pt-1"
          placeholderTextColor="#4A4A4A"
          {...props}
        />
        {isPassword && (
          <Pressable
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            onPress={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-5"
          >
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="#8A8A8A" />
          </Pressable>
        )}
      </View>
      {error && <Text className="text-destructive text-sm mt-1 font-body">{error}</Text>}
    </View>
  );
}
