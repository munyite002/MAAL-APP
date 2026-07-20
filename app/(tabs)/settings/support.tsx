
import { router } from 'expo-router';
import { ArrowLeft, ChevronRight, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const SupportScreen = () => {
    const { t } = useTranslation();

    const contactMethods = [
        {
            id: 'call',
            title: 'Call Support',
            subtitle: '+252 61 XXX XXXX',
            icon: <Phone size={24} color="#4F46E5" />,
            action: () => Linking.openURL('tel:+252610000000'),
            color: '#EEF2FF'
        },
        {
            id: 'email',
            title: 'Email Us',
            subtitle: 'support@maal.so',
            icon: <Mail size={24} color="#10B981" />,
            action: () => Linking.openURL('mailto:support@maal.so'),
            color: '#ECFDF5'
        },
        {
            id: 'whatsapp',
            title: 'WhatsApp',
            subtitle: 'Chat with us',
            icon: <MessageCircle size={24} color="#25D366" />,
            action: () => Linking.openURL('whatsapp://send?phone=+252610000000'),
            color: '#F0FDF4'
        }
    ];

    const faqs = [
        {
            question: 'How do I apply for a loan?',
            answer: 'You can apply for a loan by navigating to the "Loans" tab and selecting a product that fits your needs.'
        },
        {
            question: 'What is the Taran Program?',
            answer: 'Taran is a profit-sharing investment program compliant with Shariah principles.'
        },
        {
            question: 'How do I change my PIN?',
            answer: 'Go to Settings > Security > Change PIN to update your mobile banking PIN.'
        }
    ];

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <ArrowLeft size={28} color="#000" />
                </TouchableOpacity>
                <Text style={styles.title}>{t('settings.settings_routes.customer_support')}</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Get in touch</Text>
                    <Text style={styles.sectionSubtitle}>We&apos;re here to help you 24/7</Text>

                    <View style={styles.contactGrid}>
                        {contactMethods.map((method) => (
                            <TouchableOpacity
                                key={method.id}
                                style={[styles.contactCard, { backgroundColor: method.color }]}
                                onPress={method.action}
                            >
                                <View style={styles.iconContainer}>
                                    {method.icon}
                                </View>
                                <Text style={styles.contactTitle}>{method.title}</Text>
                                <Text style={styles.contactSubtitle}>{method.subtitle}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <View style={styles.section}>
                    <View style={styles.locationCard}>
                        <View style={styles.locationHeader}>
                            <MapPin size={24} color="#EF4444" />
                            <Text style={styles.locationTitle}>Head Office</Text>
                        </View>
                        <Text style={styles.locationAddress}>
                            KM4 Area, Wadajir District,{"\n"}
                            Mogadishu, Somalia
                        </Text>
                        <TouchableOpacity
                            style={styles.mapButton}
                            onPress={() => Linking.openURL('https://maps.google.com/?q=Mogadishu,Somalia')}
                        >
                            <Text style={styles.mapButtonText}>View on Map</Text>
                            <ExternalLink size={16} color="#4F46E5" />
                        </TouchableOpacity>
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
                    <View style={styles.faqList}>
                        {faqs.map((faq, index) => (
                            <TouchableOpacity key={index} style={styles.faqItem}>
                                <View style={styles.faqHeader}>
                                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                                    <ChevronRight size={20} color="#9CA3AF" />
                                </View>
                                <Text style={styles.faqAnswer} numberOfLines={2}>
                                    {faq.answer}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                    <TouchableOpacity style={styles.viewAllButton}>
                        <Text style={styles.viewAllText}>View all FAQs</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F9FAFB',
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
    section: {
        paddingHorizontal: 20,
        marginTop: 25,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 4,
    },
    sectionSubtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginBottom: 20,
    },
    contactGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    contactCard: {
        flex: 1,
        minWidth: '45%',
        padding: 16,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(0,0,0,0.05)',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    contactTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
        marginBottom: 4,
    },
    contactSubtitle: {
        fontSize: 12,
        color: '#6B7280',
    },
    locationCard: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    locationHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 8,
    },
    locationTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#111827',
    },
    locationAddress: {
        fontSize: 14,
        color: '#4B5563',
        lineHeight: 22,
        marginBottom: 15,
    },
    mapButton: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    mapButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#4F46E5',
    },
    faqList: {
        backgroundColor: '#fff',
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 2,
    },
    faqItem: {
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    faqHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    faqQuestion: {
        fontSize: 15,
        fontWeight: '600',
        color: '#111827',
        flex: 1,
        marginRight: 10,
    },
    faqAnswer: {
        fontSize: 14,
        color: '#6B7280',
        lineHeight: 20,
    },
    viewAllButton: {
        marginTop: 15,
        alignItems: 'center',
    },
    viewAllText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#4F46E5',
    }
});

export default SupportScreen;
