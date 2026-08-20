import { useRef, useState } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { Button } from '@/components/ui/Button';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { hapticLight, hapticSuccess } from '@/utils/haptics';

interface OTPScreenProps {
  email: string;
  onVerify: (code: string) => void;
  onResend: () => void;
  loading?: boolean;
}

export function OTPScreen({ email, onVerify, onResend, loading }: OTPScreenProps) {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const inputs = useRef<(TextInput | null)[]>([]);

  const handleChange = (text: string, index: number) => {
    const newCode = [...code];
    newCode[index] = text;
    setCode(newCode);
    if (text && index < 5) inputs.current[index + 1]?.focus();
    if (newCode.every((c) => c) && newCode.join('').length === 6) {
      hapticSuccess();
      onVerify(newCode.join(''));
    }
  };

  return (
    <ScreenWrapper className="flex-1 px-6">
      <Text className="text-text-primary font-display text-3xl mt-12 mb-2">Verify Email</Text>
      <Text className="text-text-secondary font-body text-base mb-8">
        Enter the 6-digit code sent to {email}
      </Text>

      <View className="flex-row justify-between mb-8">
        {code.map((digit, i) => (
          <TextInput
            key={i}
            ref={(ref) => { inputs.current[i] = ref; }}
            accessibilityLabel={`Digit ${i + 1}`}
            value={digit}
            onChangeText={(t) => handleChange(t.slice(-1), i)}
            keyboardType="number-pad"
            maxLength={1}
            className="w-12 h-14 bg-surface border border-border rounded-md text-text-primary text-center text-xl font-mono"
          />
        ))}
      </View>

      <Button label="Verify" onPress={() => onVerify(code.join(''))} loading={loading} className="mb-4" />

      <Pressable
        accessibilityLabel="Resend code"
        onPress={() => {
          hapticLight();
          onResend();
        }}
        className="items-center py-4"
      >
        <Text className="text-accent font-body">Resend Code</Text>
      </Pressable>
    </ScreenWrapper>
  );
}
