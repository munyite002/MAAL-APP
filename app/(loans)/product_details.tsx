import HeaderComponent from '@/components/HeaderComponent';
import { useGlobalContext } from '@/context/GlobalProvider';
import { generateXref } from '@/Utils/generateXref';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    Dimensions,
    Image,
    Platform,
    RefreshControl,
    ScrollView,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

import { images } from '@/constants';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getLoanDetails } from '../api/loans';

const { width } = Dimensions.get('window');

// Fallback illustrations based on title/category since API doesn't provide them
const getIllustration = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('agri') || n.includes('beer')) return images.agriculture;
    if (n.includes('stock') || n.includes('xoolo')) return images.livestock;
    if (n.includes('fish') || n.includes('bad')) return images.fishery;
    if (n.includes('business')) return images.business;
    if (n.includes('medical') || n.includes('emergency')) return images.medical;
    return images.agriculture;
};

export default function LoanProductDetailScreen() {
    const { t } = useTranslation();
    const { loanId, name: paramName, profitRate, minLoanAmount, maxLoanAmount } = useLocalSearchParams();
    const { location, clientId, deviceId } = useGlobalContext();
    console.log("loanId:", loanId)

    const [loan, setLoan] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        if (loanId) {
            fetchData();
        }
    }, [loanId]);

    const fetchData = async () => {
        setLoading(true);
        await fetchDetails();
        setLoading(false);
    };

    const fetchDetails = async () => {
        try {
            const data = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "LOANDETAILS",
                    transactionCode: "LOANDETAILS",
                    hostCode: "MOBILE",
                    loanId: loanId,
                    fields: [
                        "name",
                        "partner_id",
                        "state",
                        "loan_product_id",
                        "total_due",
                        "principal_amount",
                        "profit_amount",
                        "total_amount_payable",
                        "next_payment",
                        "disbursement_date",
                        "branch_id",
                        "installments",
                        "repayment_frequency",
                        "contract_date",
                        "first_payment_date",
                        "loan_purpose",
                        "memo"
                    ]
                },
                channelDetails: {
                    host: "IP",
                    geolocation: `${location.latitude || '1.2921'}, ${location.longitude || '36.8219'}`,
                    userAgent: Platform.OS,
                    userAgentVersion: "1.0",
                    channel: "MOBILE",
                    clientId: clientId,
                    deviceId: deviceId
                }
            };

            const response = await getLoanDetails(data);
            if (response?.data?.loan) {
                setLoan(response.data.loan);
            } else if (response?.data?.product) {
                // Handle if the API returns 'product' instead of 'loan' for template IDs
                setLoan(response.data.product);
            }
        } catch (error) {
            console.error('Error fetching loan details:', error);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchDetails();
        setRefreshing(false);
    };

    if (loading && !refreshing) {
        return (
            <View className="flex-1 items-center justify-center bg-white">
                <ActivityIndicator size="large" color="#008B5C" />
                <Text className="mt-4 text-gray-400">Fetching details from database...</Text>
            </View>
        );
    }

    // Use either API data or fallback to params for initial view
    const loanName = loan?.name || paramName || 'Loan Detail';
    const illustration = getIllustration(loanName);

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style='dark' />
            <HeaderComponent screenTitle={loanName} onPress={() => router.back()} color='black' />

            <ScrollView
                className="flex-1 py-4"
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#008B5C" />}
            >
                {/* Hero Section */}
                <Animated.View entering={FadeInDown.duration(600)} className="px-6 pt-4 mb-2">
                    <LinearGradient
                        colors={['#f0fdf4', '#dcfce7']}
                        className="rounded-[40px] p-8 items-center border border-green-100"
                    >
                        <Image
                            source={illustration}
                            className="w-48 h-48 mb-6"
                            resizeMode="contain"
                        />
                        <Text className="text-headings text-3xl font-extrabold text-center">{loanName}</Text>
                        <Text className="text-textSecondary text-center mt-2 px-4 leading-5">
                            {loan?.memo || loan?.loan_purpose || 'Comprehensive financing solution tailored for your needs.'}
                        </Text>
                    </LinearGradient>
                </Animated.View>

                {/* Info Row */}
                <View className="flex-row px-4 mb-8">
                    <View className="flex-1 p-4 bg-white rounded-3xl items-center shadow-sm border border-gray-50">
                        <View className="bg-green-100 w-10 h-10 rounded-full items-center justify-center mb-2">
                            <Ionicons name="cash-outline" size={20} color="#059669" />
                        </View>
                        <Text className="text-gray-400 text-[10px] font-bold uppercase">Principal</Text>
                        <Text className="text-gray-900 font-bold text-sm text-center">
                            {minLoanAmount && maxLoanAmount
                                ? `$${minLoanAmount} - $${maxLoanAmount}`
                                : `$${(loan?.principal_amount || loan?.amount || 0).toLocaleString()}`}                        
                            </Text>
                    </View>
                    <View className="flex-1 p-4 bg-white rounded-3xl items-center shadow-sm border border-gray-50 mx-2">
                        <View className="bg-blue-100 w-10 h-10 rounded-full items-center justify-center mb-2">
                            <Ionicons name="time-outline" size={20} color="#2563EB" />
                        </View>
                        <Text className="text-gray-400 text-[10px] font-bold uppercase">Terms</Text>
                        <Text className="text-gray-900 font-bold text-sm">
                            {profitRate} %
                            {/* {loan?.installments || '—'} {loan?.repayment_frequency || ''} */}
                        </Text>
                    </View>
                    <View className="flex-1 p-4 bg-white rounded-3xl items-center shadow-sm border border-gray-50">
                        <View className="bg-orange-100 w-10 h-10 rounded-full items-center justify-center mb-2">
                            <Ionicons name="stats-chart" size={20} color="#EA580C" />
                        </View>
                        <Text className="text-gray-400 text-[10px] font-bold uppercase">State</Text>
                        <Text className="text-gray-900 font-bold text-sm uppercase">{loan?.state || 'Template'}</Text>
                    </View>
                </View>

                {/* Details Section */}
                <View className="px-6 space-y-8 pb-10">
                    {/* <View>
                        <Text className="text-headings font-bold text-xl mb-3">Database Information</Text>
                        <View className="bg-gray-50 rounded-2xl p-5 space-y-4">
                            <View className="flex-row justify-between">
                                <Text className="text-gray-500">Loan Product ID</Text>
                                <Text className="text-gray-900 font-bold">#{loan?.loan_product_id || 'N/A'}</Text>
                            </View>
                            <View className="flex-row justify-between">
                                <Text className="text-gray-500">Branch ID</Text>
                                <Text className="text-gray-900 font-bold">{loan?.branch_id || 'Main'}</Text>
                            </View>
                            <View className="flex-row justify-between">
                                <Text className="text-gray-500">Total Payable</Text>
                                <Text className="text-green-600 font-bold">${(loan?.total_amount_payable || 0).toLocaleString()}</Text>
                            </View>
                            <View className="flex-row justify-between">
                                <Text className="text-gray-500">Disbursement</Text>
                                <Text className="text-gray-900 font-bold">{loan?.disbursement_date || 'Pending'}</Text>
                            </View>
                        </View>
                    </View> */}

                    {/* Features (Dynamic or default if missing) */}
                    <View>
                        <Text className="text-headings font-bold text-xl mb-4">Features & Information</Text>
                        <View className="space-y-3">
                            <View className="flex-row items-center bg-gray-50 p-4 rounded-2xl my-2">
                                <View className="w-8 h-8 rounded-full bg-green-500 items-center justify-center">
                                    <Ionicons name="checkmark" size={18} color="white" />
                                </View>
                                <Text className="ml-4 text-gray-700 font-medium flex-1">
                                    {loan?.memo || 'Highly flexible repayment options tailored to your income cycle.'}
                                </Text>
                            </View>
                            <View className="flex-row items-center bg-gray-50 p-4 rounded-2xl">
                                <View className="w-8 h-8 rounded-full bg-blue-500 items-center justify-center">
                                    <Ionicons name="flash" size={18} color="white" />
                                </View>
                                <Text className="ml-4 text-gray-700 font-medium flex-1">Express processing and disbursement.</Text>
                            </View>
                        </View>
                    </View>
                </View>
                <View className="h-24" />
            </ScrollView>

            {/* Fixed Sticky Call to Action */}
            <View className="px-6 pb-8 pt-4 bg-white border-t border-gray-100 shadow-2xl">
                <TouchableOpacity
                    onPress={() => router.push({
                        pathname: '/(loans)/apply',
                        params: { productId: loan?.loan_product_id || loanId, name: loanName, profitRate, minLoanAmount }
                    })}
                    className="bg-greenPrimary rounded-3xl py-5 shadow-lg flex-row items-center justify-center"
                    style={{ elevation: 5, shadowColor: '#008B5C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 }}
                >
                    <Text className="text-white text-xl font-bold">Apply Now</Text>
                    <Ionicons name="arrow-forward" size={22} color="white" style={{ marginLeft: 8 }} />
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}