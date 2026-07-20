import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { View, TouchableOpacity, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';


interface SuccessComponentProps {
    children: React.ReactNode;
    onPressBack: () => void;
    onPressClose: () => void;
    color?: string;

}

export default function SuccessComponent({ children, onPressBack, color, onPressClose }: SuccessComponentProps) {

    
    return (
        <>
            <StatusBar style="dark"/>
            <SafeAreaView className='flex-1 bg-white'>
                <View className='px-4'>
                    <TouchableOpacity onPress={onPressBack}>
                        <ChevronLeft
                            size={30}
                            strokeWidth={2}
                            color={color}
                        />
                    </TouchableOpacity>
                </View>
                
                {children}
                <View className='px-4'>
                    <TouchableOpacity
                        onPress={onPressClose}
                        className='bg-greenPrimary rounded-lg px-4 py-3 mt-4'
                    >
                        <Text className='text-white font-bold text-center'>Ok</Text>
                    </TouchableOpacity>
                </View>
                
            </SafeAreaView>
        </>
        
    );
} 