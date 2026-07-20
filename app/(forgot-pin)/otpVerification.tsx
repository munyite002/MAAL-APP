import BgPrimaryScreen from '@/components/BgPrimaryScreen';
import Card from '@/components/common/Card';
import FourDigitInput from '@/components/common/FourDigitInut';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';

export default function OtpVerificationScreen() {
    const { t } = useTranslation();
    const [otp, setOtp] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const isDisabled = submitting || otp.trim().length === 0;

    return (
        <BgPrimaryScreen
            screenTitle={t('settings.change_pin.title')}
            onPress={() => router.replace('/(forgot-pin)/requestOTP')}
            color="white"
        >
            <StatusBar style="light" />
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View className='flex-row items-center justify-center py-6'>
                        <Card variant='default'>
                            <View>
                                <Text className='text-center font-semibold mb-2'>{t('settings.change_pin.enter_otp')}</Text>
                            </View>
                            <View className='justify-center items-center'>
                                <FourDigitInput value={otp} onChange={setOtp} />
                            </View>
                            <View className='py-3 px-4'>
                                <TouchableOpacity className='bg-greenSecondary rounded-lg px-4 py-3 border-hairline border-greenPrimary' >
                                    <Text className='text-white text-center font-semibold'>
                                        {t('signup.resend_otp')}
                                    </Text>
                                </TouchableOpacity>
                                <View className='py-4'>
                                    <Text className='text-gray-600'>{t('signup.otp_sent')} </Text>
                                    <Text className='text-primary font-semibold'>(+254) 7xxxxxxxx</Text>
                                </View>

                                <Text className='text-gray-500 text-sm'>This code will expired 10 minutes after this message.</Text>
                            </View>

                            <View className='py-3 px-4'>
                                <TouchableOpacity
                                    disabled={isDisabled}
                                    activeOpacity={isDisabled ? 0.7 : 1}
                                    onPress={() => router.replace("/(forgot-pin)/change-pin")}
                                    className={`${isDisabled ? "bg-disabled" : "bg-greenSecondary"} rounded-lg px-4 py-3 drop-shadow-sm`}
                                >
                                    <Text className='text-white text-center font-semibold'>
                                        {t('settings.change_pin.title')}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </Card>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </BgPrimaryScreen>
    );
}