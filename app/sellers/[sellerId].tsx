import { getProducts } from '@/app/api/products';
import { getSellerInfo, SellerInfo } from '@/app/api/sellers';
import HeaderComponent from '@/components/HeaderComponent';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Mail, MapPin, Phone, ShieldCheck, Star } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';


export default function SellerDetailsScreen() {
    const { sellerId } = useLocalSearchParams<{ sellerId: string }>();
    const [seller, setSeller] = useState<SellerInfo | null>(null);
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (sellerId) {
            fetchSellerData();
        }
    }, [sellerId]);

    const fetchSellerData = async () => {
        try {
            setLoading(true);
            const [sellerRes, productsRes] = await Promise.all([
                getSellerInfo(Number(sellerId)),
                getProducts({ sellerId: Number(sellerId) } as any)
            ]);

            setSeller(sellerRes.data);
            setProducts(productsRes.products || []);
        } catch (error) {
            console.error('Error fetching seller data:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView className="flex-1 bg-white items-center justify-center">
                <ActivityIndicator size="large" color="#10B981" />
            </SafeAreaView>
        );
    }

    if (!seller) {
        return (
            <SafeAreaView className="flex-1 bg-white items-center justify-center px-6">
                <Text className="text-gray-900 text-xl font-bold mb-4">Seller not found</Text>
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
                screenTitle="Seller Profile"
                onPress={() => router.back()}
                showCart={false}
            />

            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 60 }}
            >
                {/* Seller Header Card */}
                <View className="px-6 pt-6">
                    <View className="bg-gray-900 rounded-[40px] p-8 shadow-2xl relative overflow-hidden">
                        {/* Decorative background element */}
                        <View className="absolute -top-20 -right-20 w-64 h-64 bg-white/5 rounded-full" />

                        <View className="flex-row items-center mb-6">
                            <View className="bg-white p-1 rounded-3xl shadow-xl">
                                <Image
                                    source={{ uri: seller.logo_url || 'https://i.pravatar.cc/150?u=' + seller.id }}
                                    style={{ width: 80, height: 80, borderRadius: 24 }}
                                />
                            </View>
                            <View className="ml-5 flex-1">
                                <View className="flex-row items-center mb-1">
                                    <Text className="text-white font-black text-2xl mr-2" numberOfLines={1}>{seller.business_name}</Text>
                                    <ShieldCheck size={20} color="#10B981" fill="#10B981" />
                                </View>
                                <View className="flex-row items-center">
                                    <Star size={14} color="#F59E0B" fill="#F59E0B" />
                                    <Text className="text-white font-bold ml-1">{seller.rating.toFixed(1)}</Text>
                                </View>
                            </View>
                        </View>

                        <View className="flex-row justify-between pt-6 border-t border-white/10">
                            <View className="items-center flex-1">
                                <Text className="text-white font-black text-lg">{seller.total_products}</Text>
                                <Text className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Products</Text>
                            </View>
                            <View className="w-px h-8 bg-white/10" />
                            <View className="items-center flex-1">
                                <Text className="text-white font-black text-lg">1.2k</Text>
                                <Text className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Followers</Text>
                            </View>
                            <View className="w-px h-8 bg-white/10" />
                            <View className="items-center flex-1">
                                <Text className="text-white font-black text-lg">98%</Text>
                                <Text className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Positive</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* About Section */}
                <View className="px-6 mt-10">
                    <Text className="text-gray-900 font-black text-xl mb-4">About Seller</Text>
                    <Text className="text-gray-500 text-base leading-7 mb-8">
                        {seller.description || "This seller provides high-quality products and excellent customer service. They have been a verified member of our community since " + new Date(seller.join_date).getFullYear() + "."}
                    </Text>

                    <View className="bg-gray-50 rounded-[32px] p-6 border border-gray-100 gap-5">
                        <View className="flex-row items-center">
                            <View className="bg-white p-2.5 rounded-xl shadow-sm mr-4">
                                <MapPin size={18} color="#9CA3AF" />
                            </View>
                            <Text className="text-gray-700 font-medium flex-1">{seller.address}</Text>
                        </View>
                        <View className="flex-row items-center">
                            <View className="bg-white p-2.5 rounded-xl shadow-sm mr-4">
                                <Phone size={18} color="#9CA3AF" />
                            </View>
                            <Text className="text-gray-700 font-medium">{seller.phone}</Text>
                        </View>
                        <View className="flex-row items-center">
                            <View className="bg-white p-2.5 rounded-xl shadow-sm mr-4">
                                <Mail size={18} color="#9CA3AF" />
                            </View>
                            <Text className="text-gray-700 font-medium">{seller.email}</Text>
                        </View>
                    </View>
                </View>

                {/* Seller Products */}
                <View className="px-6 mt-10">
                    <View className="flex-row justify-between items-center mb-6">
                        <Text className="text-gray-900 font-black text-xl">Best Sellers</Text>
                        <TouchableOpacity>
                            <Text className="text-green-600 font-bold text-sm">See All</Text>
                        </TouchableOpacity>
                    </View>

                    <View className="flex-row flex-wrap justify-between">
                        {products.map((item) => (
                            <TouchableOpacity
                                key={item.id}
                                onPress={() => router.push({
                                    pathname: '/products/[productId]',
                                    params: { productId: item.id }
                                })}
                                className="bg-white rounded-3xl border border-gray-100 mb-6 shadow-sm"
                                style={{ width: '47%' }}
                            >
                                <Image
                                    source={{ uri: item.image_url }}
                                    style={{ height: 160, width: '100%', borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
                                    resizeMode="cover"
                                />
                                <View className="p-3">
                                    <Text className="text-gray-900 font-bold text-sm mb-1" numberOfLines={1}>{item.name}</Text>
                                    <Text className="text-green-600 font-black text-base">${item.display_price.toLocaleString()}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
