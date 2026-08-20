import { useState } from 'react';
import { View, Text, ScrollView, Pressable, Switch } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Avatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { useAuthStore } from '@/store/authStore';
import { hapticLight } from '@/utils/haptics';
import { useAppearanceStore } from '@/store/appearanceStore';

const SECTIONS = [
  { id: 'edit', label: 'Edit Profile', icon: 'person-outline' as const, route: 'EditProfile' },
  { id: 'style', label: 'Style Preferences', icon: 'color-palette-outline' as const, route: 'StylePreferences' },
  { id: 'analysis', label: 'Style Analyzer', icon: 'analytics-outline' as const, route: 'StyleAnalysis' },
  { id: 'body', label: 'Body & Sizing', icon: 'body-outline' as const, route: 'BodySizing' },
  { id: 'skin', label: 'Skin Tone', icon: 'sunny-outline' as const, route: 'SkinTone' },
  { id: 'notifications', label: 'Notification Settings', icon: 'notifications-outline' as const, route: 'NotificationSettings' },
  { id: 'seller', label: 'Seller Dashboard', icon: 'storefront-outline' as const, route: 'SellerDashboard' },
  { id: 'chat', label: 'AI Chat', icon: 'chatbubble-outline' as const, route: 'Chat' },
  { id: 'activity', label: 'Activity History', icon: 'time-outline' as const, route: 'ActivityHistory' },
  { id: 'appearance', label: 'Appearance', icon: 'moon-outline' as const, route: 'Appearance' },
  { id: 'help', label: 'Help & Support', icon: 'help-circle-outline' as const, route: 'HelpSupport' },
];

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [showLogout, setShowLogout] = useState(false);

  return (
    <ScreenWrapper>
      <ScrollView className="flex-1">
        <View className="items-center py-8 px-4">
          <Avatar uri={user?.avatarUrl} size="xl" />
          <Text className="text-text-primary font-display text-2xl mt-4">{user?.fullName}</Text>
          <Text className="text-text-secondary font-body">{user?.location}</Text>
          <View className="flex-row gap-8 mt-6">
            <Stat value={user?.itemsCount ?? 0} label="Items" />
            <Stat value={user?.outfitsSaved ?? 0} label="Outfits" />
            <Stat value={user?.following ?? 0} label="Following" />
          </View>
        </View>

        <View className="px-4">
          {SECTIONS.map((s) => (
            <Pressable
              key={s.id}
              accessibilityLabel={s.label}
              onPress={() => {
                hapticLight();
                navigation.navigate(s.route);
              }}
              className="flex-row items-center py-4 border-b border-border"
            >
              <Ionicons name={s.icon} size={22} color="#8A8A8A" />
              <Text className="text-text-primary font-body text-base ml-4 flex-1">{s.label}</Text>
              <Ionicons name="chevron-forward" size={18} color="#4A4A4A" />
            </Pressable>
          ))}

          <Pressable
            accessibilityLabel="Log out"
            onPress={() => setShowLogout(true)}
            className="flex-row items-center py-4 mt-4"
          >
            <Ionicons name="log-out-outline" size={22} color="#E05252" />
            <Text className="text-destructive font-body text-base ml-4">Log Out</Text>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={showLogout}
        onClose={() => setShowLogout(false)}
        title="Log Out"
        message="Are you sure you want to log out?"
        confirmLabel="Log Out"
        onConfirm={logout}
        destructive
      />
    </ScreenWrapper>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="items-center">
      <Text className="text-text-primary font-display text-xl">{value}</Text>
      <Text className="text-text-secondary font-mono text-xs">{label}</Text>
    </View>
  );
}

export function SettingsScreen({ title, children }: { title: string; children: React.ReactNode }) {
  const navigation = useNavigation();
  return (
    <ScreenWrapper>
      <View className="px-4 pt-4">
        <Pressable onPress={() => navigation.goBack()} className="mb-4">
          <Ionicons name="chevron-back" size={24} color="#F5F5F0" />
        </Pressable>
        <Text className="text-text-primary font-display text-2xl mb-6">{title}</Text>
        {children}
      </View>
    </ScreenWrapper>
  );
}

export function NotificationSettingsScreen() {
  const [push, setPush] = useState(true);
  const [outfits, setOutfits] = useState(true);
  const [marketplace, setMarketplace] = useState(false);

  return (
    <SettingsScreen title="Notifications">
      <SettingToggle label="Push Notifications" value={push} onChange={setPush} />
      <SettingToggle label="Outfit Recommendations" value={outfits} onChange={setOutfits} />
      <SettingToggle label="Marketplace Updates" value={marketplace} onChange={setMarketplace} />
    </SettingsScreen>
  );
}

export function AppearanceScreen() {
  const theme = useAppearanceStore((state) => state.mode);
  const setTheme = useAppearanceStore((state) => state.setMode);
  return (
    <SettingsScreen title="Appearance">
      {(['dark', 'light', 'system'] as const).map((t) => (
        <Pressable
          key={t}
          onPress={() => { hapticLight(); setTheme(t); }}
          className={`py-4 border-b border-border flex-row justify-between items-center ${theme === t ? '' : ''}`}
        >
          <Text className="text-text-primary font-body capitalize">{t}</Text>
          {theme === t && <Ionicons name="checkmark" size={20} color="#C8A96E" />}
        </Pressable>
      ))}
    </SettingsScreen>
  );
}

import { useWearLogs } from '@/hooks';

export function ActivityHistoryScreen() {
  const { data: logs, isLoading } = useWearLogs();

  if (isLoading) return <ScreenWrapper loading />;

  return (
    <SettingsScreen title="Activity History">
      {logs?.map((log: { id: string; outfitName: string; date: string }) => (
        <View key={log.id} className="py-4 border-b border-border flex-row justify-between">
          <Text className="text-text-primary font-body">{log.outfitName}</Text>
          <Text className="text-text-secondary font-mono text-sm">{log.date}</Text>
        </View>
      ))}
    </SettingsScreen>
  );
}

export function HelpSupportScreen() {
  return (
    <SettingsScreen title="Help & Support">
      <Text className="text-text-secondary font-body leading-6">
        Need help? Email us at support@wearbefore.com or visit our FAQ at wearbefore.com/help
      </Text>
    </SettingsScreen>
  );
}

function SettingToggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View className="flex-row items-center justify-between py-4 border-b border-border">
      <Text className="text-text-primary font-body">{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: '#C8A96E', false: '#2A2A2A' }} thumbColor="#F5F5F0" />
    </View>
  );
}
