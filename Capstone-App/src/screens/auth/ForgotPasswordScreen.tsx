import { useState } from 'react';
import { View, Text } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { KeyboardAwareScroll } from '@/components/shared/KeyboardAwareScroll';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { validateEmail } from '@/utils/helpers';

interface ForgotPasswordScreenProps {
  onSend: (email: string) => void;
  onBack: () => void;
  loading?: boolean;
}

export function ForgotPasswordScreen({ onSend, onBack, loading }: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSend = () => {
    if (!validateEmail(email)) {
      setError('Valid email required');
      return;
    }
    onSend(email);
    setSent(true);
  };

  if (sent) {
    return (
      <ScreenWrapper className="flex-1 items-center justify-center px-6">
        <Animated.View entering={ZoomIn} className="items-center">
          <View className="w-20 h-20 rounded-full bg-success/20 items-center justify-center mb-4">
            <Ionicons name="mail-outline" size={40} color="#52C99A" />
          </View>
          <Text className="text-text-primary font-display text-2xl mb-2">Check Your Email</Text>
          <Text className="text-text-secondary font-body text-center mb-8">
            We've sent a reset link to {email}
          </Text>
          <Button label="Back to Login" onPress={onBack} />
        </Animated.View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper className="flex-1">
      <KeyboardAwareScroll className="px-6">
        <Animated.View entering={FadeIn}>
          <Text className="text-text-primary font-display text-3xl mt-8 mb-2">Reset Password</Text>
          <Text className="text-text-secondary font-body text-base mb-8">
            Enter your email and we'll send a reset link
          </Text>
          <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={error} />
          <Button label="Send Reset Link" onPress={handleSend} loading={loading} className="mb-4" />
          <Button variant="ghost" label="Back" onPress={onBack} />
        </Animated.View>
      </KeyboardAwareScroll>
    </ScreenWrapper>
  );
}
