import HeaderComponent from '@/components/HeaderComponent';
import { useGlobalContext } from '@/context/GlobalProvider';
import { generateXref } from '@/Utils/generateXref';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Calendar, Filter } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
//@ts-ignore
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { getLoanDetails, getLoanPayments } from '../api/loans';

export default function LoanDetailsScreen() {
    const { t } = useTranslation();
    const { loanId, loanData } = useLocalSearchParams();
    const { location, clientId, deviceId } = useGlobalContext();

    console.log("Fetching Load with ID: ", loanId);

    const [loan, setLoan] = useState<any>(loanData ? JSON.parse(loanData as string) : null);
    const [payments, setPayments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    console.log("Loan DEETS: ", loan);

    // Filter Stats
    const [startDate, setStartDate] = useState("2026-01-01");
    const [endDate, setEndDate] = useState("2026-12-31");
    const [paymentLimit, setPaymentLimit] = useState(50);
    const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);
    const [loadingPayments, setLoadingPayments] = useState(false);

    useEffect(() => {
        if (loanId) {
            fetchData();
        }
    }, [loanId]);

    const fetchData = async () => {
        setLoading(true);
        await Promise.all([fetchDetails(), fetchPayments()]);
        setLoading(false);
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([fetchDetails(), fetchPayments()]);
        setRefreshing(false);
    };

    const fetchDetails = async () => {
        try {
            const data = {
                txntimestamp: new Date().toISOString().split('.')[0] + ".000Z",
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "LOANDETAILS",
                    transactionCode: "LOANDETAILS",
                    hostCode: "MOBILE",
                    loanId: String(loanId),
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
                    userAgent: Platform.OS === 'android' ? 'Android' : 'iOS',
                    userAgentVersion: "1.0",
                    channel: "MOBILE",
                    clientId: clientId,
                    deviceId: deviceId
                }
            };

            const response = await getLoanDetails(data);
            if (response?.data?.loan) {
                setLoan(response.data.loan);
            }
        } catch (error) {
            console.error('Error fetching loan details:', error);
        }
    };

    const fetchPayments = async () => {
        setLoadingPayments(true);
        try {
            const data = {
                txntimestamp: new Date().toISOString().split('.')[0] + ".000Z",
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "LOANPAYMENTS",
                    transactionCode: "LOANPAYMENTS",
                    hostCode: "MOBILE",
                    loanId: Number(loanId),
                    limit: paymentLimit,
                    offset: 0,
                    order: "date desc",
                    startDate: startDate,
                    endDate: endDate,
                    fields: [
                        "name",
                        "date",
                        "amount",
                        "payment_type",
                        "principal_paid",
                        "state",
                        "memo",
                        "journal_id"
                    ]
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

            const response = await getLoanPayments(data);
            if (response?.data?.payments) {
                setPayments(response.data.payments);
            }
        } catch (error) {
            console.error('Error fetching payments:', error);
        } finally {
            setLoadingPayments(false);
        }
    };

    const formatCurrency = (amount: number) => {
        return `$${(amount || 0).toLocaleString()}`;
    };

    const renderPaymentItem = ({ item, index }: any) => (
        <Animated.View
            entering={FadeInDown.delay(index * 100)}
            className="bg-white mx-4 mb-3 p-4 rounded-2xl flex-row items-center shadow-sm border border-gray-100"
        >
            <View className={`w-12 h-12 rounded-full items-center justify-center ${item.payment_type === 'disbursement' ? 'bg-blue-100' : 'bg-green-100'}`}>
                <MaterialCommunityIcons
                    name={item.payment_type === 'disbursement' ? 'cash-plus' : 'cash-check'}
                    size={24}
                    color={item.payment_type === 'disbursement' ? '#2563EB' : '#059669'}
                />
            </View>
            <View className="ml-4 flex-1">
                <Text className="text-gray-900 font-bold text-base">{item.memo || t('loan_status.loan_payment')}</Text>
                <Text className="text-gray-500 text-xs">{item.date}</Text>
            </View>
            <View className="items-end">
                <Text className={`font-bold text-base ${item.payment_type === 'disbursement' ? 'text-blue-600' : 'text-green-600'}`}>
                    {item.payment_type === 'disbursement' ? '+' : '-'}{formatCurrency(item.amount)}
                </Text>
                <Text className="text-gray-400 text-[10px]">Balance: {formatCurrency(item.balance)}</Text>
            </View>
        </Animated.View>
    );

    if (loading && !refreshing) {
        return (
            <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
                <ActivityIndicator size="large" color="#008B5C" />
                <Text className="mt-4 text-gray-400 font-medium">Fetching loan details...</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <StatusBar style='dark' />
            <HeaderComponent screenTitle="Loan Details" onPress={() => router.back()} color='black' />

            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#008B5C" />}
            >
                {/* Main Status Card */}
                <Animated.View entering={FadeInUp.duration(600)} className="m-4 bg-white rounded-3xl p-6 shadow-md">
                    <View className="flex-row justify-between items-start mb-6">
                        <View>
                            <Text className="text-gray-500 font-medium text-xs mb-1 uppercase tracking-wider">{loan?.name || 'Personal Loan'}</Text>
                            <Text className="text-gray-900 font-extrabold text-4xl">{formatCurrency(loan?.total_due)}</Text>
                            <Text className="text-gray-400 text-xs mt-1">Outstanding Balance</Text>
                        </View>
                        <View className={`px-4 py-2 rounded-full ${loan?.state === 'active' ? 'bg-green-100' : 'bg-yellow-100'}`}>
                            <Text className={`text-xs font-bold uppercase ${loan?.state === 'active' ? 'text-green-700' : 'text-yellow-700'}`}>
                                {loan?.state || 'Pending'}
                            </Text>
                        </View>
                    </View>

                    <View className="flex-row justify-between pt-4 border-t border-gray-100">
                        <View>
                            <Text className="text-gray-400 text-[10px] uppercase font-bold">Principal</Text>
                            <Text className="text-gray-900 font-bold text-sm">{formatCurrency(loan?.principal_amount)}</Text>
                        </View>
                        <View className="items-center">
                            <Text className="text-gray-400 text-[10px] uppercase font-bold">Profit</Text>
                            <Text className="text-gray-900 font-bold text-sm">{formatCurrency(loan?.profit_amount)}</Text>
                        </View>
                        <View className="items-end">
                            <Text className="text-gray-400 text-[10px] uppercase font-bold">Total Payable</Text>
                            <Text className="text-green-600 font-bold text-sm">{formatCurrency(loan?.total_amount_payable)}</Text>
                        </View>
                    </View>
                </Animated.View>

                {/* Quick Info Grid */}
                <View className="flex-row px-4 space-x-4 mb-6">
                    <View className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-gray-50">
                        <View className="bg-blue-50 w-8 h-8 rounded-full items-center justify-center mb-2">
                            <Ionicons name="calendar-outline" size={16} color="#2563EB" />
                        </View>
                        <Text className="text-gray-500 text-[10px] font-bold">NEXT PAYMENT</Text>
                        <Text className="text-gray-900 font-bold text-sm mt-1">{loan?.next_payment || 'N/A'}</Text>
                    </View>
                    <View className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-gray-50">
                        <View className="bg-purple-50 w-8 h-8 rounded-full items-center justify-center mb-2">
                            <MaterialCommunityIcons name="update" size={16} color="#9333EA" />
                        </View>
                        <Text className="text-gray-500 text-[10px] font-bold">FREQUENCY</Text>
                        <Text className="text-gray-900 font-bold text-sm mt-1 capitalize">{loan?.repayment_frequency || 'Monthly'}</Text>
                    </View>
                    <View className="flex-1 bg-white p-4 rounded-2xl shadow-sm border border-gray-50">
                        <View className="bg-yellow-50 w-8 h-8 rounded-full items-center justify-center mb-2">
                            <Ionicons name="time-outline" size={16} color="#D97706" />
                        </View>
                        <Text className="text-gray-500 text-[10px] font-bold">TERMS</Text>
                        <Text className="text-gray-900 font-bold text-sm mt-1">{loan?.installments || 0} Months</Text>
                    </View>
                </View>

                {/* Repayment Action */}
                <View className="px-4 mb-8">
                    <TouchableOpacity
                        onPress={() => router.push({
                            pathname: '/(loans)/repay',
                            params: {
                                loanId: loanId,
                                productCode: loan?.loan_product_id,
                                loanName: loan?.name,
                                balance: loan?.total_due,
                                nextAmount: loan?.next_payment_amount || 0
                            }
                        })}
                        className="bg-greenPrimary p-5 rounded-3xl flex-row items-center justify-center shadow-lg"
                        style={{ elevation: 5, shadowColor: '#008B5C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 }}
                    >
                        <MaterialCommunityIcons name="send-circle" size={28} color="white" />
                        <Text className="text-white font-bold text-xl ml-3">Make Repayment</Text>
                    </TouchableOpacity>
                </View>

                {/* Payment History (Statement) */}
                <View className="bg-white rounded-t-[40px] pt-8 pb-20 shadow-lg min-h-[400px]">
                    <View className="flex-row justify-between items-center px-8 mb-4">
                        <Text className="text-gray-900 font-extrabold text-2xl">Payment History</Text>
                        <View className="flex-row items-center gap-2">
                            {loadingPayments && <ActivityIndicator size="small" color="#008B5C" />}
                            <TouchableOpacity
                                onPress={() => setIsFilterModalVisible(true)}
                                className="bg-gray-50 p-2 rounded-xl border border-gray-100"
                            >
                                <Filter size={20} color="#008B5C" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View className="mx-8 mb-6 bg-blue-50/50 p-3 rounded-2xl flex-row items-center justify-between border border-blue-100/30">
                        <View className="flex-row items-center">
                            <Calendar size={14} color="#3B82F6" className="mr-2" />
                            <Text className="text-blue-600 text-xs font-bold">
                                {startDate} — {endDate}
                            </Text>
                        </View>
                        <Text className="text-blue-600 text-[10px] font-black uppercase">
                            Limit: {paymentLimit}
                        </Text>
                    </View>

                    {payments.length > 0 ? (
                        payments.map((item, index) => (
                            <View key={item.id || index}>
                                {renderPaymentItem({ item, index })}
                            </View>
                        ))
                    ) : (
                        <View className="items-center justify-center py-20">
                            <View className="bg-gray-50 w-20 h-20 rounded-full items-center justify-center mb-4">
                                <MaterialCommunityIcons name="history" size={40} color="#D1D5DB" />
                            </View>
                            <Text className="text-gray-400 font-medium">No payment history found</Text>
                        </View>
                    )}
                </View>
            </ScrollView>

            {/* Statement Filter Modal */}
            <Modal
                visible={isFilterModalVisible}
                animationType="slide"
                transparent
                onRequestClose={() => setIsFilterModalVisible(false)}
            >
                <View className="flex-1 bg-black/60 justify-end">
                    <Pressable className="absolute inset-0" onPress={() => setIsFilterModalVisible(false)} />

                    <View className="bg-white rounded-t-[40px] p-8 shadow-2xl">
                        <View className="items-center mb-8">
                            <View className="w-12 h-1.5 bg-gray-100 rounded-full mb-6" />
                            <Text className="text-headings font-black text-2xl uppercase tracking-tight">Payment Filters</Text>
                            <Text className="text-gray-400 font-medium text-center mt-1">Refine your payment records</Text>
                        </View>

                        <View className="gap-6 mb-8">
                            <View className="flex-row gap-4">
                                <View className="flex-1">
                                    <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">Start Date</Text>
                                    <View className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3">
                                        <Calendar size={18} color="#9CA3AF" className="mr-2" />
                                        <TextInput
                                            placeholder="YYYY-MM-DD"
                                            value={startDate}
                                            onChangeText={setStartDate}
                                            className="flex-1 text-headings font-bold text-base"
                                            placeholderTextColor="#D1D5DB"
                                        />
                                    </View>
                                </View>
                                <View className="flex-1">
                                    <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">End Date</Text>
                                    <View className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3">
                                        <Calendar size={18} color="#9CA3AF" className="mr-2" />
                                        <TextInput
                                            placeholder="YYYY-MM-DD"
                                            value={endDate}
                                            onChangeText={setEndDate}
                                            className="flex-1 text-headings font-bold text-base"
                                            placeholderTextColor="#D1D5DB"
                                        />
                                    </View>
                                </View>
                            </View>

                            <View>
                                <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">Result Limit</Text>
                                <View className="flex-row gap-2">
                                    {[20, 50, 100, 200].map((val) => (
                                        <TouchableOpacity
                                            key={val}
                                            onPress={() => setPaymentLimit(val)}
                                            className={`flex-1 py-3 rounded-xl border items-center ${paymentLimit === val ? 'bg-green-50 border-greenPrimary' : 'bg-gray-50 border-gray-100'}`}
                                        >
                                            <Text className={`font-bold ${paymentLimit === val ? 'text-greenPrimary' : 'text-gray-400'}`}>{val}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        </View>

                        <TouchableOpacity
                            onPress={() => {
                                setIsFilterModalVisible(false);
                                fetchPayments();
                            }}
                            className="bg-greenPrimary py-5 rounded-3xl shadow-xl shadow-green-100"
                        >
                            <Text className="text-white text-center font-black text-lg uppercase tracking-widest">Apply Filters</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => setIsFilterModalVisible(false)}
                            className="py-4 mt-2"
                        >
                            <Text className="text-gray-400 text-center font-bold">Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}
