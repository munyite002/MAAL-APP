import { loginCustomer, verifyOTPApi } from "@/app/api/auth";
import SixDigitInput from '@/components/common/SixDigitInput';
import { useGlobalContext } from '@/context/GlobalProvider';
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, Link } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert, Dimensions, Image,
    Platform, ScrollView, Text, TextInput,
    TouchableOpacity, View
} from 'react-native';
import CountryPicker, { Country, CountryCode, } from 'react-native-country-picker-modal';
import Animated, { FadeIn } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import SecurityQuestionsScreen from '../../app/SecurityQuestions';
import BgPrimaryScreen from '../../components/BgPrimaryScreen';
import { generateXref } from '../../Utils/generateXref';
import { formatPhone, formatPhoneForAPI, validatePhone } from '../../Utils/phoneNumber';
import axios from "axios";

const { height } = Dimensions.get('window');

export default function SignInScreen() {
    const [pendingAuth, setPendingAuth] = useState<{
        token: string;
        customerDetails: any;
    } | null>(null);

    const [loginStep, setLoginStep] = useState<
        'LOGIN' | 'SECURITY_QUESTIONS' | 'VERIFY_OTP'
    >('LOGIN');
    const { t } = useTranslation();
    const { savedCountry, setUser,
        setIsLogged, setUserOnBoarded,
        storeSecureData, deviceId,
        location, clientId } = useGlobalContext();
    const [submitting, setSubmitting] = useState(false);
    const [loadingText, setLoadingText] = useState('');

    // Country Picker
    const [countryCode, setCountryCode] = useState<CountryCode>(
        savedCountry.cca2 as CountryCode
    );
    const [callingCode, setCallingCode] = useState(
        savedCountry.callingCode
    );

    // Phone validation states
    const [phoneError, setPhoneError] = useState('');
    const [isPhoneValid, setIsPhoneValid] = useState(false);
    const [phoneTouched, setPhoneTouched] = useState(false);

    const [formData, setFormData] = useState({
        phonenumber: '',
        pin: '',
        securityQuestions: [
            { questionAsked1: "What's your pet name?", questionAnswered1: '' },
            { questionAsked2: "What's your favourite car?", questionAnswered2: '' },
            { questionAsked3: "What's the name of your best friend?", questionAnswered3: '' }
        ],
        otp: ''
    });

    const onSelectCountry = (country: Country) => {
        setCountryCode(country.cca2);
        setCallingCode(country.callingCode[0]);
    };

    // Handle phone input change
    const handlePhoneChange = (text: string) => {
        const cleaned = text.replace(/\s/g, '');
        setFormData({ ...formData, phonenumber: cleaned });
        setPhoneTouched(true);

        const { isValid, error } = validatePhone(cleaned);
        setPhoneError(error);
        setIsPhoneValid(isValid);
    };

    // Handle login API call
    const handleLogin = async () => {
        try {
            setSubmitting(true);
            setLoadingText(t('signup.buttons.processing'));

            // Format phone for API
            const apiPhone = formatPhoneForAPI(formData.phonenumber, callingCode);

            // Generate account number (in real app, this would come from user profile)
            // For login, we might not know the account number, use phone as debit account
            const debitAccount = apiPhone; // You might need to adjust this based on your API

            const loginData = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "LOGIN",
                    transactionCode: "CUSTOMER_LOGIN",
                    hostCode: "MOBILE",
                    debitAccount: debitAccount,
                    phoneNumber: apiPhone,
                    pin: formData.pin
                },
                channelDetails: {
                    host: Platform.OS === 'ios' ? 'iOS' : 'Android',
                    geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
                    userAgent: Platform.OS,
                    userAgentVersion: '1.0',
                    channel: "MOBILE",
                    clientId: clientId,
                    deviceId: deviceId,
                },
            };

            console.log('Login request:', JSON.stringify(loginData, null, 2));

            const response = await loginCustomer(loginData);

            console.log("✅ Login response", response);
            console.log('✅ Login response.data:', response.data);

            const backendDeviceId = response.channelDetails.deviceId;

            if (response.data?.response_code === "00") {
                const { token, customerDetails } = response.data;
                const { txntimestamp } = response;

                const authUser = {
                    userId: customerDetails.cif,
                    customerId: customerDetails.customerId, 
                    token,
                    firstName: customerDetails.firstName,
                    lastName: customerDetails.lastName,
                    phoneNumber: customerDetails.phoneNumber,
                    email: customerDetails.emailAddress,
                    createdAt: txntimestamp
                };

                console.log('authUser', authUser);

                console.log('Full customerDetails:', JSON.stringify(customerDetails, null, 2));

                console.log('backendDeviceId', backendDeviceId);

                console.log('deviceId', deviceId);

                await storeSecureData('auth_token', token);
                await storeSecureData('user_cif', customerDetails.cif);
                await storeSecureData('userData', authUser);
                await AsyncStorage.setItem('onBoarded', 'true');

                setUser(authUser);
                setIsLogged(true);
                setUserOnBoarded(true);

                Toast.show({
                    type: 'success',
                    text1: t('common_phrases.success'),
                    text2: t('common_phrases.welcome_back')
                });

                router.replace('/(tabs)');

                // if (backendDeviceId && backendDeviceId === deviceId) {
                //     // ✅ SAME DEVICE
                //     await storeSecureData('auth_token', token);
                //     await storeSecureData('user_cif', customerDetails.cif);
                //     await storeSecureData('userData', authUser);
                //     await AsyncStorage.setItem('onBoarded', 'true');

                //     setUser(authUser);
                //     setIsLogged(true);
                //     setUserOnBoarded(true);

                //     Toast.show({
                //         type: 'success',
                //         text1: t('common_phrases.success'),
                //         text2: t('common_phrases.welcome_back')
                //     });

                //     router.replace('/(tabs)');

                // } else {
                //     // New device detected -> ask security questions
                //     setPendingAuth({ token, customerDetails });
                //     setLoginStep('SECURITY_QUESTIONS');
                // }

            } else {
                const errorMessage = response.data?.response?.response ||
                    response.data?.response?.error_data ||
                    'Login failed. Please check your credentials.';
                Toast.show({
                    type: 'error',
                    text1: t('common_phrases.error'),
                    text2: errorMessage
                });
            }
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                console.error('❌ Login API error');
                console.error('Status:', error.response?.status);
                console.error('Response data:', JSON.stringify(error.response?.data, null, 2));
                console.error('Headers:', error.response?.headers);
                console.error('Request config:', error.config);
            } else {
                console.error('❌ Unknown login error:', error);
            }

            const apiError = error.response?.data?.data;

            const errorMessage = [
                apiError?.response,
                apiError?.error_data
            ]
                .filter(Boolean)
                .join('. ');

            Toast.show({
                type: 'error',
                text1: t('common_phrases.error'),
                text2: errorMessage || 'Login failed. Please try again.'
            });
        } finally {
            setSubmitting(false);
            setLoadingText('');
        }
    };

    // Handle sign in button press
    const handleSignIn = () => {
        if (!isPhoneValid) {
            setPhoneError(t('signup.errors.phone_required'));
            return;
        }

        if (formData.pin.length !== 6) {
            Alert.alert(t('common_phrases.error'), t('signup.errors.pin_required'));
            return;
        }

        handleLogin();
    };

    const VerifyOTPScreen = async ({ otp }: {
        otp: string
    }) => {
        if (!pendingAuth) return false;

        try {
            setSubmitting(true);
            setLoadingText(t('signup.buttons.processing'));

            const payload = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "VERIFYOTP",
                    transactionCode: "VERIFYOTP",
                    hostCode: "MOBILE",
                    debitAccount: pendingAuth.customerDetails.phoneNumber,
                    phoneNumber: pendingAuth.customerDetails.phoneNumber,
                    otpCode: otp,
                },
                channelDetails: {
                    host: Platform.OS === 'ios' ? 'iOS' : 'Android',
                    geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
                    userAgent: Platform.OS,
                    userAgentVersion: '1.0',
                    channel: "MOBILE",
                    clientId,
                    deviceId,
                },
            };

            const response = await verifyOTPApi(payload);

            if (response?.data?.response?.response_code === "00") {
                // Trust this device: save token, cif, user data
                await storeSecureData('auth_token', pendingAuth.token);
                await storeSecureData('user_cif', pendingAuth.customerDetails.cif);
                await storeSecureData('userData', {
                    userId: pendingAuth.customerDetails.cif,
                    firstName: pendingAuth.customerDetails.firstName,
                    lastName: pendingAuth.customerDetails.lastName,
                    phoneNumber: pendingAuth.customerDetails.phoneNumber,
                    email: pendingAuth.customerDetails.emailAddress,
                    createdAt: new Date().toISOString(),
                });

                setUserOnBoarded(true);
                setIsLogged(true);
                setUser({
                    userId: pendingAuth.customerDetails.cif,
                    customerId: pendingAuth.customerDetails.customerId,
                    firstName: pendingAuth.customerDetails.firstName,
                    lastName: pendingAuth.customerDetails.lastName,
                    phoneNumber: pendingAuth.customerDetails.phoneNumber,
                    email: pendingAuth.customerDetails.emailAddress,
                    createdAt: new Date().toISOString(),
                });

                Toast.show({
                    type: 'success',
                    text1: t('common_phrases.success'),
                    text2: t('cbs.account_linked')
                });

                router.replace('/(tabs)');
                return true;
            } else {
                const errMsg = response?.data?.response?.response || response?.data?.response?.error_data || 'Invalid OTP';
                Toast.show({
                    type: 'error',
                    text1: t('common_phrases.error'),
                    text2: errMsg
                });
                return false;
            }

        } catch (error) {
            console.error('Verify OTP error:', error);
            Toast.show({
                type: 'error',
                text1: 'Network Error',
                text2: 'Please try again'
            });
            return false;
        } finally {
            setSubmitting(false);
            setLoadingText('');
        }
    };

    const isDisabled = submitting || !isPhoneValid || formData.pin.length !== 6;

    return (
        <BgPrimaryScreen
            screenTitle={t("signin.title")}
            onPress={() => router.back()}
            color="white"
        >
            <KeyboardAwareScrollView
                contentContainerStyle={{ flexGrow: 1, paddingBottom: 20 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                enableOnAndroid={true}
                enableAutomaticScroll={true}
                extraScrollHeight={20}
            >
                <ScrollView
                    contentContainerStyle={{
                        flexGrow: 1,
                        paddingBottom: 40,
                        // minHeight: height * 0.8 // Allow enough space to scroll
                    }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Greeting */}
                    <Animated.View
                        entering={FadeIn.duration(600)}
                        className="py-4 px-4"
                    >
                        <Text className="text-primary font-bold text-4xl">
                            {t("common_phrases.welcome_back")}
                        </Text>
                        <Text className="text-headings font-normal text-xl">
                            {t("common_phrases.hello_there_sign_in_to_continue")}
                        </Text>
                    </Animated.View>

                    {/* Illustration */}
                    <Animated.View
                        entering={FadeIn.duration(600)}
                        className="flex-row items-center justify-center py-2.5"
                    >
                        <Image
                            source={require("../../assets/illustrations/auth.jpg")}
                            style={{ width: 300, height: 200 }}
                        />
                    </Animated.View>

                    {/* Sign in form */}
                    <Animated.View
                        entering={FadeIn.duration(600)}
                        className="px-4"
                    >
                        {loginStep === 'LOGIN' && (
                            <>
                                {/* Phone Number & Country Code Input */}
                                <View>
                                    <View className="flex-row items-center gap-2">
                                        {/* Country Code Picker */}
                                        <TouchableOpacity

                                            className={`border rounded-lg px-3 py-3 flex-row items-center justify-center ${phoneError ? 'border-red-500' : 'border-gray-300'}`}
                                            style={{ minWidth: 80 }}
                                        >
                                            <CountryPicker
                                                countryCode={countryCode}
                                                withFlag
                                                withCallingCode
                                                withFilter
                                                withEmoji
                                                onSelect={onSelectCountry}
                                            />
                                            <Text className="text-lg font-medium">+{callingCode}</Text>
                                        </TouchableOpacity>

                                        {/* Phone Input */}
                                        <TextInput
                                            placeholder="7XXXXXXXX"
                                            placeholderTextColor="#9ca3af"
                                            keyboardType="numeric"
                                            value={formatPhone(formData.phonenumber)}
                                            maxLength={12}
                                            onChangeText={handlePhoneChange}
                                            onBlur={() => setPhoneTouched(true)}
                                            className={`flex-1 border ${phoneTouched && phoneError ? 'border-red-500' :
                                                isPhoneValid ? 'border-green-500' :
                                                    'border-gray-300'} rounded-lg px-3 py-4 text-lg`}
                                        />
                                    </View>

                                    {phoneTouched && phoneError ? (
                                        <Animated.Text
                                            entering={FadeIn.duration(300)}
                                            className="text-red-500 text-sm mt-1"
                                        >
                                            {phoneError}
                                        </Animated.Text>
                                    ) : null}

                                    {phoneTouched && isPhoneValid && (
                                        <Animated.Text
                                            entering={FadeIn.duration(300)}
                                            className="text-green-500 text-sm mt-1"
                                        >
                                            ✓ {t('signup.success')}
                                        </Animated.Text>
                                    )}
                                </View>
                                {/* Forgot PIN Link */}
                                <View className="items-end py-2">
                                    <TouchableOpacity onPress={() => router.push('/(forgot-pin)/requestOTP')}>
                                        <Text className="text-textSecondary font-bold">
                                            {t("signin.forgot_pin")}
                                        </Text>
                                    </TouchableOpacity>
                                </View>

                                {/* PIN Input (only show when phone is valid) */}
                                {isPhoneValid && (
                                    <Animated.View
                                        entering={FadeIn.duration(600)}
                                        className="py-4"
                                    >
                                        <Text className="text-lg font-medium mb-2">
                                            {t("common_phrases.enter_your_6_digit_pin")}
                                        </Text>
                                        <SixDigitInput
                                            value={formData.pin}
                                            onChange={(text) =>
                                                setFormData({ ...formData, pin: text })
                                            }
                                            autoFocus={false}
                                        />
                                        {/* <Text className="text-gray-500 text-sm mt-2">
                                            Enter your 6-digit PIN
                                        </Text> */}
                                    </Animated.View>
                                )}

                                {/* Sign In Button */}
                                <TouchableOpacity
                                    disabled={isDisabled}
                                    activeOpacity={0.7}
                                    onPress={handleSignIn}
                                    className={`${isDisabled ? "bg-gray-400" : "bg-greenSecondary"} rounded-lg py-3.5 px-4 mt-4 flex-row justify-center items-center`}
                                >
                                    {submitting ? (
                                        <View className="flex-row items-center">
                                            <View className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                            <Text className="text-white text-center font-bold">
                                                {loadingText || t("signin.buttons.sign_in")}
                                            </Text>
                                        </View>
                                    ) : (
                                        <Text className="text-white text-center font-bold">
                                            {t("signin.buttons.sign_in")}
                                        </Text>
                                    )}
                                </TouchableOpacity>
                            </>
                        )}

                        {loginStep === 'SECURITY_QUESTIONS' && (
                            <SecurityQuestionsScreen
                                cif={pendingAuth?.customerDetails.cif}
                                onSuccess={() => setLoginStep('VERIFY_OTP')}
                                phoneNumber={pendingAuth?.customerDetails.phoneNumber}
                            />
                        )}

                        {loginStep === 'VERIFY_OTP' && (
                            <VerifyOTPScreen
                                otp={formData.otp}
                            />
                        )}
                    </Animated.View>

                    <View className="flex-1 min-h-[50px]" />

                    {/* Biometrics (Optional) */}
                    <Animated.View
                        entering={FadeIn.duration(600)}
                        className="items-center pb-8"
                    >
                        <View className="flex-row gap-2">
                            <Text className="text-lg">{t("signin.no_account")}</Text>
                            <TouchableOpacity onPress={() => router.push('/(auth)/signup')}>
                                <Text className="text-greenPrimary capitalize font-bold text-lg">
                                    {t("signin.sign_up")}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                    <View style={{ height: 300 }} />
                </ScrollView>
            </KeyboardAwareScrollView>
        </BgPrimaryScreen>
    );
}