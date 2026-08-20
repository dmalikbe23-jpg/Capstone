import { useState } from 'react';
import { Alert, View, Text, ScrollView, Pressable } from 'react-native';
import { KeyboardAwareScroll } from '@/components/shared/KeyboardAwareScroll';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { validateEmail } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

interface SignUpScreenProps {
  onSignUp: (data: { fullName: string; email: string; password: string }) => void;
  onLogin: () => void;
  loading?: boolean;
}

const SOCIAL = [
  { id: 'google', label: 'Continue with Google', icon: 'logo-google' as const },
  { id: 'apple', label: 'Continue with Apple', icon: 'logo-apple' as const },
  { id: 'facebook', label: 'Continue with Facebook', icon: 'logo-facebook' as const },
];

export function SignUpScreen({ onSignUp, onLogin, loading }: SignUpScreenProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!fullName.trim()) e.fullName = 'Name is required';
    if (!validateEmail(email)) e.email = 'Valid email required';
    if (password.length < 8) e.password = 'Min 8 characters';
    if (password !== confirmPassword) e.confirmPassword = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (validate()) onSignUp({ fullName, email, password });
  };

  return (
    <ScreenWrapper className="flex-1">
      <KeyboardAwareScroll className="px-6">
        <Text className="text-text-primary font-display text-3xl mt-8 mb-2">Create Account</Text>
        <Text className="text-text-secondary font-body text-base mb-8">
          Join WearBefore and discover your style
        </Text>

        <Input label="Full Name" value={fullName} onChangeText={setFullName} error={errors.fullName} />
        <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={errors.email} />
        <Input label="Password" value={password} onChangeText={setPassword} isPassword error={errors.password} />
        <Input label="Confirm Password" value={confirmPassword} onChangeText={setConfirmPassword} isPassword error={errors.confirmPassword} />

        <Button label="Sign Up" onPress={handleSubmit} loading={loading} className="mb-6" />

        <View className="gap-3 mb-6">
          {SOCIAL.map((s) => (
            <Pressable
              key={s.id}
              accessibilityLabel={s.label}
              onPress={() => {
                hapticLight();
                Alert.alert('Not configured', `${s.label} requires its provider credentials.`);
              }}
              className="flex-row items-center justify-center py-3 rounded-full border border-border gap-3"
            >
              <Ionicons name={s.icon} size={20} color="#F5F5F0" />
              <Text className="text-text-primary font-body text-base">{s.label}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable accessibilityLabel="Go to login" onPress={onLogin} className="items-center py-4">
          <Text className="text-text-secondary font-body">
            Already have an account? <Text className="text-accent">Log in</Text>
          </Text>
        </Pressable>
      </KeyboardAwareScroll>
    </ScreenWrapper>
  );
}
