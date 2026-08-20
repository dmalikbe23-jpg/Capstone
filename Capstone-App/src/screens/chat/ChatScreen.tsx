import { useEffect, useState, useRef } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '@/components/shared/ScreenWrapper';
import { Header } from '@/components/shared/Header';
import { ChatBubble } from '@/components/chat/ChatBubble';
import { ChatInput } from '@/components/chat/ChatInput';
import { SuggestedReplies } from '@/components/chat/SuggestedReplies';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { useChatStore } from '@/store/chatStore';

export function ChatScreen() {
  const navigation = useNavigation<any>();
  const { messages, isTyping, sendMessage, loadMessages, newChat } = useChatStore();
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input.trim());
    setInput('');
    setTimeout(() => listRef.current?.scrollToEnd(), 100);
  };

  return (
    <ScreenWrapper>
      <Header
        title="AI Stylist"
        subtitle="Your fashion assistant"
        showBack
        onBack={() => navigation.goBack()}
        rightAction={
          <View className="flex-row">
            <Pressable
              accessibilityLabel="Start new chat"
              onPress={newChat}
              className="w-10 h-10 items-center justify-center"
            >
              <Ionicons name="add-circle-outline" size={25} color="#C8A96E" />
            </Pressable>
            <Pressable
              accessibilityLabel="Go to home"
              onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}
              className="w-10 h-10 items-center justify-center"
            >
              <Ionicons name="home-outline" size={23} color="#C8A96E" />
            </Pressable>
          </View>
        }
      />
      <KeyboardAvoidingView
        className="flex-1"
        style={{ paddingBottom: 82 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ChatBubble message={item} />}
          contentContainerStyle={{ paddingTop: 20, paddingBottom: 12, flexGrow: 1 }}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center px-8 py-12">
              <View className="w-20 h-20 rounded-full bg-accent-soft border border-accent items-center justify-center mb-6">
                <Ionicons name="sparkles" size={34} color="#C8A96E" />
              </View>
              <Text className="text-text-primary font-display text-3xl text-center">Your personal stylist</Text>
              <Text className="text-text-secondary font-body text-base text-center mt-3 max-w-xl">
                Ask for an occasion, colour, mood, or weather-ready look. Every recommendation uses clothes from your wardrobe.
              </Text>
            </View>
          }
          ListFooterComponent={isTyping ? <TypingIndicator /> : null}
          onContentSizeChange={() => listRef.current?.scrollToEnd()}
        />
        <SuggestedReplies onSelect={(text) => { setInput(text); sendMessage(text); }} />
        <ChatInput value={input} onChangeText={setInput} onSend={handleSend} />
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}
