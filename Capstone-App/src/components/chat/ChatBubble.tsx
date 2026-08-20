import { useState } from 'react';
import { Modal, Pressable, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/ui/Avatar';
import { AppImage } from '@/components/shared/AppImage';
import type { ChatMessage } from '@/types';
import { OutfitCard } from '@/components/outfits/OutfitCard';
import { ProductCard } from '@/components/marketplace/ProductCard';
import { cn } from '@/utils/helpers';

interface ChatBubbleProps {
  message: ChatMessage;
}

export function ChatBubble({ message }: ChatBubbleProps) {
  const isUser = message.role === 'user';
  const [imageOpen, setImageOpen] = useState(false);

  return (
    <View className={cn('mb-4 px-5', isUser ? 'items-end' : 'items-start')}>
      <View className="flex-row items-end gap-3 max-w-[82%]">
        {!isUser && <Avatar size="sm" uri="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop" />}
        <View
          className={cn(
            'rounded-xl px-4 py-3',
            isUser ? 'bg-accent-soft border border-accent' : 'bg-surface border border-border',
          )}
        >
          <Text className={cn('font-body text-base', isUser ? 'text-text-primary' : 'text-text-primary')}>
            {message.content}
          </Text>
          {message.outfit && (
            <View className="mt-3">
              <OutfitCard
                outfit={message.outfit}
                compact
                onPress={() => setImageOpen(true)}
              />
            </View>
          )}
          {message.product && (
            <View className="mt-3">
              <ProductCard product={message.product} compact />
            </View>
          )}
          {message.colorPalette && (
            <View className="flex-row gap-2 mt-3">
              {message.colorPalette.map((color) => (
                <View
                  key={color}
                  className="w-8 h-8 rounded-sm border border-border"
                  style={{ backgroundColor: color }}
                />
              ))}
            </View>
          )}
        </View>
      </View>
      {message.outfit && (
        <Modal
          visible={imageOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setImageOpen(false)}
        >
          <View className="flex-1 bg-black/95 items-center justify-center p-6">
            <Pressable
              accessibilityLabel="Close outfit image"
              onPress={() => setImageOpen(false)}
              className="absolute top-8 right-8 z-10 w-12 h-12 rounded-full bg-surface items-center justify-center border border-border"
            >
              <Ionicons name="close" size={28} color="#F5F5F0" />
            </Pressable>
            <AppImage
              source={{ uri: message.outfit.imageUrl }}
              className="w-full max-w-4xl h-[80%] rounded-lg"
              contentFit="contain"
            />
            <Text className="text-text-primary font-display text-xl mt-4">
              {message.outfit.name} · {message.outfit.compatibilityScore}% match
            </Text>
          </View>
        </Modal>
      )}
    </View>
  );
}
