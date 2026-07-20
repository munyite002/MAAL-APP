import { useFocusEffect } from "@react-navigation/native";
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import HeaderComponent from '@/components/HeaderComponent';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import Card from '@/components/common/Card';
import { HandCoins, User } from 'lucide-react-native';
import React, { useState, useCallback } from 'react';

const messages = [
  {
    id: 1,
    title: 'Account',
    message: 'Your account is limited. Please follow the instructions to upgrade',
    time: '10:00 AM',
    date: '10/12',
    category: 'Account',
  },
  {
    id: 2,
    title: 'Account',
    message: 'Your account is limited. Please follow the instructions to upgrade',
    time: '10:00 AM',
    date: '10/12',
    category: 'Account',
  },
  {
    id: 3,
    title: 'Account',
    message: 'Your account is limited. Please follow the instructions to upgrade',
    time: '10:00 AM',
    date: '10/12',
    category: 'Offers',
  },
];

export default function ChatScreen() {

  const { t } = useTranslation();
  const [read, setRead] = useState(false);
  const [readMap, setReadMap] = useState<Record<string, boolean>>({});


  const [barStyle, setBarStyle] = useState<"light" | "dark">("dark");

  useFocusEffect(
    useCallback(() => {
      setBarStyle("dark");

      return () => {
        setBarStyle("light");
      };
    }, [])
  );

  return (
    <>
      <StatusBar style={barStyle} />
      <SafeAreaView className="flex-1 bg-white">
        <HeaderComponent screenTitle="Chat" onPress={() => { router.back() }} color='black' />

        <View className='px-4 py-3'>
          {messages.map((message, index) => (
            <Card
              key={index}
              onPress={() => {
                setReadMap(prev => ({
                  ...prev,
                  [message.id]: true,
                }));
                router.push({
                  pathname: '/chat/[chatId]',
                  params: { chatId: message.id },
                });
              }}
              className={`mb-3 ${readMap[message.id] ? 'bg-white' : 'bg-slate-200'}`}>
              <View className='flex-row items-center justify-center gap-4'>

                {message.category === 'Account' ? (
                  <View className='w-12 h-12 bg-[#FF4267] items-center justify-center rounded-md'>
                    <User color="white" size={24} />
                  </View>
                ) : (
                  <View className='w-12 h-12 bg-[#0890FE] items-center justify-center rounded-md'>
                    <HandCoins color="white" size={24} />
                  </View>
                )}
                <View className=''>
                  <View className='flex-row items-center justify-between'>
                    <Text className='text-lg font-semibold text-headings'>{message.title}</Text>
                    <Text className='text-sm text-textSecondary'>{message.date}</Text>
                  </View>

                  <Text className='text-wrap'>{`${message.message.slice(0, 55)}...`}</Text>
                </View>
              </View>

            </Card>
          ))}
        </View>
      </SafeAreaView>
    </>

  );
}