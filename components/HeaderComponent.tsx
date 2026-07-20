import { useCart } from '@/context/CartContext';
import { router } from 'expo-router';
import { ChevronLeft, ShoppingCart } from 'lucide-react-native';
import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

interface HeaderComponentProps {
  screenTitle?: string;
  onPress: () => void;
  color?: string;
  showCart?: boolean;
}

export default function HeaderComponent({ screenTitle, onPress, color = 'black', showCart = false }: HeaderComponentProps) {
  const { count } = useCart();

  return (
    <View className='flex-row items-center justify-between px-6 pt-8 pb-4 bg-white'>
      <View className="flex-row items-center gap-4">
        <TouchableOpacity
          onPress={onPress}
          className="bg-gray-50 p-2 rounded-xl border border-gray-100"
        >
          <ChevronLeft
            size={24}
            strokeWidth={2.5}
            color={color}
          />
        </TouchableOpacity>

        <Text className={`text-gray-900 font-black text-2xl`}>
          {screenTitle}
        </Text>
      </View>

      {showCart && (
        <TouchableOpacity
          onPress={() => router.push('/cart')}
          className="bg-gray-900 p-2.5 rounded-xl shadow-lg shadow-gray-900/20"
        >
          <ShoppingCart size={20} color="white" />
          {count > 0 && (
            <View className="absolute -top-1.5 -right-1.5 bg-green-500 min-w-[20px] h-[20px] rounded-full items-center justify-center border-2 border-white">
              <Text className="text-white text-[10px] font-black">{count}</Text>
            </View>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}