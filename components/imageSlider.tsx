import { useEffect, useRef, useState } from "react";
import {
    Animated,
    Dimensions,
    ScrollView,
    StyleSheet,
    View
} from "react-native";
import { Image } from "expo-image";

interface ImageSliderProps {
    images: string[];
    sliderKey?: string | number;
}

const  width  = Dimensions.get("window").width - 24;

export default function ImageSlider({ images }: ImageSliderProps) {
    const height = width * 0.5; // Adjusted height to match the previous products page design

    const scrollX = useRef(new Animated.Value(0)).current;
    const scrollViewRef = useRef<ScrollView>(null);
    const [active, setActive] = useState(0);
    const activeRef = useRef(0);

    useEffect(() => {
        if (!images || images.length <= 1) return;

        const timer = setInterval(() => {
            const next = (activeRef.current + 1) % images.length;
            scrollViewRef.current?.scrollTo({ x: next * width, animated: true });
            activeRef.current = next;
            setActive(next);
        }, 4000);

        return () => clearInterval(timer);
    }, [images, width]);

    const handleScroll = (event: any) => {
        const index = Math.round(event.nativeEvent.contentOffset.x / width);
        activeRef.current = index;
        setActive(index);
    };

    return (
        <View style={styles.container}>
            <ScrollView
                ref={scrollViewRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
                    { useNativeDriver: false }
                )}
                style={{ width, height }}
                onMomentumScrollEnd={handleScroll}
                scrollEventThrottle={16}
            >
                {images.map((image, index) => (
                    <View key={index} style={{ width}}>
                        <View style={styles.imageContainer}>
                            <Image
                                source={{ uri: image }}
                                style={{ width: '100%', height: '100%', borderRadius: 24 }}
                                contentFit="cover"
                                transition={300}
                                cachePolicy="memory-disk"
                            />
                        </View>
                    </View>
                ))}
            </ScrollView>
            <View style={styles.pagination}>
                {images.map((_, i) => (
                    <View
                        key={i}
                        style={[
                            styles.dot,
                            i === active ? styles.activeDot : styles.inactiveDot
                        ]}
                    />
                ))}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 8,
        
    },
    imageContainer: {
        backgroundColor: '#fff',
        borderRadius: 24,
        overflow: 'hidden',
        shadowColor: "#000",
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
        height: '100%'
    },
    pagination: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 12,
        gap: 8
    },
    dot: {
        height: 8,
        borderRadius: 4,
    },
    activeDot: {
        width: 32,
        backgroundColor: "#16a34a", // green-600
    },
    inactiveDot: {
        width: 8,
        backgroundColor: "#d1d5db", // gray-300
    }
});
