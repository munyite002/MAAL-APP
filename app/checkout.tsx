import { createOrder } from '@/app/api/orders';
import HeaderComponent from '@/components/HeaderComponent';
import { useCart } from '@/context/CartContext';
import { useGlobalContext } from '@/context/GlobalProvider';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CheckCircle2, CreditCard, MapPin, Phone, ShoppingBag, User } from 'lucide-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatPhone, formatPhoneForAPI, validatePhone } from '../Utils/phoneNumber';

export default function CheckoutScreen() {
    const { user, savedCountry,  } = useGlobalContext();
    const { cart, total, clearCart } = useCart();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        full_name: '',
        phone_number: '',
        address_line_1: '',
        city: '',
        state: '',
        postal_code: '',
        country: savedCountry.name,
    });

    const [paymentMethod, setPaymentMethod] = useState('CASH_ON_DELIVERY');

    const handlePlaceOrder = async () => {
        const customerId = user?.customerId ? Number(user.customerId) : null;

        console.log("Customer ID: ", customerId);

        if (!customerId) {
            Alert.alert('Error', 'You must be logged in to place an order.');
            return;
        }

        // Basic validation
        if (!formData.full_name || !formData.phone_number || !formData.address_line_1 || !formData.city) {
            Alert.alert('Missing Information', 'Please fill in all required shipping details.');
            return;
        }

        try {
            setLoading(true);

            const apiPhone = formatPhoneForAPI(formData.phone_number, savedCountry.callingCode);
            const orderData = {
                customerId,
                shippingAddress: formData.address_line_1,
                billingAddress: formData.address_line_1,
                shippingCity: formData.city,
                shippingCountry: formData.country,
                shippingPhone: apiPhone,
                paymentMethod: paymentMethod,
                shippingFee: "0.00",
                taxAmount: "0.00",
                notes: ""
            };
console.log("orderData", orderData)
            const response = await createOrder(orderData);
            console.log("✅ createOrder response", JSON.stringify(response, null, 2));

            console.log("Creating Order with request: ", orderData)

            console.log("Order Response: ", response.data)

            if (response.status === 201 || response.status === 200) {
                await clearCart();
                router.replace({
                    pathname: '/orders/[orderId]',
                    params: { orderId: response.data.id, success: 'true' }
                });
            }
        } catch (error: any) {
            console.error('Error placing order:', error);
            Alert.alert('Order Failed', error.response?.data?.message || 'Something went wrong while placing your order.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style="dark" />
            <HeaderComponent
                screenTitle="Checkout"
                onPress={() => router.back()}
                showCart={false}
            />

            <ScrollView
                className="flex-1 px-6"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 120 }}
            >
                {/* Shipping Information */}
                <View className="mt-6 mb-8">
                    <Text className="text-gray-900 font-black text-xl mb-6">Shipping Address</Text>

                    <View className="gap-4">
                        <View className="bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100 flex-row items-center">
                            <User size={20} color="#9CA3AF" className="mr-3" />
                            <TextInput
                                className="flex-1 text-gray-900 font-bold"
                                placeholder="Full Name"
                                placeholderTextColor="#9CA3AF"
                                value={formData.full_name}
                                onChangeText={(text) => setFormData({ ...formData, full_name: text })}
                            />
                        </View>

                        <View className="bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100 flex-row items-center">
                            <Phone size={20} color="#9CA3AF" className="mr-3" />
                            <Text className="text-md font-medium pl-1">+{savedCountry.callingCode}</Text>
                            <TextInput
                                className="flex-1 text-gray-900 font-bold"
                                placeholder="Phone Number"
                                placeholderTextColor="#9CA3AF"
                                keyboardType="phone-pad"
                                value={formatPhone(formData.phone_number)}
                                onChangeText={(text) => setFormData({ ...formData, phone_number: text })}
                            />
                        </View>

                        <View className="bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100 flex-row items-center">
                            <MapPin size={20} color="#9CA3AF" className="mr-3" />
                            <TextInput
                                className="flex-1 text-gray-900 font-bold"
                                placeholder="Address Line 1"
                                placeholderTextColor="#9CA3AF"
                                value={formData.address_line_1}
                                onChangeText={(text) => setFormData({ ...formData, address_line_1: text })}
                            />
                        </View>

                        <View className="flex-row gap-3">
                            <View className="flex-1 bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100">
                                <TextInput
                                    className="text-gray-900 font-bold"
                                    placeholder="City"
                                    placeholderTextColor="#9CA3AF"
                                    value={formData.city}
                                    onChangeText={(text) => setFormData({ ...formData, city: text })}
                                />
                            </View>
                            <View className="flex-1 bg-gray-50 rounded-2xl px-4 py-3 border border-gray-100">
                                <TextInput
                                    className="text-gray-900 font-bold"
                                    keyboardType='numeric'
                                    placeholder="Postal Code"
                                    placeholderTextColor="#9CA3AF"
                                    value={formData.postal_code}
                                    onChangeText={(text) => setFormData({ ...formData, postal_code: text })}
                                />
                            </View>
                        </View>
                    </View>
                </View>

                {/* Payment Method */}
                <View className="mb-8">
                    <Text className="text-gray-900 font-black text-xl mb-6">Payment Method</Text>

                    <TouchableOpacity
                        onPress={() => setPaymentMethod('CASH_ON_DELIVERY')}
                        className={`flex-row items-center justify-between p-5 rounded-3xl border-2 mb-4 ${paymentMethod === 'CASH_ON_DELIVERY' ? 'bg-green-50 border-green-600' : 'bg-white border-gray-100'}`}
                    >
                        <View className="flex-row items-center">
                            <View className={`bg-white p-2.5 rounded-xl shadow-sm mr-4`}>
                                <ShoppingBag size={24} color={paymentMethod === 'CASH_ON_DELIVERY' ? '#059669' : '#9CA3AF'} />
                            </View>
                            <View>
                                <Text className="text-gray-900 font-bold text-lg">Cash on Delivery</Text>
                                <Text className="text-gray-500 text-xs">Pay when you receive your order</Text>
                            </View>
                        </View>
                        {paymentMethod === 'CASH_ON_DELIVERY' && <CheckCircle2 size={24} color="#059669" />}
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => setPaymentMethod('ONLINE_PAYMENT')}
                        className={`flex-row items-center justify-between p-5 rounded-3xl border-2 ${paymentMethod === 'ONLINE_PAYMENT' ? 'bg-green-50 border-green-600' : 'bg-white border-gray-100'}`}
                    >
                        <View className="flex-row items-center">
                            <View className={`bg-white p-2.5 rounded-xl shadow-sm mr-4`}>
                                <CreditCard size={24} color={paymentMethod === 'ONLINE_PAYMENT' ? '#059669' : '#9CA3AF'} />
                            </View>
                            <View>
                                <Text className="text-gray-900 font-bold text-lg">Online Payment</Text>
                                <Text className="text-gray-500 text-xs">Securely pay with mobile money</Text>
                            </View>
                        </View>
                        {paymentMethod === 'ONLINE_PAYMENT' && <CheckCircle2 size={24} color="#059669" />}
                    </TouchableOpacity>
                </View>

                {/* Order Summary */}
                <View className="bg-gray-50 rounded-[40px] p-8 border border-gray-100">
                    <Text className="text-gray-900 font-black text-xl mb-6">Order Total</Text>

                    <View className="flex-row justify-between mb-4">
                        <Text className="text-gray-500 font-bold">Subtotal</Text>
                        <Text className="text-gray-900 font-bold">${total.toLocaleString()}</Text>
                    </View>

                    <View className="flex-row justify-between mb-4">
                        <Text className="text-gray-500 font-bold">Shipping</Text>
                        <Text className="text-green-600 font-black">$0.00</Text>
                    </View>

                    <View className="h-px bg-gray-200 my-6" />

                    <View className="flex-row justify-between items-center">
                        <Text className="text-gray-900 font-black text-lg">Total Amount</Text>
                        <Text className="text-green-600 font-black text-3xl">${total.toLocaleString()}</Text>
                    </View>
                </View>
            </ScrollView>

            {/* Sticky Place Order Button */}
            <View className="absolute bottom-10 left-6 right-6">
                <TouchableOpacity
                    onPress={handlePlaceOrder}
                    disabled={loading || cart.length === 0}
                    className={`h-16 rounded-2xl flex-row items-center justify-center shadow-lg shadow-green-600/40 ${loading ? 'bg-green-400' : 'bg-green-600'}`}
                >
                    {loading ? (
                        <ActivityIndicator color="white" />
                    ) : (
                        <>
                            <Text className="text-white font-black uppercase tracking-widest text-sm mr-2">Confirm Order</Text>
                            <CheckCircle2 size={20} color="white" />
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}
