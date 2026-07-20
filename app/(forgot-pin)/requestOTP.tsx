import { changePin, setPin, verifyOTPApi } from "@/app/api/auth";
import BgPrimaryScreen from "@/components/BgPrimaryScreen";
import SixDigitInput from "@/components/common/SixDigitInput";
import { useGlobalContext } from "@/context/GlobalProvider";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
    Dimensions,
    Image, KeyboardAvoidingView,
    Platform, ScrollView, Text, TextInput, TouchableOpacity, View
} from "react-native";
import CountryPicker, { Country,CountryCode, } from 'react-native-country-picker-modal';
import Animated, { FadeIn } from 'react-native-reanimated';
import Toast from "react-native-toast-message";
import { generateXref } from "../../Utils/generateXref";
import SecurityQuestionsScreen from '../../app/SecurityQuestions';
import { formatPhone, formatPhoneForAPI, validatePhone } from '../../Utils/phoneNumber';

type ChangePinStep =
    | 'PHONE_NUMBER'
    | 'SECURITY_QUESTIONS'
    | 'CHANGE_PIN'

const { height } = Dimensions.get('window');

export default function RequestOTPScreen() {
    console.log("-----------inside ChangePin--------")
    const { t } = useTranslation()
       const { savedCountry, user,
            logoutUser, deviceId,
            location, clientId } = useGlobalContext();
    const [submitting, setSubmitting] = useState(false)
    const [changePinStep, setChangePinStep] = useState<ChangePinStep>('PHONE_NUMBER');
    const [formData, setFormData] = useState({
        phonenumber: '',
        newpin: '',
        otp: '',
        securityQuestions: [
            { questionAsked1: "What's your pet name?", questionAnswered1: '' },
            { questionAsked2: "What's your favourite car?", questionAnswered2: '' },
            { questionAsked3: "What's the name of your best friend?", questionAnswered3: '' }
        ],
    })

   // Country Picker
       const [countryCode, setCountryCode] = useState<CountryCode>(
               savedCountry.cca2 as CountryCode
           );
       const [callingCode, setCallingCode] = useState(
           savedCountry.callingCode  
       );

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isPhoneValid, setIsPhoneValid] = useState(false);
    const [phoneTouched, setPhoneTouched] = useState(false);


    const isDisabled = submitting || (() => {
        switch (changePinStep) {
            case 'PHONE_NUMBER':
                return !isPhoneValid || formData.phonenumber.trim().length === 0;
            case 'CHANGE_PIN':
                return formData.newpin.length !== 6;
            default:
                return false;
        }
    })();

    const onSelectCountry = (country: Country) => {
            setCountryCode(country.cca2);
            setCallingCode(country.callingCode[0]);
        };

    const handlePhoneNumberChange = (text: string) => {
        const cleaned = text.replace(/\s/g, '');
        setFormData(prev => ({ ...prev, phonenumber: cleaned }))
        setPhoneTouched(true)

        const { isValid, error } = validatePhone(cleaned)

        setIsPhoneValid(isValid)
        setErrors(prev => ({ ...prev, phonenumber: error }))
    };

    const apiPhone = formatPhoneForAPI(formData.phonenumber, callingCode);

    const handleChangePin = async () => {
        try {
            setSubmitting(true)
 
            const debitAccount = apiPhone;
            const payload = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "CREATEPIN",
                    transactionCode: "CREATEPIN",
                    hostCode: "MOBILE",
                    debitAccount: debitAccount,
                    phoneNumber: apiPhone,
                    pin: formData.newpin,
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

            console.log("✅ Change PIN payload", JSON.stringify(payload, null, 2));
            const response = await setPin(payload);
            console.log("✅ Change PIN response", response);

            if (response?.data?.response_code === "00") {
                Toast.show({
                    type: 'success',
                    text1: t('common_phrases.success'),
                    text2: response?.data?.message || "PIN changed successfully"
                });

                await logoutUser()
                router.replace('/(auth)/signin')
            } else {

                const errorMessage = `${response.data?.response?.error_data}` || 'Failed to change PIN';
                Toast.show({
                    type: 'error',
                    text1: t('common_phrases.error'),
                    text2: errorMessage
                });
            }
        } catch (error) {
            const errorMessage =
            error?.response?.data?.data?.message ||
            error?.response?.data?.data?.error_data ||
            error?.message ||
        "Something went wrong";
            console.error('OTP send error:', JSON.stringify(error.response?.data, null, 2));
            Toast.show({
                type: 'error',
                text1: t('common_phrases.error'),
                text2: errorMessage
            });
        } finally {
            setSubmitting(false);
        }
    };

    const renderSecurityQuestionsStep = () => {
        if (!user) return null;

        return (
            <SecurityQuestionsScreen
                cif={user.userId}
                onSuccess={() => setChangePinStep('CHANGE_PIN')}
                phoneNumber={apiPhone}
            />
        );
    };

    const renderPhoneNumberStep = () => (
        <View className="px-3">
            <View className="flex-row items-center gap-2">
                {/* Country Code Picker */}
                <TouchableOpacity
                    className={`border rounded-lg px-3 py-3 flex-row items-center justify-center ${errors.phonenumber ? 'border-red-500' : 'border-gray-300'}`}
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
                    onChangeText={handlePhoneNumberChange}
                    onBlur={() => setPhoneTouched(true)}
                    className={`flex-1 border ${phoneTouched && errors.phonenumber ? 'border-red-500' :
                        isPhoneValid ? 'border-green-500' :
                            'border-gray-300'} rounded-lg px-3 py-4 text-lg`}
                />
            </View>

            {phoneTouched && errors.phonenumber ? (
                <Animated.Text
                    entering={FadeIn.duration(300)}
                    className="text-red-500 text-sm mt-1"
                >
                    {errors.phonenumber}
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
    );

    const renderEnterPin = () => (
        <View className="py-6 px-4">
            {/* <View>
                <View>
                    <Text className='text-center font-semibold text-textSecondary mb-4'>{t('settings.change_pin.current_pin')}</Text>
                </View>
                <View className='px-2 items-center justify-center'>
                    <SixDigitInput value={formData.currentpin} onChange={(text) => setFormData({ ...formData, currentpin: text })} />
                </View>
            </View> */}
            <View>
                <View>
                    <Text className='text-center font-semibold text-textSecondary mb-4'>{t('settings.change_pin.new_pin')}</Text>
                </View>
                <View className='px-2 items-center justify-center'>
                    <SixDigitInput value={formData.newpin} onChange={(text) => setFormData({ ...formData, newpin: text })} autoFocus={false} />
                </View>
            </View>

        </View>
    );

    const renderCurrentStep = () => {
        switch (changePinStep) {
            case 'PHONE_NUMBER':
                return renderPhoneNumberStep()
            case 'SECURITY_QUESTIONS':
                return renderSecurityQuestionsStep()
            case 'CHANGE_PIN':
                return renderEnterPin()

            default:
                return null
        }
    }

    const handleNext = async () => {
        switch (changePinStep) {
            case 'PHONE_NUMBER': {
                if (!isPhoneValid) return
                setChangePinStep('SECURITY_QUESTIONS')
                break
            }
            case 'SECURITY_QUESTIONS': {
                setChangePinStep('CHANGE_PIN')
                break
            }

            case 'CHANGE_PIN': {
                if (
                    formData.newpin.length !== 6
                ) {
                    Toast.show({
                        type: 'error',
                        text1: t('signup.errors.pin_required'),
                    })
                    return
                }
                await handleChangePin()
                break
            }
        }
    }

    const getButtonText = () => {
        switch (changePinStep) {
            case 'PHONE_NUMBER':
                return t('signup.buttons.continue')
                    case 'SECURITY_QUESTIONS':
                return t('signup.buttons.continue')
            case 'CHANGE_PIN':
                return t('signup.buttons.set_pin')
            default:
                return t('signup.buttons.continue')
        }
    }

    return (
        <BgPrimaryScreen
            screenTitle={t("settings.change_pin.title")}
            onPress={() => router.back()}
            color="white"
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <ScrollView
                    contentContainerStyle={{
                        flexGrow: 1,
                        paddingBottom: 20,
                        minHeight: height * 0.8
                    }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View className="py-6 px-4">
                        <Text className="text-headings font-normal text-xl">
                            {t("common_phrases.enter_registered_phone_number")}
                        </Text>
                    </View>

                    {/* Illustration */}
                    <View className="flex-row items-center justify-center py-2.5">
                        <Image
                            source={require("../../assets/illustrations/forgot-pin.jpg")}
                            style={{ width: 300, height: 250 }}
                        />
                    </View>
                    {renderCurrentStep()}
                    <View className="flex-1 min-h-[40px]" />
                    {changePinStep !== 'SECURITY_QUESTIONS' && (
                        <View className="pb-14 px-4">
                        <TouchableOpacity
                            disabled={isDisabled}
                            activeOpacity={isDisabled ? 0.7 : 1}
                            onPress={handleNext}
                            className={`${isDisabled ? "bg-disabled" : "bg-greenSecondary"} rounded-lg py-3.5 px-4 mt-4`}
                        >
                            <Text className="text-white text-center font-bold">{getButtonText()}</Text>
                        </TouchableOpacity>
                    </View>)}
                </ScrollView>
            </KeyboardAvoidingView>
        </BgPrimaryScreen>
    )
}