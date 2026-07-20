import { Category as ApiCategory, getCategories, getFeaturedProducts, getProducts, ProductQuery } from '@/app/api/products';
import HeaderComponent from '@/components/HeaderComponent';
import ImageSlider from '@/components/imageSlider';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Check, ChevronDown, Clock, Funnel, Search, Star, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Animated, Dimensions, FlatList, Keyboard, Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const images = [
  "https://i.ibb.co/bgRWYNzT/funky-cool-asian-senior-woman-fashionable-clothes-dancing-while-going-shopping-sales-holdi.jpg",
  "https://i.ibb.co/n8jC5QzL/happy-african-american-man-holding-shopping-bags-yellow-background-holidays-concept.jpg",
  "https://i.ibb.co/WvJ0xnrS/image-happy-young-woman-carry-lots-shopping-bags-buying-things-spring-discounts-standing-blue-backgr.jpg",
  "https://i.ibb.co/SwBRdjwd/portrat-trendy-feminine-girl-posing-with-shopping-bags-from-store-credit-card-paying-contactl.jpg",
  "https://i.ibb.co/C3YQb4|C/6988236.jpg",
];

export interface Product {
  short_description: string;
  category_name: string;
  display_price: number;
  discount_price: number;
  image_url: string;
  rating: number;
  review_count: number;
  product_code: string;
  stock_quantity: number;
  is_available: boolean;
  category_id: number;
  seller_name: string;
  price: number;
  name: string;
  has_discount: boolean;
  id: number;
  is_featured: boolean;
  seller_id: number;
  sold_count: number;
}

const width = Dimensions.get('window').width;
const productCardWidth = (width - 48) / 2;

