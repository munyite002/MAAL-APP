import { generateOTP, registerCustomer, verifyOTPApi } from "@/app/api/auth";
import { updateUserImage } from '@/app/api/profile';
import * as ImagePicker from 'expo-image-picker';
import SixDigitInput from '@/components/common/SixDigitInput';
import { images } from "@/constants";
import { useGlobalContext } from '@/context/GlobalProvider';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from "axios";
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Dimensions,
    Image,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    Modal
} from 'react-native';
import CountryPicker, { Country,CountryCode, } from 'react-native-country-picker-modal';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import Toast from 'react-native-toast-message';
import BgPrimaryScreen from '../../components/BgPrimaryScreen';
import { generateXref } from '../../Utils/generateXref';
import { formatPhone, formatPhoneForAPI, validatePhone } from '../../Utils/phoneNumber';

enum SignupStep {
    PHONE_NUMBER = 1,
    OTP_VERIFICATION = 2,
    SET_PIN = 3,
    PERSONAL_INFO = 4,
    SELFIE = 5,
    NEXT_OF_KIN = 6,
    SECURITY_QUESTIONS = 7,
    ACTIVATION_CODE = 8,
    SUCCESS = 9
}

const idTypes = [
    { label: 'Passport', value: 'passport' },
    { label: 'National ID', value: 'national_id' },
];

const { height } = Dimensions.get('window');

