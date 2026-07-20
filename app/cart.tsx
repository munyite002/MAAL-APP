import HeaderComponent from '@/components/HeaderComponent';
import { useCart } from '@/context/CartContext';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, CreditCard, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CartScreen() {
    const { cart, loading, updateQuantity, removeItem, clearCart, total, count } = useCart();

    console.log("cart", cart)
    const handleUpdateQuantity = async (productId: number, newQuantity: number) => {

        try {
            await updateQuantity(productId, newQuantity);
        } catch (error) {
            // Error handled in context
        }
    };

    const handleRemoveItem = (productId: number, name: string) => {
        Alert.alert(
            'Remove Item',
            `Are you sure you want to remove ${name} from your cart?`,
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => removeItem(productId) }
            ]
        );
    };

    const handleClearCart = () => {
        Alert.alert(
            'Clear Cart',
            'Are you sure you want to remove all items from your cart?',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Clear', style: 'destructive', onPress: clearCart }
            ]
        );
    };

    if (loading && count === 0) {
        return (
            <SafeAreaView className="flex-1 bg-white items-center justify-center">
                <ActivityIndicator size="large" color="#10B981" />
                <Text className="mt-4 text-gray-500 font-medium tracking-tight">Loading cart...</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style="dark" />
            <HeaderComponent
                screenTitle="My Cart"
                onPress={() => router.back()}
                color="black"
            />

            <ScrollView
                className="flex-1 px-6"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 100 }}
            >
                {cart.length === 0 ? (
                    <View className="flex-1 items-center justify-center py-20">
                        <View className="bg-gray-50 p-10 rounded-full mb-6">
                            <ShoppingBag size={80} color="#D1D5DB" />
                        </View>
                        <Text className="text-gray-900 text-2xl font-black mb-2">Your cart is empty</Text>
                        <Text className="text-gray-500 text-center text-base mb-8 px-10">
                            Looks like you haven&apos;t added anything to your cart yet.
                        </Text>
                        <TouchableOpacity
                            onPress={() => router.push('/products')}
                            className="bg-green-600 px-10 py-4 rounded-2xl shadow-lg shadow-green-600/30"
                        >
                            <Text className="text-white font-black uppercase tracking-widest text-sm">Start Shopping</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        <View className="flex-row justify-between items-end mb-6">
                            <View>
                                <Text className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">Summary</Text>
                                <Text className="text-gray-900 font-black text-2xl">{count} {count === 1 ? 'Item' : 'Items'}</Text>
                            </View>
                            <TouchableOpacity onPress={handleClearCart}>
                                <Text className="text-red-500 font-bold text-sm">Clear All</Text>
                            </TouchableOpacity>
                        </View>

                        {cart.map((item) => (
                            <View key={item.item_id} className="flex-row items-center mb-6 bg-gray-50 p-4 rounded-[32px] border border-gray-100">
                                <View className="bg-white p-2 rounded-2xl shadow-sm mr-4">
                                    <Image
                                        source={{ uri: item.image_url }}
                                        style={{ width: 80, height: 80, borderRadius: 16 }}
                                        resizeMode="cover"
                                    />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-gray-900 font-bold text-lg mb-1" numberOfLines={1}>
                                        {item.product_name}
                                    </Text>
                                    <Text className="text-green-600 font-black text-xl mb-3">
                                        ${item.total_price.toLocaleString()}
                                    </Text>

                                    <View className="flex-row items-center justify-between">
                                        <View className="flex-row items-center bg-white rounded-xl p-1 border border-gray-100 shadow-sm">
                                            <TouchableOpacity
                                                onPress={() => handleUpdateQuantity(item.product_id, item.quantity - 1)}
                                                className="w-8 h-8 items-center justify-center rounded-lg bg-gray-50"
                                            >
                                                <Minus size={14} color="#374151" />
                                            </TouchableOpacity>
                                            <Text className="text-gray-900 font-bold text-sm mx-4">{item.quantity}</Text>
                                            <TouchableOpacity
                                                onPress={() => handleUpdateQuantity(item.product_id, item.quantity + 1)}
                                                className="w-8 h-8 items-center justify-center rounded-lg bg-green-600"
                                            >
                                                <Plus size={14} color="white" />
                                            </TouchableOpacity>
                                        </View>

                                        <TouchableOpacity
                                            onPress={() => handleRemoveItem(item.product_id, item.product_name)}
                                            className="bg-red-50 p-2.5 rounded-xl border border-red-100"
                                        >
                                            <Trash2 size={18} color="#EF4444" />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>
                        ))}

                        {/* Order Summary */}
                        <View className="bg-gray-900 rounded-[40px] p-8 mt-4 shadow-2xl">
                            <Text className="text-white font-black text-2xl mb-8">Order Summary</Text>

                            <View className="flex-row justify-between mb-4">
                                <Text className="text-gray-400 font-bold">Subtotal</Text>
                                <Text className="text-white font-bold text-lg">${total.toLocaleString()}</Text>
                            </View>

                            <View className="flex-row justify-between mb-4">
                                <Text className="text-gray-400 font-bold">Shipping</Text>
                                <Text className="text-green-500 font-black uppercase tracking-widest text-xs">Calculated at next step</Text>
                            </View>

                            <View className="h-px bg-white/10 my-6" />

                            <View className="flex-row justify-between items-center mb-10">
                                <Text className="text-white font-black text-xl">Total</Text>
                                <Text className="text-green-500 font-black text-3xl">${total.toLocaleString()}</Text>
                            </View>

                            <TouchableOpacity
                                onPress={() => router.push('/checkout')}
                                className="bg-green-600 h-16 rounded-2xl flex-row items-center justify-center shadow-lg shadow-green-600/40"
                            >
                                <CreditCard size={20} color="white" className="mr-3" />
                                <Text className="text-white font-black uppercase tracking-widest text-sm mr-2">Proceed to Checkout</Text>
                                <ArrowRight size={20} color="white" />
                            </TouchableOpacity>
                        </View>
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
