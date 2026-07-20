import { getOrderDetails, OrderDetails } from '@/app/api/orders';
import HeaderComponent from '@/components/HeaderComponent';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, CheckCircle2, Clock, MapPin, Truck } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function OrderDetailsScreen() {
    const { orderId, success } = useLocalSearchParams<{ orderId: string, success?: string }>();
    const [order, setOrder] = useState<OrderDetails | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (orderId) {
            fetchOrderDetails();
        }
    }, [orderId]);

    const fetchOrderDetails = async () => {
        try {
            setLoading(true);
            const response = await getOrderDetails(Number(orderId));
            const data: any = response.data.data;
            console.log("Order Response: ", data);
            const mappedOrder = {
                ...data,
                orderNumber: data.order_number || data.orderNumber,
                orderDate: data.order_date || data.orderDate,
                status: data.order_status || data.status,
                totalAmount: data.grand_total || data.totalAmount || 0,
                itemCount: data.total_items || data.itemCount || 0,
                shippingAddress: data.shipping_address || data.shippingAddress || '',
                shippingCity: data.shipping_city || data.shippingCity || '',
                shippingCountry: data.shipping_country || data.shippingCountry || '',
                paymentMethod: data.payment_method || data.paymentMethod || 'N/A',
                items: Array.isArray(data.items) ? data.items.map((item: any) => ({
                    ...item,
                    productName: item.product_name || item.productName,
                    subTotal: item.sub_total || item.subTotal || 0,
                })) : []
            };
            setOrder(mappedOrder);
        } catch (error) {
            console.error('Error fetching order details:', error);
            Alert.alert('Error', 'Failed to load order details.');
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status?.toUpperCase()) {
            case 'PENDING': return 'text-orange-500 bg-orange-50 border-orange-100';
            case 'COMPLETED': return 'text-green-600 bg-green-50 border-green-100';
            case 'CANCELLED': return 'text-red-500 bg-red-50 border-red-100';
            case 'SHIPPED': return 'text-blue-500 bg-blue-50 border-blue-100';
            default: return 'text-gray-500 bg-gray-50 border-gray-100';
        }
    };

    if (loading) {
        return (
            <SafeAreaView className="flex-1 bg-white items-center justify-center">
                <ActivityIndicator size="large" color="#10B981" />
            </SafeAreaView>
        );
    }

    if (!order) {
        return (
            <SafeAreaView className="flex-1 bg-white items-center justify-center px-6">
                <Text className="text-gray-900 text-xl font-bold mb-4">Order not found</Text>
                <TouchableOpacity onPress={() => router.back()} className="bg-gray-900 px-6 py-3 rounded-xl">
                    <Text className="text-white font-bold">Go Back</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style="dark" />
            <HeaderComponent
                screenTitle={success === 'true' ? "Order Success" : "Order Details"}
                onPress={() => success === 'true' ? router.push('/(tabs)/home') : router.back()}
                showCart={false}
            />

            <ScrollView
                className="flex-1 px-6"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 60 }}
            >
                {success === 'true' && (
                    <View className="items-center justify-center py-10 mb-6">
                        <View className="bg-green-50 p-6 rounded-full mb-4">
                            <CheckCircle2 size={64} color="#059669" />
                        </View>
                        <Text className="text-gray-900 text-2xl font-black mb-2">Order successfully placed!</Text>
                        <Text className="text-gray-500 text-center">Your order #{order.orderNumber} is being processed.</Text>
                    </View>
                )}

                {/* Order Status Card */}
                <View className="bg-gray-50 rounded-[32px] p-6 mb-8 border border-gray-100">
                    <View className="flex-row justify-between items-center mb-4">
                        <View>
                            <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">Order ID</Text>
                            <Text className="text-gray-900 font-black text-xl">#{order.orderNumber}</Text>
                        </View>
                        <View className={`px-4 py-1.5 rounded-full border ${getStatusColor(order.status)}`}>
                            <Text className="text-[10px] font-bold uppercase tracking-widest">{order.status}</Text>
                        </View>
                    </View>

                    <View className="flex-row items-center">
                        <Clock size={14} color="#9CA3AF" />
                        <Text className="text-gray-500 text-sm ml-2 font-medium">Placed on {new Date(order.orderDate).toLocaleDateString()}</Text>
                    </View>
                </View>

                {/* Delivery Info */}
                <View className="mb-8">
                    <Text className="text-gray-900 font-black text-xl mb-6">Delivery Details</Text>

                    <View className="bg-gray-50 rounded-[32px] p-6 border border-gray-100">
                        <View className="flex-row mb-6">
                            <View className="bg-white p-3 rounded-2xl shadow-sm mr-4 h-12 w-12 items-center justify-center">
                                <Truck size={20} color="#3B82F6" />
                            </View>
                            <View className="flex-1">
                                <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">Status</Text>
                                <Text className="text-gray-900 font-bold text-base">Standard Shipping</Text>
                                <Text className="text-gray-500 text-sm">Estimated delivery: 2-3 business days</Text>
                            </View>
                        </View>

                        <View className="flex-row">
                            <View className="bg-white p-3 rounded-2xl shadow-sm mr-4 h-12 w-12 items-center justify-center">
                                <MapPin size={20} color="#F97316" />
                            </View>
                            <View className="flex-1">
                                <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">Shipping Address</Text>
                                <Text className="text-gray-900 font-bold text-base">{order.shippingAddress}</Text>
                                <Text className="text-gray-500 text-sm">{order.shippingCity}, {order.shippingCountry}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Items */}
                <View className="mb-8">
                    <Text className="text-gray-900 font-black text-xl mb-6">Order Items ({order.itemCount})</Text>

                    {order.items.map((item, index) => (
                        <View key={index} className="flex-row items-center mb-4 bg-gray-50 p-4 rounded-3xl border border-gray-100">
                            <View className="bg-white p-2 rounded-xl shadow-sm mr-4">
                                <Image
                                    source={{ uri: item.image_url }}
                                    style={{ width: 60, height: 60, borderRadius: 12 }}
                                    resizeMode="cover"
                                />
                            </View>
                            <View className="flex-1">
                                <Text className="text-gray-900 font-bold text-base mb-1" numberOfLines={1}>{item.productName}</Text>
                                <Text className="text-gray-500 text-xs">Qty: {item.quantity}</Text>
                            </View>
                            <Text className="text-green-600 font-black text-lg">${item.subTotal.toLocaleString()}</Text>
                        </View>
                    ))}
                </View>

                {/* Payment Summary */}
                <View className="mb-10">
                    <Text className="text-gray-900 font-black text-xl mb-6">Payment Summary</Text>

                    <View className="bg-gray-900 rounded-[40px] p-8 shadow-2xl">
                        <View className="flex-row justify-between mb-4">
                            <Text className="text-gray-400 font-bold">Payment Method</Text>
                            <Text className="text-white font-bold">{order.paymentMethod.replace(/_/g, ' ')}</Text>
                        </View>

                        <View className="h-px bg-white/10 my-6" />

                        <View className="flex-row justify-between items-center">
                            <Text className="text-white font-black text-xl">Total Paid</Text>
                            <Text className="text-green-500 font-black text-3xl">${order.totalAmount.toLocaleString()}</Text>
                        </View>
                    </View>
                </View>

                {success === 'true' ? (
                    <TouchableOpacity
                        onPress={() => router.push('/(tabs)/home')}
                        className="bg-green-600 h-16 rounded-2xl flex-row items-center justify-center shadow-lg shadow-green-600/40"
                    >
                        <Text className="text-white font-black uppercase tracking-widest text-sm">Return Home</Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        onPress={() => router.back()}
                        className="bg-gray-100 h-16 rounded-2xl flex-row items-center justify-center"
                    >
                        <ArrowLeft size={20} color="#374151" className="mr-2" />
                        <Text className="text-gray-900 font-black uppercase tracking-widest text-sm">Go Back</Text>
                    </TouchableOpacity>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}