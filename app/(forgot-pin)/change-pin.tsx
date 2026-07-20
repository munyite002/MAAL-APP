import BgPrimaryScreen from '@/components/BgPrimaryScreen';
import Card from '@/components/common/Card';
import FourDigitInput from '@/components/common/FourDigitInut';
import SuccessComponent from '@/components/SuccessComponent';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';

export default function ChangePinScreen() {
    const { t } = useTranslation();
    const [pin, setPin] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    const isDisabled = submitting || pin.trim().length < 3;

    if (success) {
        return (
            <SuccessComponent
                onPressBack={() => router.replace('/(forgot-pin)/requestOTP')}
                onPressClose={() => router.replace('/(auth)/signin')}
            >
                {/* Illustration */}
                <View className="flex-row items-center justify-center py-2.5">
                    <Image
                        source={require("../../assets/illustrations/successful.jpg")}
                        style={{ width: 320, height: 200, }}
                        className='rounded-md'
                    />
                </View>
                <View className='py-3' />

                <Text className='text-primary text-center font-bold text-xl'>
                    {t('signup.success')}
                </Text>
                <View>
                    <Text className='text-headings text-center font-normal text-lg'>
                        {t('signup.account_created')}
                    </Text>
                </View>

            </SuccessComponent>
        )
    }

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
                                <Text className='text-center font-semibold text-textSecondary mb-4'>{t('settings.change_pin.new_pin')}</Text>
                            </View>
                            <View className='px-2 items-center justify-center'>
                                <FourDigitInput value={pin} onChange={setPin} />
                            </View>

                            <View className='py-6 px-4'>
                                <TouchableOpacity
                                    disabled={isDisabled}
                                    activeOpacity={isDisabled ? 0.7 : 1}
                                    onPress={() => {
                                        setSuccess(true);
                                        setSubmitting(true);
                                    }}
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