import HeaderComponent from '@/components/HeaderComponent';
import LayeredBalanceCard from '@/components/LayeredVirtualCard';
import { useGlobalContext } from '@/context/GlobalProvider';
import { generateXref } from '@/Utils/generateXref';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronRight, Plus, Wallet } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchSavingsAccounts } from '../api/savings';

export default function Accounts() {
    const { action } = useLocalSearchParams<{ action?: string }>();
    const [accounts, setAccounts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const { user, deviceId, clientId } = useGlobalContext();

    const fetchAccounts = async () => {
        if (!user?.userId) {
            setLoading(false);
            return;
        }
        setLoading(true);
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
                    customerId: user?.userId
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
            const response = await fetchSavingsAccounts(data);
            if (response && response.data && response.data.accounts) {
                setAccounts(response.data.accounts);
            }
        } catch (error) {
            console.error('Error fetching accounts:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAccounts();
    }, [user?.userId]);

    return (
        <>
            <StatusBar style="dark" />
            <SafeAreaView className='flex-1 bg-white' edges={['top']}>
                <HeaderComponent
                    screenTitle={action ? `Select Account for ${action}` : "My Accounts"}
                    onPress={() => router.back()}
                    color='black'
                />

                {loading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator size="large" color="#008B5C" />
                        <Text className="text-gray-500 mt-4 font-medium">Loading accounts...</Text>
                    </View>
                ) : accounts.length === 0 ? (
                    <View className="flex-1 items-center justify-center px-10">
                        <View className="bg-green-50 p-6 rounded-full mb-6">
                            <Wallet size={48} color="#008B5C" />
                        </View>
                        <Text className="text-headings font-black text-2xl text-center mb-2">No Accounts Yet</Text>
                        <Text className="text-gray-500 text-center text-lg mb-8">
                            You don&apos;t have any active savings accounts at the moment.
                        </Text>
                        <TouchableOpacity
                            onPress={() => router.push("/accounts/openAccount")}
                            className='bg-greenPrimary w-full rounded-2xl py-5 shadow-lg shadow-greenPrimary/30 flex-row items-center justify-center gap-2'
                        >
                            <Plus size={24} color="white" strokeWidth={3} />
                            <Text className='text-white font-black text-lg'>Open New Account</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <ScrollView
                        className="flex-1 px-5 pt-4"
                        showsVerticalScrollIndicator={false}
                    >
                        <Text className="text-headings/40 font-bold uppercase tracking-widest text-xs mb-4">
                            Select an account to proceed
                        </Text>

                        {accounts.map((account, index) => (
                            <TouchableOpacity
                                key={index}
                                activeOpacity={0.9}
                                className="mb-6"
                                onPress={() => {
                                    router.push({
                                        pathname: '/accounts/[accountId]',
                                        params: { accountId: account.id, initialAction: action }
                                    });
                                }}
                            >
                                <LayeredBalanceCard
                                    name={account.name}
                                    balance={`${account.currency_id?.[1] || '$'} ${account.balance || '0.00'}`}
                                    accountNumber={account.account_number || account.partner_id?.[1] || "—"}
                                    accountTypeLabel={account.account_type_id?.[1] || "Savings Account"}
                                    accountId={account.id}
                                />
                                <View className="absolute right-4 top-1/2 -mt-4 bg-white/20 p-2 rounded-full">
                                    <ChevronRight size={20} color="white" strokeWidth={3} />
                                </View>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                )}

                <View className="px-5 pb-12 pt-4">
                    <TouchableOpacity
                        onPress={() => router.push("/accounts/openAccount")}
                        className="bg-gray-50 border border-gray-100 rounded-3xl py-5 items-center justify-center flex-row gap-2"
                    >
                        <Plus size={20} color="#008B5C" strokeWidth={2.5} />
                        <Text className="text-headings font-bold">Open Another Account</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        </>
    );
}
