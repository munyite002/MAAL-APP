import { getProductDetails } from '@/app/api/products';
import HeaderComponent from '@/components/HeaderComponent';
import { useCart } from '@/context/CartContext';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import { Box, CreditCard, Eye, ShoppingCart, Star, Users } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Dimensions, Image, Linking, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get('window');

interface ProductDetails {
    seller: {
        business_name: string;
        rating: number;
        id: number;
    };
    short_description: string;
    discount_price: number;
    rating: number;
    description: string;
    review_count: number;
    discount_percentage: number;
    product_code: string;
    price: number;
    id: number;
    sku: string;
    images: {
        is_primary: boolean;
        image_url: string;
        id: number;
    }[];
    display_price: number;
    weight: number;
    stock_quantity: number;
    min_order_quantity: number;
    is_available: boolean;
    weight_unit: string;
    name: string;
    has_discount: boolean;
    attributes: {
        name: string;
        value: string;
    }[];
    max_order_quantity: number;
    category: {
        name: string;
        id: number;
    };
    is_featured: boolean;
    view_count: number;
    dimensions: string;
    sold_count: number;
}

export default function ProductDetails() {
    const [selectDuration, setSelectDuration] = useState(false);
    const insets = useSafeAreaInsets();
    const { productId } = useLocalSearchParams<{ productId: string }>();
    const [product, setProduct] = useState<ProductDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedDuration, setSelectedDuration] = useState("3");
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const scrollY = useRef(new Animated.Value(0)).current;

    const durations = [
        { label: "3 months", value: "3" },
        { label: "6 months", value: "6" },
        { label: "12 months", value: "12" },
    ];

    useEffect(() => {
        if (productId) {
            fetchProduct();
        }
    }, [productId]);

    const fetchProduct = async () => {
        try {
            setLoading(true);
            const response = await getProductDetails(Number(productId));
            setProduct(response.data);
        } catch (err: any) {
            console.error("Error fetching product:", err);
            Alert.alert("Error", "Failed to load product details.");
        } finally {
            setLoading(false);
        }
    };

    const { addItem } = useCart();

    const handleAddToCart = async () => {
        if (!product?.is_available || product.stock_quantity === 0) {
            Alert.alert('Out of Stock', 'This product is currently unavailable.');
            return;
        }

        try {
            await addItem(product.id, quantity, product.name);
        } catch (error) {
            // Error handled in context
        }
    };

    const handlePayNow = () => {
        if (!product?.is_available || product.stock_quantity === 0) {
            Alert.alert('Out of Stock', 'This product is currently unavailable.');
            return;
        }

        const amount = product.display_price * quantity;
        const ussdCode = `*720*71*${amount}#`;

        Alert.alert(
            'Complete Payment',
            `Product: ${product.name}\nQuantity: ${quantity}\nTotal: usd ${amount.toLocaleString()}\n\nDial ${ussdCode} to complete payment.`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Dial Now',
                    onPress: () => {
                        const phoneNumber = `tel:${encodeURIComponent(ussdCode)}`;
                        Linking.openURL(phoneNumber).catch(() => {
                            Alert.alert('Error', 'Unable to open dialer. Please dial manually.');
                        });
                    }
                }
            ]
        );
    };

    const handleConfirmBooking = () => {
        Alert.alert(
            'Booking Confirmed',
            `Your booking for ${selectedDuration} months has been confirmed!\n\nProduct: ${product?.name}\nDuration: ${selectedDuration} months`,
            [{ text: 'OK' }]
        );
    };

    const increaseQuantity = () => {
        if (product && quantity < product.max_order_quantity && quantity < product.stock_quantity) {
            setQuantity(quantity + 1);
        }
    };

    const decreaseQuantity = () => {
        if (quantity > product!.min_order_quantity) {
            setQuantity(quantity - 1);
        }
    };

    if (loading) {
        return (
            <SafeAreaView className="flex-1 bg-white items-center justify-center">
                <ActivityIndicator size="large" color="#10B981" />
                <Text className="mt-4 text-gray-500 font-medium tracking-tight">Loading product...</Text>
            </SafeAreaView>
        );
    }

    if (!product) {
        return (
            <SafeAreaView className="flex-1 bg-white items-center justify-center px-6">
                <View className="bg-red-50 p-6 rounded-full">
                    <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
                </View>
                <Text className="text-gray-900 text-xl font-bold mt-6 text-center">Product not found</Text>
                <TouchableOpacity
                    onPress={() => router.back()}
                    className="mt-8 bg-gray-900 px-10 py-4 rounded-2xl"
                >
                    <Text className="text-white font-bold">Go Back</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const imageUrl = product?.images?.[currentImageIndex]?.image_url || product?.images?.[0]?.image_url;
    const totalPrice = product.display_price * quantity;

    const imageScale = scrollY.interpolate({
        inputRange: [-100, 0],
        outputRange: [1.2, 1],
        extrapolate: 'clamp',
    });

    return (
        <>
            <StatusBar style="dark" />
            <SafeAreaView className="flex-1 bg-white">
                <HeaderComponent
                    screenTitle="Details"
                    onPress={() => router.back()}
                    color='black'
                />

                <Animated.ScrollView
                    showsVerticalScrollIndicator={false}
                    onScroll={Animated.event(
                        [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                        { useNativeDriver: true }
                    )}
                    scrollEventThrottle={16}
                >
                    {/* Image Gallery Section */}
                    <View className="overflow-hidden bg-gray-50">
                        <Animated.View style={{ transform: [{ scale: imageScale }] }}>
                            {imageUrl ? (
                                <Image
                                    source={{ uri: imageUrl }}
                                    style={{ height: 420, width: '100%' }}
                                    resizeMode="cover"
                                />
                            ) : (
                                <View className="h-420 bg-gray-100 items-center justify-center">
                                    <Ionicons name="image-outline" size={80} color="#D1D5DB" />
                                    <Text className="text-gray-400 mt-4 font-medium">No image available</Text>
                                </View>
                            )}
                        </Animated.View>

                        {/* Badges Overlay */}
                        <View className="absolute top-6 px-5 w-full flex-row justify-between">
                            {product.has_discount ? (
                                <View className="bg-red-500 rounded-2xl px-3 py-1.5 shadow-sm">
                                    <Text className="text-white font-black text-xs">-{product.discount_percentage}%</Text>
                                </View>
                            ) : <View />}

                            <View className={`rounded-2xl px-3 py-1.5 shadow-sm ${product.is_available && product.stock_quantity > 0 ? 'bg-green-600' : 'bg-red-500'}`}>
                                <Text className="text-white font-bold text-[10px] uppercase tracking-wider">
                                    {product.is_available && product.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                                </Text>
                            </View>
                        </View>

                        {/* Image Pagination Indicator */}
                        {product.images && product.images.length > 1 && (
                            <View className="absolute bottom-6 w-full flex-row justify-center gap-2">
                                {product.images.map((_, index) => (
                                    <View
                                        key={index}
                                        className={`h-1.5 rounded-full ${currentImageIndex === index ? 'w-8 bg-green-600' : 'w-2 bg-white/60'}`}
                                    />
                                ))}
                            </View>
                        )}
                    </View>

                    <View className="-mt-10 bg-white rounded-t-[40px] px-6 pt-10 pb-32">
                        {/* Header Info */}
                        <View className="flex-row items-center justify-between mb-2">
                            <View className="bg-gray-100 px-3 py-1.5 rounded-xl border border-gray-100">
                                <Text className="text-gray-500 text-[10px] font-bold uppercase tracking-widest">
                                    {product.category.name}
                                </Text>
                            </View>
                            <View className="flex-row items-center bg-yellow-50 px-2 py-1 rounded-lg">
                                <Star size={14} color="#F59E0B" fill="#F59E0B" />
                                <Text className="ml-1 text-yellow-700 font-black text-xs">
                                    {product.rating.toFixed(1)}
                                </Text>
                                <Text className="text-yellow-600/60 text-[10px] font-medium ml-1">
                                    ({product.review_count})
                                </Text>
                            </View>
                        </View>

                        <Text className="text-gray-900 font-black text-3xl leading-tight mb-2">
                            {product.name}
                        </Text>

                        <View className="flex-row items-end gap-3 mb-6">
                            <Text className="text-green-600 font-black text-3xl">
                                ${product.display_price.toLocaleString()}
                            </Text>
                            {product.has_discount && (
                                <Text className="text-gray-400 line-through text-lg font-medium mb-1">
                                    ${product.price.toLocaleString()}
                                </Text>
                            )}
                        </View>

                        {/* Quick Stats */}
                        <View className="flex-row items-center justify-between py-6 border-t border-b border-gray-50 mb-8">
                            <View className="items-center flex-1">
                                <View className="bg-blue-50 p-2.5 rounded-2xl mb-2">
                                    <Eye size={20} color="#3B82F6" />
                                </View>
                                <Text className="text-gray-900 font-bold text-base">{product.view_count}</Text>
                                <Text className="text-gray-400 text-[10px] font-bold uppercase">Views</Text>
                            </View>
                            <View className="w-px h-8 bg-gray-100" />
                            <View className="items-center flex-1">
                                <View className="bg-orange-50 p-2.5 rounded-2xl mb-2">
                                    <ShoppingCart size={20} color="#F97316" />
                                </View>
                                <Text className="text-gray-900 font-bold text-base">{product.sold_count}</Text>
                                <Text className="text-gray-400 text-[10px] font-bold uppercase">Sold</Text>
                            </View>
                            <View className="w-px h-8 bg-gray-100" />
                            <View className="items-center flex-1">
                                <View className="bg-purple-50 p-2.5 rounded-2xl mb-2">
                                    <Box size={20} color="#A855F7" />
                                </View>
                                <Text className="text-gray-900 font-bold text-base">{product.stock_quantity}</Text>
                                <Text className="text-gray-400 text-[10px] font-bold uppercase">Stock</Text>
                            </View>
                        </View>

                        {/* Description */}
                        <View className="mb-8">
                            <Text className="text-gray-900 font-bold text-lg mb-3">Description</Text>
                            <Text className="text-gray-500 text-base leading-7">
                                {product.description || product.short_description}
                            </Text>
                        </View>

                        {/* Seller Info */}
                        <TouchableOpacity
                            onPress={() => router.push({
                                pathname: '/sellers/[sellerId]',
                                params: { sellerId: product.seller.id }
                            })}
                            className="bg-gray-50 rounded-3xl p-5 flex-row items-center mb-8 border border-gray-100"
                        >
                            <View className="bg-white p-3 rounded-2xl shadow-sm mr-4">
                                <Users size={24} color="#10B981" />
                            </View>
                            <View className="flex-1">
                                <Text className="text-gray-400 text-[10px] font-black uppercase tracking-wider mb-0.5">Verified Seller</Text>
                                <Text className="text-gray-900 font-bold text-lg">{product.seller.business_name}</Text>
                            </View>
                            <View className="items-end">
                                <View className="flex-row items-center gap-1">
                                    <Star size={12} color="#F59E0B" fill="#F59E0B" />
                                    <Text className="text-gray-900 font-bold">{product.seller.rating}</Text>
                                </View>
                                <Text className="text-green-600 text-xs font-bold mt-1">Visit Store</Text>
                            </View>
                        </TouchableOpacity>

                        {/* Specifications */}
                        {product.attributes && product.attributes.length > 0 && (
                            <View className="mb-8">
                                <Text className="text-gray-900 font-bold text-lg mb-4">Specifications</Text>
                                <View className="bg-gray-50 rounded-3xl overflow-hidden border border-gray-100">
                                    {product.attributes.map((attr, index) => (
                                        <View
                                            key={index}
                                            className={`flex-row justify-between p-4 ${index !== product.attributes.length - 1 ? 'border-b border-gray-100' : ''}`}
                                        >
                                            <Text className="text-gray-500 font-medium">{attr.name}</Text>
                                            <Text className="text-gray-900 font-bold">{attr.value}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        )}

                        {/* Quantity Section */}
                        <View className="bg-gray-50 rounded-3xl p-6 mb-8 border border-gray-100">
                            <Text className="text-gray-900 font-bold text-lg mb-4">Select Quantity</Text>
                            <View className="flex-row items-center justify-between">
                                <View className="flex-row items-center bg-white rounded-2xl p-1 border border-gray-100 shadow-sm">
                                    <TouchableOpacity
                                        onPress={decreaseQuantity}
                                        className="w-12 h-12 items-center justify-center rounded-xl bg-gray-50"
                                    >
                                        <Ionicons name="remove" size={20} color="#374151" />
                                    </TouchableOpacity>
                                    <Text className="text-gray-900 font-black text-xl mx-6">{quantity}</Text>
                                    <TouchableOpacity
                                        onPress={increaseQuantity}
                                        className="w-12 h-12 items-center justify-center rounded-xl bg-green-600"
                                    >
                                        <Ionicons name="add" size={20} color="white" />
                                    </TouchableOpacity>
                                </View>
                                <View className="items-end">
                                    <Text className="text-gray-400 text-[10px] font-black uppercase mb-1">Total Price</Text>
                                    <Text className="text-green-600 font-black text-2xl">${totalPrice.toLocaleString()}</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </Animated.ScrollView>

                {/* Bottom Action Bar */}
                <View
                    style={{
                        position: 'absolute',
                        bottom: 0,
                        width: width,
                        backgroundColor: 'rgba(255,255,255,0.95)',
                        paddingTop: 16,
                        paddingBottom: Math.max(insets.bottom + 12, 32),
                        paddingHorizontal: 24,
                        borderTopWidth: 1,
                        borderTopColor: '#F3F4F6',
                        flexDirection: 'row',
                        gap: 12
                    }}
                >
                    {!selectDuration && (
                        <TouchableOpacity
                            onPress={handleAddToCart}
                            className="bg-gray-100 h-14 w-14 rounded-2xl items-center justify-center"
                        >
                            <ShoppingCart size={22} color="#374151" />
                        </TouchableOpacity>
                    )}

                    <TouchableOpacity
                        onPress={() => setSelectDuration(!selectDuration)}
                        className={`flex-1 h-14 rounded-2xl items-center justify-center flex-row gap-2 ${selectDuration ? 'bg-gray-100' : 'bg-gray-900'}`}
                    >
                        <Box size={18} color={selectDuration ? '#374151' : 'white'} />
                        <Text className={`font-black uppercase tracking-widest text-xs ${selectDuration ? 'text-gray-900' : 'text-white'}`}>
                            {selectDuration ? 'Close' : 'Apply for Loan'}
                        </Text>
                    </TouchableOpacity>

                    {!selectDuration && (
                        <TouchableOpacity
                            onPress={handlePayNow}
                            className="flex-1 h-14 bg-green-600 rounded-2xl items-center justify-center flex-row gap-2 shadow-lg shadow-green-600/30"
                        >
                            <CreditCard size={18} color="white" />
                            <Text className="text-white font-black uppercase tracking-widest text-xs">Buy Now</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Loan Duration Selection Overlay */}
                {selectDuration && (
                    <Animated.View
                        className="absolute bottom-[110px] left-6 right-6 bg-white rounded-[32px] p-6 shadow-2xl border border-gray-100"
                    >
                        <Text className="text-gray-900 font-black text-xl mb-6">Loan Duration</Text>
                        <View className="flex-row gap-3 mb-6">
                            {durations.map((duration) => (
                                <TouchableOpacity
                                    key={duration.value}
                                    onPress={() => setSelectedDuration(duration.value)}
                                    className={`flex-1 py-4 rounded-2xl items-center border-2 ${selectedDuration === duration.value ? 'bg-green-600 border-green-600' : 'bg-gray-50 border-gray-100'}`}
                                >
                                    <Text className={`font-bold text-sm ${selectedDuration === duration.value ? 'text-white' : 'text-gray-600'}`}>
                                        {duration.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                        <TouchableOpacity
                            onPress={handleConfirmBooking}
                            className="bg-green-600 h-14 rounded-2xl items-center justify-center"
                        >
                            <Text className="text-white font-black uppercase tracking-widest text-xs">Confirm Application</Text>
                        </TouchableOpacity>
                    </Animated.View>
                )}
            </SafeAreaView>
        </>
    );
}