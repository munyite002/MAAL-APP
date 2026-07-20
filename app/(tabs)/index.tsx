//@ts-nocheck
import { getLoans } from '@/app/api/loans';
import BgPrimaryScreen from '@/components/BgPrimaryScreen';
import LayeredBalanceCard from '@/components/LayeredVirtualCard';
import { useGlobalContext } from '@/context/GlobalProvider';
import { generateXref } from '@/Utils/generateXref';
import { LinearGradient } from 'expo-linear-gradient';
import type { Href } from "expo-router";
import { router } from 'expo-router';
import { BanknoteArrowDown, Boxes, Check, ChevronRight, CircleDollarSign, Newspaper, Send, Wallet } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, Platform, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { fetchSavingsAccounts, getAccountTypes } from '../api/savings';

// interface Loans {
//   response_code: string;
//   total_principal: number;
//   offset: number;
//   total_due: number;
//   response: string;
//   loans: any[],
//   total_records: number;
//   limit: number;
//   total_payable: number;
// }

const quickActions: { title: string, icon: any, route: Href, color: string }[] = [
  {
    title: "dashboard.quick_actions.Products",
    icon: Boxes,
    route: "/products",
    color: "#6C4CF1" // purple
  },
  {
    title: "dashboard.quick_actions.Services",
    icon: Newspaper,
    route: "/(services)/Services",
    color: "#F59E0B" // amber
  },
  {
    title: "dashboard.quick_actions.Loans",
    icon: CircleDollarSign,
    route: "/(loans)/Loans",
    color: "#000000",
  },
  {
    title: "dashboard.more_quick_actions.Savings",
    icon: Wallet,
    color: "#5655B9",
    route: "/accounts"
  },
  {
    title: "dashboard.more_quick_actions.Withdraw",
    icon: BanknoteArrowDown,
    color: "#FFAF2A",
    route: "/accounts"
  },
  {
    title: "dashboard.more_quick_actions.Transfer_Funds",
    icon: Send,
    color: "#FF4267",
    route: "/accounts"
  },
];

const products = []

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;

