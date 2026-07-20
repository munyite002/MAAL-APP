import HeaderComponent from '@/components/HeaderComponent';
import { useGlobalContext } from '@/context/GlobalProvider';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, CheckCircle2, Clock, RefreshCcw, XCircle } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getUssdPaymentStatus, getWebhookPaymentStatus } from '../api/payment';

export default function LoanStatusScreen() {
    const { t } = useTranslation();
    const { loanId, applicationId, checkStatus, paymentRef } = useLocalSearchParams();
    const { user } = useGlobalContext();
    const [loading, setLoading] = useState(false);
    const [statusData, setStatusData] = useState<any>(null);

    const checkPaymentStatus = async () => {
        if (!paymentRef) return;
        setLoading(true);
        try {
            let response;
            if ((paymentRef as string).startsWith('USSD_')) {
                response = await getUssdPaymentStatus(user?.phoneNumber || "", paymentRef as string);
            } else {
                response = await getWebhookPaymentStatus(paymentRef as string);
            }
            setStatusData(response);
            console.log("Status Response:", response);
        } catch (error: any) {
            console.error("Error checking status:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (checkStatus === 'true') {
            checkPaymentStatus();
            // Poll every 10 seconds for 1 minute
            const interval = setInterval(checkPaymentStatus, 10000);
            const timeout = setTimeout(() => clearInterval(interval), 60000);
            return () => {
                clearInterval(interval);
                clearTimeout(timeout);
            };
        }
    }, [checkStatus, paymentRef]);

    const getStatusIcon = () => {
        const status = statusData?.status || statusData?.data?.status || 'pending';
        if (status === 'completed' || status === 'Success' || status === '00') {
            return <CheckCircle2 size={80} color="#008B5C" />;
        } else if (status === 'failed' || status === 'error') {
            return <XCircle size={80} color="#EF4444" />;
        }
        return <Clock size={80} color="#F59E0B" />;
    };

    const getStatusText = () => {
        const status = statusData?.status || statusData?.data?.status || 'pending';
        if (status === 'completed' || status === 'Success' || status === '00') {
            return "Payment Successful";
        } else if (status === 'failed' || status === 'error') {
            return "Payment Failed";
        }
        return "Payment Pending";
    };

    const getStatusDesc = () => {
        const status = statusData?.status || statusData?.data?.status || 'pending';
        if (status === 'completed' || status === 'Success' || status === '00') {
            return "Your loan payment has been processed successfully. Your balance will be updated shortly.";
        } else if (status === 'failed' || status === 'error') {
            return statusData?.message || "There was an error processing your payment. Please try again or contact support.";
        }
        return "We are waiting for confirmation from the bank. This may take a few moments. Please keep this screen open or check back later.";
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style="dark" />
            <HeaderComponent screenTitle={t('loan_status.title')} onPress={() => router.back()} color="black" />

            <ScrollView className="flex-1 px-6 pt-10" showsVerticalScrollIndicator={false}>
                <View className="items-center mb-10">
                    <View className="mb-6">
                        {getStatusIcon()}
                    </View>
                    <Text className="text-3xl font-black text-headings text-center mb-3">
                        {applicationId ? "Application Submitted" : getStatusText()}
                    </Text>
                    <Text className="text-gray-500 text-center text-lg leading-6 px-4">
                        {applicationId
                            ? "Your loan application is being reviewed. We will notify you once a decision is made."
                            : getStatusDesc()}
                    </Text>
                </View>

                {paymentRef && (
                    <View className="bg-gray-50 p-6 rounded-3xl mb-8 border border-gray-100">
                        <View className="flex-row justify-between mb-4">
                            <Text className="text-gray-400 font-bold uppercase text-xs tracking-widest">Reference</Text>
                            <Text className="text-headings font-bold">{paymentRef}</Text>
                        </View>
                        <View className="flex-row justify-between mb-4">
                            <Text className="text-gray-400 font-bold uppercase text-xs tracking-widest">Phone</Text>
                            <Text className="text-headings font-bold">{user?.phoneNumber}</Text>
                        </View>
                        {statusData?.amount && (
                            <View className="flex-row justify-between">
                                <Text className="text-gray-400 font-bold uppercase text-xs tracking-widest">Amount</Text>
                                <Text className="text-greenPrimary font-black">${statusData.amount}</Text>
                            </View>
                        )}
                    </View>
                )}

                <View className="gap-4 mb-10">
                    {checkStatus === 'true' && (
                        <TouchableOpacity
                            onPress={checkPaymentStatus}
                            disabled={loading}
                            className="flex-row items-center justify-center bg-gray-100 py-5 rounded-2xl border border-gray-200"
                        >
                            {loading ? <ActivityIndicator color="#008B5C" /> : (
                                <>
                                    <RefreshCcw size={20} color="#008B5C" className="mr-2" />
                                    <Text className="text-greenPrimary font-bold text-lg">Refresh Status</Text>
                                </>
                            )}
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        onPress={() => loanId ? router.replace({ pathname: '/(loans)/[loanId]', params: { loanId } }) : router.replace('/(tabs)')}
                        className="flex-row items-center justify-center bg-greenPrimary py-5 rounded-2xl shadow-xl shadow-green-200"
                    >
                        <Text className="text-white font-bold text-lg mr-2">
                            {loanId ? "View Loan Details" : "Back to Dashboard"}
                        </Text>
                        <ArrowRight size={20} color="white" />
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
