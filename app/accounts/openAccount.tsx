import HeaderComponent from '@/components/HeaderComponent';
import { useGlobalContext } from '@/context/GlobalProvider';
import { formatDateForAPI } from '@/Utils/dateFormat';
import { generateXref } from '@/Utils/generateXref';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CheckCircle2, ChevronDown, Search, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
//@ts-ignore
import DateTimePicker from '@react-native-community/datetimepicker';
import { Calendar, DollarSign, RefreshCcw, Repeat } from 'lucide-react-native';
import Animated, { FadeInDown, SlideInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { getAccountTypes, getBranches, openAccount } from '../api/savings';

interface AccountType {
    savings_liability_account_id: any[];
    lock_period_unit: string;
    name: string;
    interest_rate: number;
    id: number;
    lock_period: number;
}

interface Branch {
    code: string;
    city: boolean;
    phone: boolean;
    name: string;
    active: boolean;
    id: number;
    email: boolean;
}

export default function OpenAccountScreen() {
    const { t } = useTranslation();
    const { user, location, clientId, deviceId } = useGlobalContext();
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [accountTypes, setAccountTypes] = useState<AccountType[]>([]);
    const [branches, setBranches] = useState<Branch[]>([]);

    const [selectedAccount, setSelectedAccount] = useState<AccountType | null>(null);
    const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);

    const [showAccountTypeModal, setShowAccountTypeModal] = useState(false);
    const [showBranchModal, setShowBranchModal] = useState(false);
    const [showFrequencyModal, setShowFrequencyModal] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // New Savings Plan States
    const [planAmount, setPlanAmount] = useState('');
    const [planStartDate, setPlanStartDate] = useState(new Date());
    const [planEndDate, setPlanEndDate] = useState(new Date(new Date().setMonth(new Date().getMonth() + 1)));
    const [planFrequency, setPlanFrequency] = useState('monthly');
    const [planInstallmentCount, setPlanInstallmentCount] = useState(1);

    const [showStartDatePicker, setShowStartDatePicker] = useState(false);
    const [showEndDatePicker, setShowEndDatePicker] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const frequencies = [
        { id: 'daily', name: t('accounts.daily') },
        { id: 'weekly', name: t('accounts.weekly') },
        { id: 'monthly', name: t('accounts.monthly') },
    ];

    const excludedAccounts = [
        "Tooko Daily Installment Savintogs",
        "MUQ-KM4-Client Repayment A/C"
    ];

    const isSavingPlanAccount = selectedAccount?.name.toLowerCase().includes('taran') ||
        selectedAccount?.name.toLowerCase().includes('tooko');

    useEffect(() => {
        fetchInitialData();
    }, []);

    const computeInstallments = () => {
        if (!planStartDate || !planEndDate || !planFrequency) return;

        const start = new Date(planStartDate);
        const end = new Date(planEndDate);

        if (end <= start) {
            setPlanInstallmentCount(0);
            return;
        }

        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        let installments = 0;
        if (planFrequency === 'daily') {
            installments = diffDays;
        } else if (planFrequency === 'weekly') {
            installments = Math.floor(diffDays / 7);
        } else if (planFrequency === 'monthly') {
            installments = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
            if (end.getDate() < start.getDate()) {
                installments--;
            }
        }

        setPlanInstallmentCount(installments > 0 ? installments : 1);
    };

    useEffect(() => {
        computeInstallments();
    }, [planStartDate, planEndDate, planFrequency]);

    const fetchInitialData = async () => {
        setLoading(true);
        await Promise.all([fetchAccountTypes(), fetchBranches()]);
        setLoading(false);
    };

    const handleRefresh = async () => {
        setRefreshing(true);
        await Promise.all([fetchAccountTypes(), fetchBranches()]);
        setRefreshing(false);
        Toast.show({
            type: 'success',
            text1: t('common_phrases.success'),
            text2: t('accounts.refresh_success') || 'Data refreshed successfully'
        });
    };

    const fetchAccountTypes = async () => {
        try {
            const data = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "SAVINGSTYPES",
                    transactionCode: "SAVINGSTYPES",
                    hostCode: "MOBILE",
                    limit: 50,
                    offset: 0,
                    fields: ["name", "interest_rate", "lock_period", "lock_period_unit", "savings_liability_account_id"]
                },
                channelDetails: {
                    host: Platform.OS === 'ios' ? 'iOS' : 'Android',
                    geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
                    userAgent: Platform.OS,
                    userAgentVersion: '1.0',
                    channel: "MOBILE",
                    clientId: clientId,
                    deviceId: deviceId
                }
            };
            const response = await getAccountTypes(data);
            if (response.data?.account_types) {
                const filtered = response.data.account_types.filter((acct: AccountType) => acct.id !== 11);
                setAccountTypes(filtered);
            }
        } catch (error) {
            console.error('Error fetching account types:', error);
        }
    };

    const fetchBranches = async () => {
        try {
            const data = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "LOANBRANCHES",
                    transactionCode: "LOANBRANCHES",
                    hostCode: "MOBILE",
                    limit: 50,
                    offset: 0,
                    fields: ["name", "code", "city", "phone", "email", "active"],
                    activeOnly: true
                },
                channelDetails: {
                    host: Platform.OS === 'ios' ? 'iOS' : 'Android',
                    geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
                    userAgent: Platform.OS,
                    userAgentVersion: '1.0',
                    channel: "MOBILE",
                    clientId: clientId,
                    deviceId: deviceId
                }
            };
            const response = await getBranches(data);
            if (response.data?.branches) {
                setBranches(response.data.branches);
            }
        } catch (error) {
            console.error('Error fetching branches:', error);
        }
    };

    const handleOpenAccount = async () => {
        if (!selectedAccount || !selectedBranch) {
            Toast.show({
                type: 'error',
                text1: t('common_phrases.required_fields'),
                text2: t('accounts.select_fields_error')
            });
            return;
        }

        setSubmitting(true);
        try {
            const date = new Date();
            const formattedDate = formatDateForAPI(date);
            const data = {
                txntimestamp: new Date().toISOString(),
                xref: generateXref(),
                transactionDetails: {
                    direction: "0200",
                    transactionType: "OPENSAVINGS",
                    transactionCode: "OPENSAVINGS",
                    hostCode: "MOBILE",
                    partnerId: parseInt(user?.userId || "0"),
                    phoneNumber: user?.phoneNumber,
                    accountTypeId: selectedAccount.id,
                    branchId: selectedBranch.id,
                    openingDate: formattedDate,
                    planSource: "type",
                    ...(isSavingPlanAccount && {
                        planAmount: parseFloat(planAmount) || 0,
                        planStartDate: formatDateForAPI(planStartDate),
                        planEndDate: formatDateForAPI(planEndDate),
                        planFrequency: planFrequency,
                        planInstallmentCount: planInstallmentCount,
                    })
                },
                channelDetails: {
                    host: Platform.OS === 'ios' ? 'iOS' : 'Android',
                    geolocation: `${location.latitude || '-1.2921'},${location.longitude || '36.8219'}`,
                    userAgent: Platform.OS,
                    userAgentVersion: '1.0',
                    channel: "MOBILE",
                    clientId: clientId,
                    deviceId: deviceId
                }
            };

            console.log("Opening Account With Data: ", data)

            const response = await openAccount(data);
            console.log("Opening Account Response: ", response)

            if (response.data?.response_code === "00" || response.data?.response === "Success") {
                Toast.show({
                    type: 'success',
                    text1: t('common_phrases.success'),
                    text2: t('accounts.success_opened')
                });
                router.replace('/(tabs)');
            } else {
                throw new Error(response.data?.error_data || response.data?.message || t('accounts.error_failed_open'));
            }
        } catch (error: any) {
            console.error('Error opening account:', error);
            Toast.show({
                type: 'error',
                text1: t('common_phrases.error'),
                text2: error.message || t('accounts.error_failed_open')
            });
        } finally {
            setSubmitting(false);
        }
    };

    const filteredAccountTypes = accountTypes.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredBranches = branches.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const SelectionModal = ({
        visible,
        onClose,
        data,
        onSelect,
        title,
        placeholder,
        selectedId
    }: {
        visible: boolean,
        onClose: () => void,
        data: any[],
        onSelect: (item: any) => void,
        title: string,
        placeholder: string,
        selectedId?: any
    }) => (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black/50 justify-end">
                <Animated.View
                    entering={SlideInDown}
                    className="bg-white rounded-t-3xl h-[80%] px-6 pt-6 pb-12"
                >
                    <View className="flex-row justify-between items-center mb-6">
                        <Text className="text-2xl font-bold text-headings">{title}</Text>
                        <TouchableOpacity onPress={onClose} className="p-2 bg-gray-100 rounded-full">
                            <X size={20} color="#666" />
                        </TouchableOpacity>
                    </View>

                    <View className="flex-row items-center bg-gray-100 rounded-xl px-4 py-3 mb-6">
                        <Search size={20} color="#999" />
                        <TextInput
                            placeholder={placeholder}
                            className="flex-1 ml-2 text-base"
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                        />
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
                        {data.map((item) => (
                            <TouchableOpacity
                                key={item.id}
                                onPress={() => {
                                    onSelect(item);
                                    onClose();
                                    setSearchQuery('');
                                }}
                                className="border-b border-gray-100 py-4 flex-row justify-between items-center"
                            >
                                <View className="flex-1">
                                    <Text className="text-lg font-semibold text-textPrimary">
                                        {item.name.replace(/^MUQ-KM4-Client/, '').trim()}
                                    </Text>
                                    {item.interest_rate !== undefined && (
                                        <Text className="text-blue-600 text-[10px] font-black uppercase mt-1">
                                            {t('accounts.profit_and_lock', { rate: item.interest_rate, lock: item.lock_period, unit: item.lock_period_unit })}
                                        </Text>
                                    )}
                                </View>
                                {selectedId === item.id && (
                                    <CheckCircle2 size={24} color="#008B5C" />
                                )}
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
            <HeaderComponent screenTitle={t('accounts.open_new_account')} onPress={() => router.back()} color='black' />

            {loading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="large" color="#008B5C" />
                </View>
            ) : (
                <View className="flex-1">
                    <ScrollView
                        className="flex-1 px-6 pt-4"
                        showsVerticalScrollIndicator={false}
                    >
                        <Animated.View entering={FadeInDown.duration(500)}>
                            <View className="flex-row justify-between items-center mb-2">
                                <Text className="text-headings text-3xl font-bold">{t('accounts.configure_account')}</Text>
                                <TouchableOpacity onPress={handleRefresh} className="p-2">
                                    <RefreshCcw size={20} color="#008B5C" />
                                </TouchableOpacity>
                            </View>
                            <Text className="text-textSecondary text-lg mb-8">{t('accounts.choose_account_settings')}</Text>

                            {/* Account Type Selector */}
                            <View className="mb-6">
                                <View className="flex-row justify-between items-center mb-3">
                                    <Text className="text-headings font-bold text-lg">{t('accounts.account_type')}</Text>
                                    <TouchableOpacity onPress={fetchAccountTypes}>
                                        <Text className="text-greenPrimary text-sm font-semibold">{t('accounts.refresh')}</Text>
                                    </TouchableOpacity>
                                </View>
                                <TouchableOpacity
                                    onPress={() => setShowAccountTypeModal(true)}
                                    className="bg-white border border-gray-200 rounded-2xl px-5 py-5 flex-row items-center justify-between"
                                    style={{ elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10 }}
                                >
                                    <View>
                                        <Text className={`text-lg ${selectedAccount ? 'text-textPrimary font-semibold' : 'text-gray-400'}`}>
                                            {selectedAccount ? selectedAccount.name.replace(/^MUQ-KM4-Client/, '').trim() : t('accounts.select_account_type')}
                                        </Text>
                                        {selectedAccount && (
                                            <Text className="text-sm text-greenPrimary mt-1">
                                                {t('accounts.profit_rate_with_value', { rate: selectedAccount.interest_rate })}
                                            </Text>
                                        )}
                                    </View>
                                    <ChevronDown size={24} color="#999" />
                                </TouchableOpacity>
                            </View>

                            {/* Branch Selector */}
                            <View className="mb-6">
                                <View className="flex-row justify-between items-center mb-3">
                                    <Text className="text-headings font-bold text-lg">{t('accounts.home_branch')}</Text>
                                    <TouchableOpacity onPress={fetchBranches}>
                                        <Text className="text-greenPrimary text-sm font-semibold">{t('accounts.refresh')}</Text>
                                    </TouchableOpacity>
                                </View>
                                <TouchableOpacity
                                    onPress={() => setShowBranchModal(true)}
                                    className="bg-white border border-gray-200 rounded-2xl px-5 py-5 flex-row items-center justify-between"
                                    style={{ elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10 }}
                                >
                                    <Text className={`text-lg ${selectedBranch ? 'text-textPrimary font-semibold' : 'text-gray-400'}`}>
                                        {selectedBranch ? selectedBranch.name : t('accounts.select_your_branch')}
                                    </Text>
                                    <ChevronDown size={24} color="#999" />
                                </TouchableOpacity>
                            </View>

                            {/* Savings Plan Section */}
                            {isSavingPlanAccount && (
                                <View className="mb-10">
                                    <Text className="text-headings font-bold text-2xl mb-6">{t('accounts.plan_details')}</Text>

                                    {/* Plan Amount */}
                                    <View className="mb-6">
                                        <Text className="text-headings font-semibold text-base mb-2">{t('accounts.plan_amount')}</Text>
                                        <View className="bg-white border border-gray-200 rounded-2xl px-5 flex-row items-center">
                                            <DollarSign size={20} color="#999" />
                                            <TextInput
                                                className="flex-1 py-4 ml-2 text-lg font-semibold text-textPrimary"
                                                placeholder={t('accounts.plan_amount_placeholder')}
                                                keyboardType="numeric"
                                                value={planAmount}
                                                onChangeText={setPlanAmount}
                                            />
                                        </View>
                                    </View>

                                    {/* Dates */}
                                    <View className="flex-row gap-4 mb-6">
                                        <View className="flex-1">
                                            <Text className="text-headings font-semibold text-base mb-2">{t('accounts.plan_start_date')}</Text>
                                            <TouchableOpacity
                                                onPress={() => setShowStartDatePicker(true)}
                                                className="bg-white border border-gray-200 rounded-2xl p-4 flex-row items-center justify-between"
                                            >
                                                <Calendar size={20} color="#008B5C" />
                                                <Text className="text-textPrimary font-medium ml-2">
                                                    {planStartDate.toLocaleDateString()}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                        <View className="flex-1">
                                            <Text className="text-headings font-semibold text-base mb-2">{t('accounts.plan_end_date')}</Text>
                                            <TouchableOpacity
                                                onPress={() => setShowEndDatePicker(true)}
                                                className="bg-white border border-gray-200 rounded-2xl p-4 flex-row items-center justify-between"
                                            >
                                                <Calendar size={20} color="#008B5C" />
                                                <Text className="text-textPrimary font-medium ml-2">
                                                    {planEndDate.toLocaleDateString()}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>

                                    {showStartDatePicker && (
                                        <DateTimePicker
                                            value={planStartDate}
                                            mode="date"
                                            minimumDate={new Date()}
                                            onChange={(event, date) => {
                                                setShowStartDatePicker(false);
                                                if (date) setPlanStartDate(date);
                                            }}
                                        />
                                    )}

                                    {showEndDatePicker && (
                                        <DateTimePicker
                                            value={planEndDate}
                                            mode="date"
                                            minimumDate={new Date(planStartDate.getTime() + 86400000)}
                                            onChange={(event, date) => {
                                                setShowEndDatePicker(false);
                                                if (date) setPlanEndDate(date);
                                            }}
                                        />
                                    )}

                                    {/* Frequency and Installments */}
                                    <View className="flex-row gap-4 mb-6">
                                        <View className="flex-1">
                                            <Text className="text-headings font-semibold text-base mb-2">{t('accounts.plan_frequency')}</Text>
                                            <TouchableOpacity
                                                onPress={() => setShowFrequencyModal(true)}
                                                className="bg-white border border-gray-200 rounded-2xl p-4 flex-row items-center justify-between"
                                            >
                                                <Repeat size={20} color="#008B5C" />
                                                <Text className="text-textPrimary font-medium ml-2 capitalize">
                                                    {t(`accounts.${planFrequency.toLowerCase()}`)}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                        <View className="flex-1">
                                            <Text className="text-headings font-semibold text-base mb-2">{t('accounts.plan_installment_count')}</Text>
                                            <View className="bg-gray-100 border border-gray-200 rounded-2xl p-4 flex-row items-center justify-center">
                                                <Text className="text-headings font-bold text-lg">
                                                    {planInstallmentCount}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>
                                </View>
                            )}

                            {/* Info Card */}
                            <View className="bg-green-50 rounded-2xl p-5 mb-10 border border-green-100">
                                <Text className="text-green-800 font-bold text-lg mb-2">{t('common_phrases.note')}</Text>
                                <Text className="text-green-700 leading-6">
                                    {t('accounts.note_content')}
                                </Text>
                            </View>
                        </Animated.View>
                    </ScrollView>

                    <View className="px-6 pb-8 pt-4 bg-white border-t border-gray-100">
                        <TouchableOpacity
                            onPress={handleOpenAccount}
                            disabled={submitting || !selectedAccount || !selectedBranch}
                            className={`rounded-2xl py-5 items-center justify-center flex-row ${submitting || !selectedAccount || !selectedBranch ? 'bg-gray-300' : 'bg-greenPrimary'}`}
                            style={{ elevation: 4, shadowColor: '#008B5C', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12 }}
                        >
                            {submitting ? (
                                <ActivityIndicator color="white" />
                            ) : (
                                <Text className="text-white text-xl font-bold">{t('accounts.open_savings_account')}</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            )}

            {/* Modals */}
            <SelectionModal
                visible={showAccountTypeModal}
                onClose={() => { setShowAccountTypeModal(false); setSearchQuery(''); }}
                data={filteredAccountTypes}
                onSelect={setSelectedAccount}
                title={t('accounts.account_types_title')}
                placeholder={t('accounts.search_account_types')}
                selectedId={selectedAccount?.id}
            />

            <SelectionModal
                visible={showBranchModal}
                onClose={() => { setShowBranchModal(false); setSearchQuery(''); }}
                data={filteredBranches}
                onSelect={setSelectedBranch}
                title={t('accounts.select_branch_title')}
                placeholder={t('accounts.search_branches')}
                selectedId={selectedBranch?.id}
            />

            <SelectionModal
                visible={showFrequencyModal}
                onClose={() => setShowFrequencyModal(false)}
                data={frequencies}
                onSelect={(item) => setPlanFrequency(item.id)}
                title={t('accounts.select_frequency')}
                placeholder={t('accounts.search_frequency') || 'Search frequency...'}
                selectedId={planFrequency}
            />
        </SafeAreaView>
    );
}