import { checkAppIntegrity } from '@/app/api/integrity';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Props {
    isNetworkError?: boolean;
    onRetrySuccess: () => void;
}

export default function AppUnavailableScreen({ isNetworkError = false, onRetrySuccess }: Props) {
    const [checking, setChecking] = useState(false);
    const [shake] = useState(new Animated.Value(0));

    const triggerShake = useCallback(() => {
        Animated.sequence([
            Animated.timing(shake, { toValue: 10, duration: 60, useNativeDriver: true }),
            Animated.timing(shake, { toValue: -10, duration: 60, useNativeDriver: true }),
            Animated.timing(shake, { toValue: 6, duration: 60, useNativeDriver: true }),
            Animated.timing(shake, { toValue: -6, duration: 60, useNativeDriver: true }),
            Animated.timing(shake, { toValue: 0, duration: 60, useNativeDriver: true }),
        ]).start();
    }, [shake]);

    const handleRetry = useCallback(async () => {
        setChecking(true);
        try {
            const status = await checkAppIntegrity();
            if (status === 'ok') {
                onRetrySuccess();
            } else {
                triggerShake();
            }
        } finally {
            setChecking(false);
        }
    }, [onRetrySuccess, triggerShake]);

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar style="light" backgroundColor="#0A0A1A" />

            <View style={styles.bgLayer1} />
            <View style={styles.bgLayer2} />

            <View style={styles.content}>
                <Animated.View
                    style={[styles.iconContainer, { transform: [{ translateX: shake }] }]}
                >
                    <View style={styles.iconOuter}>
                        <View style={styles.iconInner}>
                            <Text style={styles.iconText}>🔒</Text>
                        </View>
                    </View>
                </Animated.View>

                <Text style={styles.title}>
                    {isNetworkError ? 'Connection Failed' : 'Application Unavailable'}
                </Text>

                <Text style={styles.subtitle}>
                    {isNetworkError
                        ? 'Unable to reach the security server. Please check your connection and try again.'
                        : 'This application is currently unavailable due to a security verification failure. Please contact support if this persists.'}
                </Text>

                <View style={styles.badge}>
                    <View style={styles.badgeDot} />
                    <Text style={styles.badgeText}>Security Check Failed</Text>
                </View>

                <TouchableOpacity
                    style={[styles.retryButton, checking && styles.retryButtonDisabled]}
                    onPress={handleRetry}
                    disabled={checking}
                    activeOpacity={0.85}
                >
                    {checking ? (
                        <ActivityIndicator color="#0A0A1A" size="small" />
                    ) : (
                        <Text style={styles.retryButtonText}>Retry Security Check</Text>
                    )}
                </TouchableOpacity>

                <Text style={styles.supportHint}>
                    If this issue persists, contact{'\n'}
                    <Text style={styles.supportEmail}>support@maalmicrofinance.com</Text>
                </Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0A0A1A',
    },
    bgLayer1: {
        position: 'absolute',
        top: -120,
        right: -80,
        width: 340,
        height: 340,
        borderRadius: 170,
        backgroundColor: '#1A0A2E',
        opacity: 0.8,
    },
    bgLayer2: {
        position: 'absolute',
        bottom: -80,
        left: -60,
        width: 260,
        height: 260,
        borderRadius: 130,
        backgroundColor: '#0A1A2E',
        opacity: 0.6,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
    },
    iconContainer: {
        marginBottom: 32,
    },
    iconOuter: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#1C1C3A',
        borderWidth: 1,
        borderColor: '#FF3B4E30',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconInner: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: '#FF3B4E18',
        borderWidth: 1,
        borderColor: '#FF3B4E50',
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconText: {
        fontSize: 36,
    },
    title: {
        fontSize: 26,
        fontWeight: '800',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 16,
        letterSpacing: -0.5,
        fontFamily: 'Poppins-Bold',
    },
    subtitle: {
        fontSize: 15,
        color: '#9090B0',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 28,
        fontFamily: 'Poppins-Regular',
    },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FF3B4E18',
        borderWidth: 1,
        borderColor: '#FF3B4E40',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        marginBottom: 40,
        gap: 8,
    },
    badgeDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FF3B4E',
    },
    badgeText: {
        color: '#FF3B4E',
        fontSize: 13,
        fontWeight: '600',
        fontFamily: 'Poppins-SemiBold',
    },
    retryButton: {
        backgroundColor: '#FFFFFF',
        paddingVertical: 16,
        paddingHorizontal: 48,
        borderRadius: 16,
        minWidth: 220,
        alignItems: 'center',
        marginBottom: 32,
    },
    retryButtonDisabled: {
        opacity: 0.6,
    },
    retryButtonText: {
        color: '#0A0A1A',
        fontWeight: '700',
        fontSize: 16,
        fontFamily: 'Poppins-Bold',
    },
    supportHint: {
        fontSize: 13,
        color: '#5A5A7A',
        textAlign: 'center',
        lineHeight: 20,
        fontFamily: 'Poppins-Regular',
    },
    supportEmail: {
        color: '#7070A0',
        fontFamily: 'Poppins-SemiBold',
    },
});
