
import images from '@/constants/images';
import { router } from 'expo-router';
import { ArrowLeft, ChevronRight, FileText, Globe, Shield } from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const AppInfoScreen = () => {
    const { t } = useTranslation();

    const links = [
        {
            title: 'Official Website',
            icon: <Globe size={20} color="#3B82F6" />,
            url: 'https://maal.so',
        },
        {
            title: 'Terms of Service',
            icon: <FileText size={20} color="#10B981" />,
            url: 'https://maal.so/terms',
        },
        {
            title: 'Privacy Policy',
            icon: <Shield size={20} color="#F59E0B" />,
            url: 'https://maal.so/privacy',
        },
    ];

    const currentYear = new Date().getFullYear();

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={28} color="#000" />
                </TouchableOpacity>
                <Text style={styles.title}>{t('settings.settings_routes.app_info')}</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <View style={styles.logoSection}>
                    <Image
                        source={images.logo}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                    <Text style={styles.appName}>Maal Microfinance</Text>
                    <Text style={styles.version}>Version 1.4.2 (Build 2024.01)</Text>
                </View>

                <View style={styles.descriptionSection}>
                    <Text style={styles.descriptionText}>
                        Maal is a Shariah-compliant microfinance institution dedicated to providing
                        inclusive financial services to empower communities and support local
                        entrepreneurs in Somalia.
                    </Text>
                </View>

                <View style={styles.linksSection}>
                    {links.map((link, index) => (
                        <TouchableOpacity
                            key={index}
                            style={styles.linkItem}
                            onPress={() => Linking.openURL(link.url)}
                        >
                            <View style={styles.linkLeft}>
                                <View style={styles.iconContainer}>
                                    {link.icon}
                                </View>
                                <Text style={styles.linkTitle}>{link.title}</Text>
                            </View>
                            <ChevronRight size={20} color="#9CA3AF" />
                        </TouchableOpacity>
                    ))}
                </View>

                <View style={styles.footer}>
                    <Text style={styles.copyright}>
                        © {currentYear} Maal Microfinance. All rights reserved.
                    </Text>
                    <Text style={styles.madeWith}>
                        Made with ❤️ in Somalia
                    </Text>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    backButton: {
        marginRight: 15,
    },
    title: {
        fontSize: 20,
        fontWeight: '700',
        color: '#111827',
    },
    scrollContent: {
        paddingBottom: 40,
    },
    logoSection: {
        alignItems: 'center',
        marginTop: 40,
        marginBottom: 30,
    },
    logo: {
        width: 100,
        height: 100,
        marginBottom: 16,
    },
    appName: {
        fontSize: 24,
        fontWeight: '800',
        color: '#111827',
        marginBottom: 4,
    },
    version: {
        fontSize: 14,
        color: '#6B7280',
    },
    descriptionSection: {
        paddingHorizontal: 30,
        marginBottom: 40,
    },
    descriptionText: {
        fontSize: 15,
        color: '#4B5563',
        textAlign: 'center',
        lineHeight: 24,
    },
    linksSection: {
        paddingHorizontal: 20,
        marginBottom: 40,
    },
    linkItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: 16,
        paddingHorizontal: 16,
        backgroundColor: '#F9FAFB',
        borderRadius: 16,
        marginBottom: 12,
    },
    linkLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 36,
        height: 36,
        borderRadius: 10,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
    },
    linkTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    footer: {
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    copyright: {
        fontSize: 12,
        color: '#9CA3AF',
        marginBottom: 6,
    },
    madeWith: {
        fontSize: 12,
        color: '#9CA3AF',
    }
});

export default AppInfoScreen;
