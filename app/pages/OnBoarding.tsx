import { router } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Animated,
    Dimensions,
    ImageBackground,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

const OnBoarding = () => {
    const insets = useSafeAreaInsets();
    const { t } = useTranslation();
    const [currentIndex, setCurrentIndex] = useState(0);
    const scrollX = useRef(new Animated.Value(0)).current;
    const slidesRef = useRef<Animated.FlatList<any>>(null);

    const slides = [
        {
            id: '1',
            title: t('onboarding.slides.slide1'),
            image: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=800&q=80',
        },
        {
            id: '2',
            title: t('onboarding.slides.slide2'),
            image: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?w=800&q=80',
        },
        {
            id: '3',
            title: t('onboarding.slides.slide3'),
            image: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=800&q=80',
        },
    ];

    const handleNext = () => {
        if (currentIndex < slides.length - 1) {
            slidesRef.current?.scrollToOffset({
                offset: (currentIndex + 1) * width,
            });
            setCurrentIndex(currentIndex + 1);
        } else {
            router.push('/pages/Language');
        }
    };

    const handleSkip = () => {
        router.push('/pages/Language');
    };

    const Slide = ({ item }: any) => {
        return (
            <View style={{ width }} className="h-full">
                <ImageBackground
                    source={{ uri: item.image }}
                    className="flex-1 justify-end"
                    resizeMode="cover"
                >
                    {/* Dark overlay */}
                    <View className="absolute top-0 left-0 right-0 bottom-0 bg-black/45" />

                    {/* Content */}
                    <View className="px-10 pb-44 z-10">
                        <Text className="text-4xl font-extrabold text-white text-center leading-tight tracking-tight">
                            {item.title}
                        </Text>
                    </View>
                </ImageBackground>
            </View>
        );
    };

    const Paginator = () => {
        return (
            <View className="flex-row h-2.5 items-center">
                {slides.map((_, i) => {
                    const inputRange = [
                        (i - 1) * width,
                        i * width,
                        (i + 1) * width,
                    ];

                    const dotWidth = scrollX.interpolate({
                        inputRange,
                        outputRange: [10, 30, 10],
                        extrapolate: 'clamp',
                    });

                    const opacity = scrollX.interpolate({
                        inputRange,
                        outputRange: [0.4, 1, 0.4],
                        extrapolate: 'clamp',
                    });

                    return (
                        <Animated.View
                            className="h-2.5 rounded-full bg-white mx-1"
                            style={{
                                width: dotWidth,
                                opacity,
                            }}
                            key={i.toString()}
                        />
                    );
                })}
            </View>
        );
    };

    return (
        <View className="flex-1 bg-white">
            <StatusBar style="light" />

            <Animated.FlatList
                ref={slidesRef}
                data={slides}
                renderItem={({ item }) => <Slide item={item} />}
                horizontal
                showsHorizontalScrollIndicator={false}
                pagingEnabled
                bounces={false}
                keyExtractor={(item) => item.id}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                    { useNativeDriver: false }
                )}
                onMomentumScrollEnd={(event) => {
                    const index = Math.round(
                        event.nativeEvent.contentOffset.x / width
                    );
                    setCurrentIndex(index);
                }}
                scrollEventThrottle={16}
            />

            <View
                className="absolute bottom-0 left-0 right-0 flex-row justify-between items-center px-8"
                style={{ paddingBottom: Math.max(insets.bottom + 16, 40) }}
            >
                <TouchableOpacity
                    onPress={handleSkip}
                    className="w-20"
                >
                    <Text className="text-lg text-white font-semibold">
                        {currentIndex === slides.length - 1 ? '' : t('onboarding.skip')}
                    </Text>
                </TouchableOpacity>

                <Paginator />

                <TouchableOpacity
                    onPress={handleNext}
                    className="py-3 px-6 rounded-full bg-white/30 border-2 border-white min-w-20 items-center"
                >
                    <Text className="text-base text-white font-bold">
                        {currentIndex === slides.length - 1 ? t('onboarding.get_started') : t('onboarding.next')}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
};

export default OnBoarding;