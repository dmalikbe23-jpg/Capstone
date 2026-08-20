import { View, TextInput, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hapticLight } from '@/utils/haptics';

interface ChatInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  onAttach?: () => void;
}

export function ChatInput({ value, onChangeText, onSend, onAttach }: ChatInputProps) {
  return (
    <View className="flex-row items-end mx-4 mb-3 px-3 py-2 border border-border bg-surface rounded-xl gap-2">
      <Pressable
        accessibilityLabel="Attach image"
        onPress={() => {
          hapticLight();
          onAttach?.();
        }}
        className="w-10 h-10 items-center justify-center"
      >
        <Ionicons name="image-outline" size={24} color="#8A8A8A" />
      </Pressable>
      <TextInput
        accessibilityLabel="Chat message input"
        value={value}
        onChangeText={onChangeText}
        placeholder="Ask your stylist..."
        placeholderTextColor="#4A4A4A"
        className="flex-1 bg-surface-raised rounded-lg px-4 py-3 text-text-primary font-body text-base"
        multiline
      />
      <Pressable
        accessibilityLabel="Send message"
        onPress={() => {
          hapticLight();
          onSend();
        }}
        disabled={!value.trim()}
        className="w-11 h-11 rounded-full bg-accent items-center justify-center"
      >
        <Ionicons name="send" size={18} color="#0A0A0A" />
      </Pressable>
    </View>
  );
}