export default function SignUpScreen() {
    const { t } = useTranslation();
    const scrollViewRef = useRef<ScrollView>(null);
    const inputRefs = useRef<(TextInput | null)[]>([]);

    const { saveCountry, deviceId, location, clientId } = useGlobalContext();
    const [currentStep, setCurrentStep] = useState<SignupStep>(SignupStep.PHONE_NUMBER);
    const [submitting, setSubmitting] = useState(false);
    const [loadingText, setLoadingText] = useState('');
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Country Picker
    const [countryCode, setCountryCode] = useState<CountryCode>('SO');
    const [callingCode, setCallingCode] = useState('252');
    const [showCountryPicker, setShowCountryPicker] = useState(false);

    // Phone validations
    const [phoneError, setPhoneError] = useState('');
    const [isPhoneValid, setIsPhoneValid] = useState(false);
    const [phoneTouched, setPhoneTouched] = useState(false);

    // OTP DATA
    const [otpData, setOtpData] = useState({
        phoneNumber: '',
        transactionDetails: {}
    });

    const [formData, setFormData] = useState({
        phonenumber: '',
        otp: '',
        pin: '',
        confirmPin: '',
        firstName: '',
        lastName: '',
        middleName: '',
        birthDate: '',
        gender: '',
        idType: '',
        passportNumber: '',
        email: '',
        securityQuestions: [
            { questionAsked1: 'signup.pet_name', questionAnswered1: '' },
            { questionAsked2: 'signup.favourite_car', questionAnswered2: '' },
            { questionAsked3: 'signup.friend_name', questionAnswered3: '' }
        ],
        activationCode: '',
        nextOfKin: [
            {
                name: '',
                mobile: '',
                gender: '',
                relation: '',
                relation_char: '',
                email: '',
                street: '',
                image: '',
            }
        ]
    });

    const [selfieImage, setSelfieImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

    const onSelectCountry = async (country: Country) => {
        setCountryCode(country.cca2);
        setCallingCode(country.callingCode[0]);
         await saveCountry({                          
            cca2: country.cca2,
            callingCode: country.callingCode[0],
            name: country.name as string,
        });
    };

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [open, setOpen] = useState(false);
    const [openRelationIndex, setOpenRelationIndex] = useState<number | null>(null);

    const relationSpecificOptions = ['father', 'mother', 'brother', 'sister', 'spouse', 'husband', 'wife', 'son', 'daughter', 'other'];

    // Auto-scroll to input when focused
    const handleInputFocus = (index: number) => {
        if (scrollViewRef.current && Platform.OS === 'ios') {
            setTimeout(() => {
                scrollViewRef.current?.scrollTo({
                    y: (index * 70),
                    animated: true
                });
            }, 100);
        }
    };

    const handlePhoneChange = (text: string) => {
        const cleaned = text.replace(/\s/g, '');
        setFormData({ ...formData, phonenumber: cleaned });
        setPhoneTouched(true);

        const { isValid, error } = validatePhone(cleaned);
        setPhoneError(error);
        setIsPhoneValid(isValid);

        if (errors.phonenumber) {
            setErrors({ ...errors, phonenumber: '' });
        }
    };

    const handleSendOTP = async () => {
        try {
            setSubmitting(true);
            setLoadingText(t('signup.buttons.processing'));
            console.log("callingCode: ", callingCode);

            const apiPhone = formatPhoneForAPI(formData.phonenumber, callingCode);

            const data = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "GENERATEOTP",
                    transactionCode: "GENERATEOTP",
                    hostCode: "MOBILE",
                    debitAccount: apiPhone,
                    phoneNumber: apiPhone,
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

            console.log("request OTP Data:", data)
            const response = await generateOTP(data);
            console.log("OTP Response:", response);
            if (response.data?.response?.response_code === "00") {
                setOtpData(prev => ({
                    ...prev,
                    phoneNumber: apiPhone,
                    transactionDetails: data.transactionDetails,
                    deviceId: deviceId
                }));

                Toast.show({
                    type: 'success',
                    text1: t('common_phrases.success'),
                    text2: t('signup.otp_sent')
                });

                setTimeout(() => {
                    setCurrentStep(SignupStep.OTP_VERIFICATION);
                }, 500);
            } else {
                const errorMessage = `${response.data?.response?.error_data}` || 'Failed to send OTP';
                Toast.show({
                    type: 'error',
                    text1: t('common_phrases.error'),
                    text2: errorMessage
                });
            }
        } catch (error) {
            console.error('OTP send error:', error);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Network error. Please try again.'
            });
        } finally {
            setSubmitting(false);
            setLoadingText('');
        }
    };

    const verifyOTP = async (): Promise<boolean> => {
        try {
            setSubmitting(true);
            setLoadingText(t('signup.buttons.processing'));

            if (!otpData.phoneNumber) {
                Toast.show({
                    type: 'error',
                    text1: t('common_phrases.error'),
                    text2: t('signup.errors.phone_required')
                });
                return false;
            }

            const payload = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "VERIFYOTP",
                    transactionCode: "VERIFYOTP",
                    hostCode: "MOBILE",
                    debitAccount: otpData.phoneNumber,
                    phoneNumber: otpData.phoneNumber,
                    otpCode: formData.otp,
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

            const response = await verifyOTPApi(payload);

            if (response?.data?.response?.response_code === "00") {
                Toast.show({
                    type: 'success',
                    text1: t('common_phrases.success'),
                    text2: t('signup.success'),
                });
                return true;
            }

            const errorMessage =
                response?.data?.response?.response ||
                response?.data?.response?.error_data ||
                'Invalid OTP';

            Toast.show({
                type: 'error',
                text1: t('common_phrases.error'),
                text2: errorMessage,
            });

            return false;
        } catch (error) {
            console.error('Verify OTP error:', error);
            Toast.show({
                type: 'error',
                text1: t('common_phrases.error'),
                text2: t('accounts.error_failed_open'),
            });
            return false;
        } finally {
            setSubmitting(false);
            setLoadingText('');
        }
    };

    const handleCompleteRegistration = async (): Promise<boolean> => {
        try {
            setSubmitting(true)
            setLoadingText(t('signup.buttons.processing'))

            const accountNumber = `ACC${Date.now().toString().slice(-8)}`

            

            const registrationData = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    phoneNumber: otpData.phoneNumber,
                    firstName: formData.firstName.trim().toUpperCase(),
                    lastName: formData.lastName.trim().toUpperCase(),
                    middleName: formData.middleName.trim().toUpperCase(),
                    idType: formData.idType,
                    idNumber: formData.passportNumber.trim(),
                    pin: formData.pin,
                    email: formData.email.trim().toLowerCase(),
                    gender: formData.gender.toLowerCase(),
                    date_of_birth: formData.birthDate,
                    image_1920: selfieImage?.base64 || "",
                    securityQuestions:  formData.securityQuestions.map((q, index) => {
                        const askedKey = `questionAsked${index + 1}` as keyof typeof q;
                        const answeredKey = `questionAnswered${index + 1}` as keyof typeof q;
                        return {
                            [`questionAsked${index + 1}`]: t(q[askedKey] as string),
                            [`questionAnswered${index + 1}`]: (q[answeredKey] as string).trim(),
                        };
                    }),
                    nextOfKin: formData.nextOfKin.length === 1 ? formData.nextOfKin[0] : formData.nextOfKin,
                },
                channelDetails: {
                    channel: "MOBILE",
                    deviceId: deviceId,
                    fcmToken: "some_fcm_token" // Replace with actual token if available
                }
            }

            console.log("Registering User With Data: ", registrationData);

            const response = await registerCustomer(registrationData)

            if (response.data?.response_code === "00") {
                Toast.show({
                    type: 'success',
                    text1: t('common_phrases.success'),
                    text2: t('signup.enter_activation_code'),
                })

                return true
            } else {
                let errorMessage = 'Failed Complete Registration';

                if (axios.isAxiosError(response)) {
                    const apiData = response.response?.data?.data;

                    let parsedError: any;

                    try {
                        parsedError = apiData?.error_data
                            ? JSON.parse(apiData.error_data)
                            : null;
                    } catch {
                        parsedError = null;
                    }

                    errorMessage = [
                        apiData?.response,
                        parsedError?.error
                    ]
                        .filter(Boolean)
                        .join('. ');
                }

                Toast.show({
                    type: 'error',
                    text1: 'Error',
                    text2: errorMessage
                });

                return false;
            }

        } catch (error) {
            let errorMessage = 'Failed Complete Registration';

            if (axios.isAxiosError(error)) {
                const apiData = error.response?.data?.data;

                let parsedError: any;

                try {
                    parsedError = apiData?.error_data
                        ? JSON.parse(apiData.error_data)
                        : null;
                } catch {
                    parsedError = null;
                }

                errorMessage = [
                    apiData?.response,
                    parsedError?.error
                ]
                    .filter(Boolean)
                    .join('. ');
            }

            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: errorMessage
            });

            return false;
        } finally {
            setSubmitting(false)
            setLoadingText('')
        }
    }

    const handleNextStep = async () => {
        setSubmitting(true);
        try {
            switch (currentStep) {
                case SignupStep.PHONE_NUMBER:
                    if (!isPhoneValid) {
                        setPhoneError(phoneError || t('signup.errors.phone_required'));
                        return;
                    }
                    await handleSendOTP();
                    break;

                case SignupStep.OTP_VERIFICATION:
                    if (formData.otp.length !== 6) {
                        setErrors({ otp: t('signup.errors.otp_required') });
                        return;
                    }
                    const success = await verifyOTP();
                    if (success) {
                        setCurrentStep(SignupStep.SET_PIN);
                    }
                    break;

                case SignupStep.SET_PIN:
                    if (formData.pin.length !== 6) {
                        setErrors({ pin: t('signup.errors.pin_required') });
                        return;
                    }
                    if (formData.pin !== formData.confirmPin) {
                        setErrors({ confirmPin: t('signup.errors.pins_match') });
                        return;
                    }
                    setCurrentStep(SignupStep.PERSONAL_INFO);
                    break;

                case SignupStep.PERSONAL_INFO:
                    if (!formData.firstName.trim()) {
                        setErrors({ firstName: t('signup.errors.name_required') });
                        return;
                    }
                    if (!formData.lastName.trim()) {
                        setErrors({ lastName: t('signup.errors.name_required') });
                        return;
                    }
                    if (!formData.passportNumber.trim()) {
                        setErrors({ passportNumber: t('signup.errors.id_required') });
                        return;
                    }
                    if (!formData.email.trim()) {
                        setErrors({ email: t('signup.errors.email_required') });
                        return;
                    }
                    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                    if (!emailRegex.test(formData.email)) {
                        setErrors({ email: t('signup.errors.valid_email') });
                        return;
                    }
                    setCurrentStep(SignupStep.SELFIE);
                    break;

                case SignupStep.SELFIE:
                    if (!selfieImage) {
                        Toast.show({ type: 'error', text1: t('common_phrases.error'), text2: 'Please capture a selfie' });
                        return;
                    }

                    setCurrentStep(SignupStep.NEXT_OF_KIN);
                    break;

                case SignupStep.NEXT_OF_KIN:
                    const invalidNok = formData.nextOfKin.some(n => !n.name.trim() || !n.mobile.trim() || !n.relation.trim());
                    if (invalidNok) {
                        Toast.show({ type: 'error', text1: t('common_phrases.error'), text2: 'Please fill name, mobile, and relation for Next of Kin' });
                        return;
                    }
                    setCurrentStep(SignupStep.SECURITY_QUESTIONS);
                    break;

                case SignupStep.SECURITY_QUESTIONS:
                    const questions = formData.securityQuestions;
                    let hasError = false;
                    const newErrors: Record<string, string> = {};

                    questions.forEach((q, index) => {
                        const answerKey = Object.keys(q).find(k => k.startsWith('questionAnswered'));
                        if (!answerKey || !(q as any)[answerKey]?.trim()) {
                            newErrors[`securityQuestion${index + 1}`] = t('common_phrases.required_fields');
                            hasError = true;
                        }
                    });

                    if (hasError) {
                        setErrors(newErrors);
                        return;
                    }

                    const res = await handleCompleteRegistration();
                    if (res) {
                        setFormData(prev => ({
                            ...prev,
                            otp: '',
                        }));

                        setErrors(prev => ({
                            ...prev,
                            otp: '',
                        }));

                        setCurrentStep(SignupStep.ACTIVATION_CODE)
                    }
                    break;

                case SignupStep.ACTIVATION_CODE:
                    try {
                        const success = await verifyOTP()
                        if (success) {
                            setCurrentStep(SignupStep.SUCCESS)
                        }
                    } catch {
                        setErrors({ activationCode: t('common_phrases.error') })
                    }
                    break;
                case SignupStep.SUCCESS:
                    router.push('/(auth)/signin');
                    break;
            }
            setErrors({});
        } catch (error) {
            console.error('Signup error:', error);
            Toast.show({
                type: 'error',
                text1: t('common_phrases.error'),
                text2: t('accounts.error_failed_open')
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleBack = () => {
        if (currentStep > SignupStep.PHONE_NUMBER) {
            setCurrentStep(currentStep - 1);
        } else {
            router.back();
        }
    };

    const isStepValid = () => {
        switch (currentStep) {
            case SignupStep.PHONE_NUMBER:
                return isPhoneValid;
            case SignupStep.OTP_VERIFICATION:
                return formData.otp.length === 6;
            case SignupStep.SET_PIN:
                return formData.pin.length === 6 && formData.pin === formData.confirmPin;
            case SignupStep.PERSONAL_INFO:
                return formData.firstName.trim() &&
                    formData.lastName.trim() &&
                    formData.passportNumber.trim() &&
                    formData.email.trim();
            case SignupStep.SELFIE:
                return !!selfieImage;
            case SignupStep.NEXT_OF_KIN:
                return !formData.nextOfKin.some(n => !n.name.trim() || !n.mobile.trim() || !n.relation.trim());
            case SignupStep.SECURITY_QUESTIONS:
                return formData.securityQuestions.every((q, index) =>
                    //@ts-ignore
                    q[`questionAnswered${index + 1}`]?.trim()
                );
            case SignupStep.ACTIVATION_CODE:
                return formData.activationCode.length === 6;
            case SignupStep.SUCCESS:
                return true;
            default:
                return false;
        }
    };

    const renderStepIndicator = () => (
        <Animated.View
            entering={FadeInDown.duration(500)}
            className="flex-row justify-center items-center py-4"
        >
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((step) => (
                <React.Fragment key={step}>
                    <View className={`w-6 h-6 rounded-full ${step <= currentStep ? 'bg-greenPrimary' : 'bg-gray-300'} items-center justify-center`}>
                        <Text className={`font-bold ${step <= currentStep ? 'text-white' : 'text-gray-500'}`}>
                            {step}
                        </Text>
                    </View>
                    {step < 9 && (
                        <View className={`h-1 w-6 ${step < currentStep ? 'bg-greenPrimary' : 'bg-gray-300'}`} />
                    )}
                </React.Fragment>
            ))}
        </Animated.View>
    );

    const renderPhoneNumberStep = () => (
        <Animated.View
            entering={FadeIn.duration(600)}
            className="flex-1"
        >
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('signup.create_account')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('signup.enter_phone')}
                </Text>
                <Text className="text-textSecondary text-sm mt-1">
                    Format: 07XXXXXXXX or 01XXXXXXXX
                </Text>
            </View>

            <View className="flex-row items-center justify-center py-2.5">
                <Image
                    source={require("../../assets/illustrations/auth.jpg")}
                    style={{ width: 300, height: 200 }}
                />
            </View>

            <View className="px-4">
                <View className="flex-row items-center gap-2 mb-2">
                    {/* Country Code Picker */}
                    <TouchableOpacity
                        onPress={() => setShowCountryPicker(!showCountryPicker)}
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
                            visible={showCountryPicker}
                            onClose={() => setShowCountryPicker(false)}
                            // countryCodes={['SO', 'KE']}  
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

                <View className="flex-row justify-between items-center py-6">
                    <View className="flex-row gap-2">
                        <Text className="text-lg">{t('signup.have_account')}</Text>
                        <TouchableOpacity onPress={() => router.push('/(auth)/signin')}>
                            <Text className="text-greenPrimary capitalize font-bold text-lg">
                                {t('signup.login')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Animated.View>
    );

    const renderOTPStep = () => (
        <Animated.View
            entering={FadeIn.duration(600)}
            className="flex-1"
        >
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('signup.verify_phone')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('signup.otp_sent')} {formatPhone(formData.phonenumber)}
                </Text>
                <Text className="text-textSecondary text-sm mt-1">
                    {t('signup.enter_activation_code')}
                </Text>
            </View>

            <View className="px-4 py-8">
                <SixDigitInput
                    value={formData.otp}
                    onChange={(text) => {
                        setFormData({ ...formData, otp: text });
                        if (errors.otp) setErrors({ ...errors, otp: '' });
                    }}
                />

                {errors.otp ? (
                    <Animated.Text
                        entering={FadeIn.duration(300)}
                        className="text-red-500 text-sm mt-1 text-center"
                    >
                        {errors.otp}
                    </Animated.Text>
                ) : null}

                <View className="mt-8">
                    <TouchableOpacity
                        disabled={submitting || formData.otp.length !== 6}
                        onPress={handleNextStep}
                        activeOpacity={0.7}
                        className={`${submitting || formData.otp.length !== 6 ? "bg-gray-400" : "bg-greenPrimary"} rounded-lg py-3.5 px-4 flex-row justify-center items-center`}
                    >
                        {submitting ? (
                            <View className="flex-row items-center">
                                <View className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                <Text className="text-white text-center font-bold text-lg">
                                    {loadingText || t('signup.buttons.verify_otp')}
                                </Text>
                            </View>
                        ) : (
                            <Text className="text-white text-center font-bold text-lg">
                                {t('signup.buttons.verify_otp')}
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>

                <View className="items-center mt-8">
                    <Text className="text-textSecondary">{t('signup.no_otp')}</Text>
                    <TouchableOpacity
                        className="mt-2"
                        onPress={handleSendOTP}
                        disabled={submitting}
                    >
                        <Text className="text-greenPrimary font-bold">
                            {t('signup.resend_otp')}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Animated.View>
    );

    const renderSetPinStep = () => (
        <Animated.View
            entering={FadeIn.duration(600)}
            className="flex-1"
        >
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('signup.set_pin')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('signup.secure_pin')}
                </Text>
            </View>

            <View className="px-4 py-8">
                <View className="mb-8">
                    <Text className="text-lg font-medium mb-2">{t('signup.enter_pin')}</Text>
                    <SixDigitInput
                        value={formData.pin}
                        onChange={(text) => {
                            setFormData({ ...formData, pin: text });
                            if (errors.pin) setErrors({ ...errors, pin: '' });
                        }}
                    />
                    {errors.pin ? (
                        <Animated.Text
                            entering={FadeIn.duration(300)}
                            className="text-red-500 text-sm mt-1"
                        >
                            {errors.pin}
                        </Animated.Text>
                    ) : null}
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.confirm_pin')}</Text>
                    <SixDigitInput
                        value={formData.confirmPin}
                        onChange={(text) => {
                            setFormData({ ...formData, confirmPin: text });
                            if (errors.confirmPin) setErrors({ ...errors, confirmPin: '' });
                        }}
                        autoFocus={false}
                    />
                    {errors.confirmPin ? (
                        <Animated.Text
                            entering={FadeIn.duration(300)}
                            className="text-red-500 text-sm mt-1"
                        >
                            {errors.confirmPin}
                        </Animated.Text>
                    ) : null}
                </View>
            </View>
        </Animated.View>
    );

    const renderPersonalInfoStep = () => (
        <Animated.View
            entering={FadeIn.duration(600)}
        >
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('signup.personal_info')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('signup.tell_about')}
                </Text>
            </View>

            <View className="space-y-4 px-4 pb-8">
                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.first_name')} *</Text>
                    <TextInput
                        ref={(ref) => {
                            inputRefs.current[0] = ref;
                        }}
                        placeholder={t('signup.name_placeholder')}
                        placeholderTextColor="#9ca3af"
                        value={formData.firstName}
                        onChangeText={(text) => {
                            setFormData({ ...formData, firstName: text });
                            if (errors.firstName) setErrors({ ...errors, firstName: '' });
                        }}
                        onFocus={() => handleInputFocus(0)}
                        className={`border ${errors.firstName ? 'border-red-500' : 'border-gray-300'} rounded-lg px-3 py-4 text-lg`}
                        returnKeyType="next"
                        onSubmitEditing={() => inputRefs.current[1]?.focus()}
                    />
                    {errors.firstName ? (
                        <Animated.Text
                            entering={FadeIn.duration(300)}
                            className="text-red-500 text-sm mt-1"
                        >
                            {errors.firstName}
                        </Animated.Text>
                    ) : null}
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.middle_name')}</Text>
                    <TextInput
                        ref={(ref) => {
                            inputRefs.current[1] = ref;
                        }}

                        placeholder={t('signup.name_placeholder')}
                        placeholderTextColor="#9ca3af"
                        value={formData.middleName}
                        onChangeText={(text) => {
                            setFormData({ ...formData, middleName: text });
                        }}
                        onFocus={() => handleInputFocus(1)}
                        className="border border-gray-300 rounded-lg px-3 py-4 text-lg"
                        returnKeyType="next"
                        onSubmitEditing={() => inputRefs.current[2]?.focus()}
                    />
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.last_name')} *</Text>
                    <TextInput
                        ref={(ref) => {
                            inputRefs.current[2] = ref;
                        }}
                        placeholder={t('signup.name_placeholder')}
                        placeholderTextColor="#9ca3af"
                        value={formData.lastName}
                        onChangeText={(text) => {
                            setFormData({ ...formData, lastName: text });
                            if (errors.lastName) setErrors({ ...errors, lastName: '' });
                        }}
                        onFocus={() => handleInputFocus(2)}
                        className={`border ${errors.lastName ? 'border-red-500' : 'border-gray-300'} rounded-lg px-3 py-4 text-lg`}
                        returnKeyType="next"
                        onSubmitEditing={() => inputRefs.current[3]?.focus()}
                    />
                    {errors.lastName ? (
                        <Animated.Text
                            entering={FadeIn.duration(300)}
                            className="text-red-500 text-sm mt-1"
                        >
                            {errors.lastName}
                        </Animated.Text>
                    ) : null}
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.dob')}</Text>
                    <TouchableOpacity
                        className="border border-gray-300 rounded-lg px-3 py-3.5 text-lg my-3"
                        onPress={() => setShowDatePicker(true)}
                    >
                        <Text className="text-lg font-medium mb-2">{formData.birthDate || t('signup.dob_placeholder')}</Text>
                    </TouchableOpacity>
                    {showDatePicker && (
                        <DateTimePicker
                            value={formData.birthDate ? new Date(formData.birthDate) : new Date()}
                            mode="date"
                            display="default"
                            maximumDate={new Date()}
                            onChange={(event, selectedDate) => {
                                setShowDatePicker(false);

                                // User dismissed picker
                                if (event.type === 'dismissed') {
                                    if (!formData.birthDate) {
                                        setErrors(prev => ({
                                            ...prev,
                                            birthDate: t('signup.errors.dob_required'),
                                        }));
                                    }
                                    return;
                                }

                                // User selected a date
                                if (selectedDate) {
                                    const formatted = `${selectedDate.getFullYear()}-` +
                                        `${String(selectedDate.getMonth() + 1).padStart(2, '0')}-` +
                                        `${String(selectedDate.getDate()).padStart(2, '0')}`;

                                    setFormData(prev => ({
                                        ...prev,
                                        birthDate: formatted,
                                    }));

                                    if (errors.birthDate) {
                                        setErrors(prev => ({
                                            ...prev,
                                            birthDate: '',
                                        }));
                                    }
                                }
                            }}
                        />
                    )}
                    <View className="flex-row justify-between items-center mt-1">
                        <Text className="text-gray-500 text-sm">
                            Format: {t('signup.dob_placeholder')}
                        </Text>
                        {formData.birthDate && formData.birthDate.length === 10 && (
                            <Text className="text-green-500 text-sm">
                                ✓ Valid format
                            </Text>
                        )}
                    </View>
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.id_type')} *</Text>
                    <Pressable
                        onPress={() => setOpen(!open)}
                        className="border border-gray-300 rounded-lg px-3 py-4 text-lg"
                    >
                        <Text className="text-lg font-medium">
                            {formData.idType ?
                                idTypes.find(item => item.value === formData.idType)?.label
                                : t('signup.id_placeholder')
                            }
                        </Text>
                    </Pressable>
                    {open && (
                        <View className="border border-gray-300 rounded-b-lg bg-white overflow-hidden">
                            <ScrollView
                                nestedScrollEnabled
                                style={{ maxHeight: 200 }}
                            >
                                {idTypes.map(item => (
                                    <Pressable
                                        key={String(item.value)}
                                        onPress={() => {
                                            setFormData(prev => ({
                                                ...prev,
                                                idType: item.value,
                                            }))
                                            setOpen(false)
                                            inputRefs.current[5]?.focus();
                                        }}
                                        className="px-3 py-3 border-b border-gray-200"
                                    >
                                        <Text className="font-latoRegular text-m text-gray-800">
                                            {item.label}
                                        </Text>
                                    </Pressable>
                                ))}
                            </ScrollView>
                        </View>
                    )}
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">
                        {formData.idType === 'passport'
                            ? t('signup.passport_number') + ' *'
                            : t('signup.id_number') + ' *'}
                    </Text>
                    <TextInput
                        ref={(ref) => {
                            inputRefs.current[5] = ref;
                        }}

                        placeholder={formData.idType === 'passport'
                            ? t('signup.passport_number') + ' *'
                            : t('signup.id_number') + ' *'}
                        placeholderTextColor="#9ca3af"
                        value={formData.passportNumber}
                        onChangeText={(text) => {
                            setFormData({ ...formData, passportNumber: text });
                            if (errors.passportNumber) setErrors({ ...errors, passportNumber: '' });
                        }}
                        onFocus={() => handleInputFocus(5)}
                        className={`border ${errors.passportNumber ? 'border-red-500' : 'border-gray-300'} rounded-lg px-3 py-4 text-lg`}
                        returnKeyType="next"
                        onSubmitEditing={() => inputRefs.current[6]?.focus()}
                    />
                    {errors.passportNumber ? (
                        <Animated.Text
                            entering={FadeIn.duration(300)}
                            className="text-red-500 text-sm mt-1"
                        >
                            {errors.passportNumber}
                        </Animated.Text>
                    ) : null}
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.email')} *</Text>
                    <TextInput
                        ref={(ref) => {
                            inputRefs.current[6] = ref;
                        }}
                        placeholder={t('signup.email_placeholder')}
                        placeholderTextColor="#9ca3af"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        value={formData.email}
                        onChangeText={(text) => {
                            setFormData({ ...formData, email: text });
                            if (errors.email) setErrors({ ...errors, email: '' });
                        }}
                        onFocus={() => handleInputFocus(6)}
                        className={`border ${errors.email ? 'border-red-500' : 'border-gray-300'} rounded-lg px-3 py-4 text-lg`}
                        returnKeyType="done"
                        onSubmitEditing={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
                    />
                    {errors.email ? (
                        <Animated.Text
                            entering={FadeIn.duration(300)}
                            className="text-red-500 text-sm mt-1"
                        >
                            {errors.email}
                        </Animated.Text>
                    ) : null}
                </View>
            </View>
        </Animated.View>
    );

    const renderSecurityQuestionsStep = () => (
        <Animated.View
            entering={FadeIn.duration(600)}
        >
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('signup.security_questions')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('signup.security_questions_desc')}
                </Text>
            </View>

            <View className="space-y-6 px-4 pb-8">
                {formData.securityQuestions.map((question, index) => {

                    const askedKey = `questionAsked${index + 1}` as keyof typeof question;
                    const answeredKey = `questionAnswered${index + 1}` as keyof typeof question;
                    const errorKey = `securityQuestion${index + 1}`;
                    return (
                        <View key={index}>
                            <Text className="text-lg font-medium mb-2">

                                {t(question[askedKey] as string)}
                            </Text>
                            <TextInput
                                ref={(ref) => {
                                    inputRefs.current[index] = ref;
                                }}
                                placeholder={t('security_questions.answer_placeholder')}
                                placeholderTextColor="#9ca3af"
                                value={question[answeredKey] as string}
                                onChangeText={(text) => {
                                    const updatedQuestions = [...formData.securityQuestions];
                                    updatedQuestions[index] = {
                                        ...updatedQuestions[index],
                                        [answeredKey]: text,
                                    };

                                    setFormData({
                                        ...formData,
                                        securityQuestions: updatedQuestions,
                                    });

                                    if (errors[errorKey]) {
                                        const newErrors = { ...errors };
                                        delete newErrors[errorKey];
                                        setErrors(newErrors);
                                    }
                                }}
                                onFocus={() => handleInputFocus(index)}
                                className={`border ${errors[`securityQuestion${index + 1}`] ? 'border-red-500' : 'border-gray-300'} rounded-lg px-3 py-4 text-lg`}
                                returnKeyType={index < 2 ? "next" : "done"}
                                onSubmitEditing={() => {
                                    if (index < 2) {
                                        inputRefs.current[index + 1]?.focus();
                                    } else {
                                        scrollViewRef.current?.scrollToEnd({ animated: true });
                                    }
                                }}
                            />
                            {errors[`securityQuestion${index + 1}`] ? (
                                <Animated.Text
                                    entering={FadeIn.duration(300)}
                                    className="text-red-500 text-sm mt-1"
                                >
                                    {errors[`securityQuestion${index + 1}`]}
                                </Animated.Text>
                            ) : null}
                        </View>
                    )
                })}
            </View>
        </Animated.View>
    );

    const takeSelfie = async () => {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            Toast.show({ type: 'error', text1: 'Permission Denied', text2: 'Camera permission is required' });
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.2,
            base64: true,
        });

        if (!result.canceled) {
            setSelfieImage(result.assets[0]);
        }
    };

    const takeNokImage = async (index: number) => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Toast.show({ type: 'error', text1: 'Permission Denied', text2: 'Gallery permission is required' });
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.2,
            base64: true,
        });

        if (!result.canceled) {
            const updated = [...formData.nextOfKin];
            updated[index].image = result.assets[0].base64 || '';
            setFormData({ ...formData, nextOfKin: updated });
        }
    };

    const renderSelfieStep = () => (
        <Animated.View entering={FadeIn.duration(600)}>
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    Take a Selfie
                </Text>
                <Text className="text-headings font-normal text-xl mt-2">
                    Please upload a clear picture of yourself
                </Text>
            </View>
            <View className="px-4 py-8 items-center justify-center">
                {selfieImage ? (
                    <View className="items-center">
                        <Image source={{ uri: selfieImage.uri }} style={{ width: 200, height: 200, borderRadius: 100 }} />
                        <TouchableOpacity className="mt-6" onPress={takeSelfie}>
                            <Text className="text-greenPrimary font-bold text-lg">Retake Selfie</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <TouchableOpacity onPress={takeSelfie} className="items-center justify-center bg-gray-100 rounded-full w-48 h-48 border-2 border-dashed border-gray-300">
                        <Text className="text-gray-500 font-medium text-lg">Tap to Capture</Text>
                    </TouchableOpacity>
                )}
            </View>
        </Animated.View>
    );

    const renderNextOfKinStep = () => (
        <Animated.View entering={FadeIn.duration(600)}>
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    Next of Kin
                </Text>
                <Text className="text-headings font-normal text-xl mt-2">
                    Add up to 3 next of kin details
                </Text>
            </View>
            <View className="px-4 pb-8 space-y-6">
                {formData.nextOfKin.map((nok, index) => (
                    <View key={index} className="border border-gray-200 rounded-xl p-4 bg-gray-50 mb-4">
                        <View className="flex-row justify-between items-center mb-4">
                            <Text className="font-bold text-lg text-gray-800">Person {index + 1}</Text>
                            {index > 0 && (
                                <TouchableOpacity onPress={() => {
                                    const updated = [...formData.nextOfKin];
                                    updated.splice(index, 1);
                                    setFormData({ ...formData, nextOfKin: updated });
                                }}>
                                    <Text className="text-red-500 font-bold">Remove</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                        
                        <View className="items-center mb-4">
                            {nok.image ? (
                                <View className="items-center">
                                    <Image source={{ uri: `data:image/jpeg;base64,${nok.image}` }} style={{ width: 100, height: 100, borderRadius: 50 }} />
                                    <TouchableOpacity className="mt-2" onPress={() => takeNokImage(index)}>
                                        <Text className="text-greenPrimary font-bold text-sm">Change Image</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <TouchableOpacity onPress={() => takeNokImage(index)} className="items-center justify-center bg-white rounded-full w-24 h-24 border-2 border-dashed border-gray-300">
                                    <Text className="text-gray-500 font-medium text-xs text-center">Add Image</Text>
                                </TouchableOpacity>
                            )}
                        </View>

                        <Text className="text-sm font-medium mb-1 mt-2">Name *</Text>
                        <TextInput
                            value={nok.name}
                            onChangeText={(text) => {
                                const updated = [...formData.nextOfKin];
                                updated[index].name = text;
                                setFormData({ ...formData, nextOfKin: updated });
                            }}
                            placeholder="Full Name"
                            className="border border-gray-300 rounded-lg px-3 py-3 bg-white"
                        />

                        <Text className="text-sm font-medium mb-1 mt-4">Mobile *</Text>
                        <TextInput
                            value={nok.mobile}
                            onChangeText={(text) => {
                                const updated = [...formData.nextOfKin];
                                updated[index].mobile = text;
                                setFormData({ ...formData, nextOfKin: updated });
                            }}
                            placeholder="Phone Number"
                            keyboardType="phone-pad"
                            className="border border-gray-300 rounded-lg px-3 py-3 bg-white"
                        />

                        <Text className="text-sm font-medium mb-1 mt-4">Relation *</Text>
                        <TextInput
                            value={nok.relation}
                            onChangeText={(text) => {
                                const updated = [...formData.nextOfKin];
                                updated[index].relation = text;
                                setFormData({ ...formData, nextOfKin: updated });
                            }}
                            placeholder="e.g. parent, sibling, spouse"
                            className="border border-gray-300 rounded-lg px-3 py-3 bg-white"
                        />

                        <Text className="text-sm font-medium mb-1 mt-4">Relation Specifics (Optional)</Text>
                        <View>
                            <Pressable
                                onPress={() => setOpenRelationIndex(index)}
                                className="border border-gray-300 rounded-lg px-3 py-3 bg-white flex-row justify-between items-center"
                            >
                                <Text className={nok.relation_char ? "text-black" : "text-gray-400"}>
                                    {nok.relation_char || "Select relation"}
                                </Text>
                                <Text className="text-gray-400 text-xs">▼</Text>
                            </Pressable>
                            
                            <Modal
                                visible={openRelationIndex === index}
                                transparent={true}
                                animationType="fade"
                                onRequestClose={() => setOpenRelationIndex(null)}
                            >
                                <TouchableOpacity 
                                    className="flex-1 justify-center bg-black/50 px-4"
                                    activeOpacity={1} 
                                    onPressOut={() => setOpenRelationIndex(null)}
                                >
                                    <View className="bg-white rounded-xl overflow-hidden" style={{ maxHeight: '60%' }}>
                                        <View className="px-4 py-3 border-b border-gray-200 bg-gray-50 flex-row justify-between items-center">
                                            <Text className="font-bold text-lg">Select Relation</Text>
                                        </View>
                                        <ScrollView className="px-2" showsVerticalScrollIndicator={true}>
                                            {relationSpecificOptions.map((option, i) => (
                                                <TouchableOpacity
                                                    key={option}
                                                    onPress={() => {
                                                        const updated = [...formData.nextOfKin];
                                                        updated[index].relation_char = option;
                                                        setFormData({ ...formData, nextOfKin: updated });
                                                        setOpenRelationIndex(null);
                                                    }}
                                                    className={`px-4 py-4 ${i !== relationSpecificOptions.length - 1 ? 'border-b border-gray-100' : ''}`}
                                                >
                                                    <Text className="text-gray-800 capitalize text-lg">
                                                        {option}
                                                    </Text>
                                                </TouchableOpacity>
                                            ))}
                                        </ScrollView>
                                    </View>
                                </TouchableOpacity>
                            </Modal>
                        </View>
                    </View>
                ))}

                {formData.nextOfKin.length < 3 && (
                    <TouchableOpacity
                        className="py-3 px-4 rounded-lg items-center border border-greenPrimary mt-2"
                        onPress={() => {
                            setFormData({
                                ...formData,
                                nextOfKin: [...formData.nextOfKin, {
                                    name: '', mobile: '', gender: '', relation: '', relation_char: '', email: '', street: '', image: ''
                                }]
                            });
                        }}
                    >
                        <Text className="text-greenPrimary font-bold text-lg">+ Add Another</Text>
                    </TouchableOpacity>
                )}
            </View>
        </Animated.View>
    );

    const renderActivationCodeStep = () => (
        <Animated.View
            entering={FadeIn.duration(600)}
            className="flex-1"
        >
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('signup.verify_phone')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('signup.otp_sent')} {formatPhone(formData.phonenumber)}
                </Text>
                <Text className="text-textSecondary text-sm mt-1">
                    Enter the 6-digit code sent to your phone
                </Text>
            </View>

            <View className="px-4 py-8">
                <SixDigitInput
                    value={formData.otp}
                    onChange={(text) => {
                        setFormData({ ...formData, otp: text });
                        if (errors.otp) setErrors({ ...errors, otp: '' });
                    }}
                />

                {errors.otp ? (
                    <Animated.Text
                        entering={FadeIn.duration(300)}
                        className="text-red-500 text-sm mt-1 text-center"
                    >
                        {errors.otp}
                    </Animated.Text>
                ) : null}

                <View className="mt-8">
                    <TouchableOpacity
                        disabled={submitting || formData.otp.length !== 6}
                        onPress={handleNextStep}
                        activeOpacity={0.7}
                        className={`${submitting || formData.otp.length !== 6 ? "bg-gray-400" : "bg-greenPrimary"} rounded-lg py-3.5 px-4 flex-row justify-center items-center`}
                    >
                        {submitting ? (
                            <View className="flex-row items-center">
                                <View className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                <Text className="text-white text-center font-bold text-lg">
                                    {loadingText || t('signup.buttons.verify_otp')}
                                </Text>
                            </View>
                        ) : (
                            <Text className="text-white text-center font-bold text-lg">
                                {t('signup.buttons.verify_otp')}
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>

                <View className="items-center mt-8">
                    <Text className="text-textSecondary">{t('signup.no_otp')}</Text>
                    <TouchableOpacity
                        className="mt-2"
                        onPress={handleSendOTP}
                        disabled={submitting}
                    >
                        <Text className="text-greenPrimary font-bold">
                            {t('signup.resend_otp')}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Animated.View>
    );

    const renderSuccessStep = () => (
        <Animated.View
            entering={FadeIn.duration(800)}
            className="flex-1 items-center justify-center px-4"
        >
            <View className="items-center">
                <Image
                    source={images.Check}
                    style={{ width: 150, height: 150 }}
                />
                <Text className="text-primary font-bold text-4xl mt-8">
                    {t('signup.success')}
                </Text>
                <Text className="text-headings font-normal text-xl text-center mt-4">
                    {t('signup.account_created')}
                </Text>
                <Text className="text-textSecondary text-center mt-2">
                    {t('signup.start_using')}
                </Text>
            </View>
        </Animated.View>
    );

    const renderCurrentStep = () => {
        switch (currentStep) {
            case SignupStep.PHONE_NUMBER:
                return renderPhoneNumberStep();
            case SignupStep.OTP_VERIFICATION:
                return renderOTPStep();
            case SignupStep.SET_PIN:
                return renderSetPinStep();
            case SignupStep.PERSONAL_INFO:
                return renderPersonalInfoStep();
            case SignupStep.SELFIE:
                return renderSelfieStep();
            case SignupStep.NEXT_OF_KIN:
                return renderNextOfKinStep();
            case SignupStep.SECURITY_QUESTIONS:
                return renderSecurityQuestionsStep();
            case SignupStep.ACTIVATION_CODE:
                return renderActivationCodeStep();
            case SignupStep.SUCCESS:
                return renderSuccessStep();
        }
    };

    const getButtonText = () => {
        switch (currentStep) {
            case SignupStep.PHONE_NUMBER:
                return t('signup.buttons.send_otp');
            case SignupStep.OTP_VERIFICATION:
                return t('signup.buttons.verify_otp');
            case SignupStep.SET_PIN:
                return t('signup.buttons.set_pin');
            case SignupStep.PERSONAL_INFO:
            case SignupStep.SELFIE:
            case SignupStep.NEXT_OF_KIN:
            case SignupStep.SECURITY_QUESTIONS:
                return t('signup.buttons.continue');
            case SignupStep.ACTIVATION_CODE:
                return t('signup.buttons.continue');
            case SignupStep.SUCCESS:
                return t('signup.buttons.get_started');
            default:
                return t('signup.buttons.continue');
        }
    };

    return (
        <BgPrimaryScreen
            screenTitle={`${t('signup.title')}`}
            onPress={handleBack}
            color="white"
        >
            <KeyboardAwareScrollView
                contentContainerStyle={{
                        flexGrow: 1,
                        paddingBottom: 40,
                        minHeight: height * 0.8
                    }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                enableOnAndroid={true}
                enableAutomaticScroll={true}
                extraScrollHeight={20}
            >
                {/* <ScrollView
                    ref={scrollViewRef}
                    contentContainerStyle={{
                        flexGrow: 1,
                        paddingBottom: 40,
                        minHeight: height * 0.8
                    }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                > */}
                    {currentStep !== SignupStep.SUCCESS && renderStepIndicator()}

                    {renderCurrentStep()}

                    {currentStep !== SignupStep.SUCCESS && currentStep !== SignupStep.OTP_VERIFICATION && currentStep !== SignupStep.ACTIVATION_CODE && (
                        <View className="px-4 pb-8 pt-4">
                            <TouchableOpacity
                                disabled={submitting || !isStepValid()}
                                onPress={handleNextStep}
                                activeOpacity={0.7}
                                className={`${submitting || !isStepValid() ? "bg-gray-400" : "bg-greenPrimary"} rounded-lg py-3.5 px-4 mt-4 flex-row justify-center items-center`}
                            >
                                {submitting ? (
                                    <View className="flex-row items-center">
                                        <View className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                        <Text className="text-white text-center font-bold text-lg">
                                            {loadingText || t('signup.buttons.processing')}
                                        </Text>
                                    </View>
                                ) : (
                                    <Text className="text-white text-center font-bold text-lg">
                                        {getButtonText()}
                                    </Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    )}

                    {currentStep === SignupStep.SUCCESS && (
                        <View className="px-4 pb-8">
                            <TouchableOpacity
                                onPress={handleNextStep}
                                disabled={submitting}
                                className="bg-greenPrimary rounded-lg py-3.5 px-4 mt-4"
                            >
                                <Text className="text-white text-center font-bold text-lg">
                                    {getButtonText()}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                {/* </ScrollView> */}
            </KeyboardAwareScrollView>
        </BgPrimaryScreen>
    );
}