import { Tabs } from 'expo-router';
import React from 'react';
import { Platform } from 'react-native';
import { HapticTab } from '@/components/haptic-tab';
import { CapsuleTabButton } from '@/components/CapsuleTab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Boxes, Newspaper, Settings } from 'lucide-react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: "#FFFFFF",
        tabBarInactiveTintColor: "#6B7280",
        tabBarLabelPosition: "beside-icon",
        tabBarStyle: {
          height: 70 + insets.bottom,
          paddingVertical: 12,
          paddingBottom: 12 + insets.bottom,
          backgroundColor: "#FFFFFF",
        },
        tabBarButton: (props) => <CapsuleTabButton {...props} />,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "600",
        },
        tabBarItemStyle: {
          flex: 1,
        },
      }}
    >


      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <IconSymbol size={30} name="house.fill" color={color} />,
        }}
      />
      {/* <Tabs.Screen
        name="products"
        options={{
          title: 'Tareed',
          tabBarIcon: ({ color }) => <Boxes size={30} color={color} strokeWidth={1}/>,
        }}
      /> */}
      <Tabs.Screen
        name="support"
        options={{
          title: 'Support',
          tabBarIcon: ({ color }) => <Newspaper size={30} color={color} strokeWidth={1}/>,
        }}
      />
      {/* <Tabs.Screen
        name="chat"
        options={{
          title: 'Chat',
          tabBarIcon: ({ color }) => <MessagesSquare size={30} color={color} strokeWidth={1} />,
        }}
      /> */}
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color }) => <Settings size={30} color={color} strokeWidth={1} />,
        }}
      />
    </Tabs>
  );
}
