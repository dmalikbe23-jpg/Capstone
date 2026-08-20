import { useEffect } from 'react';
import { View, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuthStore } from '@/store/authStore';
import { ONBOARDING_KEY } from '@/constants/storage';

interface SplashScreenProps {
  onNavigate: (route: 'Onboarding' | 'Login' | 'Main') => void;
}

export function SplashScreen({ onNavigate }: SplashScreenProps) {
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      try {
        await hydrate();
        const seen = await AsyncStorage.getItem(ONBOARDING_KEY);
        if (cancelled) return;

        setTimeout(() => {
          if (cancelled) return;
          if (useAuthStore.getState().isAuthenticated) {
            onNavigate('Main');
          } else if (!seen) {
            onNavigate('Onboarding');
          } else {
            onNavigate('Login');
          }
        }, 1500);
      } catch {
        if (!cancelled) onNavigate('Login');
      }
    };

    boot();
    return () => {
      cancelled = true;
    };
  }, [hydrate, onNavigate]);

  return (
    <View style={{ flex: 1, backgroundColor: '#0A0A0A', alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: 80,
          height: 80,
          borderRadius: 40,
          borderWidth: 2,
          borderColor: '#C8A96E',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <Text style={{ color: '#C8A96E', fontSize: 32 }}>W</Text>
      </View>
      <Text style={{ color: '#F5F5F0', fontSize: 32 }}>WearBefore</Text>
      <Text style={{ color: '#8A8A8A', fontSize: 14, marginTop: 8 }}>Your AI Stylist</Text>
    </View>
  );
}
