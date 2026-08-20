import { Modal as RNModal, View, Text, Pressable } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './Button';
import { hapticLight } from '@/utils/haptics';

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  destructive?: boolean;
}

export function Modal({
  visible,
  onClose,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  destructive,
}: ModalProps) {
  return (
    <RNModal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View entering={FadeIn} exiting={FadeOut} className="flex-1 bg-black/70 justify-center px-6">
        <Animated.View
          entering={ZoomIn}
          className="bg-surface-raised rounded-lg border border-border p-6"
        >
          <Pressable
            accessibilityLabel="Close modal"
            onPress={() => {
              hapticLight();
              onClose();
            }}
            className="absolute right-4 top-4 z-10"
          >
            <Ionicons name="close" size={24} color="#8A8A8A" />
          </Pressable>
          <Text className="text-text-primary font-display text-xl mb-2">{title}</Text>
          {message && <Text className="text-text-secondary font-body text-base mb-6">{message}</Text>}
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Button variant="ghost" label={cancelLabel} onPress={onClose} />
            </View>
            {onConfirm && (
              <View className="flex-1">
                <Button
                  variant={destructive ? 'destructive' : 'primary'}
                  label={confirmLabel}
                  onPress={() => {
                    onConfirm();
                    onClose();
                  }}
                />
              </View>
            )}
          </View>
        </Animated.View>
      </Animated.View>
    </RNModal>
  );
}
