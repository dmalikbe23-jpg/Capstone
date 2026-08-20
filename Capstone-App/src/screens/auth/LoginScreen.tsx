import { useState, useEffect } from 'react';
import { Alert, View, Text, Pressable, Switch } from 'react-native';
import { KeyboardAwareScroll } from '@/components/shared/KeyboardAwareScroll';
import * as LocalAuthentication from 'expo-local-authentication';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { validateEmail } from '@/utils/helpers';
import { hapticLight } from '@/utils/haptics';

interface LoginScreenProps {
  onLogin: (email: string, password: string) => void;
  onSignUp: () => void;
  onForgotPassword: () => void;
  loading?: boolean;
}

const SOCIAL = [
  { id: 'google', label: 'Continue with Google', icon: 'logo-google' as const },
  { id: 'apple', label: 'Continue with Apple', icon: 'logo-apple' as const },
  { id: 'facebook', label: 'Continue with Facebook', icon: 'logo-facebook' as const },
];

export function LoginScreen({ onLogin, onSignUp, onForgotPassword, loading }: LoginScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    LocalAuthentication.hasHardwareAsync().then(setBiometricAvailable);
  }, []);

  const handleLogin = () => {
    const e: Record<string, string> = {};
    if (!validateEmail(email)) e.email = 'Valid email required';
    if (!password) e.password = 'Password required';
    setErrors(e);
    if (Object.keys(e).length === 0) onLogin(email, password);
  };

  const handleBiometric = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Login with biometrics',
    });
    if (result.success) {
      Alert.alert('Sign in once first', 'Biometrics can unlock a previously saved authenticated session.');
    }
  };

  return (
    <ScreenWrapper className="flex-1">
      <KeyboardAwareScroll className="px-6">
        <Text className="text-text-primary font-display text-3xl mt-8 mb-2">Welcome Back</Text>
        <Text className="text-text-secondary font-body text-base mb-8">Sign in to your wardrobe</Text>

        <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" error={errors.email} />
        <Input label="Password" value={password} onChangeText={setPassword} isPassword error={errors.password} />

        <View className="flex-row items-center justify-between mb-6">
          <View className="flex-row items-center gap-2">
            <Switch
              value={rememberMe}
              onValueChange={setRememberMe}
              trackColor={{ true: '#C8A96E', false: '#2A2A2A' }}
              thumbColor="#F5F5F0"
            />
            <Text className="text-text-secondary font-body text-sm">Remember Me</Text>
          </View>
          <Pressable accessibilityLabel="Forgot password" onPress={onForgotPassword}>
            <Text className="text-accent font-body text-sm">Forgot Password?</Text>
          </Pressable>
        </View>

        <Button label="Log In" onPress={handleLogin} loading={loading} className="mb-4" />

        {biometricAvailable && (
          <Pressable
            accessibilityLabel="Biometric login"
            onPress={() => {
              hapticLight();
              handleBiometric();
            }}
            className="flex-row items-center justify-center py-3 mb-6 gap-2"
          >
            <Ionicons name="finger-print" size={24} color="#C8A96E" />
            <Text className="text-accent font-body">Use Biometric Login</Text>
          </Pressable>
        )}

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

        <Pressable accessibilityLabel="Go to sign up" onPress={onSignUp} className="items-center py-4">
          <Text className="text-text-secondary font-body">
            Don't have an account? <Text className="text-accent">Sign up</Text>
          </Text>
        </Pressable>
      </KeyboardAwareScroll>
    </ScreenWrapper>
  );
}
