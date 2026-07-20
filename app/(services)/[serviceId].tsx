//@ts-nocheck
import { getServiceById } from '@/services/servicesService';
import { FontAwesome5, Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert,
    KeyboardAvoidingView,
    Linking,
    Platform,
    SafeAreaView,
    ScrollView,
    Share,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

const SERVICE_ICONS = {
    'Tooko Service': 'account-group',
    'Taran Program': 'chart-line',
    'Taakulo Program': 'hand-heart',
    'Tanaad Program': 'account-cash',
    'Talo Maal': 'chat-alert',
    'Maal Dhowr': 'school',
    'Maal Coop Service': 'office-building',
    'Degaan Maal Service': 'home-group',
    'Xisaab Maal': 'calculator',
};

const SERVICE_COLORS = {
    'Tooko Service': '#4CAF50',
    'Taran Program': '#2196F3',
    'Taakulo Program': '#FF9800',
    'Tanaad Program': '#9C27B0',
    'Talo Maal': '#00BCD4',
    'Maal Dhowr': '#FF5722',
    'Maal Coop Service': '#795548',
    'Degaan Maal Service': '#607D8B',
    'Xisaab Maal': '#009688',
};

export default function ServiceDetailScreen() {
    const { t } = useTranslation();
    const { serviceId } = useLocalSearchParams();
    const service = getServiceById(serviceId as string);

    // For calculator
    const [buyingPrice, setBuyingPrice] = useState('');
    const [sellingPrice, setSellingPrice] = useState('');
    const [expenses, setExpenses] = useState('');
    const [overheadCosts, setOverheadCosts] = useState('');
    const [quantity, setQuantity] = useState('1');

    if (!service) {
        return (
            <SafeAreaView className="flex-1 bg-gray-50 justify-center items-center">
                <Text className="text-lg text-gray-600">{t('services_screen.service_not_found')}</Text>
                <TouchableOpacity
                    onPress={() => router.back()}
                    className="mt-4 bg-greenPrimary rounded-lg py-3 px-6"
                >
                    <Text className="text-white font-bold">{t('common_phrases.go_back')}</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const serviceColor = SERVICE_COLORS[service.title] || '#08518F';
    const isCalculator = service.title === 'Xisaab Maal';

    const handleStartPlan = () => {
        if (isCalculator) {
            // For calculator, no USSD needed
            return;
        }

        Alert.alert(
            t('services_screen.start_ussd'),
            t('services_screen.dial_to_begin', { code: service.ussdCode }),
            [
                { text: t('common_phrases.cancel'), style: 'cancel' },
                {
                    text: t('common_phrases.dial_now'),
                    onPress: () => {
                        const phoneNumber = `tel:${service.ussdCode}`;
                        Linking.openURL(phoneNumber).catch(err => {
                            Alert.alert(t('common_phrases.error'), t('common_phrases.unable_open_dialer'));
                        });
                    }
                }
            ]
        );
    };

    const handleShare = async () => {
        try {
            await Share.share({
                message: t('services_screen.share_message', { title: t(`services_data.${service.id}.title`), desc: t(`services_data.${service.id}.short_desc`) }),
                url: 'https://maalmicrofinance.com',
                title: service.title
            });
        } catch (error) {
            console.error('Error sharing:', error);
        }
    };

    const formatCurrency = (amount: number) => {
        return `$${amount?.toLocaleString()}`;
    };

    // Calculate profit/loss
    const calculateProfit = () => {
        const buy = parseFloat(buyingPrice) || 0;
        const sell = parseFloat(sellingPrice) || 0;
        const exp = parseFloat(expenses) || 0;
        const overhead = parseFloat(overheadCosts) || 0;
        const qty = parseInt(quantity) || 1;

        const totalCost = (buy * qty) + exp + overhead;
        const totalRevenue = sell * qty;
        const profit = totalRevenue - totalCost;
        const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;
        const roi = totalCost > 0 ? (profit / totalCost) * 100 : 0;

        return {
            totalCost,
            totalRevenue,
            profit,
            profitMargin,
            roi,
            isProfit: profit >= 0,
            breakEvenQuantity: buy > 0 ? Math.ceil((exp + overhead) / (sell - buy)) : 0
        };
    };

    const profitData = calculateProfit();

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

            {/* Header with Back Button */}
            <View className="flex-row items-center justify-between px-4 pb-3 pt-12 border-b border-gray-200">
                <TouchableOpacity
                    onPress={() => router.back()}
                    className="p-2"
                >
                    <Ionicons name="arrow-back" size={24} color="#374151" />
                </TouchableOpacity>

                <View className="flex-1 items-center">
                    <Text className="text-lg font-bold text-gray-900">{t(`services_data.${service.id}.title`)}</Text>
                    <Text className="text-gray-600 text-xs">
                        {t(`categories.${service.category}`)}
                    </Text>
                </View>

                <TouchableOpacity
                    onPress={handleShare}
                    className="p-2"
                >
                    <Ionicons name="share-outline" size={24} color="#374151" />
                </TouchableOpacity>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="flex-1"
            >
                <ScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: isCalculator ? 300 : 150 }}
                >
                    {/* Hero Section */}
                    <View
                        className="h-50 items-center justify-center"
                        style={{ backgroundColor: `${serviceColor}15` }}
                    >
                        <View className="w-20 h-20 rounded-full items-center justify-center mt-2 mb-4"
                            style={{ backgroundColor: serviceColor }}
                        >
                            <MaterialCommunityIcons
                                name={SERVICE_ICONS[service.title]}
                                size={40}
                                color="white"
                            />
                        </View>
                        <Text className="text-2xl font-bold" style={{ color: serviceColor }}>
                            {t(`services_data.${service.id}.title`)}
                        </Text>
                        <Text className="text-gray-700 text-center px-8 mt-1 mb-7">
                            {t(`services_data.${service.id}.short_desc`)}
                        </Text>
                    </View>

                    {isCalculator ? (
                        /* Profit Calculator Section */
                        <View className="px-4 space-y-6 mt-6">
                            <Text className="text-2xl font-bold text-center" style={{ color: serviceColor }}>
                                {t('services_screen.profit_calculator')}
                            </Text>

                            {/* Input Fields */}
                            <View className="space-y-4">
                                <View>
                                    <Text className="text-gray-700 mb-2 font-medium">{t('services_screen.buying_price')}</Text>
                                    <TextInput
                                        value={buyingPrice}
                                        onChangeText={setBuyingPrice}
                                        placeholder={t('services_screen.amount_placeholder')}
                                        keyboardType="numeric"
                                        className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                                    />
                                </View>

                                <View>
                                    <Text className="text-gray-700 mb-2 font-medium">{t('services_screen.selling_price')}</Text>
                                    <TextInput
                                        value={sellingPrice}
                                        onChangeText={setSellingPrice}
                                        placeholder={t('services_screen.amount_placeholder')}
                                        keyboardType="numeric"
                                        className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                                    />
                                </View>

                                <View>
                                    <Text className="text-gray-700 mb-2 font-medium">{t('services_screen.quantity')}</Text>
                                    <TextInput
                                        value={quantity}
                                        onChangeText={setQuantity}
                                        placeholder={t('services_screen.quantity')}
                                        keyboardType="numeric"
                                        className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                                    />
                                </View>

                                <View>
                                    <Text className="text-gray-700 mb-2 font-medium">{t('services_screen.additional_expenses')}</Text>
                                    <TextInput
                                        value={expenses}
                                        onChangeText={setExpenses}
                                        placeholder="Transport, packaging, etc."
                                        keyboardType="numeric"
                                        className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                                    />
                                </View>

                                <View>
                                    <Text className="text-gray-700 mb-2 font-medium">{t('services_screen.overhead_costs')}</Text>
                                    <TextInput
                                        value={overheadCosts}
                                        onChangeText={setOverheadCosts}
                                        placeholder="Rent, utilities, salaries, etc."
                                        keyboardType="numeric"
                                        className="bg-gray-50 border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                                    />
                                </View>
                            </View>

                            {/* Results Section */}
                            {(buyingPrice || sellingPrice) && (
                                <View className={`p-6 rounded-2xl ${profitData.isProfit ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                                    <Text className={`text-center text-2xl font-bold mb-4 ${profitData.isProfit ? 'text-green-800' : 'text-red-800'}`}>
                                        {profitData.isProfit ? `💰 ${t('services_screen.net_profit').toUpperCase()}` : `📉 ${t('services_screen.net_loss').toUpperCase()}`}
                                    </Text>

                                    <View className="space-y-3">
                                        <View className="flex-row justify-between">
                                            <Text className="text-gray-700">{t('services_screen.total_cost')}:</Text>
                                            <Text className="font-bold text-gray-900">${profitData.totalCost.toFixed(2)}</Text>
                                        </View>

                                        <View className="flex-row justify-between">
                                            <Text className="text-gray-700">{t('services_screen.total_revenue')}:</Text>
                                            <Text className="font-bold text-gray-900">${profitData.totalRevenue.toFixed(2)}</Text>
                                        </View>

                                        <View className="border-t border-gray-300 pt-3">
                                            <View className="flex-row justify-between">
                                                <Text className={`text-lg font-bold ${profitData.isProfit ? 'text-green-700' : 'text-red-700'}`}>
                                                    {profitData.isProfit ? `${t('services_screen.net_profit')}:` : `${t('services_screen.net_loss')}:`}
                                                </Text>
                                                <Text className={`text-2xl font-bold ${profitData.isProfit ? 'text-green-700' : 'text-red-700'}`}>
                                                    ${Math.abs(profitData.profit).toFixed(2)}
                                                </Text>
                                            </View>
                                        </View>

                                        <View className="flex-row justify-between">
                                            <Text className="text-gray-700">{t('services_screen.profit_margin')}:</Text>
                                            <Text className={`font-bold ${profitData.profitMargin >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                                                {profitData.profitMargin.toFixed(1)}%
                                            </Text>
                                        </View>

                                        <View className="flex-row justify-between">
                                            <Text className="text-gray-700">{t('services_screen.roi')}:</Text>
                                            <Text className={`font-bold ${profitData.roi >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                                                {profitData.roi.toFixed(1)}%
                                            </Text>
                                        </View>

                                        {profitData.breakEvenQuantity > 0 && (
                                            <View className="mt-4 p-3 bg-blue-50 rounded-lg">
                                                <Text className="text-blue-800 text-center font-medium">
                                                    💡 {t('services_screen.break_even', { count: profitData.breakEvenQuantity })}
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                </View>
                            )}

                            {/* Tips Section */}
                            <View className="bg-yellow-50 p-4 rounded-xl border border-yellow-200">
                                <Text className="font-bold text-yellow-900 mb-2">💰 {t('services_screen.maximization_tips')}</Text>
                                <View className="space-y-2">
                                    <Text className="text-yellow-800 text-sm">• {t('services_screen.tip_reduce_overhead')}</Text>
                                    <Text className="text-yellow-800 text-sm">• {t('services_screen.tip_bulk_buy')}</Text>
                                    <Text className="text-yellow-800 text-sm">• {t('services_screen.tip_increase_price')}</Text>
                                    <Text className="text-yellow-800 text-sm">• {t('services_screen.tip_minimize_waste')}</Text>
                                    <Text className="text-yellow-800 text-sm">• {t('services_screen.tip_track_expenses')}</Text>
                                </View>
                            </View>
                        </View>
                    ) : (
                        /* Regular Service Content */
                        <>
                            {/* Quick Stats */}
                            <View className="mx-4 -mt-6 bg-white rounded-xl shadow-lg p-4 mb-6">
                                <View className="flex-row justify-around">
                                    <View className="items-center">
                                        <View
                                            className="w-12 h-12 rounded-full items-center justify-center mb-2"
                                            style={{ backgroundColor: `${serviceColor}20` }}
                                        >
                                            <Ionicons name="cash-outline" size={24} color={serviceColor} />
                                        </View>
                                        <Text className="text-sm text-gray-600">{t('services_screen.amount_range')}</Text>
                                        <Text className="font-bold text-gray-900">
                                            {formatCurrency(service.minAmount)} - {formatCurrency(service.maxAmount)}
                                        </Text>
                                    </View>

                                    <View className="items-center">
                                        <View
                                            className="w-12 h-12 rounded-full items-center justify-center mb-2"
                                            style={{ backgroundColor: `${serviceColor}20` }}
                                        >
                                            <Ionicons name="calendar-outline" size={24} color={serviceColor} />
                                        </View>
                                        <Text className="text-sm text-gray-600">{t('services_screen.period')}</Text>
                                        <Text className="font-bold text-gray-900">
                                            {t(`services_data.${service.id}.savings_period`)}
                                        </Text>
                                    </View>

                                    {service.profitRate && (
                                        <View className="items-center">
                                            <View
                                                className="w-12 h-12 rounded-full items-center justify-center mb-2"
                                                style={{ backgroundColor: `${serviceColor}20` }}
                                            >
                                                <MaterialIcons name="percent" size={24} color={serviceColor} />
                                            </View>
                                            <Text className="text-sm text-gray-600">{t('services_screen.profit_rate')}</Text>
                                            <Text className="font-bold text-gray-900">{t(`services_data.${service.id}.profit_rate_val`) || service.profitRate}</Text>
                                        </View>
                                    )}
                                </View>
                            </View>

                            {/* Content Sections */}
                            <View className="px-4 space-y-6">
                                {/* Service Description */}
                                <View>
                                    <View className="flex-row items-center mb-3">
                                        <Ionicons name="document-text-outline" size={20} color={serviceColor} />
                                        <Text className="ml-2 text-lg font-bold text-gray-900">{t('loan_requirements.description_title')}</Text>
                                    </View>
                                    <Text className="text-gray-700 leading-6">
                                        {t(`services_data.${service.id}.desc`)}
                                    </Text>
                                </View>

                                {/* How It Works */}
                                <View>
                                    <View className="flex-row items-center mb-3">
                                        <MaterialCommunityIcons name="cogs" size={20} color={serviceColor} />
                                        <Text className="ml-2 text-lg font-bold text-gray-900">{t('services_screen.how_it_works')}</Text>
                                    </View>
                                    <View className="space-y-3">
                                        {(t(`services_data.${service.id}.how_it_works`, { returnObjects: true }) as string[] || service.howItWorks).map((step, index) => (
                                            <View key={index} className="flex-row items-start">
                                                <View
                                                    className="w-6 h-6 rounded-full items-center justify-center mr-3 mt-1"
                                                    style={{ backgroundColor: serviceColor }}
                                                >
                                                    <Text className="text-white text-xs font-bold">{index + 1}</Text>
                                                </View>
                                                <Text className="text-gray-700 flex-1">{step}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>

                                {/* Features */}
                                <View>
                                    <View className="flex-row items-center mb-3">
                                        <Ionicons name="star-outline" size={20} color={serviceColor} />
                                        <Text className="ml-2 text-lg font-bold text-gray-900">{t('services_screen.key_features')}</Text>
                                    </View>
                                    <View className="space-y-2">
                                        {(t(`services_data.${service.id}.features`, { returnObjects: true }) as string[] || service.features).map((feature, index) => (
                                            <View key={index} className="flex-row items-start">
                                                <Ionicons name="checkmark-circle" size={18} color={serviceColor} style={{ marginTop: 2 }} />
                                                <Text className="ml-2 text-gray-700 flex-1">{feature}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>

                                {/* Requirements */}
                                {service.requirements && service.requirements.length > 0 && (
                                    <View>
                                        <View className="flex-row items-center mb-3">
                                            <MaterialIcons name="checklist" size={20} color={serviceColor} />
                                            <Text className="ml-2 text-lg font-bold text-gray-900">{t('services_screen.requirements')}</Text>
                                        </View>
                                        <View className="space-y-2">
                                            {(t(`services_data.${service.id}.requirements`, { returnObjects: true }) as string[] || service.requirements).map((req, index) => (
                                                <View key={index} className="flex-row items-start">
                                                    <Ionicons name="document-attach-outline" size={18} color={serviceColor} style={{ marginTop: 2 }} />
                                                    <Text className="ml-2 text-gray-700 flex-1">{req}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                )}

                                {/* Eligibility */}
                                {service.eligibility && service.eligibility.length > 0 && (
                                    <View>
                                        <View className="flex-row items-center mb-3">
                                            <FontAwesome5 name="user-check" size={20} color={serviceColor} />
                                            <Text className="ml-2 text-lg font-bold text-gray-900">{t('services_screen.eligibility')}</Text>
                                        </View>
                                        <View className="space-y-3">
                                            {(t(`services_data.${service.id}.eligibility`, { returnObjects: true }) as string[] || service.eligibility).map((item, index) => (
                                                <View key={index} className="flex-row items-start">
                                                    <Ionicons name="checkmark" size={18} color={serviceColor} style={{ marginTop: 2 }} />
                                                    <Text className="ml-2 text-gray-700 flex-1">{item}</Text>
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                )}

                                {/* Shariah Compliance Note */}
                                <View className="bg-green-50 p-4 my-3 rounded-xl border border-green-200">
                                    <View className="flex-row items-start mb-2">
                                        <MaterialCommunityIcons name="mosque" size={20} color="#059669" />
                                        <Text className="ml-2 font-bold text-green-900">{t('services_screen.shariah_compliant_title')}</Text>
                                    </View>
                                    <Text className="text-green-800 text-sm leading-5">
                                        {t('services_screen.shariah_compliant_desc')}
                                    </Text>
                                </View>

                                {/* Contact Information */}
                                <View className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                                    <View className="flex-row items-start mb-3">
                                        <Ionicons name="call-outline" size={20} color="#2563eb" />
                                        <Text className="ml-2 font-bold text-blue-900">{t('services_screen.contact_info')}</Text>
                                    </View>

                                    <TouchableOpacity
                                        className="flex-row items-center mb-2"
                                        onPress={() => Linking.openURL('tel:+252771842677')}
                                    >
                                        <Ionicons name="phone-portrait-outline" size={16} color="#2563eb" />
                                        <Text className="ml-2 text-blue-800">+252 771 842 677</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        className="flex-row items-center mb-2"
                                        onPress={() => Linking.openURL('mailto:operations@maalmicrofinance.com')}
                                    >
                                        <Ionicons name="mail-outline" size={16} color="#2563eb" />
                                        <Text className="ml-2 text-blue-800">operations@maalmicrofinance.com</Text>
                                    </TouchableOpacity>

                                    <View className="flex-row items-center">
                                        <Ionicons name="time-outline" size={16} color="#2563eb" />
                                        <Text className="ml-2 text-blue-800">{t('services_screen.business_hours')}</Text>
                                    </View>
                                </View>
                            </View>
                        </>
                    )}

                    <View className="h-32" />
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Fixed Action Button */}
            <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4">
                {isCalculator ? (
                    <View className="space-y-3">
                        <TouchableOpacity
                            onPress={() => {
                                // Reset calculator
                                setBuyingPrice('');
                                setSellingPrice('');
                                setExpenses('');
                                setOverheadCosts('');
                                setQuantity('1');
                            }}
                            className="rounded-xl py-3 px-6 flex-row items-center justify-center border-2 mb-2"
                            style={{ borderColor: serviceColor }}
                        >
                            <Ionicons name="refresh" size={20} color={serviceColor} />
                            <Text className="ml-2 font-bold text-center text-lg" style={{ color: serviceColor }}>
                                {t('services_screen.reset_calculator')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <TouchableOpacity
                        onPress={handleStartPlan}
                        className="rounded-xl py-4 px-6 flex-row items-center justify-center mb-2"
                        style={{ backgroundColor: serviceColor }}
                    >
                        <MaterialCommunityIcons name="cellphone" size={24} color="white" />
                        <View className="ml-3">
                            <Text className="text-white font-bold text-center text-lg">
                                {t('services_screen.start_ussd')}
                            </Text>
                            <Text className="text-white/90 text-center text-sm">
                                {t('services_screen.dial_to_begin', { code: service.ussdCode || '*719*70#' })}
                            </Text>
                        </View>
                    </TouchableOpacity>
                )}
            </View>
        </SafeAreaView>
    );
}