export default function IndexScreen() {
  const { t } = useTranslation();
  const { user, location, clientId, deviceId, avatarUrl } = useGlobalContext();
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasLoan, setHasLoan] = useState(false);
  const [hasSavingsAccount, setHasSavingsAccount] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [moreServices, setMoreServices] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [loadingProductTypes, setLoadingProductTypes] = useState(false);
  const [loadingLoans, setLoadingLoans] = useState(false);
  const [errorProductTypes, setErrorProductTypes] = useState<string | null>(null);
  const [errorLoans, setErrorLoans] = useState<string | null>(null);
  const [productAccountTypes, setProductAccountTypes] = useState<any[]>([]);
  const scrollViewRef = useRef<ScrollView>(null);
  const accountsScrollViewRef = useRef<ScrollView>(null);
  const [activeAccountIndex, setActiveAccountIndex] = useState(0);

  const scrollToIndex = (index: number) => {
    scrollViewRef.current?.scrollTo({
      x: index * (CARD_WIDTH + 16),
      animated: true
    });
  };

  const scrollToIndexAccounts = (index: number) => {
    accountsScrollViewRef.current?.scrollTo({
      x: index * (CARD_WIDTH + 16),
      animated: true
    });
  };

  const fetchAccounts = async () => {
    if (!loading && !refreshing) setLoadingAccounts(true);
    try {
      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "LISTSAVINGS",
          transactionCode: "LISTSAVINGS",
          hostCode: "MOBILE",
          limit: 10,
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
            "currency_id"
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
      }

      console.log("Fetching Accounts with data: ", data)

      const response = await fetchSavingsAccounts(data);
      console.log("✅ Fetch Accounts response", response.data);
      if (response.data?.accounts && response.data.accounts.length > 0) {
        setHasSavingsAccount(true);
        setAccounts(response.data.accounts);
      } else {
        setHasSavingsAccount(false);
        setAccounts([]);
      }
    } catch (error) {
      console.log('Error fetching accounts:', error);
    } finally {
      if (!loading && !refreshing) setLoadingAccounts(false);
    }
  };

  const fetchProductAccountTypes = async () => {
    if (!loading && !refreshing) setLoadingProductTypes(true);
    setErrorProductTypes(null);
    try {
      const data = {
        txntimestamp: new Date().toISOString(),
        xref: generateXref(),
        transactionDetails: {
          direction: "0200",
          transactionType: "SAVINGSTYPES",
          transactionCode: "SAVINGSTYPES",
          hostCode: "MOBILE",
          limit: 10,
          offset: 0,
          fields: ["name", "lock_period", "lock_period_unit", "savings_liability_account_id"]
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
        setProductAccountTypes(response.data.account_types.filter((acc) => acc.id !== 11).slice(0, 5)); // Take first 5 for the slider
      } else {
        throw new Error('No product types found');
      }
    } catch (error) {
      console.log('Error fetching product account types:', error);
      setErrorProductTypes(t('dashboard.products_and_services.error_failed'));
    } finally {
      if (!loading && !refreshing) setLoadingProductTypes(false);
    }
  };

  const fetchLoans = async () => {
    if (!loading && !refreshing) setLoadingLoans(true);
    setErrorLoans(null);
    try {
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
          customerId: String(user?.userId)
        },
        channelDetails: {
          host: Platform.OS === 'ios' ? 'iOS' : 'Android',
          geolocation: `${location.latitude || '-1.2921'}, ${location.longitude || '36.8219'}`,
          userAgent: Platform.OS === 'android' ? 'Android' : 'iOS',
          userAgentVersion: '1.0',
          channel: "MOBILE",
          clientId: clientId,
          deviceId: deviceId
        }
      }

      console.log("✅ Fetch Loans request", data);
      const response = await getLoans(data);
      console.log("✅ Fetch Loans response", response);

      if (response?.data?.loans && response.data.loans.length > 0) {
        setLoans(response.data.loans);
        setHasLoan(true);
      } else {
        setLoans([]);
        setHasLoan(false);
      }
    } catch (error) {
      console.log('Error fetching loans:', error);
      setErrorLoans(t('dashboard.loans.error_failed') || "Failed to fetch loans");
      setHasLoan(false);
    } finally {
      if (!loading && !refreshing) setLoadingLoans(false);
    }
  }

  const fetchAll = useCallback(async () => {
    await Promise.all([
      fetchLoans(),
      fetchAccounts(),
      fetchProductAccountTypes(),
    ]);
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAll();
    setRefreshing(false);
  };


  useEffect(() => {
    (async () => {
      setLoading(true);
      await fetchAll();
      // Ensure all individual loaders are also off if they were triggered
      setLoadingAccounts(false);
      setLoadingProductTypes(false);
      setLoadingLoans(false);
      setLoading(false);
    })();
  }, [fetchAll]);

  const SkeletonItem = ({ height = 150, className = "" }) => (
    <View
      style={{ height }}
      className={`bg-gray-200 rounded-3xl animate-pulse ${className}`}
    />
  );


  const fullName = user?.firstName + ' ' + user?.lastName;

  return (
    <BgPrimaryScreen color="white" userName={fullName} avatarUrl={avatarUrl}>
      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* User Savings Accounts - MOVED TO TOP */}
        <View className="mb-2">
          {loading ? (
            <View className="px-4 pt-6">
              <SkeletonItem height={180} />
            </View>
          ) : hasSavingsAccount && accounts.length > 0 ? (
            <View>
              <View className="px-6 pt-4 flex-row items-center justify-between">
                <Text className="text-xl font-bold text-headings">{t('dashboard.more_quick_actions.Savings')}</Text>
                <TouchableOpacity
                  onPress={() => router.push('/accounts/openAccount')}
                  className="flex-row items-center bg-green-50 px-3 py-1.5 rounded-full border border-green-100"
                >
                  <Text className="text-greenPrimary font-bold text-sm">+ {t('dashboard.savings.new_account')}</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                ref={accountsScrollViewRef}
                horizontal
                decelerationRate="fast"
                snapToInterval={CARD_WIDTH + 16}
                snapToAlignment="start"
                showsHorizontalScrollIndicator={false}
                onScroll={(event) => {
                  const x = event.nativeEvent.contentOffset.x;
                  const index = Math.round(x / (CARD_WIDTH + 16));
                  setActiveAccountIndex(index);
                }}
                scrollEventThrottle={16}
                contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, paddingTop: 16 }}
              >
                {accounts.map((account, index) => (
                  <TouchableOpacity
                    key={index}
                    style={{ width: CARD_WIDTH, marginRight: 16 }}
                    onPress={() => router.push(`/accounts/${account.id}`)}
                  >
                    <LayeredBalanceCard
                      name={account.name}
                      balance={`${account.currency_id?.[1] || '$'} ${account.balance || '0.00'}`}
                      accountNumber={account.partner_id?.[1] || "—"}
                      accountTypeLabel={account.account_type_id?.[1] || t('dashboard.more_quick_actions.Savings')}
                      accountId={account.id}
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Account Pagination */}
              <View className="flex-row items-center justify-center pb-2 gap-1.5">
                {accounts.length > 1 && accounts.map((_, index) => (
                  <TouchableOpacity
                    key={index}
                    onPress={() => scrollToIndexAccounts(index)}
                  >
                    <View
                      style={{
                        width: activeAccountIndex === index ? 18 : 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: activeAccountIndex === index ? '#008B5C' : '#D1D5DB'
                      }}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : (
            <View className="px-5 py-6 bg-green-50/50 mx-4 mt-6 rounded-3xl border border-green-100/50">
              <View className="flex-row items-center justify-between mb-2">
                <Text className='font-bold text-headings text-xl'>{t('dashboard.savings.no_savings')}</Text>
                <View className="bg-greenPrimary/10 p-2 rounded-full">
                  <Wallet size={24} color="#008B5C" />
                </View>
              </View>
              <Text className="text-gray-600 mb-5 leading-5">{t('dashboard.savings.no_savings_desc')}</Text>
              <TouchableOpacity
                onPress={() => router.push('/accounts/openAccount')}
                className="flex-row items-center justify-center bg-greenPrimary rounded-2xl py-4 px-6 gap-2 shadow-sm"
              >
                <Text className="text-white text-center font-bold text-lg">
                  {t('dashboard.savings.create_savings')}
                </Text>
                <ChevronRight size={20} color="white" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Quick actions refined to 2x3 grid */}
        <View className="px-4 py-2">
          <Text className="text-xl font-bold text-headings mb-5 tracking-tight">
            {t('dashboard.quick_actions.title') || "Quick Actions"}
          </Text>
          <View className="flex-row flex-wrap justify-between gap-y-6">
            {quickActions.map(({ title, icon: Icon, route, color }, index) => (
              <TouchableOpacity
                key={index}
                activeOpacity={0.7}
                onPress={() => {
                  if (title.includes('Withdraw')) {
                    router.push({ pathname: '/accounts', params: { action: 'withdraw' } });
                  } else if (title.includes('Transfer')) {
                    router.push({ pathname: '/accounts', params: { action: 'transfer' } });
                  } else {
                    router.push(route);
                  }
                }}
                className="w-[30%] items-center"
              >
                <View
                  className="w-16 h-16 rounded-[22px] items-center justify-center mb-3"
                  style={{
                  }}
                >
                  <View
                    className="w-12 h-12 rounded-2xl items-center justify-center"
                    style={{ backgroundColor: `${color}15` }}
                  >
                    <Icon size={28} strokeWidth={2.5} color={color} />
                  </View>
                </View>
                <Text className="text-headings font-bold text-[15px] text-center tracking-tight" numberOfLines={1}>
                  {t(title)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
        {/* Products and Services */}
        <View className='px-4 py-4'>
          <View className="flex-row items-center justify-between mb-3">
            <Text className='text-lg font-bold text-headings'>{t("dashboard.products_and_services.title")}</Text>
            {errorProductTypes && (
              <TouchableOpacity onPress={fetchProductAccountTypes}>
                <Text className="text-greenPrimary font-bold">{t('common_phrases.retry')}</Text>
              </TouchableOpacity>
            )}
          </View>

          <View className="bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
            {loading ? (
              <SkeletonItem height={200} />
            ) : errorProductTypes ? (
              <View className="py-10 items-center justify-center bg-gray-50 px-6">
                <Text className="text-gray-500 text-center mb-4">{errorProductTypes}</Text>

                {/* Fallback to static products */}
                <ScrollView
                  ref={scrollViewRef}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onScroll={(event) => {
                    const x = event.nativeEvent.contentOffset.x;
                    const index = Math.round(x / CARD_WIDTH);
                    setActiveIndex(index);
                  }}
                  scrollEventThrottle={16}
                >
                  {products.map(({ title, range, period }, index) => (
                    <View
                      key={index}
                      className='bg-[#008B5C] px-6 py-8'
                      style={{ width: width - 64, marginHorizontal: 16, borderRadius: 16 }}
                    >
                      <Text className='text-2xl text-white font-extrabold mb-2'>{t(title)}</Text>
                      <View className='mb-6'>
                        <Text className='text-base text-white/90'>{t(range)}</Text>
                        <Text className='text-base text-white/90 italic'>{t(period)}</Text>
                      </View>
                      <View className='flex-row items-center justify-between'>
                        <TouchableOpacity
                          className='bg-white px-5 py-2.5 rounded-xl'
                          onPress={() => router.push('/(loans)/Loans')}
                        >
                          <Text className='text-greenPrimary font-bold'>{t("common_phrases.learn_more")}</Text>
                        </TouchableOpacity>

                        <View className="flex-row items-center gap-1.5">
                          {products.map((_, dotIndex) => (
                            <View
                              key={dotIndex}
                              style={{
                                width: activeIndex === dotIndex ? 16 : 6,
                                height: 6,
                                borderRadius: 3,
                                backgroundColor: activeIndex === dotIndex ? 'white' : 'rgba(255, 255, 255, 0.4)'
                              }}
                            />
                          ))}
                        </View>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              </View>
            ) : (
              <LinearGradient
                colors={['#008B5C', '#00A86B']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <ScrollView
                  ref={scrollViewRef}
                  horizontal
                  decelerationRate="fast"
                  snapToInterval={CARD_WIDTH + 16}
                  snapToAlignment="start"
                  showsHorizontalScrollIndicator={false}
                  onScroll={(event) => {
                    const x = event.nativeEvent.contentOffset.x;
                    const index = Math.round(x / (CARD_WIDTH + 16));
                    setActiveIndex(index);
                  }}
                  scrollEventThrottle={16}
                >
                  {productAccountTypes.length > 0 ? (
                    productAccountTypes.map((type, index) => (
                      <View
                        key={index}
                        className='px-6 py-8'
                        style={{ width: CARD_WIDTH, marginRight: 16 }}
                      >
                        <Text className='text-3xl text-white font-extrabold mb-2' numberOfLines={2}>
                          {type.name.replace(/^MUQ-KM4-Client/, '').trim()}
                        </Text>
                        <View className='mb-6'>
                          <Text className='text-lg text-white/90 font-medium'>
                            {t('accounts.earn_up_to', { rate: type.profit_rate })}
                          </Text>
                          <Text className='text-base text-white/80 italic'>
                            {t('accounts.lock_period_label', { period: type.lock_period, unit: type.lock_period_unit })}
                          </Text>
                        </View>
                        <View className='flex-row items-center justify-between'>
                          <TouchableOpacity
                            className='bg-white px-5 py-3 rounded-xl shadow-sm'
                            onPress={() => router.push('/accounts/openAccount')}
                          >
                            <Text className='text-greenPrimary font-bold'>{t('accounts.open_savings_account')}</Text>
                          </TouchableOpacity>

                          {/* Refined Pagination dots */}
                          <View className="flex-row items-center gap-1.5">
                            {productAccountTypes.map((_, dotIndex) => (
                              <TouchableOpacity key={dotIndex} onPress={() => scrollToIndex(dotIndex)}>
                                <View
                                  style={{
                                    width: activeIndex === dotIndex ? 20 : 6,
                                    height: 6,
                                    borderRadius: 3,
                                    backgroundColor: activeIndex === dotIndex
                                      ? 'white'
                                      : 'rgba(255, 255, 255, 0.3)',
                                    borderWidth: activeIndex === dotIndex ? 0 : 1,
                                    borderColor: 'rgba(255, 255, 255, 0.2)'
                                  }}
                                />
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      </View>
                    ))
                  ) : (
                    <View className="flex-1 items-center justify-center p-10">
                      <Text className="text-white/70 italic">{t('dashboard.products_and_services.no_products') || 'No products available at the moment.'}</Text>
                    </View>
                  )}
                </ScrollView>
              </LinearGradient>
            )}
          </View>
        </View>

        {/* Loans Slider Section */}
        <View className='px-4 py-6 pb-12'>
          <View className="flex-row items-center justify-between mb-3 px-2">
            <Text className='text-lg font-bold text-headings'>
              {t("dashboard.loans.title")}
            </Text>
            {errorLoans && (
              <TouchableOpacity onPress={fetchLoans}>
                <Text className="text-greenPrimary font-bold">{t('common_phrases.retry')}</Text>
              </TouchableOpacity>
            )}
          </View>

          {loading ? (
            <SkeletonItem height={220} />
          ) : errorLoans ? (
            <View className="py-8 items-center justify-center bg-red-50/30 rounded-2xl border border-red-100 px-6">
              <Text className="text-gray-600 text-center mb-4">{errorLoans}</Text>
              <TouchableOpacity
                onPress={fetchLoans}
                className="bg-white px-6 py-2 rounded-full border border-gray-200 shadow-sm"
              >
                <Text className="text-greenPrimary font-bold">{t('common_phrases.retry')}</Text>
              </TouchableOpacity>
            </View>
          ) : hasLoan && loans.length > 0 ? (
            <View>
              <ScrollView
                horizontal
                decelerationRate="fast"
                snapToInterval={CARD_WIDTH + 16}
                snapToAlignment="start"
                showsHorizontalScrollIndicator={false}
                onScroll={(event) => {
                  const x = event.nativeEvent.contentOffset.x;
                  const index = Math.round(x / (CARD_WIDTH + 16));
                  // We can use another state if needed, but for simplicity let's use the activeIndex if loans were the main priority.
                  // Actually, let's add a separate state for loans.
                }}
                scrollEventThrottle={16}
                contentContainerStyle={{ paddingHorizontal: 2, paddingBottom: 16 }}
              >
                {loans.map((loan, index) => (
                  <View key={index} style={{ width: CARD_WIDTH, marginRight: 16 }}>
                    <LinearGradient
                      colors={['#0F172A', '#1E293B']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      className='rounded-[32px] overflow-hidden'
                      style={{ elevation: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 12 }}
                    >
                      <View className='p-8'>
                        {/* Header */}
                        <View className='flex-row items-center justify-between mb-8'>
                          <View className='flex-1 mr-3'>
                            <Text className='text-emerald-400 text-[10px] font-black uppercase tracking-[3px] mb-2'>
                              {t('dashboard.loans.active_loan') || "ACTIVE LOAN"}
                            </Text>
                            <Text className='text-white font-bold text-2xl tracking-tight' numberOfLines={1}>
                              {loan.name || 'Untitled Loan'}
                            </Text>
                          </View>
                          <View className='bg-emerald-500/10 px-4 py-2 rounded-full border border-emerald-500/20'>
                            <Text className='text-[10px] text-emerald-400 font-bold uppercase'>
                              {loan.state || "ON TRACK"}
                            </Text>
                          </View>
                        </View>

                        {/* Balance and Details */}
                        <View className='mb-10'>
                          <Text className='text-white/40 text-[10px] font-bold uppercase tracking-widest mb-2'>
                            Total Outstanding
                          </Text>
                          <View className="flex-row items-baseline">
                            <Text className='text-white font-black text-5xl tracking-tighter'>
                              ${loan.total_due || '0'}
                            </Text>
                            <Text className="text-white/30 ml-2 font-bold text-lg">USD</Text>
                          </View>
                        </View>

                        <View className="flex-row justify-between items-center mb-10 bg-white/5 p-5 rounded-3xl border border-white/5">
                          <View>
                            <Text className='text-white/40 text-[9px] font-black uppercase tracking-widest mb-1'>Principal</Text>
                            <Text className='text-white font-bold text-lg'>${loan.principal_amount || '0'}</Text>
                          </View>
                          <View className="w-[1px] h-8 bg-white/10" />
                          <View className="items-end">
                            <Text className='text-white/40 text-[9px] font-black uppercase tracking-widest mb-1'>Next Due</Text>
                            <Text className='text-white font-bold text-lg'>{loan.next_payment || '—'}</Text>
                          </View>
                        </View>

                        <TouchableOpacity
                          className='bg-emerald-500 rounded-[20px] py-5 shadow-xl shadow-emerald-500/30'
                          onPress={() => router.push({
                            pathname: `/(loans)/${loan.id}`,
                            params: {
                              loanData: JSON.stringify(loan)
                            }
                          })}
                          activeOpacity={0.85}
                        >
                          <Text className='text-white font-black text-center text-sm tracking-[2px] uppercase'>
                            {t('dashboard.loans.make_payment') || "MAKE A PAYMENT"}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </LinearGradient>
                  </View>
                ))}
              </ScrollView>

              {/* Loan Pagination Dots */}
              <View className="flex-row items-center justify-center gap-2 mt-2">
                {loans.length > 1 && loans.map((_, index) => (
                  <View
                    key={index}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: '#D1D5DB' // In a real app we'd track the loan scan index
                    }}
                  />
                ))}
              </View>
            </View>
          ) : (
            <View
              className='bg-white rounded-3xl p-6 border border-gray-100'
              style={{
                elevation: 4,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 10
              }}
            >
              {/* Header */}
              <View className='mb-5'>
                <View className="bg-green-50 w-12 h-12 rounded-2xl items-center justify-center mb-4">
                  <CircleDollarSign size={28} color="#008B5C" />
                </View>
                <Text className='font-extrabold text-2xl text-headings mb-2'>
                  {t("dashboard.loans.no_loans.title")}
                </Text>
                <Text className='text-gray-500 text-base leading-6'>
                  {t("dashboard.loans.no_loans.description")}
                </Text>
              </View>

              {/* Benefits */}
              <View className='flex-row items-center gap-x-6 gap-y-3 mb-8 flex-wrap'>
                <View className='flex-row items-center gap-2'>
                  <View className='bg-green-100 rounded-full p-0.5'>
                    <Check size={14} color="#008B5C" strokeWidth={4} />
                  </View>
                  <Text className='text-gray-700 text-sm font-bold'>
                    {t("dashboard.loans.no_loans.benefits.fast")}
                  </Text>
                </View>
                <View className='flex-row items-center gap-2'>
                  <View className='bg-green-100 rounded-full p-0.5'>
                    <Check size={14} color="#008B5C" strokeWidth={4} />
                  </View>
                  <Text className='text-gray-700 text-sm font-bold'>
                    {t("dashboard.loans.no_loans.benefits.low")}
                  </Text>
                </View>
              </View>

              {/* CTA Button */}
              <TouchableOpacity
                className='bg-greenPrimary rounded-2xl py-5 shadow-xl shadow-greenPrimary/30'
                onPress={() => router.push("/(loans)/Loans")}
                activeOpacity={0.85}
              >
                <View className='flex-row items-center justify-center gap-2'>
                  <Text className='text-white font-black text-lg tracking-wide'>
                    {t("dashboard.loans.no_loans.button")}
                  </Text>
                  <ChevronRight size={22} color="white" strokeWidth={3} />
                </View>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>



    </BgPrimaryScreen >
  );
}

