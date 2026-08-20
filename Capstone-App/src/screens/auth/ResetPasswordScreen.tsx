import { useState } from 'react';
import { View, Text } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { KeyboardAwareScroll } from '@/components/shared/KeyboardAwareScroll';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { getPasswordStrength } from '@/utils/helpers';

interface ResetPasswordScreenProps {
  onReset: (password: string) => void;
  onBack: () => void;
  loading?: boolean;
}

export function ResetPasswordScreen({ onReset, onBack, loading }: ResetPasswordScreenProps) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const strength = getPasswordStrength(password);

  const handleReset = () => {
    if (password.length < 8) {
      setError('Min 8 characters');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    onReset(password);
    setDone(true);
  };

  if (done) {
    return (
      <ScreenWrapper className="flex-1 items-center justify-center px-6">
        <Animated.View entering={ZoomIn} className="items-center">
          <View className="w-20 h-20 rounded-full bg-success/20 items-center justify-center mb-4">
            <Ionicons name="checkmark-circle" size={40} color="#52C99A" />
          </View>
          <Text className="text-text-primary font-display text-2xl mb-2">Password Updated</Text>
          <Text className="text-text-secondary font-body text-center mb-8">
            Your password has been reset successfully
          </Text>
          <Button label="Back to Login" onPress={onBack} />
        </Animated.View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper className="flex-1">
      <KeyboardAwareScroll className="px-6">
        <Text className="text-text-primary font-display text-3xl mt-8 mb-2">New Password</Text>
        <Text className="text-text-secondary font-body text-base mb-8">Create a strong new password</Text>

        <Input label="New Password" value={password} onChangeText={setPassword} isPassword error={error} />
        {password.length > 0 && (
          <View className="mb-4">
            <View className="h-1 bg-border rounded-full overflow-hidden">
              <View
                className="h-full rounded-full"
                style={{ width: `${(strength.score / 4) * 100}%`, backgroundColor: strength.color }}
              />
            </View>
            <Text className="text-text-secondary font-mono text-xs mt-1">{strength.label}</Text>
          </View>
        )}
        <Input label="Confirm Password" value={confirm} onChangeText={setConfirm} isPassword />
        <Button label="Reset Password" onPress={handleReset} loading={loading} className="mt-4 mb-4" />
        <Button variant="ghost" label="Back" onPress={onBack} />
      </KeyboardAwareScroll>
    </ScreenWrapper>
  );
}
