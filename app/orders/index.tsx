import { getOrders, OrderListItem } from '@/app/api/orders';
import HeaderComponent from '@/components/HeaderComponent';
import { useGlobalContext } from '@/context/GlobalProvider';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronRight, Clock, Package, ShoppingBag } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function OrdersScreen() {
    const { user } = useGlobalContext();
    const [orders, setOrders] = useState<OrderListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    const customerId = user?.customerId ? Number(user.customerId) : null;

    useEffect(() => {
        fetchOrders(0, true);
    }, [customerId]);

    const fetchOrders = async (pageNumber = 0, isRefresh = false) => {
        if (!customerId) return;
        try {
            if (isRefresh) {
                setLoading(pageNumber === 0 && !refreshing);
            } else {
                setLoadingMore(true);
            }

            const response = await getOrders(customerId, pageNumber);
            const data = response.data;
            const rawOrderData = data?.orders || data?.content || data || [];
            
            const formattedOrders = Array.isArray(rawOrderData) ? rawOrderData.map((order: any) => ({
                ...order,
                id: order.id,
                orderNumber: order.order_number || order.orderNumber,
                orderDate: order.order_date || order.orderDate,
                status: order.order_status || order.status,
                totalAmount: order.grand_total || order.totalAmount || 0,
                itemCount: order.total_items || order.itemCount || 0
            })) : [];

            if (isRefresh || pageNumber === 0) {
                setOrders(formattedOrders);
            } else {
                setOrders(prev => [...prev, ...formattedOrders]);
            }
            
            if (data?.total_pages !== undefined) {
                setHasMore(pageNumber + 1 < data.total_pages);
            } else {
                setHasMore(formattedOrders.length >= 10);
            }
            setPage(pageNumber);

        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoading(false);
            setLoadingMore(false);
            setRefreshing(false);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status.toUpperCase()) {
            case 'PENDING': return 'text-orange-500 bg-orange-50 border-orange-100';
            case 'COMPLETED': return 'text-green-600 bg-green-50 border-green-100';
            case 'CANCELLED': return 'text-red-500 bg-red-50 border-red-100';
            case 'SHIPPED': return 'text-blue-500 bg-blue-50 border-blue-100';
            default: return 'text-gray-500 bg-gray-50 border-gray-100';
        }
    };

    const renderOrderItem = ({ item }: { item: OrderListItem }) => (
        <TouchableOpacity
            onPress={() => router.push(`/orders/${item.id}`)}
            className="mb-4 bg-gray-50 p-5 rounded-3xl border border-gray-100 flex-row items-center"
        >
            <View className="bg-white p-3 rounded-2xl shadow-sm mr-4">
                <Package size={24} color="#10B981" />
            </View>

            <View className="flex-1">
                <View className="flex-row justify-between items-start mb-1">
                    <Text className="text-gray-900 font-bold text-lg">Order #{item.orderNumber}</Text>
                    <Text className="text-green-600 font-black text-lg">${item.totalAmount.toLocaleString()}</Text>
                </View>

                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                        <Clock size={12} color="#9CA3AF" />
                        <Text className="text-gray-400 text-xs ml-1 font-medium">{new Date(item.orderDate).toLocaleDateString()}</Text>
                    </View>

                    <View className={`px-3 py-1 rounded-full border ${getStatusColor(item.status)}`}>
                        <Text className="text-[10px] font-black uppercase tracking-widest">{item.status}</Text>
                    </View>
                </View>
            </View>

            <ChevronRight size={20} color="#D1D5DB" className="ml-2" />
        </TouchableOpacity>
    );

    if (!customerId) {
        return (
            <SafeAreaView className="flex-1 bg-white items-center justify-center px-10">
                <View className="bg-gray-50 p-10 rounded-full mb-6">
                    <Package size={80} color="#D1D5DB" />
                </View>
                <Text className="text-gray-900 text-2xl font-black mb-2">Please Login</Text>
                <Text className="text-gray-500 text-center text-base mb-8">
                    You need to be logged in to view your orders.
                </Text>
                <TouchableOpacity
                    onPress={() => router.push('/(auth)/sign-in')}
                    className="bg-green-600 px-10 py-4 rounded-2xl"
                >
                    <Text className="text-white font-black uppercase tracking-widest text-sm">Sign In</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style="dark" />
            <HeaderComponent
                screenTitle="My Orders"
                onPress={() => router.back()}
                showCart={false}
            />

            <View className="flex-1 px-6">
                {loading && !refreshing ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator size="large" color="#10B981" />
                    </View>
                ) : (
                    <FlatList
                        data={orders}
                        renderItem={renderOrderItem}
                        keyExtractor={(item) => item.id.toString()}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingTop: 20, paddingBottom: 100 }}
                        ListEmptyComponent={
                            <View className="items-center justify-center py-20">
                                <View className="bg-gray-50 p-10 rounded-full mb-6">
                                    <ShoppingBag size={80} color="#D1D5DB" />
                                </View>
                                <Text className="text-gray-900 text-2xl font-black mb-2">No orders found</Text>
                                <Text className="text-gray-500 text-center text-base mb-8 px-10">
                                    You haven&apos;t placed any orders yet.
                                </Text>
                                <TouchableOpacity
                                    onPress={() => router.push('/products')}
                                    className="bg-green-600 px-10 py-4 rounded-2xl"
                                >
                                    <Text className="text-white font-black uppercase tracking-widest text-sm">Start Shopping</Text>
                                </TouchableOpacity>
                            </View>
                        }
                        onRefresh={() => {
                            setRefreshing(true);
                            fetchOrders(0, true);
                        }}
                        refreshing={refreshing}
                        onEndReached={() => {
                            if (hasMore && !loading && !loadingMore && !refreshing) {
                                fetchOrders(page + 1, false);
                            }
                        }}
                        onEndReachedThreshold={0.5}
                        ListFooterComponent={loadingMore ? <ActivityIndicator size="small" color="#10B981" style={{ marginVertical: 20 }} /> : null}
                    />
                )}
            </View>
        </SafeAreaView>
    );
}