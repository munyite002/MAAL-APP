//@ts-nocheck
import SixDigitInput from "@/components/common/SixDigitInput";
import { images } from "@/constants";
import { BiometricService } from "@/services/biometricsServices";
import CBSService, { CBSCustomer } from "@/services/cbsService";
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert,
    Dimensions,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import BgPrimaryScreen from '../../components/BgPrimaryScreen';

enum LinkAccountStep {
    PHONE_NUMBER = 1,
    OTP_VERIFICATION = 2,
    ACCOUNT_ID_INPUT = 3,
    PERSONAL_INFO = 4,
    SET_PIN = 5,
    BIOMETRICS = 6,
    SUCCESS = 7
}

const { height } = Dimensions.get('window');

export default function LinkAccountScreen() {
    const { t } = useTranslation();
    const [currentStep, setCurrentStep] = useState<LinkAccountStep>(LinkAccountStep.PHONE_NUMBER);
    const [submitting, setSubmitting] = useState(false);
    const [isFetchingCustomer, setIsFetchingCustomer] = useState(false);
    const [uploadedFile, setUploadedFile] = useState<any>(null);
    const [otpSent, setOtpSent] = useState(false);
    const [resendTimer, setResendTimer] = useState(60);

    // Biometrics state
    const [biometricsAvailable, setBiometricsAvailable] = useState(false);
    const [biometricsType, setBiometricsType] = useState<string>('Biometrics');
    const [isSettingUpBiometrics, setIsSettingUpBiometrics] = useState(false);

    const [formData, setFormData] = useState({
        phonenumber: '',
        otp: '',
        accountOrIdNumber: '',
        name: '',
        birthDate: '',
        gender: '',
        pin: '',
        confirmPin: '',
        useBiometrics: false,
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [customerDetails, setCustomerDetails] = useState<CBSCustomer | null>(null);

    // Resend OTP timer
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (otpSent && resendTimer > 0) {
            interval = setInterval(() => {
                setResendTimer((prev) => prev - 1);
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [otpSent, resendTimer]);

    // Check biometrics availability
    useEffect(() => {
        if (currentStep === LinkAccountStep.BIOMETRICS) {
            checkBiometricsAvailability();
        }
    }, [currentStep]);

    const checkBiometricsAvailability = async () => {
        const { hasHardware, isEnrolled } = await BiometricService.hasHardwareSupport();
        const type = await BiometricService.getBiometricsType();
        setBiometricsType(type);
        setBiometricsAvailable(hasHardware && isEnrolled);
    };

    // Send OTP
    const handleSendOTP = async () => {
        if (formData.phonenumber.trim().length !== 9) {
            setErrors({ phonenumber: t('cbs.errors.phone_required') });
            return;
        }

        setSubmitting(true);
        try {
            const response = await CBSService.sendOTP(formData.phonenumber);
            Alert.alert(t('cbs.alerts.otp_sent'), response.message);
            setOtpSent(true);
            setResendTimer(60);
            setCurrentStep(LinkAccountStep.OTP_VERIFICATION);
        } catch (error) {
            Alert.alert(t('cbs.alerts.error'), t('cbs.alerts.failed_send_otp'));
        } finally {
            setSubmitting(false);
        }
    };

    // Verify OTP
    const handleVerifyOTP = async () => {
        if (formData.otp.length !== 4) {
            setErrors({ otp: t('cbs.errors.otp_required') });
            return;
        }

        setSubmitting(true);
        try {
            const isValid = await CBSService.validateOTP(formData.phonenumber, formData.otp);
            if (isValid) {
                setCurrentStep(LinkAccountStep.ACCOUNT_ID_INPUT);
            } else {
                Alert.alert(t('cbs.alerts.invalid_otp'), t('cbs.alerts.enter_correct_otp'));
            }
        } catch (error) {
            Alert.alert(t('cbs.alerts.error'), t('cbs.alerts.failed_verify_otp'));
        } finally {
            setSubmitting(false);
        }
    };

    // Resend OTP
    const handleResendOTP = async () => {
        if (resendTimer > 0) return;

        setSubmitting(true);
        try {
            const response = await CBSService.sendOTP(formData.phonenumber);
            Alert.alert(t('cbs.alerts.otp_resent'), response.message);
            setResendTimer(60);
        } catch (error) {
            Alert.alert(t('cbs.alerts.error'), t('cbs.alerts.failed_resend_otp'));
        } finally {
            setSubmitting(false);
        }
    };

    // Fetch customer details from CBS
    const fetchCustomerDetails = async () => {
        if (!formData.accountOrIdNumber.trim()) {
            setErrors({ accountOrIdNumber: t('cbs.errors.account_id_required') });
            return;
        }

        setIsFetchingCustomer(true);
        try {
            const response = await CBSService.fetchCustomerDetailsFromCBS(
                formData.accountOrIdNumber,
                formData.phonenumber
            );

            if (response.success && response.data) {
                setCustomerDetails(response.data);

                // Pre-populate form with CBS data
                setFormData(prev => ({
                    ...prev,
                    name: response.data!.fullName || '',
                    birthDate: response.data!.dateOfBirth || '',
                    gender: response.data!.gender || '',
                }));

                // Show alert for special cases
                if (response.data.kycStatus !== 'Verified') {
                    Alert.alert(
                        t('cbs.alerts.additional_verification'),
                        response.message || t('cbs.alerts.kyc_needs_verification')
                    );
                }

                if (response.data.accountStatus !== 'Active') {
                    Alert.alert(
                        t('cbs.alerts.account_status'),
                        t('cbs.alerts.account_inactive', { status: response.data.accountStatus.toLowerCase() })
                    );
                }

                setCurrentStep(LinkAccountStep.PERSONAL_INFO);
            } else {
                Alert.alert(
                    t('cbs.alerts.customer_not_found'),
                    response.message || t('cbs.alerts.no_customer_details')
                );
            }
        } catch (error) {
            console.error('Error fetching customer details:', error);
            Alert.alert(t('cbs.alerts.error'), t('cbs.alerts.failed_fetch_details'));
        } finally {
            setIsFetchingCustomer(false);
        }
    };

    // Handle file upload
    const handleDocumentUpload = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['application/pdf', 'image/*'],
                copyToCacheDirectory: true,
            });

            if (result.assets && result.assets.length > 0) {
                const file = result.assets[0];
                setUploadedFile(file);
                Alert.alert(t('cbs.alerts.file_selected'), t('cbs.alerts.file_selected_message'));
            }
        } catch (error) {
            console.error('Error picking document:', error);
            Alert.alert(t('cbs.alerts.error'), t('cbs.alerts.failed_select_file'));
        }
    };

    // Enable biometrics
    const handleEnableBiometrics = async () => {
        try {
            setIsSettingUpBiometrics(true);

            const { hasHardware, isEnrolled } = await BiometricService.hasHardwareSupport();

            if (!hasHardware) {
                Alert.alert(
                    t('signup.alerts.biometrics_not_supported'),
                    t('signup.alerts.biometrics_not_supported_message'),
                    [{ text: t('signup.alerts.cancel') }]
                );
                return;
            }

            if (!isEnrolled) {
                Alert.alert(
                    t('signup.alerts.biometrics_not_setup', { type: biometricsType }),
                    t('signup.alerts.biometrics_not_setup_message', { type: biometricsType }),
                    [
                        { text: t('signup.alerts.cancel'), style: 'cancel' },
                        {
                            text: t('signup.alerts.open_settings'), onPress: () => {
                                // You can use Linking to open device settings
                            }
                        }
                    ]
                );
                return;
            }

            const result = await BiometricService.authenticate(
                t('signup.enable_biometrics', { type: biometricsType })
            );

            if (result.success) {
                await BiometricService.saveBiometricsPreference(true);
                setFormData({ ...formData, useBiometrics: true });
                Alert.alert(
                    t('signup.alerts.success'),
                    t('signup.alerts.biometrics_enabled', { type: biometricsType }),
                    [{ text: t('signup.buttons.continue') }]
                );
                setCurrentStep(LinkAccountStep.SUCCESS);
            } else {
                Alert.alert(
                    t('signup.alerts.auth_failed'),
                    t('signup.alerts.biometrics_failed', { type: biometricsType }),
                    [{ text: t('signup.alerts.cancel') }]
                );
            }
        } catch (error) {
            console.error('Error enabling biometrics:', error);
            Alert.alert(
                t('signup.alerts.error'),
                t('signup.alerts.something_wrong'),
                [{ text: t('signup.alerts.cancel') }]
            );
        } finally {
            setIsSettingUpBiometrics(false);
        }
    };

    // Skip biometrics
    const handleSkipBiometrics = () => {
        Alert.alert(
            t('signup.alerts.skip_biometrics'),
            t('signup.alerts.skip_confirmation'),
            [
                {
                    text: t('signup.alerts.cancel'),
                    style: 'cancel',
                },
                {
                    text: t('signup.alerts.skip'),
                    onPress: async () => {
                        await BiometricService.saveBiometricsPreference(false);
                        setFormData({ ...formData, useBiometrics: false });
                        setCurrentStep(LinkAccountStep.SUCCESS);
                    },
                },
            ]
        );
    };

    // Complete linking
    const handleCompleteLinking = async () => {
        if (!customerDetails) return;

        setSubmitting(true);
        try {
            const request = {
                phoneNumber: formData.phonenumber,
                accountOrIdNumber: formData.accountOrIdNumber,
                customerDetails: customerDetails,
                userProvidedData: {
                    name: formData.name,
                    birthDate: formData.birthDate,
                    gender: formData.gender,
                    pin: formData.pin,
                    useBiometrics: formData.useBiometrics,
                    uploadedFiles: uploadedFile ? [uploadedFile] : []
                }
            };

            const response = await CBSService.linkCustomerAccount(request);

            if (response.success) {
                setCurrentStep(LinkAccountStep.SUCCESS);
            } else {
                Alert.alert(t('cbs.alerts.linking_failed'), response.message || t('cbs.alerts.failed_link_account'));
            }
        } catch (error) {
            console.error('Linking error:', error);
            Alert.alert(t('cbs.alerts.error'), t('cbs.alerts.failed_link_account'));
        } finally {
            setSubmitting(false);
        }
    };

    // Main flow handler
    const handleNextStep = async () => {
        setSubmitting(true);
        try {
            switch (currentStep) {
                case LinkAccountStep.PHONE_NUMBER:
                    await handleSendOTP();
                    break;

                case LinkAccountStep.OTP_VERIFICATION:
                    await handleVerifyOTP();
                    break;

                case LinkAccountStep.ACCOUNT_ID_INPUT:
                    await fetchCustomerDetails();
                    break;

                case LinkAccountStep.PERSONAL_INFO:
                    if (!formData.name.trim()) {
                        setErrors({ name: t('cbs.errors.name_required') });
                        return;
                    }
                    setCurrentStep(LinkAccountStep.SET_PIN);
                    break;

                case LinkAccountStep.SET_PIN:
                    if (formData.pin.length !== 4) {
                        setErrors({ pin: t('cbs.errors.pin_required') });
                        return;
                    }
                    if (formData.pin !== formData.confirmPin) {
                        setErrors({ confirmPin: t('cbs.errors.pins_match') });
                        return;
                    }
                    setCurrentStep(LinkAccountStep.BIOMETRICS);
                    break;

                case LinkAccountStep.SUCCESS:
                    await handleCompleteLinking();
                    break;
            }
            setErrors({});
        } catch (error) {
            console.error('Flow error:', error);
            Alert.alert(t('cbs.alerts.error'), t('cbs.alerts.something_wrong'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleBack = () => {
        if (currentStep > LinkAccountStep.PHONE_NUMBER) {
            setCurrentStep(currentStep - 1);
        } else {
            router.back();
        }
    };

    const isStepValid = () => {
        switch (currentStep) {
            case LinkAccountStep.PHONE_NUMBER:
                return formData.phonenumber.trim().length === 9;
            case LinkAccountStep.OTP_VERIFICATION:
                return formData.otp.length === 4;
            case LinkAccountStep.ACCOUNT_ID_INPUT:
                return formData.accountOrIdNumber.trim().length > 0;
            case LinkAccountStep.PERSONAL_INFO:
                return formData.name.trim().length > 0 &&
                    formData.birthDate.trim().length > 0 &&
                    formData.gender.trim().length > 0;
            case LinkAccountStep.SET_PIN:
                return formData.pin.length === 4 && formData.pin === formData.confirmPin;
            case LinkAccountStep.BIOMETRICS:
                return true;
            case LinkAccountStep.SUCCESS:
                return true;
            default:
                return false;
        }
    };

    const renderStepIndicator = () => (
        <View className="flex-row justify-center items-center py-4">
            {[1, 2, 3, 4, 5, 6, 7].map((step) => (
                <React.Fragment key={step}>
                    <View className={`w-8 h-8 rounded-full ${step <= currentStep ? 'bg-greenPrimary' : 'bg-gray-300'} items-center justify-center`}>
                        <Text className={`font-bold ${step <= currentStep ? 'text-white' : 'text-gray-500'}`}>
                            {step}
                        </Text>
                    </View>
                    {step < 7 && (
                        <View className={`h-1 w-8 ${step < currentStep ? 'bg-greenPrimary' : 'bg-gray-300'}`} />
                    )}
                </React.Fragment>
            ))}
        </View>
    );

    const renderPhoneNumberStep = () => (
        <>
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('cbs.link_existing_account')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('cbs.enter_phone_begin')}
                </Text>
            </View>

            <View className="flex-row items-center justify-center py-2.5">
                <Image
                    source={require("../../assets/illustrations/auth.jpg")}
                    style={{ width: 300, height: 200 }}
                />
            </View>

            <View className="px-4">
                <TextInput
                    placeholder={t('cbs.phone_placeholder')}
                    placeholderTextColor="#9ca3af"
                    keyboardType="numeric"
                    value={formData.phonenumber}
                    maxLength={9}
                    onChangeText={(text) => {
                        setFormData({ ...formData, phonenumber: text });
                        if (errors.phonenumber) setErrors({ ...errors, phonenumber: '' });
                    }}
                    className={`border ${errors.phonenumber ? 'border-red-500' : 'border-hairline border-textSecondary'} rounded-lg px-3 py-4 text-textPrimary`}
                />
                {errors.phonenumber && (
                    <Text className="text-red-500 text-sm mt-1">{errors.phonenumber}</Text>
                )}

                <View className="flex-row justify-between items-center py-6">
                    <View className="flex-row gap-2">
                        <Text className="text-lg">{t('cbs.new_to_app')}</Text>
                        <TouchableOpacity onPress={() => router.push('/(auth)/signup')}>
                            <Text className="text-greenPrimary capitalize font-bold text-lg">
                                {t('cbs.sign_up')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </>
    );

    const renderOTPStep = () => (
        <>
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('cbs.verify_phone')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('cbs.otp_sent_to')} {formData.phonenumber}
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
                {errors.otp && (
                    <Text className="text-red-500 text-sm mt-1 text-center">{errors.otp}</Text>
                )}

                <View className="items-center mt-8">
                    <TouchableOpacity
                        onPress={handleResendOTP}
                        disabled={resendTimer > 0 || submitting}
                        className="mt-2"
                    >
                        <Text className={`${resendTimer > 0 || submitting ? 'text-gray-400' : 'text-greenPrimary'} font-bold`}>
                            {resendTimer > 0 ? t('cbs.resend_otp_in', { time: resendTimer }) : t('cbs.resend_otp')}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>
        </>
    );

    const renderAccountIdStep = () => (
        <>
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('cbs.verify_account')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('cbs.enter_account_id')}
                </Text>
            </View>

            <View className="px-4 py-8">
                <View className="mb-6">
                    <Text className="text-lg font-medium mb-2">{t('cbs.account_id_label')}</Text>
                    <TextInput
                        placeholder={t('cbs.account_id_placeholder')}
                        value={formData.accountOrIdNumber}
                        onChangeText={(text) => {
                            setFormData({ ...formData, accountOrIdNumber: text });
                            if (errors.accountOrIdNumber) setErrors({ ...errors, accountOrIdNumber: '' });
                        }}
                        className={`border ${errors.accountOrIdNumber ? 'border-red-500' : 'border-hairline border-textSecondary'} rounded-lg px-3 py-4 text-textPrimary`}
                        autoCapitalize="characters"
                    />
                    {errors.accountOrIdNumber && (
                        <Text className="text-red-500 text-sm mt-1">{errors.accountOrIdNumber}</Text>
                    )}
                    <Text className="text-textSecondary text-sm mt-2">
                        {t('cbs.demo_accounts')}
                    </Text>
                </View>
            </View>
        </>
    );

    const renderPersonalInfoStep = () => (
        <View className="px-4">
            <View className="py-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('cbs.confirm_details')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('cbs.verify_upload')}
                </Text>
                {customerDetails && (
                    <Text className="text-greenPrimary text-sm mt-2">
                        {t('cbs.prefilled_cbs')}
                    </Text>
                )}
            </View>

            <View className="space-y-4">
                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.full_name')}</Text>
                    <TextInput
                        placeholder={t('signup.name_placeholder')}
                        value={formData.name}
                        onChangeText={(text) => {
                            setFormData({ ...formData, name: text });
                            if (errors.name) setErrors({ ...errors, name: '' });
                        }}
                        className={`border ${errors.name ? 'border-red-500' : 'border-hairline border-textSecondary'} rounded-lg px-3 py-4 text-textPrimary`}
                    />
                    {errors.name && (
                        <Text className="text-red-500 text-sm mt-1">{errors.name}</Text>
                    )}
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.dob')}</Text>
                    <TextInput
                        placeholder={t('signup.dob_placeholder')}
                        value={formData.birthDate}
                        onChangeText={(text) => {
                            setFormData({ ...formData, birthDate: text });
                            if (errors.birthDate) setErrors({ ...errors, birthDate: '' });
                        }}
                        className={`border ${errors.birthDate ? 'border-red-500' : 'border-hairline border-textSecondary'} rounded-lg px-3 py-4 text-textPrimary`}
                    />
                    {errors.birthDate && (
                        <Text className="text-red-500 text-sm mt-1">{errors.birthDate}</Text>
                    )}
                </View>

                <View>
                    <Text className="text-lg font-medium mb-2">{t('signup.gender')}</Text>
                    {[
                        t('signup.gender_male'),
                        t('signup.gender_female'),
                        t('signup.gender_other'),
                        t('signup.gender_prefer_not')
                    ].map((option) => (
                        <TouchableOpacity
                            key={option}
                            onPress={() => {
                                setFormData({ ...formData, gender: option });
                                if (errors.gender) setErrors({ ...errors, gender: '' });
                            }}
                            className="flex-row items-center py-3"
                        >
                            <View className={`w-6 h-6 rounded-full border-2 ${formData.gender === option ? 'border-greenPrimary' : 'border-gray-300'} items-center justify-center mr-3`}>
                                {formData.gender === option && (
                                    <View className="w-3 h-3 rounded-full bg-greenPrimary" />
                                )}
                            </View>
                            <Text className="text-lg">{option}</Text>
                        </TouchableOpacity>
                    ))}
                    {errors.gender && (
                        <Text className="text-red-500 text-sm mt-1">{errors.gender}</Text>
                    )}
                </View>

                {/* File Upload Section */}
                <View className="mt-6 pb-8">
                    <Text className="text-lg font-medium mb-2">{t('cbs.upload_transactions')}</Text>
                    <Text className="text-textSecondary text-sm mb-4">
                        {t('cbs.upload_description')}
                    </Text>

                    {uploadedFile ? (
                        <View className="border border-greenPrimary rounded-lg p-4 mb-4">
                            <Text className="text-greenPrimary font-medium">
                                ✓ {uploadedFile.name}
                            </Text>
                            <Text className="text-textSecondary text-sm">
                                {(uploadedFile.size / 1024).toFixed(2)} KB
                            </Text>
                            <TouchableOpacity
                                onPress={() => setUploadedFile(null)}
                                className="mt-2"
                            >
                                <Text className="text-red-500">{t('cbs.remove')}</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <TouchableOpacity
                            onPress={handleDocumentUpload}
                            className="border border-dashed border-textSecondary rounded-lg p-8 items-center mb-4"
                        >
                            <Image
                                source={images.upload || images.Check}
                                style={{ width: 50, height: 50, opacity: 0.5 }}
                            />
                            <Text className="text-textSecondary mt-2">{t('cbs.tap_to_upload')}</Text>
                            <Text className="text-textSecondary text-sm">{t('cbs.file_types')}</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </View>
    );

    const renderSetPinStep = () => (
        <>
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('signup.set_pin')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('cbs.set_pin_mobile')}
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
                    {errors.pin && (
                        <Text className="text-red-500 text-sm mt-1">{errors.pin}</Text>
                    )}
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
                    {errors.confirmPin && (
                        <Text className="text-red-500 text-sm mt-1">{errors.confirmPin}</Text>
                    )}
                </View>
            </View>
        </>
    );

    const renderBiometricsStep = () => (
        <>
            <View className="py-4 px-4">
                <Text className="text-primary font-bold text-4xl">
                    {t('signup.biometrics')}
                </Text>
                <Text className="text-headings font-normal text-xl">
                    {t('signup.secure_with_biometrics')}
                </Text>
            </View>

            <View className="items-center py-12">
                {biometricsAvailable ? (
                    <>
                        <Image
                            source={
                                biometricsType === 'Face ID'
                                    ? images.FaceId || images.Check
                                    : images.Fingerprint
                            }
                            style={{ width: 120, height: 120 }}
                            className="opacity-90"
                        />

                        <Text className="text-xl font-medium mt-6">
                            {t('signup.enable_biometrics', { type: biometricsType })}
                        </Text>

                        <Text className="text-textSecondary text-center px-8 mt-2">
                            {t('signup.biometrics_description', { type: biometricsType.toLowerCase() })}
                        </Text>

                        <TouchableOpacity
                            onPress={handleEnableBiometrics}
                            disabled={isSettingUpBiometrics}
                            className={`${isSettingUpBiometrics ? 'bg-gray-400' : 'bg-greenPrimary'} rounded-lg py-3.5 px-8 mt-8`}
                        >
                            <Text className="text-white text-center font-bold text-lg">
                                {isSettingUpBiometrics ? t('signup.setting_up') : t('signup.enable_biometrics', { type: biometricsType })}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={handleSkipBiometrics}
                            disabled={isSettingUpBiometrics}
                            className="mt-6"
                        >
                            <Text className="text-textSecondary font-medium">
                                {isSettingUpBiometrics ? t('signup.buttons.processing') : t('signup.skip_for_now')}
                            </Text>
                        </TouchableOpacity>
                    </>
                ) : (
                    <>
                        <Image
                            source={images.Fingerprint}
                            style={{ width: 120, height: 120 }}
                            className="opacity-50"
                        />

                        <Text className="text-xl font-medium mt-6">
                            {t('signup.biometrics_not_available')}
                        </Text>

                        <Text className="text-textSecondary text-center px-8 mt-2">
                            {t('signup.device_not_supported')}
                        </Text>

                        <TouchableOpacity
                            onPress={handleSkipBiometrics}
                            className="bg-greenPrimary rounded-lg py-3.5 px-8 mt-8"
                        >
                            <Text className="text-white text-center font-bold text-lg">
                                {t('signup.buttons.continue')}
                            </Text>
                        </TouchableOpacity>
                    </>
                )}
            </View>
        </>
    );

    const renderSuccessStep = () => (
        <View className="flex-1 items-center justify-center px-4">
            <View className="items-center">
                <Image
                    source={images.Check}
                    style={{ width: 150, height: 150 }}
                />
                <Text className="text-primary font-bold text-4xl mt-8">
                    {t('cbs.account_linked')}
                </Text>
                <Text className="text-headings font-normal text-xl text-center mt-4">
                    {t('cbs.cbs_linked_success')}
                </Text>
                <Text className="text-textSecondary text-center mt-2">
                    {t('cbs.access_features')}
                </Text>

                {customerDetails && (
                    <View className="mt-6 p-4 bg-green-50 rounded-lg w-full">
                        <Text className="font-bold text-lg">{t('cbs.account_details')}</Text>
                        <Text className="mt-1">{t('cbs.account')}: {customerDetails.accountNumber}</Text>
                        <Text>{t('cbs.balance')}: {customerDetails.currency} {customerDetails.balance.toLocaleString()}</Text>
                        <Text>{t('cbs.status')}: {customerDetails.accountStatus}</Text>
                    </View>
                )}
            </View>
        </View>
    );

    const renderCurrentStep = () => {
        switch (currentStep) {
            case LinkAccountStep.PHONE_NUMBER:
                return renderPhoneNumberStep();
            case LinkAccountStep.OTP_VERIFICATION:
                return renderOTPStep();
            case LinkAccountStep.ACCOUNT_ID_INPUT:
                return renderAccountIdStep();
            case LinkAccountStep.PERSONAL_INFO:
                return renderPersonalInfoStep();
            case LinkAccountStep.SET_PIN:
                return renderSetPinStep();
            case LinkAccountStep.BIOMETRICS:
                return renderBiometricsStep();
            case LinkAccountStep.SUCCESS:
                return renderSuccessStep();
        }
    };

    const getButtonText = () => {
        switch (currentStep) {
            case LinkAccountStep.PHONE_NUMBER:
                return t('cbs.buttons.send_otp');
            case LinkAccountStep.OTP_VERIFICATION:
                return t('cbs.buttons.verify_otp');
            case LinkAccountStep.ACCOUNT_ID_INPUT:
                return t('cbs.buttons.fetch_details');
            case LinkAccountStep.PERSONAL_INFO:
                return t('cbs.buttons.continue');
            case LinkAccountStep.SET_PIN:
                return t('cbs.buttons.set_pin');
            case LinkAccountStep.BIOMETRICS:
                return t('cbs.buttons.continue');
            case LinkAccountStep.SUCCESS:
                return t('cbs.buttons.go_to_dashboard');
            default:
                return t('cbs.buttons.continue');
        }
    };

    const showMainContinueButton = currentStep !== LinkAccountStep.BIOMETRICS;

    // Get screen title with step indicator
    const getScreenTitle = () => {
        if (currentStep === LinkAccountStep.SUCCESS) {
            return t('cbs.title');
        }

        // Simple step display without interpolation issues
        const stepText = `${t('common_phrases.step')} ${currentStep}/7`;
        return `${t('cbs.title')} - ${stepText}`;
    };

    return (
        <BgPrimaryScreen
            screenTitle={getScreenTitle()}
            onPress={handleBack}
            color="white"
        >
            <StatusBar style="light" />
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                <ScrollView
                    contentContainerStyle={{
                        flexGrow: 1,
                        paddingBottom: 40,
                        minHeight: height * 0.8
                    }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {currentStep !== LinkAccountStep.SUCCESS && renderStepIndicator()}

                    {renderCurrentStep()}

                    {currentStep !== LinkAccountStep.SUCCESS && showMainContinueButton && (
                        <View className="px-4 pb-8">
                            <TouchableOpacity
                                disabled={submitting || !isStepValid() ||
                                    (currentStep === LinkAccountStep.ACCOUNT_ID_INPUT && isFetchingCustomer)}
                                onPress={handleNextStep}
                                activeOpacity={0.7}
                                className={`${submitting || !isStepValid() ? "bg-disabled" : "bg-greenPrimary"} rounded-lg py-3.5 px-4 mt-4`}
                            >
                                <Text className="text-white text-center font-bold text-lg">
                                    {isFetchingCustomer ? t('cbs.buttons.fetching_details') :
                                        submitting ? t('cbs.buttons.processing') : getButtonText()}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {currentStep === LinkAccountStep.SUCCESS && (
                        <View className="px-4 pb-8">
                            <TouchableOpacity
                                onPress={() => router.replace('/(tabs)')}
                                className="bg-greenPrimary rounded-lg py-3.5 px-4 mt-4"
                            >
                                <Text className="text-white text-center font-bold text-lg">
                                    {getButtonText()}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </BgPrimaryScreen>
    );
}