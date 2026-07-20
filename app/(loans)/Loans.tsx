/* eslint-disable @typescript-eslint/no-unused-vars */
//@ts-nocheck

import { generateXref } from '@/Utils/generateXref';
import { useGlobalContext } from '@/context/GlobalProvider';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getLoanProducts, getLoans } from '../api/loans';

export default function LoansScreen() {
  const { t } = useTranslation();
  const { user, location, clientId, deviceId } = useGlobalContext();
  const [activeTab, setActiveTab] = useState<'all' | 'mine'>('all');
  const [loanProductsList, setLoanProductsList] = useState<any[]>([]);
  const [myLoans, setMyLoans] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user?.userId) {
      fetchAllData();
    }
  }, [user?.userId]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchLoanProducts(), fetchMyLoans()]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchLoanProducts = async () => {
    try {
      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "LOANPRODUCTS",
          transactionCode: "LOANPRODUCTS",
          hostCode: "MOBILE",
          limit: 10,
          offset: 0,
          fields: [
            "name",
            "product_code",
            "loan_type",
            "profit_rate",
            "min_loan_amount",
            "max_loan_amount",
            "repayment_frequency",
            "loan_term"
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

      const response = await getLoanProducts(data);
      if (response?.data?.products) {
        setLoanProductsList(response.data.products);
      }

      console.log("Loans: ", response?.data?.products)
    } catch (error) {
      console.error('Error fetching loan products:', error);
    }
  };

  const fetchMyLoans = async () => {
    try {
      const userId = user?.userId ? String(user.userId) : "";
      if (!userId) {
        setMyLoans([]);
        return;
      }

      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "LISTLOANS",
          transactionCode: "LISTLOANS",
          hostCode: "MOBILE",
          limit: 10,
          offset: 0,
          order: "name asc",
          fields: [
            "id",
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
            "branch_id"
          ],
          customerId: userId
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

      const response = await getLoans(data);
      if (response?.data?.loans) {
        setMyLoans(response.data.loans);
      }
    } catch (error) {
      console.error('Error fetching my loans:', error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchAllData();
  };

  const renderLoanProduct = (product: any, index: number) => {
    const cleanName = product.name?.replace(/^MUQ-KM4-Client/, '')?.trim() || 'Loan Product';
    const profitRate = product.profit_rate || 18;
    const loanTerm = product.loan_term || 0;
    const frequency = product.repayment_frequency || 'Months';


    const LOAN_DURATION_RANGES: Record<string, { min: number; max: number }> = {
    'beec maal':   { min: 1,  max: 12 },
    'bad maal':    { min: 6,  max: 12 },
    'deegaan maal':{ min: 1,  max: 12 },
    'beermal':     { min: 3,  max: 12 },
    'tamar maal':  { min: 1,  max: 12 },
    'marwo maal':  { min: 1,  max: 12 },
    'muruq maal':  { min: 1,  max: 12 },
    'xoolo maal':  { min: 1,  max: 12 },
    'iska maal':   { min: 1,  max: 12 },
    'baraka maal': { min: 1,  max: 12 },
  };

  const LOAN_AMOUNT_OVERRIDES: Record<string, { min: number; max: number }> = {
    'bad maal':    { min: 500,  max: 5000 },
    'xoolo maal':  { min: 100,  max: 5000 },
    'baraka maal': { min: 100,  max: 5000 },
    'deegaan maal':{ min: 100,  max: 5000 },
  };

  const getDurationRange = (name: string) => {
    const key = Object.keys(LOAN_DURATION_RANGES).find(k =>
      name.toLowerCase().includes(k)
    );
    return key ? LOAN_DURATION_RANGES[key] : { min: 1, max: loanTerm };
  };

  const getAmountRange = (name: string, apiMin: number, apiMax: number) => {
    const key = Object.keys(LOAN_AMOUNT_OVERRIDES).find(k =>
      name.toLowerCase().includes(k)
    );
    return key ? LOAN_AMOUNT_OVERRIDES[key] : { min: apiMin, max: apiMax };
  };

    const durationRange = getDurationRange(cleanName);
  const amountRange = getAmountRange(                       // 👈
    cleanName,
    product.min_loan_amount || 0,
    product.max_loan_amount || 0
  );

  const minAmount = amountRange.min;
  const maxAmount = amountRange.max;

    return (
      <View
        key={product.id || `product-${index}`}
        className="mx-4 mb-4 rounded-2xl bg-white p-5"
        style={{
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        <TouchableOpacity
          onPress={() => router.push({
            pathname: '/(loans)/product_details',
            params: {
              loanId: product.id?.toString() || '0',
              name: cleanName,
              productCode: product.product_code || '',
              loanType: product.loan_type || '',
              profitRate: profitRate.toString(),
              minLoanAmount: minAmount.toString(),
              maxLoanAmount: maxAmount.toString(),
              repaymentFrequency: frequency,
              loanTerm: loanTerm.toString(),
            }
          })}
        >
          {/* Header */}
          <View className="flex-row items-start justify-between mb-4">
            <View className="flex-1">
              <Text className="text-gray-900 font-bold text-xl mb-2">
                {cleanName}
              </Text>
              <Text className="text-gray-500 text-xs">
                {product.product_code || 'N/A'}
              </Text>
            </View>
          </View>

          {/* Profit Rate */}
          <View className="flex-row items-center border-t border-gray-50 pt-4">
            <View className="flex-1">
              <Text className="text-greenPrimary font-black text-xl">
                {profitRate}%
              </Text>
              <Text className="text-gray-400 text-[10px] font-bold uppercase tracking-wider">
                {t('loans_screen.profit')}
              </Text>
            </View>
          </View>

          {/* Loan Amount */}
          <View className="bg-gray-50 rounded-xl p-4 mb-4">
            <Text className="text-gray-500 text-xs mb-2">
              {t('loan_status.stats.balance')}
            </Text>
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-gray-900 font-bold text-lg">
                  ${minAmount.toLocaleString()}
                </Text>
                <Text className="text-gray-400 text-xs">{t('loans_screen.minimum')}</Text>
              </View>
              <Text className="text-gray-300 font-bold">→</Text>
              <View className="items-end">
                <Text className="text-gray-900 font-bold text-lg">
                  ${maxAmount.toLocaleString()}
                </Text>
                <Text className="text-gray-400 text-xs">{t('loans_screen.maximum')}</Text>
              </View>
            </View>
          </View>

          {/* Details */}
          <View className="flex-row mb-4">
            <View className="flex-1 mr-2">
              <Text className="text-gray-500 text-xs mb-1">
                {t('loan_apply.duration_label')}
              </Text>
              <Text className="text-gray-900 font-semibold">
                {t('loans_screen.flexible')}
              </Text>
            </View>
            <View className="flex-1 ml-2">
              <Text className="text-gray-500 text-xs mb-1">
                {t('loans_screen.repayment')}
              </Text>
              <Text className="text-gray-900 font-semibold">
                {durationRange.min} - {durationRange.max} months
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Apply Button */}
        <TouchableOpacity
          onPress={() => router.push({
            pathname: '/(loans)/apply',
            params: {
              productId: product.id?.toString() || '0',
              name: cleanName,
              productCode: product.product_code || '',
              loanType: product.loan_type || '',
              profitRate: profitRate.toString(),
              minLoanAmount: minAmount.toString(),
              maxLoanAmount: maxAmount.toString(),
              repaymentFrequency: frequency,
            }
          })}
          className="bg-greenPrimary rounded-xl py-3.5"
        >
          <Text className="text-white text-center font-bold">
            {t('dashboard.loans.no_loans.button')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const formatDate = (dateString: any) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString();
  };

  const renderMyLoan = (loan: any, index: number) => {
    const isActive = loan.state?.toLowerCase() === 'active';
    const isPaid = loan.state?.toLowerCase() === 'paid';

    const getStatusColor = () => {
      if (isActive) return { bg: 'bg-green-100', text: 'text-green-700' };
      if (isPaid) return { bg: 'bg-blue-100', text: 'text-blue-700' };
      return { bg: 'bg-gray-100', text: 'text-gray-700' };
    };

    const statusColor = getStatusColor();

    return (
      <TouchableOpacity
        key={loan.id || `loan-${index}`}
        onPress={() => router.push({
          pathname: `/(loans)/${loan.id}`,
          params: {
            loanData: JSON.stringify(loan)
          }
        })}
        className="mx-4 mb-4 rounded-2xl bg-white p-5"
        style={{
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        {/* Header */}
        <View className="flex-row justify-between items-start mb-4">
          <View className="flex-1">
            <View className={`${statusColor.bg} px-3 py-1 rounded-full self-start mb-2`}>
              <Text className={`${statusColor.text} text-xs font-bold`}>
                {loan.state || 'N/A'}
              </Text>
            </View>
            <Text className="text-gray-500 text-sm mb-1">
              {loan.name || 'Personal Loan'}
            </Text>
            <Text className="text-gray-900 font-bold text-2xl">
              ${(loan.total_due || 0).toLocaleString()}
            </Text>
            <Text className="text-gray-400 text-xs mt-1">
              {t('loan_status.outstanding_balance')}
            </Text>
          </View>
        </View>

        {/* Payment Details */}
        <View className="bg-gray-50 rounded-xl p-4 mb-4">
          <View className="flex-row justify-between mb-3">
            <View className="flex-1">
              <Text className="text-gray-500 text-xs mb-1">
                {t('loan_status.next_payment_due')}
              </Text>
              <Text className="text-gray-900 font-semibold text-sm">
                {formatDate(loan.next_payment)}
              </Text>
            </View>
            <View className="flex-1 items-end">
              <Text className="text-gray-500 text-xs mb-1">
                {t('loan_status.applied_date')}
              </Text>
              <Text className="text-gray-900 font-semibold text-sm">
                {formatDate(loan.disbursement_date)}
              </Text>
            </View>
          </View>

          <View className="h-px bg-gray-200 my-3" />

          <View className="flex-row justify-between">
            <Text className="text-gray-600 text-xs">{t('loans_screen.total_payable')}</Text>
            <Text className="text-gray-900 font-bold">
              ${(loan.total_amount_payable || 0).toLocaleString()}
            </Text>
          </View>
        </View>

        {/* View Button */}
        <View className="bg-gray-900 rounded-xl py-3">
          <Text className="text-white text-center font-bold text-sm">
            {t('loan_status.view_status')}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <StatusBar style="dark" backgroundColor="#ffffff" />

      {/* Header */}
      <View className="bg-white px-5 pt-8 pb-5">
        <View className="flex-row items-center mb-4">
          <Link href="/(tabs)" asChild>
            <TouchableOpacity className="mr-3 w-10 h-10 rounded-full bg-gray-100 items-center justify-center">
              <Ionicons name="arrow-back" size={22} color="#1f2937" />
            </TouchableOpacity>
          </Link>

          <View className="flex-1">
            <Text className="text-gray-900 text-2xl font-bold">
              {t('loans_screen.title')}
            </Text>
          </View>
        </View>

        {/* Tabs */}
        <View className="flex-row bg-gray-100 p-1 rounded-xl">
          <TouchableOpacity
            onPress={() => setActiveTab('all')}
            className={`flex-1 py-2.5 rounded-lg ${activeTab === 'all' ? 'bg-white' : ''
              }`}
            style={activeTab === 'all' ? {
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1,
            } : {}}
          >
            <Text className={`text-center text-sm font-semibold ${activeTab === 'all' ? 'text-greenPrimary' : 'text-gray-500'
              }`}>
              {t('loans_screen.tabs.all')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              setActiveTab('mine');
              fetchMyLoans();
            }}
            className={`flex-1 py-2.5 rounded-lg ${activeTab === 'mine' ? 'bg-white' : ''
              }`}
            style={activeTab === 'mine' ? {
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1,
            } : {}}
          >
            <Text className={`text-center text-sm font-semibold ${activeTab === 'mine' ? 'text-greenPrimary' : 'text-gray-500'
              }`}>
              {t('loans_screen.tabs.mine')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#10B981"
            colors={['#10B981']}
          />
        }
        contentContainerStyle={{ paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View className="py-20 items-center">
            <ActivityIndicator size="large" color="#10B981" />
            <Text className="text-gray-500 mt-4">
              {t('common_phrases.loading')}
            </Text>
          </View>
        ) : activeTab === 'all' ? (
          <View>
            {loanProductsList.length > 0 ? (
              loanProductsList.map(renderLoanProduct)
            ) : (
              <View className="py-16 items-center px-6">
                <MaterialCommunityIcons name="bank-outline" size={56} color="#D1D5DB" />
                <Text className="text-gray-900 font-semibold text-lg mt-4">
                  {t('loans_screen.no_loan_products')}
                </Text>
                <Text className="text-gray-500 text-center mt-2">
                  {t('loans_screen.no_products')}
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View>
            {myLoans.length > 0 ? (
              myLoans.map(renderMyLoan)
            ) : (
              <View className="py-16 items-center px-6">
                <MaterialCommunityIcons name="clipboard-text-outline" size={56} color="#D1D5DB" />
                <Text className="text-gray-900 font-semibold text-lg mt-4">
                  {t('loans_screen.no_active_loans')}
                </Text>
                <Text className="text-gray-500 text-center mt-2 mb-6">
                  {t('dashboard.loans.no_loans.description')}
                </Text>
                <TouchableOpacity
                  onPress={() => setActiveTab('all')}
                  className="bg-greenPrimary px-8 py-3 rounded-xl"
                >
                  <Text className="text-white font-bold">
                    {t('dashboard.loans.no_loans.button')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        <View className="h-24" />
      </ScrollView>
    </SafeAreaView>
  );
}