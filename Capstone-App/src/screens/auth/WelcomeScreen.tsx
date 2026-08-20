import { View, Text } from 'react-native';
import { Button } from '@/components/ui/Button';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

export function WelcomeScreen({ onGetStarted, onLogin }: WelcomeScreenProps) {
  return (
    <View style={{ flex: 1, backgroundColor: '#0A0A0A', paddingHorizontal: 24, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', marginBottom: 48 }}>
        <View
          style={{
            width: 88,
            height: 88,
            borderRadius: 44,
            borderWidth: 2,
            borderColor: '#C8A96E',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 20,
          }}
        >
          <Text style={{ color: '#C8A96E', fontSize: 36, fontWeight: '700' }}>W</Text>
        </View>
        <Text style={{ color: '#F5F5F0', fontSize: 34, fontWeight: '700' }}>WearBefore</Text>
        <Text style={{ color: '#8A8A8A', fontSize: 16, marginTop: 8 }}>Your AI Stylist</Text>
      </View>

      <Button label="Get Started" onPress={onGetStarted} className="mb-3" />
      <Button variant="secondary" label="I already have an account" onPress={onLogin} />
    </View>
  );
}
