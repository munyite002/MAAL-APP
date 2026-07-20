import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import HeaderComponent from '@/components/HeaderComponent';
import { useTranslation } from 'react-i18next';
import {
  Send,
  Paperclip,
  Image as ImageIcon,
  Mic,
  Smile,
  MoreVertical,
  Check,
  CheckCheck,
  Clock,
} from 'lucide-react-native';

const { height } = Dimensions.get('window');

const initialMessages = [
  {
    id: '1',
    text: 'Your account needs verification to unlock all features. Please upload your ID document and proof of address.',
    sender: 'support',
    time: '10:30 AM',
    status: 'delivered',
    type: 'system',
  },
  {
    id: '2',
    text: 'I have uploaded my documents. Can you check if they are sufficient?',
    sender: 'user',
    time: '10:32 AM',
    status: 'read',
    type: 'text',
  },
  {
    id: '3',
    text: 'Yes, I can see your documents. They look good. We will process them within 24 hours.',
    sender: 'support',
    time: '10:35 AM',
    status: 'delivered',
    type: 'text',
  },
  {
    id: '4',
    text: 'Thank you! Please let me know once it is done.',
    sender: 'user',
    time: '10:36 AM',
    status: 'sent',
    type: 'text',
  },
];

export default function ChatDetailScreen() {
  const { t } = useTranslation();
  const { chatId, title, category } = useLocalSearchParams();
  const flatListRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    // Simulate typing indicator
    const typingTimeout = setTimeout(() => {
      setIsTyping(false);
    }, 3000);

    return () => clearTimeout(typingTimeout);
  }, [isTyping]);

  const sendMessage = () => {
    if (!input.trim()) return;

    const newMessage = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'sent',
      type: 'text',
    };

    setMessages(prev => [...prev, newMessage]);
    setInput('');
    setIsTyping(true);

    // Scroll to bottom
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);

    // Simulate reply
    setTimeout(() => {
      const replyMessage = {
        id: (Date.now() + 1).toString(),
        text: 'Thank you for your message. We will get back to you shortly.',
        sender: 'support',
        time: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        status: 'delivered',
        type: 'text',
      };
      setMessages(prev => [...prev, replyMessage]);
      setIsTyping(false);
    }, 2000);
  };

  const renderMessageStatus = (status: string) => {
    switch (status) {
      case 'sent':
        return <Check size={12} color="#9ca3af" />;
      case 'delivered':
        return <CheckCheck size={12} color="#9ca3af" />;
      case 'read':
        return <CheckCheck size={12} color="#0890FE" />;
      default:
        return <Clock size={12} color="#9ca3af" />;
    }
  };

  const renderItem = ({ item, index }: { item: any; index: number }) => {
    const isUser = item.sender === 'user';
    const isSystem = item.type === 'system';
    const prevMessage = index > 0 ? messages[index - 1] : null;
    const showTime = !prevMessage ||
      prevMessage.sender !== item.sender ||
      Math.abs(
        new Date(`2024-01-01 ${prevMessage.time}`).getTime() -
        new Date(`2024-01-01 ${item.time}`).getTime()
      ) > 300000; // 5 minutes

    return (
      <Animated.View
      //@ts-ignore
        entering={{// Do not modify
          type: 'fadeIn',
          duration: 300,
        }}
      >
        {isSystem ? (
          <View className="items-center my-2">
            <View className="bg-gray-100 px-4 py-2 rounded-full">
              <Text className="text-gray-600 text-sm">{item.text}</Text>
            </View>
          </View>
        ) : (
          <View className={`mb-2 ${isUser ? 'items-end' : 'items-start'}`}>
            {showTime && (
              <Text className="text-gray-400 text-xs text-center my-1">
                {item.time}
              </Text>
            )}

            <View className={`flex-row max-w-[85%] ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <View className="w-8 h-8 rounded-full bg-primary items-center justify-center mr-2 self-end mb-1">
                  <Text className="text-white font-bold">S</Text>
                </View>
              )}

              <View
                className={`px-4 py-3 rounded-2xl ${isUser
                  ? 'bg-primary rounded-br-none'
                  : 'bg-gray-100 rounded-bl-none'
                  }`}
                style={{
                  minWidth: 60,
                }}
              >
                <Text className={isUser ? 'text-white' : 'text-gray-900'}>
                  {item.text}
                </Text>

                <View className={`flex-row items-center justify-end mt-1 ${isUser ? '' : 'justify-start'}`}>
                  {isUser && renderMessageStatus(item.status)}
                  <Text className={`text-xs ml-1 ${isUser ? 'text-white/70' : 'text-gray-500'}`}>
                    {item.time}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </Animated.View>
    );
  };

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <SafeAreaView className="flex-1 bg-white">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          {/* Header */}
          <HeaderComponent
            screenTitle={title as string || 'Chat'}
            onPress={() => router.back()}
            color="black"
          />

          {/* Chat Info */}
          <View className="px-4 py-2 bg-gray-50 border-b border-gray-100">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <View className="w-10 h-10 rounded-full bg-primary items-center justify-center mr-3">
                  <Text className="text-white font-bold">MA</Text>
                </View>
                <View>
                  <Text className="font-bold text-gray-900">Support Team</Text>
                  <Text className="text-gray-600 text-sm">Typically replies in 5 minutes</Text>
                </View>
              </View>
              <View className="flex-row items-center">
                <View className="w-2 h-2 rounded-full bg-green-500 mr-1" />
                <Text className="text-green-600 text-sm">Online</Text>
              </View>
            </View>
          </View>

          {/* Messages */}
          <FlatList
            ref={flatListRef}
            data={messages}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingVertical: 20,
              paddingBottom: keyboardHeight > 0 ? keyboardHeight + 80 : 20,
            }}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => {
              flatListRef.current?.scrollToEnd({ animated: true });
            }}
            ListFooterComponent={
              isTyping ? (
                <View className="flex-row items-center my-2">
                  <View className="w-8 h-8 rounded-full bg-gray-100 items-center justify-center mr-2">
                    <Text className="text-gray-700 font-bold">S</Text>
                  </View>
                  <View className="bg-gray-100 px-4 py-3 rounded-2xl rounded-bl-none">
                    <View className="flex-row space-x-1">
                      <View className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
                      <View className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '200ms' }} />
                      <View className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '400ms' }} />
                    </View>
                  </View>
                </View>
              ) : null
            }
          />

          {/* Input Area */}
          <View
            className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200"
            style={{
              paddingBottom: Platform.OS === 'ios' ? 20 : 0,
            }}
          >

            {/* Input Field */}
            <View className="flex-row items-center px-4 py-3">
              <TouchableOpacity className="mr-3">
                <Smile size={24} color="#6b7280" />
              </TouchableOpacity>

              <View className="flex-1 bg-gray-100 rounded-full px-4">
                <TextInput
                  className="py-3 text-gray-900"
                  placeholder="Type a message..."
                  placeholderTextColor="#9ca3af"
                  value={input}
                  onChangeText={setInput}
                  multiline
                  maxLength={500}
                  style={{
                    maxHeight: 100,
                    minHeight: 40,
                  }}
                  onFocus={() => {
                    setTimeout(() => {
                      flatListRef.current?.scrollToEnd({ animated: true });
                    }, 100);
                  }}
                />
              </View>

              <TouchableOpacity
                onPress={sendMessage}
                disabled={!input.trim()}
                className={`ml-3 w-10 h-10 rounded-full items-center justify-center ${input.trim() ? 'bg-primary' : 'bg-gray-300'}`}
              >
                <Send size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </>
  );
}