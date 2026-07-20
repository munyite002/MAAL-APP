
import images from '@/constants/images';
import { useGlobalContext } from "@/context/GlobalProvider";
import { SupportedLocale } from "@/i18n";
import { router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import React, { useState } from 'react';
import { useTranslation } from "react-i18next";
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from "react-native-safe-area-context";

interface Language {
    id: string;
    name: string;
    native: string;
    image: any;
    locale: SupportedLocale;
}

const LanguageSelector = () => {
    const { t } = useTranslation();
    const { changeLanguage } = useGlobalContext();
    const [selectedLanguage, setSelectedLanguage] = useState<Language | null>(null);

    const languages: Language[] = [
        { id: 'english', name: 'English', native: 'English', image: images.english, locale: 'en' },
        { id: 'arabic', name: 'Arabic', native: 'العربية', image: images.arabic, locale: 'ar' },
        { id: 'somali', name: 'Somali', native: 'Soomaali', image: images.somali, locale: 'so' },
    ];

    const handleContinue = () => {
        if (selectedLanguage) {
            // Navigate to next screen
            router.push('/(auth)/signin');
        }
    };

    const handleSelectLanguage = (language: Language) => {
        setSelectedLanguage(language);
        changeLanguage(language.locale);
    }

    const handleBack = () => {
        router.back();
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* <StatusBar style="light" className="bg-blue-900" /> */}

            {/* Header */}
            <View style={styles.header}>
                <View className="flex-row items-center gap-4">
                    <TouchableOpacity onPress={handleBack} className="">
                        <ArrowLeft size={32} color="#000" />
                    </TouchableOpacity>
                    <View>
                        <Text style={styles.title}>{t('settings.settings_routes.language')}</Text>
                    </View>
                </View>

            </View>

            {/* Language Options */}
            <View style={styles.optionsContainer}>
                {languages.map((language) => (
                    <TouchableOpacity
                        key={language.id}
                        style={[
                            styles.optionCard,
                            selectedLanguage?.id === language.id && styles.selectedCard,
                        ]}
                        onPress={() => handleSelectLanguage(language)}
                    >
                        <Image source={language.image} className="h-10 w-16 m-2" />
                        <View style={styles.languageInfo}>
                            <Text style={[
                                styles.languageName,
                                selectedLanguage?.id === language.id && styles.selectedText,
                            ]}>
                                {language.name}
                            </Text>
                            <Text style={[
                                styles.nativeName,
                                selectedLanguage?.id === language.id && styles.selectedNativeText,
                            ]}>
                                {language.native}
                            </Text>
                        </View>

                        {/* Check mark */}
                        {selectedLanguage?.id === language.id && (
                            <View style={styles.checkmark}>
                                <Text style={styles.checkmarkText}>✓</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                ))}
            </View>

            {/* Continue Button */}
            <View style={styles.footer}>
                <TouchableOpacity
                    className="bg-primary py-4 rounded-xl items-center"
                    onPress={handleContinue}
                    disabled={!selectedLanguage}
                >
                    <Text style={[
                        styles.continueText,
                        !selectedLanguage && styles.continueTextDisabled,
                    ]}>
                        {t('common_phrases.continue')}
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    backIcon: {
        fontSize: 32,
        color: '#000',
    },
    header: {
        paddingTop: 20,
        paddingHorizontal: 10,
        marginTop: 20,
        marginBottom: 40,
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        color: '#000',
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
    },
    optionsContainer: {
        flex: 1,
        paddingHorizontal: 20,
        gap: 16,
    },
    optionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderRadius: 16,
        backgroundColor: '#f8f9fa',
        borderWidth: 2,
        borderColor: '#f8f9fa',
    },
    selectedCard: {
        backgroundColor: '#e3f2fd',
        borderColor: '#2196f3',
    },
    languageInfo: {
        flex: 1,
    },
    languageName: {
        fontSize: 22,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    nativeName: {
        fontSize: 18,
        color: '#666',
        fontWeight: '400',
    },
    selectedText: {
        color: '#1565c0',
    },
    selectedNativeText: {
        color: '#1976d2',
    },
    checkmark: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#2196f3',
        justifyContent: 'center',
        alignItems: 'center',
    },
    checkmarkText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
    footer: {
        paddingHorizontal: 30,
        paddingBottom: 30,
    },
    continueButton: {
        backgroundColor: '#000',
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
    },
    continueButtonDisabled: {
        backgroundColor: '#e0e0e0',
    },
    continueText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    continueTextDisabled: {
        color: '#999',
    },
});

export default LanguageSelector;