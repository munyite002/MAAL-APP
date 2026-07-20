//@ts-nocheck
import { useGlobalContext } from '@/context/GlobalProvider';
import { services } from '@/services/servicesService';
import { generateXref } from '@/Utils/generateXref';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    ActivityIndicator,
    Modal,
    Platform,
    ScrollView,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getAccountTypes } from '../api/savings';

export default function ServicesScreen() {
    const { t } = useTranslation();
    const { location, clientId, deviceId } = useGlobalContext();
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [showCalculator, setShowCalculator] = useState(false);
    const [accountTypes, setAccountTypes] = useState<any[]>([]);
    const [loadingAccountTypes, setLoadingAccountTypes] = useState(false);

    useEffect(() => {
        fetchAccountTypes();
    }, []);

    const fetchAccountTypes = async () => {
        setLoadingAccountTypes(true);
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
                const filtered = response.data.account_types.filter(
                    (acct: any) => acct.id !== 11);
                setAccountTypes(filtered);
            }
        } catch (error) {
            console.error('Error fetching account types:', error);
        } finally {
            setLoadingAccountTypes(false);
        }
    };

    const handleServicePress = (service: any) => {
        if (service.isDynamic) {
            router.push(`/accounts/openAccount`);
        } else {
            router.push(`/(services)/${service.id}`);
        }
    };

    const categories = [
        { id: 'all', name: t('products_screen.categories.all'), icon: 'apps' },
        { id: 'savings', name: t('products_screen.categories.savings'), icon: 'bank' },
        { id: 'investment', name: t('products_screen.categories.investment'), icon: 'chart-line' },
        { id: 'support', name: t('products_screen.categories.support'), icon: 'hand-heart' },
        { id: 'group', name: t('products_screen.categories.group'), icon: 'account-group' },
    ];

    const getServiceMetadata = (name: string) => {
        const lowerName = name.toLowerCase();
        if (lowerName.includes('taran')) return { icon: 'chart-line', color: '#2196F3', category: 'investment', description: t('services_data.2.short_desc') };
        if (lowerName.includes('taakulo')) return { icon: 'hand-heart', color: '#FF9800', category: 'support', description: t('services_data.3.short_desc') };
        if (lowerName.includes('tooko')) {
            if (lowerName.includes('cooperative') || lowerName.includes('clan')) {
                return { icon: 'office-building', color: '#795548', category: 'group', description: t('services_data.7.short_desc') };
            }
            return { icon: 'account-group', color: '#4CAF50', category: 'savings', description: t('services_data.1.short_desc') };
        }
        if (lowerName.includes('cooperative')) return { icon: 'office-building', color: '#795548', category: 'group', description: t('services_data.7.short_desc') };
        return { icon: 'bank', color: '#008B5C', category: 'savings', description: '' };
    };

    const cleanName = (name: string) => {
        return name
            .replace(/^MUQ-KM4-Client/, '')
            .replace(/Fixed Term Deposit Saving A\/C/g, '')
            .replace(/Saving A\/C/g, '')
            .trim();
    };

    const dynamicServices = accountTypes.map(acct => {
        const meta = getServiceMetadata(acct.name);
        return {
            id: `dynamic_${acct.id}`,
            title: cleanName(acct.name),
            shortDescription: meta.description || t('accounts.profit_rate_with_value', { rate: acct.interest_rate }),
            category: meta.category,
            icon: meta.icon,
            color: meta.color,
            isDynamic: true,
            originalData: acct
        };
    });

    const combinedServices = [...dynamicServices];

    const filteredServices = combinedServices.filter(service => {
        const matchesCategory = selectedCategory === 'all' || service.category === selectedCategory;
        const serviceTitle = service.isDynamic
            ? service.title
            : t(`services_data.${service.id}.title`);
        const matchesSearch = serviceTitle.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const renderServiceCard = (service: any) => (
        <TouchableOpacity
            key={service.id}
            onPress={() => handleServicePress(service)}
            className="bg-white rounded-2xl mb-4 mx-4 overflow-hidden"
            style={{
                elevation: 4,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.08,
                shadowRadius: 12,
                borderLeftWidth: 4,
                borderLeftColor: service.color,
            }}
        >
            <View className="p-5">
                <View className="flex-row items-start mb-3">
                    <View
                        className="w-12 h-12 rounded-xl items-center justify-center mr-3"
                        style={{ backgroundColor: `${service.color}20` }}
                    >
                        <MaterialCommunityIcons
                            name={service.icon}
                            size={28}
                            color={service.color}
                        />
                    </View>

                    <View className="flex-1">
                        <Text className="text-lg font-bold text-gray-900 mb-1">
                            {service.isDynamic ? service.title : t(`services_data.${service.id}.title`)}
                        </Text>

                        {/* Service Tag */}
                        <View className="flex-row items-center">
                            <View
                                className="px-2 py-1 rounded-md mr-2"
                                style={{ backgroundColor: `${service.color}15` }}
                            >
                                <Text
                                    className="text-xs font-semibold"
                                    style={{ color: service.color }}
                                >
                                    {t(`products_screen.categories.${service.category}`)}
                                </Text>
                            </View>

                            {service.featured && (
                                <View className="px-2 py-1 rounded-md bg-yellow-100">
                                    <Text className="text-yellow-800 text-xs font-semibold">{t('services_screen.featured')}</Text>
                                </View>
                            )}
                        </View>
                    </View>
                </View>

                {/* Short Description */}
                <Text className="text-gray-600 text-sm mb-4 leading-5">
                    {service.isDynamic ? service.shortDescription : t(`services_data.${service.id}.short_desc`)}
                </Text>

                {/* Quick Info */}
                <View className="flex-row items-center justify-between mb-3">
                    {service.minAmount && (
                        <View className="flex-row items-center">
                            <Ionicons name="cash-outline" size={14} color="#6b7280" />
                            <Text className="ml-1 text-gray-600 text-xs">
                                ${service.minAmount} - ${service.maxAmount}
                            </Text>
                        </View>
                    )}

                    {service.savingsPeriod && (
                        <View className="flex-row items-center">
                            <Ionicons name="calendar-outline" size={14} color="#6b7280" />
                            <Text className="ml-1 text-gray-600 text-xs">
                                {t(`services_data.${service.id}.savings_period`)}
                            </Text>
                        </View>
                    )}

                    {service.hasCalculator && (
                        <TouchableOpacity
                            onPress={(e) => {
                                e.stopPropagation();
                                setShowCalculator(true);
                            }}
                            className="flex-row items-center"
                        >
                            <MaterialCommunityIcons name="calculator" size={14} color="#6b7280" />
                            <Text className="ml-1 text-gray-600 text-xs">{t('services_screen.calculate')}</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Action Buttons */}
                <View className="flex-row gap-2">
                    <TouchableOpacity
                        onPress={() => handleServicePress(service)}
                        className="flex-1 rounded-lg py-2.5 px-4 flex-row items-center justify-center"
                        style={{ backgroundColor: service.color }}
                        activeOpacity={0.8}
                    >
                        <Text className="text-white font-semibold text-xs mr-1">
                            {service.isDynamic ? t('accounts.open_now') : t('services_screen.learn_more')}
                        </Text>
                        <Ionicons name="arrow-forward" size={14} color="white" />
                    </TouchableOpacity>

                    {service.hasCalculator && (
                        <TouchableOpacity
                            onPress={(e) => {
                                e.stopPropagation();
                                setShowCalculator(true);
                            }}
                            className="w-12 rounded-lg py-2.5 px-2 items-center justify-center border"
                            style={{ borderColor: service.color }}
                        >
                            <MaterialCommunityIcons name="calculator" size={16} color={service.color} />
                        </TouchableOpacity>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView className="flex-1 bg-gray-50">
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

            {/* Header */}
            <View className="bg-white px-4 pt-8 pb-4 border-b border-gray-100">
                <View className="flex-row items-center mb-3">
                    <TouchableOpacity
                        onPress={() => router.back()}
                        className="mr-3 w-10 h-10 rounded-full bg-gray-100 items-center justify-center"
                        activeOpacity={0.7}
                    >
                        <Ionicons name="arrow-back" size={22} color="#1f2937" />
                    </TouchableOpacity>

                    <View className="flex-1">
                        <Text className="text-2xl font-bold text-gray-900">
                            {t('services_screen.title')}
                        </Text>
                        <Text className="text-gray-600 text-sm mt-1">
                            {t('services_screen.subtitle')}
                        </Text>
                    </View>
                </View>

                {/* Search Bar */}
                <View className="mt-3">
                    <View className="flex-row items-center bg-gray-100 rounded-lg px-4 py-2">
                        <Ionicons name="search" size={20} color="#9ca3af" />
                        <TextInput
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            placeholder={t('services_screen.search_placeholder')}
                            className="flex-1 ml-2 text-gray-900"
                        />
                        {searchQuery ? (
                            <TouchableOpacity onPress={() => setSearchQuery('')}>
                                <Ionicons name="close-circle" size={20} color="#9ca3af" />
                            </TouchableOpacity>
                        ) : null}
                    </View>
                </View>
            </View>

            {/* Categories Selector */}
            <View className="bg-white pb-4">
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
                >
                    {categories.map((cat) => (
                        <TouchableOpacity
                            key={cat.id}
                            onPress={() => setSelectedCategory(cat.id)}
                            className={`flex-row items-center px-4 py-2.5 rounded-full border ${selectedCategory === cat.id
                                ? 'bg-greenPrimary border-greenPrimary'
                                : 'bg-white border-gray-200'
                                }`}
                        >
                            <MaterialCommunityIcons
                                name={cat.icon as any}
                                size={18}
                                color={selectedCategory === cat.id ? 'white' : '#6b7280'}
                            />
                            <Text className={`ml-2 font-semibold ${selectedCategory === cat.id ? 'white' : 'text-gray-600'
                                }`} style={{ color: selectedCategory === cat.id ? 'white' : '#6b7280' }}>
                                {cat.name}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Services List */}
            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingVertical: 16 }}
            >
                {loadingAccountTypes && accountTypes.length === 0 ? (
                    <View className="flex-1 items-center justify-center py-20">
                        <ActivityIndicator size="large" color="#008B5C" />
                        <Text className="text-gray-500 mt-4">{t('common_phrases.loading')}</Text>
                    </View>
                ) : filteredServices.length === 0 ? (
                    <View className="flex-1 items-center justify-center py-20">
                        <MaterialCommunityIcons name="magnify-close" size={64} color="#d1d5db" />
                        <Text className="text-gray-500 text-lg mt-4">{t('services_screen.no_services_found')}</Text>
                        <Text className="text-gray-400 mt-1">{t('services_screen.try_different')}</Text>
                    </View>
                ) : (
                    <>
                        {filteredServices.map(renderServiceCard)}
                        <View className="h-20" />
                    </>
                )}
            </ScrollView>

            {/* Profit Calculator Modal */}
            <Modal
                visible={showCalculator}
                animationType="slide"
                transparent={true}
            >
                <View className="flex-1 bg-black/50 justify-end">
                    <View className="bg-white rounded-t-3xl p-6 max-h-[90%]">
                        <View className="flex-row items-center justify-between mb-4">
                            <Text className="text-xl font-bold text-gray-900">{t('services_screen.profit_calculator')}</Text>
                            <TouchableOpacity onPress={() => setShowCalculator(false)}>
                                <Ionicons name="close" size={24} color="#374151" />
                            </TouchableOpacity>
                        </View>

                        <ScrollView>
                            <View className="space-y-4">
                                <View>
                                    <Text className="text-gray-700 mb-2">{t('services_screen.select_service')}</Text>
                                    <View className="flex-row flex-wrap gap-2">
                                        {services.filter(s => s.hasCalculator).map(service => (
                                            <TouchableOpacity
                                                key={service.id}
                                                className="px-4 py-2 rounded-lg border border-gray-300"
                                            >
                                                <Text className="text-gray-900">{t(`services_data.${service.id}.title`)}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                </View>

                                <View>
                                    <Text className="text-gray-700 mb-2">{t('services_screen.amount_label')}</Text>
                                    <TextInput
                                        placeholder={t('services_screen.amount_placeholder')}
                                        keyboardType="numeric"
                                        className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900"
                                    />
                                </View>

                                <View>
                                    <Text className="text-gray-700 mb-2">{t('services_screen.duration_label')}</Text>
                                    <TextInput
                                        placeholder={t('services_screen.duration_placeholder')}
                                        keyboardType="numeric"
                                        className="bg-gray-100 rounded-lg px-4 py-3 text-gray-900"
                                    />
                                </View>

                                <TouchableOpacity className="bg-greenPrimary rounded-xl py-4 px-6 mt-4">
                                    <Text className="text-white font-bold text-center text-lg">
                                        {t('services_screen.calculate_button')}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}