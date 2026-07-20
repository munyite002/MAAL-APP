import { getGreeting } from "@/Utils/time";
import { useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ChevronLeft, Feather } from 'lucide-react-native';
import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from 'expo-linear-gradient';

interface BgPrimaryScreenProps {
  screenTitle?: string;
  onPress?: () => void;
  color: string;
  children: React.ReactNode;
  userName?: string;
  showAvatar?: boolean;
  showUserName?: boolean;
  avatarUrl?: string;
  onEditAvatar?: () => void;
}

export default function BgPrimaryScreen({ screenTitle, onPress, color, children, userName,
  showAvatar = false,
  showUserName = true,
  avatarUrl, onEditAvatar }: BgPrimaryScreenProps) {

  const segments = useSegments();
  const isTabsRoute = segments[0] === "(tabs)";
  const isTabsHome = isTabsRoute && segments.length === 1;
  const isSettingsTab = segments[1] === "settings";
  const isSettingsIndex = isSettingsTab && segments.length <= 2;
  const hideBackButton = isTabsHome || isSettingsIndex;

  return (
    <>
      <StatusBar style="light" />
      {/* SafeAreaView only for the header area */}
      <SafeAreaView edges={['top', 'bottom']} className='bg-primary flex-1'>
        <View className='flex-row items-center justify-between px-4 py-4'>
          {hideBackButton ? (
            <View className="flex-row items-center gap-3">
              {isTabsHome ? (
                <>
                  <Image
                    source={
                      avatarUrl
                        ? { uri: avatarUrl }
                        : require("@/assets/icons/avatar.jpg")
                    }
                    className="w-12 h-12 rounded-full"
                  />
                  <View>
                    <Text className="text-white text-sm">{getGreeting()}</Text>
                    <Text className="text-white text-lg font-semibold capitalize">
                      {userName?.toLowerCase()}
                    </Text>
                  </View>
                </>
              ) : (
                <Text className={`text-${color} font-semibold text-3xl`}>
                  {screenTitle}
                </Text>
              )}
            </View>
          ) : (
            <View className="flex-row items-center gap-4">
              <TouchableOpacity onPress={onPress}>
                <ChevronLeft size={30} strokeWidth={2} color={color} />
              </TouchableOpacity>

              <Text className={`text-${color} font-semibold text-3xl`}>
                {screenTitle}
              </Text>
            </View>
          )}
          {/* {isTabsHome && (
            <TouchableOpacity
              onPress={() => { router.push('/notifications') }}
              className='relative'
            >
              <Bell size={24} color="white" />

              <View className='absolute -top-1 -right-1 bg-red-500 w-4 h-4 rounded-full items-center justify-center'>
                <Text className='text-white text-xs'>3</Text>
              </View>
            </TouchableOpacity>
          )} */}
        </View>
        <View className="flex-1 bg-white rounded-t-3xl -mb-8">
          {/* Avatar and Name - Positioned for Settings Tab */}
          {isSettingsTab && (
            <View className="items-center -mt-12 mb-4">
              <View className="relative">
                {/* Avatar */}
                <View className="bg-white rounded-full p-1 shadow-md">
                  <Image
                    source={
                      avatarUrl
                        ? { uri: avatarUrl }
                        : require("@/assets/icons/avatar.jpg")
                    }
                    className="w-24 h-24 rounded-full"
                  />
                </View>

                {/* Edit button */}
                <TouchableOpacity
                  onPress={onEditAvatar}
                  activeOpacity={0.85}
                  className="absolute bottom-1 right-1 bg-primary rounded-full items-center justify-center shadow-lg"
                  style={{ width: 32, height: 32 }}
                >
                  <Feather size={16} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Name */}
              {showUserName && (
                <Text className="text-gray-900 text-xl font-semibold mt-3">
                  {userName}
                </Text>
              )}
            </View>
          )}



          {children}

        </View>
      </SafeAreaView>
    </>
  )
}