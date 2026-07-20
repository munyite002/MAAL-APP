import { ussdSavingsDeposit } from '@/app/api/payment';
import { accountStatement, fetchSavingsAccounts, savingsAccountDetails, savingsDeposit, savingsTransfer, savingsWithdraw } from '@/app/api/savings';
import HeaderComponent from '@/components/HeaderComponent';
import LayeredBalanceCard from '@/components/LayeredVirtualCard';
import { useGlobalContext } from '@/context/GlobalProvider';
import { generateXref } from "@/Utils/generateXref";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import { ArrowDownRight, ArrowUpLeft, Banknote, Calendar, Filter, History, Plus, Search, Send, Wallet } from "lucide-react-native";
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import CountryPicker, { Country,CountryCode, } from 'react-native-country-picker-modal';
import { ActivityIndicator, Alert, Linking, Modal, Platform, Pressable, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AccountDetails() {
  const { t } = useTranslation();
  const { user, location, clientId, deviceId, savedCountry } = useGlobalContext();
  const { accountId, initialAction } = useLocalSearchParams<{ accountId: string, initialAction?: string }>();
console.log("accountId", accountId)
  const [query, setQuery] = useState("");
  const [account, setAccount] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStatement, setLoadingStatement] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Modal states
  const [modalType, setModalType] = useState<'deposit' | 'withdraw' | 'transfer' | null>(
    (initialAction === 'deposit' || initialAction === 'withdraw' || initialAction === 'transfer') ? initialAction : null
  );
  console.log("phonenumber", user?.phoneNumber)
  console.log("savedCountry", savedCountry.callingCode)
  const rawPhoneNumber = user?.phoneNumber?.replace(`${savedCountry?.callingCode}`, '');
  console.log("rawPhoneNumber", rawPhoneNumber)
  const [amount, setAmount] = useState('');
  const [phoneNumber, setPhoneNumber] = useState(rawPhoneNumber || '');
  const [notes, setNotes] = useState('');
  const [destAccountId, setDestAccountId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'ussd'>('ussd');
  const [actionLoading, setActionLoading] = useState(false);
  // Country Picker
      const [countryCode, setCountryCode] = useState<CountryCode>(
              savedCountry.cca2 as CountryCode
          );
      const [callingCode, setCallingCode] = useState(
          savedCountry.callingCode  
      );

      const onSelectCountry = (country: Country) => {
              setCountryCode(country.cca2);
              setCallingCode(country.callingCode[0]);
          };
  const [amountError, setAmountError] = useState<string | null>(null);
  const [allAccounts, setAllAccounts] = useState<any[]>([]);
  const [transferMode, setTransferMode] = useState<'own' | 'others'>('others');
  const [showAccountSelector, setShowAccountSelector] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);

  // Statement Filters
  const [startDate, setStartDate] = useState("2026-01-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [statementLimit, setStatementLimit] = useState(20);
  const [isFilterModalVisible, setIsFilterModalVisible] = useState(false);

  const fetchAccountDetails = async () => {
    try {
      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "SAVINGSDETAILS",
          transactionCode: "SAVINGSDETAILS",
          hostCode: "MOBILE",
          accountId: accountId,
          fields: [
            "name",
            "partner_id",
            "balance",
            "state",
            "account_type_id",
            "branch_id",
            "opening_date",
            "maturity_date",
            "locked_until_date",
            "currency_id",
            "plan_amount",
            "plan_start_date",
            "plan_end_date",
            "plan_frequency",
            "plan_installment_count"
          ]
        },
        channelDetails: {
          host: Platform.OS === 'ios' ? 'iOS' : 'Android',
          geolocation: "1.2921, 36.8219",
          userAgent: Platform.OS,
          userAgentVersion: "1.0",
          channel: "MOBILE",
          clientId: clientId,
          deviceId: deviceId
        }
      };

      console.log("Fetching Account Details With Data: ", data)

      const response = await savingsAccountDetails(data);
      if (response && response.data) {
        setAccount(response.data.account_details);
      }

      console.log("Response: ", response)
    } catch (error) {
      console.log('Error fetching account details:', error);
      Alert.alert(t('common_phrases.error'), t('accounts.error_fetching_details'));
    }
  };

  const fetchUserAccounts = async () => {
    try {
      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "LISTSAVINGS",
          transactionCode: "LISTSAVINGS",
          hostCode: "MOBILE",
          limit: 50,
          offset: 0,
          order: "name asc",
          fields: [
            "name",
            "partner_id",
            "balance",
            "state",
            "account_type_id",
            "branch_id",
            "opening_date",
            "maturity_date",
            "locked_until_date",
            "currency_id",
            "plan_amount",
            "plan_start_date",
            "plan_end_date",
            "plan_frequency",
            "plan_installment_count"
          ],
          customerId: String(user?.userId)
        },
        channelDetails: {
          host: Platform.OS === 'ios' ? 'iOS' : 'Android',
          geolocation: `${location.latitude || '1.2921'}, ${location.longitude || '36.8219'}`,
          userAgent: Platform.OS === 'android' ? 'Android' : 'iOS',
          userAgentVersion: "1.0",
          channel: "MOBILE",
          clientId: clientId,
          deviceId: deviceId
        }
      };
      const response = await fetchSavingsAccounts(data);
      if (response && response.data?.accounts) {
        // Filter out the current account from the destination options
        setAllAccounts(response.data.accounts.filter((acc: any) => String(acc.id) !== String(accountId)));
      }
    } catch (error) {
      console.log('Error fetching user accounts:', error);
    }
  };

  const getAccountStatement = async () => {
    setLoadingStatement(true);
    try {
      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "SAVINGSSTATEMENT",
          transactionCode: "SAVINGSSTATEMENT",
          hostCode: "MOBILE",
          savingsAccountId: Number(accountId),
          limit: statementLimit,
          offset: 0,
          order: "date desc",
          startDate: startDate,
          endDate: endDate
        },
        channelDetails: {
          host: "MOBILE",
          geolocation: `${location.latitude || '1.2921'}, ${location.longitude || '36.8219'}`,
          userAgent: Platform.OS === 'android' ? 'Android' : 'iOS',
          userAgentVersion: "1.0",
          channel: "MOBILE",
          clientId: clientId,
          deviceId: deviceId
        }
      };

      const response = await accountStatement(data);
      if (response && response.data) {
        // Consolidate deposits and withdrawals into one list
        const deps = (response.data.deposits || []).map((d: any) => ({ ...d, type: 'Deposit' }));
        const withs = (response.data.withdrawals || []).map((w: any) => ({ ...w, type: 'Withdrawal' }));
        const all = [...deps, ...withs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setTransactions(all);
      }
    } catch (error) {
      console.error('Error fetching account statement:', error);
    } finally {
      setLoadingStatement(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchAccountDetails(), getAccountStatement(), fetchUserAccounts()]);
    setRefreshing(false);
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchAccountDetails(), getAccountStatement(), fetchUserAccounts()]);
      setLoading(false);
    };
    init();
  }, [accountId]);

  const handleAction = async () => {
    const numAmount = Number(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      Alert.alert(t('common_phrases.error'), t('accounts.invalid_amount'));
      return;
    }

    if (modalType === 'withdraw' && numAmount > (account.balance || 0)) {
      setAmountError(t('accounts.insufficient_funds'));
      return;
    }

    setActionLoading(true);
    // Combine country code and phone number
    const formattedPhone = `${callingCode}${phoneNumber.startsWith('0') ? phoneNumber.slice(1) : phoneNumber}`;
    try {
      const baseData = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        channelDetails: {
          host: Platform.OS === 'ios' ? 'iOS' : 'Android',
          geolocation: "1.2921, 36.8219",
          userAgent: Platform.OS,
          userAgentVersion: "1.0",
          channel: "MOBILE",
          clientId: clientId,
          deviceId: deviceId
        }
      };

      let response;
      if (modalType === 'deposit') {
        if (paymentMethod === 'ussd') {
          response = await ussdSavingsDeposit({
            txntimestamp: new Date().toISOString(),
            xref: `USSD_SAVINGS_${generateXref()}`,
            transactionDetails: {
              direction: "0200",
              transactionType: "USSD_SAVINGSDEPOSIT",
              transactionCode: "USSD_SAVINGSDEPOSIT",
              hostCode: "USSD",
              savingsAccountId: Number(accountId),
              accountTypeId: `${account.account_type_id?.[0]}`,
              phoneNumber: formattedPhone,
              amount: amount,
              currency: account.currency_id?.[1] || "USD",
              paymentMethod: "USSD",
              notes: notes || "Monthly savings via USSD"
            },
            channelDetails: {
              host: "USSD_GATEWAY",
              geolocation: "1.2921, 36.8219",
              userAgent: Platform.OS,
              userAgentVersion: "1.0",
              channel: "USSD",
              clientId: clientId,
              deviceId: deviceId
            }
          });
        } else {
          response = await savingsDeposit({
            ...baseData,
            transactionDetails: {
              direction: "0200",
              transactionType: "SAVINGSDEPOSIT",
              transactionCode: "SAVINGSDEPOSIT",
              hostCode: "MOBILE",
              savingsAccountId: Number(accountId),
              phoneNumber: formattedPhone,
              amount: numAmount,
              journalId: 7,
              paymentMethod: "cash",
              paymentReference: generateXref(),
              notes: notes || "Deposit",
              depositDate: new Date().toISOString().split('T')[0]
            }
          });
        }
      } else if (modalType === 'withdraw') {
        response = await savingsWithdraw({
          ...baseData,
          transactionDetails: {
            direction: "0200",
            transactionType: "SAVINGSWITHDRAWAL",
            transactionCode: "SAVINGSWITHDRAWAL",
            hostCode: "MOBILE",
            savingsAccountId: Number(accountId),
            phoneNumber: formattedPhone,
            amount: numAmount,
            journalId: 7,
            paymentMethod: "cash",
            paymentReference: generateXref(),
            notes: notes || "Withdrawal",
            withdrawalDate: new Date().toISOString().split('T')[0]
          }
        });
        
        console.log("withdrawal response", JSON.stringify(response, null, 2));
      } else if (modalType === 'transfer') {
        response = await savingsTransfer({
          ...baseData,
          transactionDetails: {
            direction: "0200",
            transactionType: "SAVINGSTRANSFER",
            transactionCode: "SAVINGSTRANSFER",
            hostCode: "MOBILE",
            sourceAccountId: Number(accountId),
            destinationAccountId: Number(destAccountId),
            amount: numAmount,
            transferDate: new Date().toISOString().split('T')[0],
            paymentMethod: "internal",
            notes: notes || "Transfer",
            journalId: 7,
            sourceLiabilityAccountId: 101,
            destinationLiabilityAccountId: 101
          }
        });
      }

      if (response) {
        console.log("Response Data MODAL: ", response);
        const ussdCode = response.ussd_code || response.data?.ussd_code;

        if (ussdCode) {
          const encodedCode = ussdCode.replace(/#/g, '%23');
          Linking.openURL(`tel:${encodedCode}`);
        }

        const successMsg = (modalType === 'deposit' && paymentMethod === 'ussd')
          ? (ussdCode
            ? t('accounts.ussd_opening_dialer')
            : t('accounts.ussd_initiated'))
          : t('accounts.transaction_successful');
        Alert.alert(t('common_phrases.success'), successMsg);
        setModalType(null);
        setAmount('');
        setPhoneNumber('');
        setNotes('');
        setDestAccountId('');
        onRefresh();
      }
    } catch (error: any) {
      console.error(`Error during ${modalType}:`, error);
      const errorData = error.response?.data?.error_data || error.response?.data?.message || t('accounts.transaction_failed');

      if (error.response?.status === 400 && errorData.toLowerCase().includes('balance')) {
        setAmountError(t('accounts.insufficient_funds'));
      }

      Alert.alert(t('common_phrases.error'), errorData);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#008B5C" />
        <Text className="mt-4 text-gray-500 font-medium">{t('common_phrases.loading')}</Text>
      </View>
    );
  }

  if (!account) return null;

  const filteredTransactions = transactions.filter(tx =>
    tx.name?.toLowerCase().includes(query.toLowerCase()) ||
    tx.reference?.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <StatusBar style="dark" />
      <SafeAreaView className="flex-1 bg-white" edges={['top']}>
        <HeaderComponent onPress={() => router.back()} color='black' />

        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Main Card Section */}
          <View className="px-5 pt-4 pb-6">
            <LayeredBalanceCard
              name={account.name}
              balance={`${account.currency_id?.[1] || '$'} ${account.balance || '0.00'}`}
              accountNumber={account.account_number || account.partner_id?.[1] || "—"}
              accountTypeLabel={account.account_type_id?.[1] || t('dashboard.more_quick_actions.Savings')}
              accountId={account.id}
            />
          </View>

          {/* Quick Actions Bar */}
          <View className="px-5 mb-8">
            <View className="flex-row justify-between bg-gray-50 rounded-3xl p-2 border border-gray-100">
              <TouchableOpacity
                onPress={() => setModalType('deposit')}
                className="flex-1 items-center py-4 bg-white rounded-2xl shadow-sm border border-gray-100 mx-1"
              >
                <View className="bg-green-100 p-2 rounded-xl mb-2">
                  <Plus size={24} color="#008B5C" strokeWidth={3} />
                </View>
                <Text className="text-headings font-bold text-xs">{t('accounts.deposit')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setModalType('withdraw')}
                className="flex-1 items-center py-4 bg-white rounded-2xl shadow-sm border border-gray-100 mx-1"
              >
                <View className="bg-amber-100 p-2 rounded-xl mb-2">
                  <Banknote size={24} color="#F59E0B" strokeWidth={2.5} />
                </View>
                <Text className="text-headings font-bold text-xs">{t('accounts.withdraw')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setModalType('transfer')}
                className="flex-1 items-center py-4 bg-white rounded-2xl shadow-sm border border-gray-100 mx-1"
              >
                <View className="bg-blue-100 p-2 rounded-xl mb-2">
                  <Send size={24} color="#3B82F6" strokeWidth={2.5} />
                </View>
                <Text className="text-headings font-bold text-xs">{t('accounts.transfer')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Account Details Info */}
          <View className="px-5 mb-8">
            <Text className="text-headings font-bold text-lg mb-4">{t('accounts.account_info')}</Text>
            <View className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
              <View className="flex-row justify-between p-4 border-b border-gray-50">
                <Text className="text-gray-500 font-medium">{t('accounts.status')}</Text>
                <View className="bg-emerald-100 px-3 py-1 rounded-full">
                  <Text className="text-emerald-700 font-bold text-xs uppercase">{account.state}</Text>
                </View>
              </View>
              <View className="flex-row justify-between p-4 border-b border-gray-50">
                <Text className="text-gray-500 font-medium">{t('accounts.opened_on')}</Text>
                <Text className="text-headings font-bold">{account.opening_date}</Text>
              </View>
              <View className="flex-row justify-between p-4">
                <Text className="text-gray-500 font-medium">{t('accounts.branch')}</Text>
                <Text className="text-headings font-bold">{account.branch_id?.[1] || "—"}</Text>
              </View>
            </View>
          </View>

          {/* Savings Plan Details */}
          {account.plan_amount > 0 && (
            <View className="px-5 mb-8">
              <Text className="text-headings font-bold text-lg mb-4">{t('accounts.plan_details')}</Text>
              <View className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
                <View className="flex-row justify-between p-4 border-b border-gray-50">
                  <Text className="text-gray-500 font-medium">{t('accounts.plan_amount')}</Text>
                  <Text className="text-headings font-bold">{account.currency_id?.[1] || '$'} {account.plan_amount}</Text>
                </View>
                <View className="flex-row justify-between p-4 border-b border-gray-50">
                  <Text className="text-gray-500 font-medium">{t('accounts.plan_frequency')}</Text>
                  <Text className="text-headings font-bold capitalize">{t(`accounts.${account.plan_frequency}`) || account.plan_frequency}</Text>
                </View>
                <View className="flex-row justify-between p-4 border-b border-gray-50">
                  <Text className="text-gray-500 font-medium">{t('accounts.plan_start_date')}</Text>
                  <Text className="text-headings font-bold">{account.plan_start_date}</Text>
                </View>
                <View className="flex-row justify-between p-4 border-b border-gray-50">
                  <Text className="text-gray-500 font-medium">{t('accounts.plan_end_date')}</Text>
                  <Text className="text-headings font-bold">{account.plan_end_date}</Text>
                </View>
                <View className="flex-row justify-between p-4">
                  <Text className="text-gray-500 font-medium">{t('accounts.plan_installment_count')}</Text>
                  <Text className="text-headings font-bold">{account.plan_installment_count}</Text>
                </View>
              </View>
            </View>
          )}

          {/* Transaction History */}
          <View className="px-5 pb-12">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-headings font-extrabold text-2xl">{t('accounts.transaction_history')}</Text>
              <View className="flex-row items-center gap-2">
                {loadingStatement && <ActivityIndicator size="small" color="#008B5C" />}
                <TouchableOpacity
                  onPress={() => setIsFilterModalVisible(true)}
                  className="bg-gray-50 p-2 rounded-xl border border-gray-100"
                >
                  <Filter size={20} color="#008B5C" />
                </TouchableOpacity>
              </View>
            </View>

            <View className="mb-4 bg-blue-50/50 p-3 rounded-2xl flex-row items-center justify-between border border-blue-100/30">
              <View className="flex-row items-center">
                <Calendar size={14} color="#3B82F6" className="mr-2" />
                <Text className="text-blue-600 text-xs font-bold">
                  {startDate} — {endDate}
                </Text>
              </View>
              <Text className="text-blue-600 text-[10px] font-black uppercase">
                Limit: {statementLimit}
              </Text>
            </View>

            <View className="mb-6">
              <View className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-4 py-3">
                <Search size={20} color="#9CA3AF" />
                <TextInput
                  placeholder={t('common_phrases.search')}
                  value={query}
                  onChangeText={setQuery}
                  className="flex-1 ml-3 text-headings font-medium"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>

            {filteredTransactions.length > 0 ? (
              filteredTransactions.map((tx, index) => (
                <View
                  key={index}
                  className="bg-white rounded-2xl p-4 mb-3 border border-gray-50 flex-row items-center shadow-sm"
                  style={{ elevation: 1 }}
                >
                  <View className={`w-12 h-12 rounded-full items-center justify-center mr-4 ${tx.type === 'Deposit' ? 'bg-green-50' : 'bg-red-50'}`}>
                    {tx.type === 'Deposit' ? (
                      <ArrowDownRight size={22} color="#008B5C" strokeWidth={3} />
                    ) : (
                      <ArrowUpLeft size={22} color="#EF4444" strokeWidth={3} />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-headings font-bold text-base" numberOfLines={1}>{tx.name || tx.type}</Text>
                    <Text className="text-gray-400 text-xs mt-0.5">{tx.date || tx.create_date}</Text>
                  </View>
                  <View className="items-end">
                    <Text className={`font-black text-lg ${tx.type === 'Deposit' ? 'text-greenPrimary' : 'text-red-500'}`}>
                      {tx.type === 'Deposit' ? '+' : '-'} {account.currency_id?.[1] || '$'}{tx.amount}
                    </Text>
                    <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">
                      {tx.reference || tx.id}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <View className="items-center justify-center py-12 bg-gray-50/50 rounded-3xl border border-dashed border-gray-200">
                <View className="bg-white p-4 rounded-full shadow-sm mb-4">
                  <History size={32} color="#D1D5DB" />
                </View>
                <Text className="text-gray-400 font-bold">{t('accounts.no_transactions')}</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Action Modal */}
        <Modal
          visible={!!modalType}
          animationType="fade"
          transparent
          onRequestClose={() => setModalType(null)}
        >
          <View className="flex-1 bg-black/60 items-center justify-center px-6">
            <Pressable className="absolute inset-0" onPress={() => !actionLoading && setModalType(null)} />

            <View className="bg-white w-full rounded-[40px] shadow-2xl overflow-hidden max-h-[90%]">
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 32 }}
              >
                <View className="items-center mb-6">
                  <View className={`w-20 h-20 rounded-3xl items-center justify-center mb-4 ${modalType === 'deposit' ? 'bg-green-50' :
                    modalType === 'withdraw' ? 'bg-amber-50' : 'bg-blue-50'
                    }`}>
                    {modalType === 'deposit' && <Plus size={40} color="#008B5C" strokeWidth={3} />}
                    {modalType === 'withdraw' && <Banknote size={40} color="#F59E0B" strokeWidth={2.5} />}
                    {modalType === 'transfer' && <Send size={40} color="#3B82F6" strokeWidth={2.5} />}
                  </View>
                  <Text className="text-headings font-black text-2xl uppercase tracking-tight">
                    {modalType === 'deposit' ? t('accounts.deposit') :
                      modalType === 'withdraw' ? t('accounts.withdraw') : t('accounts.transfer')}
                  </Text>
                  <Text className="text-gray-400 font-medium text-center mt-2 px-6">
                    {modalType === 'transfer' ? t('accounts.transfer_desc') : t('accounts.action_desc', { action: t(`accounts.${modalType}`) })}
                  </Text>
                </View>

                <View className="gap-5">
                  <View>
                    <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">{t('accounts.amount')}</Text>
                    <View className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4">
                      <Text className="text-greenPrimary font-black text-xl mr-3">{account.currency_id?.[1] || '$'}</Text>
                      <TextInput
                        placeholder="0.00"
                        value={amount}
                        onChangeText={(text) => {
                          setAmount(text);
                          setAmountError(null);
                          if (modalType === 'withdraw' && Number(text) > (account.balance || 0)) {
                            setAmountError(t('accounts.insufficient_funds'));
                          }
                        }}
                        keyboardType="numeric"
                        className="flex-1 text-headings font-black text-2xl"
                        placeholderTextColor="#D1D5DB"
                      />
                    </View>
                    {amountError && (
                      <Text className="text-red-500 text-xs mt-2 ml-1 font-bold">{amountError}</Text>
                    )}
                  </View>

                  {modalType === 'deposit' && (
                    <View>
                      <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">{t('accounts.payment_method')}</Text>
                      <View className="flex-row gap-3">
                        <TouchableOpacity
                          onPress={() => setPaymentMethod('ussd')}
                          className={`flex-1 py-3 rounded-xl border items-center ${paymentMethod === 'ussd' ? 'bg-green-50 border-greenPrimary' : 'bg-gray-50 border-gray-100'}`}
                        >
                          <Text className={`font-bold ${paymentMethod === 'ussd' ? 'text-greenPrimary' : 'text-gray-400'}`}>BANK</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => setPaymentMethod('cash')}
                          className={`flex-1 py-3 rounded-xl border items-center ${paymentMethod === 'cash' ? 'bg-green-50 border-greenPrimary' : 'bg-gray-50 border-gray-100'}`}
                        >
                          <Text className={`font-bold ${paymentMethod === 'cash' ? 'text-greenPrimary' : 'text-gray-400'}`}>{t('accounts.cash')}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  )}

                  {modalType !== 'transfer' && (
                    <View>
                      <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">{t('accounts.phone_number')}</Text>
                      <View className="flex-row items-center gap-3">
                        <View className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-3 h-[60px]">
                          <TouchableOpacity 
                            className="flex-row items-center px-2"
                          >
                            <CountryPicker
                              countryCode={countryCode}
                              withCallingCode
                              withFilter
                              
                              onSelect={onSelectCountry}
                            />
                            <Text className="text-headings font-bold text-base mr-1">+{savedCountry.callingCode}</Text>
                          </TouchableOpacity>
                        </View>
                        <View className="flex-1 flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-5 h-[60px]">
                          <TextInput
                            placeholder={rawPhoneNumber || "Enter phone number"}
                            value={phoneNumber}
                            onChangeText={setPhoneNumber}
                            keyboardType="phone-pad"
                            className="flex-1 text-headings font-bold text-lg"
                            placeholderTextColor="#D1D5DB"
                          />
                        </View>
                      </View>
                      <Text className="text-gray-400 text-[10px] mt-2 ml-1 font-medium italic">
                        {savedCountry.name} - {t('accounts.phone_format_hint') || "Omit leading zero if preferred"}
                      </Text>
                    </View>
                  )}

                  {modalType === 'transfer' && (
                    <View>
                      <Text className="text-headings font-bold mb-3 ml-1 text-sm uppercase tracking-wider">{t('accounts.transfer_method') || "Transfer Method"}</Text>
                      <View className="flex-row gap-3 mb-6">
                        <TouchableOpacity
                          onPress={() => {
                            setTransferMode('own');
                            setDestAccountId('');
                            setSelectedAccount(null);
                          }}
                          className={`flex-1 py-3 rounded-xl border items-center ${transferMode === 'own' ? 'bg-blue-50 border-blue-600' : 'bg-gray-50 border-gray-100'}`}
                        >
                          <Text className={`font-bold text-xs ${transferMode === 'own' ? 'text-blue-600' : 'text-gray-400'}`}>{t('accounts.transfer_to_own')}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => {
                            setTransferMode('others');
                            setDestAccountId('');
                            setSelectedAccount(null);
                          }}
                          className={`flex-1 py-3 rounded-xl border items-center ${transferMode === 'others' ? 'bg-blue-50 border-blue-600' : 'bg-gray-50 border-gray-100'}`}
                        >
                          <Text className={`font-bold text-xs ${transferMode === 'others' ? 'text-blue-600' : 'text-gray-400'}`}>{t('accounts.transfer_to_others')}</Text>
                        </TouchableOpacity>
                      </View>

                      {transferMode === 'own' ? (
                        <View>
                          <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">{t('accounts.select_account')}</Text>
                          <TouchableOpacity
                            onPress={() => setShowAccountSelector(true)}
                            className="flex-row items-center justify-between bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4"
                          >
                            <View className="flex-row items-center flex-1">
                              <View className="bg-blue-100 p-2 rounded-xl mr-3">
                                <Wallet size={20} color="#3B82F6" />
                              </View>
                              <View className="flex-1">
                                <Text className={`font-bold text-lg ${selectedAccount ? 'text-headings' : 'text-gray-300'}`}>
                                  {selectedAccount ? selectedAccount.account_type_id?.[1] : t('accounts.select_account')}
                                </Text>
                                {selectedAccount && (
                                  <Text className="text-gray-400 text-xs font-medium">
                                    Balance: {selectedAccount.currency_id?.[1] || '$'} {selectedAccount.balance}
                                  </Text>
                                )}
                              </View>
                            </View>
                            <ArrowDownRight size={20} color="#9CA3AF" />
                          </TouchableOpacity>

                          {showAccountSelector && (
                            <View className="mt-3 bg-white rounded-3xl border border-gray-100 shadow-xl overflow-hidden">
                              <View className="max-h-60">
                                <ScrollView nestedScrollEnabled>
                                  {allAccounts.length > 0 ? (
                                    allAccounts.map((acc, idx) => (
                                      <TouchableOpacity
                                        key={acc.id || idx}
                                        onPress={() => {
                                          setDestAccountId(String(acc.id));
                                          setSelectedAccount(acc);
                                          setShowAccountSelector(false);
                                        }}
                                        className={`p-4 flex-row items-center border-b border-gray-50 ${destAccountId === String(acc.id) ? 'bg-blue-50' : ''}`}
                                      >
                                        <View className="bg-white p-2 rounded-full mr-3 shadow-sm border border-gray-100">
                                          <Wallet size={16} color="#3B82F6" />
                                        </View>
                                        <View className="flex-1">
                                          <Text className="text-headings font-bold text-sm">{acc.account_type_id?.[1]}</Text>
                                          <Text className="text-gray-400 text-[10px]">{acc.currency_id?.[1] || '$'} {acc.balance}</Text>
                                        </View>
                                        {destAccountId === String(acc.id) && (
                                          <View className="bg-blue-600 rounded-full p-1">
                                            <Plus size={12} color="white" />
                                          </View>
                                        )}
                                      </TouchableOpacity>
                                    ))
                                  ) : (
                                    <View className="p-6 items-center">
                                      <Text className="text-gray-400 text-sm italic">No other accounts found</Text>
                                    </View>
                                  )}
                                </ScrollView>
                              </View>
                            </View>
                          )}
                        </View>
                      ) : (
                        <View>
                          <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">{t('accounts.destination_account')}</Text>
                          <View className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4">
                            <TextInput
                              placeholder={t('accounts.enter_account_id')}
                              value={destAccountId}
                              onChangeText={setDestAccountId}
                              keyboardType="numeric"
                              className="flex-1 text-headings font-bold text-lg"
                              placeholderTextColor="#D1D5DB"
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  )}

                  <View>
                    <Text className="text-headings font-bold mb-2 ml-1 text-sm uppercase tracking-wider">{t('accounts.notes')}</Text>
                    <View className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4">
                      <TextInput
                        placeholder={t('accounts.add_note_optional')}
                        value={notes}
                        onChangeText={setNotes}
                        className="flex-1 text-headings font-medium text-base"
                        placeholderTextColor="#D1D5DB"
                      />
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={handleAction}
                    disabled={actionLoading}
                    className={`py-5 rounded-3xl mt-4 shadow-xl ${modalType === 'deposit' ? 'bg-greenPrimary shadow-green-200' :
                      modalType === 'withdraw' ? 'bg-amber-500 shadow-amber-200' : 'bg-blue-600 shadow-blue-200'
                      }`}
                    activeOpacity={0.8}
                  >
                    {actionLoading ? (
                      <ActivityIndicator color="white" />
                    ) : (
                      <Text className="text-white text-center font-black text-lg uppercase tracking-widest">
                        {t('common_phrases.confirm')}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setModalType(null)}
                    disabled={actionLoading}
                    className="py-4"
                  >
                    <Text className="text-gray-400 text-center font-bold">{t('common_phrases.cancel')}</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>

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
                <Text className="text-headings font-black text-2xl uppercase tracking-tight">Statement Filters</Text>
                <Text className="text-gray-400 font-medium text-center mt-1">Refine your transaction records</Text>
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
                        onPress={() => setStatementLimit(val)}
                        className={`flex-1 py-3 rounded-xl border items-center ${statementLimit === val ? 'bg-green-50 border-greenPrimary' : 'bg-gray-50 border-gray-100'}`}
                      >
                        <Text className={`font-bold ${statementLimit === val ? 'text-greenPrimary' : 'text-gray-400'}`}>{val}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => {
                  setIsFilterModalVisible(false);
                  getAccountStatement();
                }}
                className="bg-greenPrimary py-5 rounded-3xl shadow-xl shadow-green-100"
              >
                <Text className="text-white text-center font-black text-lg uppercase tracking-widest">Apply Filters</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsFilterModalVisible(false)}
                className="py-4 mt-2"
              >
                <Text className="text-gray-400 text-center font-bold">{t('common_phrases.cancel')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </>
  );
}

