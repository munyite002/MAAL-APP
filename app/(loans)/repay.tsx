import HeaderComponent from '@/components/HeaderComponent';
import { useGlobalContext } from '@/context/GlobalProvider';
import { formatDateForAPI } from '@/Utils/dateFormat';
import { generateXref } from '@/Utils/generateXref';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CheckCircle2, ChevronDown, DollarSign, Info } from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Linking, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
//@ts-ignore
import Animated, { FadeInDown, SlideInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { initiateUssdLoanRepayment, repayLoan } from '../api/loans';

const PAYMENT_METHODS = [
    { id: 'ussd', name: 'USSD Payment' },
    { id: 'mobile', name: 'Mobile Money' },
    { id: 'bank', name: 'Bank Transfer' },
    { id: 'cash', name: 'Cash at Branch' },
];

const PAYMENT_TYPES = [
    { id: 'normal', name: 'Normal Installment' },
    { id: 'full', name: 'Full Settlement' },
    { id: 'partial', name: 'Partial Payment' },
];

export default function RepayLoanScreen() {
    const { t } = useTranslation();
    const params = useLocalSearchParams();
    const { user, location, clientId, deviceId } = useGlobalContext();

    const [submitting, setSubmitting] = useState(false);
    const [amount, setAmount] = useState(params.nextAmount?.toString() || '');
    const [paymentType, setPaymentType] = useState('normal');
    const [paymentMethod, setPaymentMethod] = useState('ussd');
    const [memo, setMemo] = useState('');

    const [showTypeModal, setShowTypeModal] = useState(false);
    const [showMethodModal, setShowMethodModal] = useState(false);

    const handleRepay = async () => {
        if (!amount || parseFloat(amount) <= 0) {
            Toast.show({
                type: 'error',
                text1: 'Invalid Amount',
                text2: 'Please enter a valid repayment amount'
            });
            return;
        }

        setSubmitting(true);
        console.log("PARAMS: ", params);
        try {
            if (paymentMethod === 'ussd') {
                const ussdData = {
                    txntimestamp: new Date().toISOString().split('.')[0] + "Z",
                    xref: `USSD_LOAN_${generateXref()}`,
                    transactionDetails: {
                        direction: "0200",
                        transactionType: "USSD_LOANREPAYMENT",
                        transactionCode: "USSD_LOANREPAYMENT",
                        hostCode: "USSD",
                        accountTypeId: params.productCode?.[0] || "3",
                        loanId: parseInt(params.loanId as string),
                        phoneNumber: user?.phoneNumber || "",
                        amount: amount,
                        currency: "USD",
                        paymentMethod: "USSD",
                        paymentType: paymentType,
                        memo: memo || "Loan repayment via USSD"
                    },
                    channelDetails: {
                        host: "USSD_GATEWAY",
                        geolocation: `${location.latitude || '1.2921'}, ${location.longitude || '36.8219'}`,
                        userAgent: "USSD",
                        userAgentVersion: "1.0",
                        channel: "USSD",
                        clientId: "ussd_client",
                        deviceId: "ussd_device"
                    }
                };

                console.log("Initiating USSD Loan Repayment With Data: ", ussdData);
                const ussdResponse = await initiateUssdLoanRepayment(ussdData);

                if (ussdResponse?.response_code === "00" || ussdResponse?.response === "Success") {
                    const ussdCode = ussdResponse.ussd_code;

                    // Make the second request in the background
                    const backgroundRepayData = {
                        txntimestamp: new Date().toISOString().split('.')[0] + ".000Z",
                        xref: generateXref(),
                        transactionDetails: {
                            direction: "0200",
                            transactionType: "LOANREPAYMENT",
                            transactionCode: "LOANREPAYMENT",
                            hostCode: "MOBILE",
                            loanId: String(params.loanId),
                            phoneNumber: user?.phoneNumber || "",
                            accountTypeId: params.productCode?.[0] || '3',
                            amount: parseFloat(amount),
                            paymentType: paymentType,
                            date: formatDateForAPI(new Date()),
                            memo: memo || `${paymentType} loan repayment via USSD`,
                            paymentMethod: "USSD"
                        },
                        channelDetails: {
                            host: "IP",
                            geolocation: `${location.latitude || '1.2921'}, ${location.longitude || '36.8219'}`,
                            userAgent: Platform.OS === 'android' ? 'Android' : 'iOS',
                            userAgentVersion: "1.0",
                            channel: "MOBILE",
                            clientId: clientId,
                            deviceId: deviceId
                        }
                    };
                    
                    // Fire and forget second background request
                    repayLoan(backgroundRepayData).catch(e => console.error("Background repay failed:", e));

                    Toast.show({
                        type: 'success',
                        text1: 'USSD Initiated',
                        text2: ussdResponse.message || 'Please complete payment via USSD.'
                    });

                    if (ussdCode) {
                        const encodedCode = ussdCode.replace(/#/g, '%23');
                        Linking.openURL(`tel:${encodedCode}`).catch(err => {
                            console.error('Failed to open dialer', err);
                        });
                    }

                    router.replace({
                        pathname: '/(loans)/status',
                        params: {
                            loanId: params.loanId,
                            checkStatus: 'true'
                        }
                    });
                } else {
                    throw new Error(ussdResponse?.data?.error_data || ussdResponse?.message || 'Failed to initiate USSD payment');
                }
            } else {
                const commonData = {
                    txntimestamp: new Date().toISOString().split('.')[0] + ".000Z",
                    xref: generateXref(),
                    transactionDetails: {
                        direction: "0200",
                        transactionType: "LOANREPAYMENT",
                        transactionCode: "LOANREPAYMENT",
                        hostCode: paymentMethod === 'mobile' ? "MOBILE" : "BANK",
                        loanId: String(params.loanId),
                        phoneNumber: user?.phoneNumber || "",
                        accountTypeId: params.productCode?.[0] || '3',
                        amount: parseFloat(amount),
                        paymentType: paymentType,
                        date: formatDateForAPI(new Date()),
                        memo: memo || `${paymentType} loan repayment via ${paymentMethod}`,
                        paymentMethod: paymentMethod === 'mobile' ? "MOBILE" : paymentMethod.toUpperCase()
                    },
                    channelDetails: {
                        host: "IP",
                        geolocation: `${location.latitude || '1.2921'}, ${location.longitude || '36.8219'}`,
                        userAgent: Platform.OS === 'android' ? 'Android' : 'iOS',
                        userAgentVersion: "1.0",
                        channel: "MOBILE",
                        clientId: clientId,
                        deviceId: deviceId
                    }
                };

                console.log("Repaying Loan With Data: ", commonData);
                const response = await repayLoan(commonData);

                if (response?.data?.response_code === "00" || response?.data?.response === "Success" || response?.status === "success" || response?.status === "pending") {
                    Toast.show({
                        type: 'success',
                        text1: 'Success',
                        text2: 'Your payment has been processed successfully'
                    });

                    router.replace({
                        pathname: '/(loans)/status',
                        params: { loanId: params.loanId }
                    });
                } else {
                    throw new Error(response?.data?.error_data || response?.data?.message || 'Repayment failed');
                }
            }
        } catch (error: any) {
            console.error('Error in repayment:', error);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: error.message || 'Payment failed'
            });
        } finally {
            setSubmitting(false);
        }
    };

    const SelectionModal = ({ visible, onClose, data, onSelect, title, currentId }: any) => (
        <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
            <View className="flex-1 bg-black/50 justify-end">
                <Animated.View entering={SlideInDown} className="bg-white rounded-t-3xl max-h-[50%] px-6 pt-6">
                    <View className="flex-row justify-between items-center mb-6">
                        <Text className="text-2xl font-bold text-headings">{title}</Text>
                        <TouchableOpacity onPress={onClose} className="p-2 bg-gray-100 rounded-full">
                            <ChevronDown size={20} color="#666" />
                        </TouchableOpacity>
                    </View>
                    <ScrollView className="mb-8" showsVerticalScrollIndicator={false}>
                        {data.map((item: any) => (
                            <TouchableOpacity
                                key={item.id}
                                onPress={() => { onSelect(item.id); onClose(); }}
                                className="border-b border-gray-100 py-4 flex-row justify-between items-center"
                            >
                                <Text className="text-lg font-semibold text-textPrimary">{item.name}</Text>
                                {currentId === item.id && <CheckCircle2 size={24} color="#008B5C" />}
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </Animated.View>
            </View>
        </Modal>
    );

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <StatusBar style='dark' />
            <HeaderComponent screenTitle="Repay Loan" onPress={() => router.back()} color='black' />

            <ScrollView className="flex-1 px-6 pt-4" showsVerticalScrollIndicator={false}>
                <Animated.View entering={FadeInDown.duration(500)}>
                    <Text className="text-headings text-3xl font-bold mb-2">Make a Payment</Text>
                    <Text className="text-textSecondary text-lg mb-8">Loan: {params.loanName || 'Active Loan'}</Text>

                    {/* Summary Card */}
                    <View className="bg-green-50 rounded-3xl p-6 mb-8 border border-green-100">
                        <View className="flex-row justify-between items-center">
                            <View>
                                <Text className="text-green-800 text-xs font-bold uppercase tracking-wider">Total Balance</Text>
                                <Text className="text-green-900 font-extrabold text-3xl">${parseFloat(params.balance as string || '0').toLocaleString()}</Text>
                            </View>
                            <View className="bg-white/50 p-3 rounded-2xl">
                                <DollarSign size={24} color="#059669" />
                            </View>
                        </View>
                    </View>

                    {/* Amount Input */}
                    <View className="mb-6">
                        <Text className="text-headings font-bold text-lg mb-3">Amount to Pay</Text>
                        <View className="bg-white border border-gray-200 rounded-2xl px-5 py-4 flex-row items-center shadow-sm">
                            <Text className="text-gray-400 font-bold text-lg mr-2">$</Text>
                            <TextInput
                                placeholder="0.00"
                                keyboardType="numeric"
                                className="flex-1 text-2xl font-bold text-textPrimary"
                                value={amount}
                                onChangeText={setAmount}
                            />
                        </View>
                    </View>

                    {/* Payment Type Selection */}
                    <View className="mb-6">
                        <Text className="text-headings font-bold text-lg mb-3">Payment Type</Text>
                        <TouchableOpacity
                            onPress={() => setShowTypeModal(true)}
                            className="bg-white border border-gray-200 rounded-2xl px-5 py-5 flex-row items-center justify-between shadow-sm"
                        >
                            <Text className="text-lg text-textPrimary font-semibold capitalize">
                                {PAYMENT_TYPES.find(t => t.id === paymentType)?.name}
                            </Text>
                            <ChevronDown size={24} color="#999" />
                        </TouchableOpacity>
                    </View>

                    {/* Payment Method Selection */}
                    <View className="mb-6">
                        <Text className="text-headings font-bold text-lg mb-3">Payment Method</Text>
                        <TouchableOpacity
                            onPress={() => setShowMethodModal(true)}
                            className="bg-white border border-gray-200 rounded-2xl px-5 py-5 flex-row items-center justify-between shadow-sm"
                        >
                            <Text className="text-lg text-textPrimary font-semibold capitalize">
                                {PAYMENT_METHODS.find(m => m.id === paymentMethod)?.name}
                            </Text>
                            <ChevronDown size={24} color="#999" />
                        </TouchableOpacity>
                    </View>

                    {/* Memo */}
                    <View className="mb-8">
                        <Text className="text-headings font-bold text-lg mb-3">Payment Memo</Text>
                        <View className="bg-white border border-gray-200 rounded-2xl px-5 py-4 shadow-sm flex-row items-start">
                            <Info size={20} color="#008B5C" style={{ marginTop: 4 }} />
                            <TextInput
                                placeholder="e.g. June installment"
                                multiline
                                numberOfLines={2}
                                className="flex-1 ml-3 text-lg text-textPrimary h-20"
                                value={memo}
                                onChangeText={setMemo}
                                textAlignVertical="top"
                            />
                        </View>
                    </View>
                </Animated.View>
            </ScrollView>

            <View className="px-6 pb-8 pt-4 bg-white border-t border-gray-100">
                <TouchableOpacity
                    onPress={handleRepay}
                    disabled={submitting}
                    className={`rounded-2xl py-5 items-center justify-center flex-row ${submitting ? 'bg-gray-300' : 'bg-greenPrimary'}`}
                    style={{ elevation: 4, shadowColor: '#008B5C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12 }}
                >
                    {submitting ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <Text className="text-white text-xl font-bold">Confirm Repayment</Text>
                    )}
                </TouchableOpacity>
            </View>

            {/* Modals */}
            <SelectionModal
                visible={showTypeModal}
                onClose={() => setShowTypeModal(false)}
                data={PAYMENT_TYPES}
                onSelect={setPaymentType}
                title="Select Payment Type"
                currentId={paymentType}
            />

            <SelectionModal
                visible={showMethodModal}
                onClose={() => setShowMethodModal(false)}
                data={PAYMENT_METHODS}
                onSelect={setPaymentMethod}
                title="Select Payment Method"
                currentId={paymentMethod}
            />
        </SafeAreaView>
    );
}
