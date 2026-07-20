import { getLoanProductById } from '@/services/loanService';
import { FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Alert,
    Linking,
    SafeAreaView,
    ScrollView,
    StatusBar,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

interface Document {
    id: string;
    name: string;
    required: boolean;
    uploaded: boolean;
    uri?: string;
}

const BANKS = [
    { id: '1', name: 'Dahabshiil Bank' },
    { id: '2', name: 'Salaam Somali Bank' },
    { id: '3', name: 'Premier Bank' },
    { id: '4', name: 'Amal Bank' },
    { id: '5', name: 'International Bank of Somalia' },
    { id: '6', name: 'Somali Bank' },
    { id: '7', name: 'My Bank' },
    { id: '8', name: 'Other' },
];

export default function LoanApplicationStep2() {
    const { t } = useTranslation();
    const params = useLocalSearchParams();
    console.log("Params: ", params);
    const [loan, setLoan] = useState<any>(null);
    const [documents, setDocuments] = useState<Document[]>([]);
    const [selectedBank, setSelectedBank] = useState<string>('');
    const [accountNumber, setAccountNumber] = useState<string>('');
    const [accountName, setAccountName] = useState<string>('');
    const [agreeToTerms, setAgreeToTerms] = useState(false);
    const [loading, setLoading] = useState(false);
    const [customBank, setCustomBank] = useState('');

    useEffect(() => {
        const loadLoanData = () => {
            try {
                const loanId = params.loanId as string;
                const loanData = getLoanProductById(loanId);

                if (loanData) {
                    setLoan(loanData);

                    // Initialize documents from loan requirements
                    const docs: Document[] = loanData.requirements.map((req, index) => ({
                        id: `doc_${index}`,
                        name: req,
                        required: true,
                        uploaded: false
                    }));

                    // Add additional common documents
                    docs.push(
                        { id: 'photo', name: 'Recent Passport Photo', required: true, uploaded: false },
                        { id: 'signature', name: 'Signature Card', required: true, uploaded: false },
                        { id: 'proof_income', name: 'Proof of Income', required: true, uploaded: false }
                    );

                    setDocuments(docs);
                }
            } catch (error) {
                console.error('Error loading loan:', error);
            }
        };

        loadLoanData();
    }, [params]);

    const handleDocumentUpload = async (documentId: string) => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: ['image/*', 'application/pdf'],
                copyToCacheDirectory: true,
            });

            if (result.canceled) return;

            setDocuments(prev => prev.map(doc =>
                doc.id === documentId
                    ? { ...doc, uploaded: true, uri: result.assets[0].uri }
                    : doc
            ));

            Alert.alert(t('common_phrases.success'), t('loan_requirements.uploaded'));
        } catch (error) {
            console.error('Error uploading document:', error);
            Alert.alert(t('common_phrases.error'), t('common_phrases.error'));
        }
    };

    const validateForm = () => {
        // Check all required documents
        const missingDocs = documents.filter(doc => doc.required && !doc.uploaded);
        if (missingDocs.length > 0) {
            Alert.alert(
                t('loan_requirements.required_docs'),
                `${t('loan_requirements.upload_docs')}:\n${missingDocs.map(doc => `• ${doc.name}`).join('\n')}`
            );
            return false;
        }

        if (!selectedBank) {
            Alert.alert(t('common_phrases.error'), t('loan_requirements.select_bank'));
            return false;
        }

        if (!accountNumber || accountNumber.length < 8) {
            Alert.alert(t('common_phrases.error'), t('loan_requirements.enter_account'));
            return false;
        }

        if (!accountName) {
            Alert.alert(t('common_phrases.error'), t('loan_requirements.as_appears'));
            return false;
        }

        if (!agreeToTerms) {
            Alert.alert(t('loan_requirements.terms_conditions'), t('loan_requirements.read_agree'));
            return false;
        }

        return true;
    };

    const handleSubmit = async () => {
        // if (!validateForm()) return;

        setLoading(true);

        try {
            // Simulate API call
            await new Promise(resolve => setTimeout(resolve, 2000));

            // Create loan application object
            const application = {
                id: `app_${Date.now()}`,
                loanId: loan?.id,
                loanTitle: loan?.title,
                amount: params.amount,
                duration: params.duration,
                schedule: params.schedule,
                monthlyPayment: params.monthlyPayment,
                bank: selectedBank === '8' ? customBank : BANKS.find(b => b.id === selectedBank)?.name,
                accountNumber,
                accountName,
                appliedDate: new Date().toISOString(),
                status: 'pending',
                balance: parseFloat(params.amount as string),
                paidAmount: 0,
                documents: documents.filter(d => d.uploaded).map(d => d.name),
            };

            // In real app, you would save this to your backend
            console.log('Loan Application:', application);

            Alert.alert(
                t('loan_requirements.success_title'),
                t('loan_requirements.success_desc'),
                [
                    {
                        text: t('loan_requirements.view_status'),
                        onPress: () => {
                            router.replace({
                                pathname: '/(loans)/status',
                                params: { applicationId: application.id }
                            });
                        }
                    },
                    {
                        text: t('loan_requirements.return_to_loans'),
                        onPress: () => router.replace('/(loans)')
                    }
                ]
            );

        } catch (error) {
            console.error('Error submitting application:', error);
            Alert.alert('Error', 'Failed to submit application. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount: string) => {
        return `${params.currency || 'USD'} ${parseInt(amount || '0').toLocaleString()}`;
    };

    const handleViewTerms = () => {
        Linking.openURL('https://your-website.com/terms-and-conditions');
    };

    const handleViewPrivacy = () => {
        Linking.openURL('https://your-website.com/privacy-policy');
    };

    if (!loan) {
        return (
            <SafeAreaView className="flex-1 bg-white justify-center items-center">
                <Text className="text-lg text-gray-600 mb-4">{t('signup.buttons.processing')}</Text>
            </SafeAreaView>
        );
    }

    const bankName = selectedBank === '8' ? customBank : BANKS.find(b => b.id === selectedBank)?.name;

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

            {/* Header */}
            <View className="px-4 pt-8 pb-4 border-b border-gray-200">
                <View className="flex-row items-center mb-2">
                    <TouchableOpacity
                        onPress={() => router.back()}
                        className="mr-3"
                    >
                        <Ionicons name="arrow-back" size={24} color="#374151" />
                    </TouchableOpacity>
                    <View className="flex-1">
                        <Text className="text-xl font-bold text-gray-900">{t('loan_requirements.title')}</Text>
                        <Text className="text-gray-600 text-sm">{loan.title}</Text>
                    </View>
                    <Text className="text-gray-500 text-sm">{t('loan_apply.step_of', { current: 2, total: 2 })}</Text>
                </View>

                <View className="w-full h-2 bg-gray-200 rounded-full mt-2">
                    <View className="w-full h-full bg-greenPrimary rounded-full" />
                </View>
            </View>

            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
                <View className="p-4 space-y-6">
                    {/* Application Summary */}
                    <View className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                        <Text className="font-bold text-blue-900 mb-3 text-center">{t('loan_requirements.summary_title')}</Text>
                        <View className="space-y-2">
                            <View className="flex-row justify-between">
                                <Text className="text-blue-800">{t('loan_requirements.loan_type')}:</Text>
                                <Text className="font-bold text-blue-900">{loan.title}</Text>
                            </View>
                            <View className="flex-row justify-between">
                                <Text className="text-blue-800">{t('loan_requirements.amount')}:</Text>
                                <Text className="font-bold text-blue-900">{formatCurrency(params.amount as string)}</Text>
                            </View>
                            <View className="flex-row justify-between">
                                <Text className="text-blue-800">{t('loan_requirements.duration')}:</Text>
                                <Text className="font-bold text-blue-900">{params.duration} {loan.duration.unit}</Text>
                            </View>
                            <View className="flex-row justify-between">
                                <Text className="text-blue-800">{t('loan_requirements.monthly_payment')}:</Text>
                                <Text className="font-bold text-blue-900">{formatCurrency(params.monthlyPayment as string)}</Text>
                            </View>
                            <View className="flex-row justify-between">
                                <Text className="text-blue-800">{t('loan_requirements.repayment_schedule')}:</Text>
                                <Text className="font-bold text-blue-900">
                                    {t(`loan_apply.repayment_schedules.${params.schedule}`)}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Required Documents */}
                    <View className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <View className="bg-gray-50 p-4 border-b border-gray-200">
                            <View className="flex-row items-center">
                                <View className="w-8 h-8 rounded-full bg-red-100 items-center justify-center mr-3">
                                    <MaterialIcons name="attachment" size={18} color="#dc2626" />
                                </View>
                                <View>
                                    <Text className="font-bold text-gray-900">{t('loan_requirements.required_docs')}</Text>
                                    <Text className="text-gray-600 text-sm">
                                        {t('loan_requirements.upload_docs')}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View className="p-4 space-y-4">
                            {documents.map((doc) => (
                                <View key={doc.id} className="flex-row items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <View className="flex-1">
                                        <Text className="font-medium text-gray-900">{doc.name}</Text>
                                        <Text className={`text-xs ${doc.required ? 'text-red-600' : 'text-gray-500'}`}>
                                            {doc.required ? t('loan_requirements.required') : t('loan_requirements.optional')}
                                        </Text>
                                    </View>
                                    <TouchableOpacity
                                        onPress={() => handleDocumentUpload(doc.id)}
                                        className={`px-4 py-2 rounded-lg ${doc.uploaded ? 'bg-green-100' : 'bg-greenPrimary'}`}
                                    >
                                        <Text className={`font-medium ${doc.uploaded ? 'text-green-800' : 'text-white'}`}>
                                            {doc.uploaded ? t('loan_requirements.uploaded') + ' ✓' : t('loan_requirements.upload')}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* Bank Information */}
                    <View className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <View className="bg-gray-50 p-4 border-b border-gray-200">
                            <View className="flex-row items-center">
                                <View className="w-8 h-8 rounded-full bg-green-100 items-center justify-center mr-3">
                                    <FontAwesome name="bank" size={18} color="#16a34a" />
                                </View>
                                <View>
                                    <Text className="font-bold text-gray-900">{t('loan_requirements.bank_info')}</Text>
                                    <Text className="text-gray-600 text-sm">
                                        {t('loan_requirements.bank_desc')}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View className="p-4 space-y-4">
                            {/* Bank Selection */}
                            <View>
                                <Text className="font-medium text-gray-900 mb-2">{t('loan_requirements.select_bank')}</Text>
                                <View className="flex-row flex-wrap gap-2">
                                    {BANKS.map((bank) => (
                                        <TouchableOpacity
                                            key={bank.id}
                                            onPress={() => setSelectedBank(bank.id)}
                                            className={`px-4 py-3 rounded-lg ${selectedBank === bank.id ? 'bg-greenPrimary' : 'bg-gray-100'}`}
                                        >
                                            <Text className={`font-medium ${selectedBank === bank.id ? 'text-white' : 'text-gray-700'}`}>
                                                {bank.name}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>

                                {selectedBank === '8' && (
                                    <View className="mt-3">
                                        <TextInput
                                            value={customBank}
                                            onChangeText={setCustomBank}
                                            placeholder={t('loan_requirements.enter_bank')}
                                            placeholderTextColor="#9ca3af"
                                            className="bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                                        />
                                    </View>
                                )}
                            </View>

                            {/* Account Number */}
                            <View>
                                <Text className="font-medium text-gray-900 mb-2">{t('loan_requirements.account_number')}</Text>
                                <TextInput
                                    value={accountNumber}
                                    onChangeText={setAccountNumber}
                                    placeholder={t('loan_requirements.enter_account')}
                                    keyboardType="numeric"
                                    className="bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                                />
                            </View>

                            {/* Account Name */}
                            <View>
                                <Text className="font-medium text-gray-900 mb-2">{t('loan_requirements.account_name')}</Text>
                                <TextInput
                                    value={accountName}
                                    onChangeText={setAccountName}
                                    placeholder={t('loan_requirements.as_appears')}
                                    className="bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                                />
                            </View>

                            {selectedBank && accountNumber && accountName && (
                                <View className="bg-green-50 p-3 rounded-lg">
                                    <Text className="text-green-800 font-medium">{t('loan_requirements.bank_details_summary')}</Text>
                                    <Text className="text-green-700">{bankName}</Text>
                                    <Text className="text-green-700">{t('loan_requirements.account')}: {accountNumber}</Text>
                                    <Text className="text-green-700">{t('loan_requirements.name')}: {accountName}</Text>
                                </View>
                            )}
                        </View>
                    </View>

                    {/* Terms & Conditions */}
                    <View className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <View className="bg-gray-50 p-4 border-b border-gray-200">
                            <View className="flex-row items-center">
                                <View className="w-8 h-8 rounded-full bg-purple-100 items-center justify-center mr-3">
                                    <Ionicons name="document-text-outline" size={18} color="#7c3aed" />
                                </View>
                                <View>
                                    <Text className="font-bold text-gray-900">{t('loan_requirements.terms_conditions')}</Text>
                                    <Text className="text-gray-600 text-sm">
                                        {t('loan_requirements.read_agree')}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View className="p-4 space-y-4">
                            <View className="flex-row items-start">
                                <Switch
                                    value={agreeToTerms}
                                    onValueChange={setAgreeToTerms}
                                    trackColor={{ false: '#d1d5db', true: '#16a34a' }}
                                    thumbColor={agreeToTerms ? '#ffffff' : '#f3f4f6'}
                                />
                                <View className="flex-1 ml-3">
                                    <Text className="text-gray-900 font-medium">
                                        {t('loan_requirements.agree_text')}
                                    </Text>
                                    <View className="flex-row mt-2 space-x-4">
                                        <TouchableOpacity onPress={handleViewTerms}>
                                            <Text className="text-greenPrimary font-medium">{t('loan_requirements.view_terms')}</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={handleViewPrivacy}>
                                            <Text className="text-greenPrimary font-medium">{t('loan_requirements.privacy_policy')}</Text>
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>

                            <View className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                                <Text className="text-yellow-800 font-medium mb-2">{t('loan_requirements.important_notes')}</Text>
                                <Text className="text-yellow-700 text-sm">
                                    • {t('loan_requirements.note_authorize')}
                                </Text>
                                <Text className="text-yellow-700 text-sm">
                                    • {t('loan_requirements.note_approval')}
                                </Text>
                                <Text className="text-yellow-700 text-sm">
                                    • {t('loan_requirements.note_disbursement')}
                                </Text>
                            </View>
                        </View>
                    </View>

                    <View className="h-32" />
                </View>
            </ScrollView>

            {/* Fixed Submit Button */}
            <View className="bg-white border-t border-gray-200 p-4 mb-2">
                <TouchableOpacity
                    onPress={handleSubmit}
                    disabled={loading || !agreeToTerms}
                    className={`rounded-xl py-4 px-6 ${agreeToTerms ? 'bg-greenPrimary' : 'bg-gray-300'}`}
                >
                    {loading ? (
                        <View className="flex-row items-center justify-center">
                            <Ionicons name="sync" size={20} color="white" className="mr-2 animate-spin" />
                            <Text className="text-white font-bold text-lg">{t('signup.buttons.processing')}</Text>
                        </View>
                    ) : (
                        <>
                            <Text className="text-white font-bold text-center text-lg">
                                {t('loan_requirements.submit_application')}
                            </Text>
                            <Text className="text-white/90 text-center text-sm">
                                {t('loan_requirements.confirm_accurate')}
                            </Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}