export default function ProductsScreen() {
  const { t } = useTranslation();

  const [products, setProducts] = useState<Product[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>([
    "Laptop",
    "iPhone 13",
    "Headphones",
  ]);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setIsLoading(true);
    await Promise.all([
      fetchProducts(),
      fetchCategories(),
      fetchFeaturedProducts()
    ]);
    setIsLoading(false);
  };

  const fetchProducts = async (searchQuery = query, catIds = selectedCategoryIds) => {
    try {
      const params: ProductQuery = {
        search: searchQuery,
      };
      if (catIds.length > 0) {
        params.categoryId = catIds.join(',');
      }
      const response = await getProducts(params);
      if (response && response.products) {
        setProducts(response.products);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  const fetchFeaturedProducts = async () => {
    try {
      const response = await getFeaturedProducts();
      if (response && response.products) {
        setFeaturedProducts(response.products);
      }
    } catch (error) {
      console.error("Error fetching featured products:", error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await getCategories();
      if (response && response.data) {
        setCategories(response.data);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const onRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    await fetchInitialData();
    setRefreshing(false);
  }, [refreshing, query, selectedCategoryIds]);

  const toggleCategory = (id: number) => {
    const newSelected = selectedCategoryIds.includes(id)
      ? selectedCategoryIds.filter(catId => catId !== id)
      : [...selectedCategoryIds, id];
    setSelectedCategoryIds(newSelected);
  };

  const applyCategories = () => {
    setIsCategoryModalVisible(false);
    fetchProducts(query, selectedCategoryIds);
  };

  const clearCategories = () => {
    setSelectedCategoryIds([]);
  };

  const renderFeaturedSection = () => {
    if (featuredProducts.length === 0) return null;
    return (
      <View className="mt-6">
        <View className="flex-row justify-between items-center px-5 mb-4">
          <Text className="text-gray-900 font-bold text-xl">Featured Products</Text>
          <TouchableOpacity>
            <Text className="text-green-600 font-semibold text-sm">See All</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={featuredProducts}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => `featured-${item.id}`}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 16 }}
          renderItem={({ item }) => (
            <ProductCard item={item} productCardWidth={240} t={t} />
          )}
        />
      </View>
    );
  };

  const renderHeader = () => (
    <>
      {/* Hero Carousel */}
      <View className="px-3 mt-4 overflow-hidden rounded-3xl">
        <ImageSlider images={images} />
      </View>

      {/* Featured Products */}
      {renderFeaturedSection()}

      {/* Categories & Filter Session */}
      <View className="mt-8 px-5">
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-gray-900 font-bold text-xl">Explore Products</Text>
            <Text className="text-gray-500 text-xs mt-0.5">Find the best for you</Text>
          </View>
          <TouchableOpacity
            onPress={() => setIsCategoryModalVisible(true)}
            className="bg-gray-100 px-4 py-2.5 rounded-2xl flex-row items-center gap-2 border border-gray-200"
          >
            <Funnel size={16} color="#374151" />
            <Text className="text-gray-700 font-bold text-sm">
              {selectedCategoryIds.length > 0 ? `${selectedCategoryIds.length} Selected` : 'Categories'}
            </Text>
            <ChevronDown size={14} color="#374151" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Categories Modal */}
      <Modal
        visible={isCategoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIsCategoryModalVisible(false)}
      >
        <View className="flex-1 bg-black/40 justify-end">
          <View className="bg-white rounded-t-[40px] px-6 pt-8 pb-10 max-h-[80%]">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-2xl font-bold text-gray-900">Categories</Text>
              <TouchableOpacity onPress={clearCategories}>
                <Text className="text-red-500 font-semibold">Clear All</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="mb-6">
              <View className="flex-row flex-wrap gap-3">
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    onPress={() => toggleCategory(category.id)}
                    className={`px-5 py-3 rounded-2xl border ${selectedCategoryIds.includes(category.id) ? 'bg-green-600 border-green-600' : 'bg-gray-50 border-gray-100'}`}
                  >
                    <View className="flex-row items-center gap-2">
                      {selectedCategoryIds.includes(category.id) && <Check size={14} color="white" />}
                      <Text className={`font-bold text-sm ${selectedCategoryIds.includes(category.id) ? 'text-white' : 'text-gray-600'}`}>
                        {category.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TouchableOpacity
              onPress={applyCategories}
              className="bg-gray-900 py-4 rounded-2xl items-center shadow-lg"
            >
              <Text className="text-white font-bold text-lg">Apply Filters</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setIsCategoryModalVisible(false)}
              className="mt-4 p-2 items-center"
            >
              <Text className="text-gray-400 font-medium">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Results Header */}
      <View className="flex-row justify-between items-center px-5 py-4 mt-2">
        <Text className="text-gray-400 font-medium text-xs">
          {products.length} {t('products_screen.products_available')}
        </Text>
        <Link href="/products/myProducts" asChild>
          <TouchableOpacity className="bg-green-100/50 border border-green-200 rounded-lg px-3 py-1.5">
            <Text className="text-green-700 font-bold text-[10px] uppercase">
              {t('products_screen.my_products')}
            </Text>
          </TouchableOpacity>
        </Link>
      </View>
    </>
  );


  if (isSearching) {
    return (
      <>
        <StatusBar style="dark" />
        <SafeAreaView className="flex-1 bg-gray-50">

          <View className="bg-white px-5 pt-2 pb-4 shadow-sm border-b border-gray-100">
            <View className="flex-row items-center bg-gray-50 rounded-2xl px-4 py-1 border border-gray-100">
              <Search size={20} color="#6b7280" />
              <TextInput
                autoFocus
                placeholder={t('products_screen.search_placeholder')}
                placeholderTextColor="#9ca3af"
                value={query}
                onChangeText={(text) => {
                  setQuery(text);
                  fetchProducts(text, selectedCategoryIds);
                }}
                onSubmitEditing={() => {
                  if (!query.trim()) return;
                  Keyboard.dismiss();
                  setSearchHistory((prev) =>
                    prev.includes(query) ? prev : [query, ...prev]
                  );
                }}
                className="flex-1 py-3 px-3 text-gray-900 text-base"
              />
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  setIsSearching(false);
                  fetchProducts("", selectedCategoryIds);
                }}
                className="p-1"
              >
                <X size={20} color="#6b7280" />
              </Pressable>
            </View>
          </View>

          <FlatList
            keyboardShouldPersistTaps="handled"
            data={products}
            keyExtractor={(item) => `search-${item.id}`}
            numColumns={2}
            columnWrapperStyle={products.length > 0 ? { gap: 16, paddingHorizontal: 16 } : undefined}
            contentContainerStyle={{ paddingBottom: 24, paddingTop: 16 }}
            ListHeaderComponent={() => (
              query.trim() === '' ? (
                <View className="bg-white mx-4 rounded-3xl overflow-hidden border border-gray-100">
                  <View className="flex-row justify-between items-center px-5 py-4 border-b border-gray-50">
                    <Text className="text-gray-900 font-bold text-lg">
                      {t('products_screen.last_search')}
                    </Text>
                    <Pressable onPress={() => setSearchHistory([])}>
                      <Text className="text-red-500 font-semibold text-sm">
                        {t('products_screen.clear_all')}
                      </Text>
                    </Pressable>
                  </View>
                  {searchHistory.length === 0 && (
                    <View className="items-center justify-center py-16">
                      <Clock size={48} color="#d1d5db" />
                      <Text className="px-4 mt-4 text-gray-400 text-center">
                        {t('products_screen.no_recent_searches')}
                      </Text>
                    </View>
                  )}
                  <View>
                    {searchHistory.map((item, index) => (
                      <View
                        key={index}
                        className="flex-row items-center justify-between px-5 py-4 border-b border-gray-50"
                      >
                        <Pressable
                          className="flex-row items-center gap-3 flex-1"
                          onPress={() => {
                            setQuery(item);
                            fetchProducts(item, selectedCategoryIds);
                          }}
                        >
                          <Clock size={14} color="#9ca3af" />
                          <Text className="text-gray-700 text-base">{item}</Text>
                        </Pressable>
                        <Pressable
                          onPress={() =>
                            setSearchHistory((prev) =>
                              prev.filter((_, i) => i !== index)
                            )
                          }
                          className="p-2"
                        >
                          <X size={14} color="#9ca3af" />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                </View>
              ) : (
                <View className="px-5 mb-4">
                  <Text className="text-gray-900 font-bold text-lg">
                    {products.length} {t('products_screen.search_results_for', { query: '' })}
                  </Text>
                  <Text className="text-gray-500 text-sm mt-0.5">&ldquo;{query}&rdquo;</Text>
                </View>
              )
            )}
            ListEmptyComponent={() => (
              query.trim() !== '' && products.length === 0 ? (
                <View className="items-center justify-center py-20">
                  <View className="bg-gray-100 p-6 rounded-full mb-6">
                    <Search size={40} color="#d1d5db" />
                  </View>
                  <Text className="px-4 text-gray-900 font-bold text-lg text-center">
                    No results found
                  </Text>
                  <Text className="px-4 mt-2 text-gray-400 text-center text-sm leading-5">
                    We couldn&apos;t find anything matching your search.{"\n"}Try adjusting your filters or search term.
                  </Text>
                </View>
              ) : null
            )}
            renderItem={({ item }) => (
              <ProductCard item={item} productCardWidth={productCardWidth} t={t} />
            )}
          />
        </SafeAreaView>
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <SafeAreaView className="flex-1 bg-white">
        <HeaderComponent screenTitle="Store" onPress={() => router.back()} color="black" showCart={true} />
        <View className="px-5 pt-2 pb-4">
          <Pressable
            onPress={() => setIsSearching(true)}
            className="flex-row items-center bg-gray-50 border border-gray-100 rounded-2xl px-5 py-3.5"
          >
            <Search size={22} color="#6b7280" />
            <Text className="flex-1 px-3 text-gray-400 text-base font-medium">
              {t('products_screen.search_placeholder')}
            </Text>
            <View className="bg-gray-200 w-px h-6 mx-2" />
            <Funnel size={20} color="#6b7280" />
          </Pressable>
        </View>

        <FlatList
          data={products}
          keyExtractor={(item) => `main-${item.id}`}
          numColumns={2}
          columnWrapperStyle={{ gap: 16, paddingHorizontal: 16 }}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#10B981" />
          }
          renderItem={({ item }) => (
            <ProductCard item={item} productCardWidth={productCardWidth} t={t} />
          )}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </>
  );
}

function ProductCard({ item, productCardWidth, t }: { item: Product; productCardWidth: number; t: any }) {
  const discountPercentage = item.has_discount ? Math.round(((item.price - item.discount_price) / item.price) * 100) : 0;

  return (
    <Pressable
      onPress={() => {
        router.push({
          pathname: '/products/[productId]',
          params: { productId: item.id }
        });
      }}
      style={{ width: productCardWidth }}
      className="bg-white rounded-3xl overflow-hidden shadow-sm mb-4 border border-gray-100"
    >
      <View className="relative">
        <View style={{ height: 180, width: '100%', backgroundColor: '#F3F4F6' }}>
          {!item.image_url ? (
            <View className="flex-1 items-center justify-center">
              <View className="bg-gray-200 p-3 rounded-full">
                <Search size={24} color="#9CA3AF" />
              </View>
            </View>
          ) : (
            <Image
              source={{ uri: item.image_url }}
              style={{ height: '100%', width: '100%' }}
              contentFit="cover"
              transition={300}
              cachePolicy="memory-disk"
            />
          )}
        </View>

        {item.has_discount && (
          <View className="absolute top-3 left-3 bg-red-500 rounded-full px-2.5 py-1 shadow-sm">
            <Text className="text-white text-[10px] font-bold">
              -{discountPercentage}%
            </Text>
          </View>
        )}

        <TouchableOpacity
          className="absolute top-3 right-3 bg-white/80 p-2 rounded-full"
          style={{ backdropFilter: 'blur(4px)' }}
        >
          <Funnel size={14} color="#374151" />
        </TouchableOpacity>

        {!item.is_available && (
          <View className="absolute inset-0 bg-white/60 items-center justify-center">
            <View className="bg-gray-900/80 px-3 py-1.5 rounded-full">
              <Text className="text-white font-bold text-[10px] uppercase tracking-wider">{t('products_screen.out_of_stock')}</Text>
            </View>
          </View>
        )}
      </View>

      <View className="p-4">
        <View className="flex-row justify-between items-start mb-1">
          <Text className="text-gray-400 text-[10px] font-medium uppercase tracking-tight" numberOfLines={1}>
            {item.category_name}
          </Text>
          {item.rating > 0 && (
            <View className="flex-row items-center gap-0.5">
              <Star size={10} color="#fbbf24" fill="#fbbf24" />
              <Text className="text-gray-900 font-bold text-[10px]">{item.rating.toFixed(1)}</Text>
            </View>
          )}
        </View>

        <Text className="text-gray-900 font-bold text-sm mb-2 h-10" numberOfLines={2}>
          {item.name}
        </Text>

        <View className="flex-row items-end justify-between">
          <View>
            <Text className="text-green-600 font-extrabold text-base">
              ${item.display_price.toLocaleString()}
            </Text>
            {item.has_discount && (
              <Text className="text-gray-400 text-[10px] line-through font-medium">
                ${item.price.toLocaleString()}
              </Text>
            )}
          </View>

          <View className="bg-gray-900 rounded-full p-2">
            <Search size={16} color="white" />
          </View>
        </View>
      </View>
    </Pressable>
  );
}