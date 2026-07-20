import React from 'react';
import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { Bell } from 'lucide-react-native';
import BgPrimaryScreen from '@/components/BgPrimaryScreen';

const notifications = [
    {
        title: "Reminder",
        time: "10:00 AM",
        date: "Dec 15",
        content: "Set up your automatic savings to meet your savings goal today. Click on the button below to begin.",

    },
    {
        title: "Reminder",
        time: "10:00 AM",
        date: "Dec 15",
        content: "Set up your automatic savings to meet your savings goal today. Click on the button below to begin.",

    },
];

export default function Notifications() {
    return (
        <BgPrimaryScreen 
            screenTitle="Notifications"
            color="white"
            onPress={()=>{ router.push('/(tabs)')}}
        >
            <View className="flex-1 py-4 px-2">
                {notifications.map((notification, index) => (
                    <View key={index} className="flex-row items-center justify-center gap-4 px-8 py-6 border-b-hairline border-greenSecondary">
                        <View >
                            <Bell size={28} color="black" />
                        </View>
                        <View className="flex-col">
                            <Text className="text-headings font-semibold text-xl">
                                {notification.title}
                            </Text>
                            <Text className="text-headings font-normal text-lg">
                                {`${notification.content.slice(0, 55)}...`}
                            </Text>
                            <View className='items-end'>
                                <Text className="text-textSecondary font-normal text-base">
                                    {`${notification.time} - ${notification.date}`}
                                </Text>
                            </View>
                            
                            
                        </View>
                    </View>
                ))}
            </View>
        </BgPrimaryScreen>
    )
}