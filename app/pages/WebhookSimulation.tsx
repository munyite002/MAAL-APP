import HeaderComponent from '@/components/HeaderComponent';
import { useGlobalContext } from '@/context/GlobalProvider';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    getPendingPayments,
    getWebhookPaymentStatus,
    manualConfirmPayment,
    simulateWebhook,
    webhookHealthCheck
} from '../api/payment';

export default function WebhookSimulationScreen() {
    const { user } = useGlobalContext();
    const [loading, setLoading] = useState(false);

    // Simulation state
    const [simPhone, setSimPhone] = useState(user?.phoneNumber || '');
    const [simAmount, setSimAmount] = useState('100.00');
    const [simRef, setSimRef] = useState(`TEST_REF_${Date.now()}`);

    // Status state
    const [statusRef, setStatusRef] = useState('');

    // Pending state
    const [pendingPhone, setPendingPhone] = useState(user?.phoneNumber || '');

    // Manual Confirm state
    const [manualRef, setManualRef] = useState('');
    const [manualExtRef, setManualExtRef] = useState(`MANUAL_${Date.now()}`);

    const handleSimulate = async () => {
        setLoading(true);
        try {
            const data = {
                phoneNumber: simPhone,
                amount: simAmount,
                narration: `#EX:1#60089222#By: ${simPhone} #REF:${simRef}`,
                accountNumber: "ACC123456",
                customerName: user?.name || "Test Customer",
                currency: "USD"
            };
            const response = await simulateWebhook(data);
            Alert.alert("Success", "Webhook simulation triggered successfully");
            console.log("Simulate Response:", response);
        } catch (error: any) {
            Alert.alert("Error", error.message || "Failed to simulate webhook");
        } finally {
            setLoading(false);
        }
    };

    const handleCheckStatus = async () => {
        if (!statusRef) return;
        setLoading(true);
        try {
            const response = await getWebhookPaymentStatus(statusRef);
            Alert.alert("Payment Status", JSON.stringify(response, null, 2));
        } catch (error: any) {
            Alert.alert("Error", error.message || "Failed to check status");
        } finally {
            setLoading(false);
        }
    };

    const handleGetPending = async () => {
        setLoading(true);
        try {
            const response = await getPendingPayments(pendingPhone);
            Alert.alert("Pending Payments", JSON.stringify(response, null, 2));
        } catch (error: any) {
            Alert.alert("Error", error.message || "Failed to get pending payments");
        } finally {
            setLoading(false);
        }
    };

    const handleManualConfirm = async () => {
        if (!manualRef) return;
        setLoading(true);
        try {
            const data = {
                paymentReference: manualRef,
                externalReference: manualExtRef,
                amount: "100.00",
                phoneNumber: user?.phoneNumber || "615000000"
            };
            const response = await manualConfirmPayment(data);
            Alert.alert("Success", "Payment manually confirmed");
        } catch (error: any) {
            Alert.alert("Error", error.message || "Failed to confirm manually");
        } finally {
            setLoading(false);
        }
    };

    const handleHealthCheck = async () => {
        setLoading(true);
        try {
            const response = await webhookHealthCheck();
            Alert.alert("Health Status", JSON.stringify(response, null, 2));
        } catch (error: any) {
            Alert.alert("Error", "Service is down or unreachable");
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <StatusBar style="dark" />
            <HeaderComponent screenTitle="Payment Webhooks" onPress={() => router.back()} color="black" />

            <ScrollView className="flex-1 px-5 pt-4" showsVerticalScrollIndicator={false}>
                <Text className="text-2xl font-bold text-headings mb-6">Internal Testing Tools</Text>

                {/* Simulation Section */}
                <View className="bg-gray-50 p-5 rounded-3xl mb-6">
                    <Text className="text-lg font-bold text-headings mb-4">Simulate Bank Webhook</Text>
                    <TextInput
                        placeholder="Phone Number"
                        className="bg-white p-4 rounded-xl mb-3 border border-gray-100"
                        value={simPhone}
                        onChangeText={setSimPhone}
                    />
                    <TextInput
                        placeholder="Amount"
                        className="bg-white p-4 rounded-xl mb-3 border border-gray-100"
                        value={simAmount}
                        onChangeText={setSimAmount}
                        keyboardType="numeric"
                    />
                    <TextInput
                        placeholder="Reference (e.g. SD_...)"
                        className="bg-white p-4 rounded-xl mb-4 border border-gray-100"
                        value={simRef}
                        onChangeText={setSimRef}
                    />
                    <TouchableOpacity
                        onPress={handleSimulate}
                        disabled={loading}
                        className="bg-greenPrimary p-4 rounded-xl items-center"
                    >
                        {loading ? <ActivityIndicator color="white" /> : <Text className="text-white font-bold">Trigger Fulfillment</Text>}
                    </TouchableOpacity>
                </View>

                {/* Status Check Section */}
                <View className="bg-gray-50 p-5 rounded-3xl mb-6">
                    <Text className="text-lg font-bold text-headings mb-4">Check Webhook Status</Text>
                    <TextInput
                        placeholder="Payment Reference"
                        className="bg-white p-4 rounded-xl mb-4 border border-gray-100"
                        value={statusRef}
                        onChangeText={setStatusRef}
                    />
                    <TouchableOpacity
                        onPress={handleCheckStatus}
                        className="bg-blue-500 p-4 rounded-xl items-center"
                    >
                        <Text className="text-white font-bold">Check Status</Text>
                    </TouchableOpacity>
                </View>

                {/* Pending Payments Section */}
                <View className="bg-gray-50 p-5 rounded-3xl mb-6">
                    <Text className="text-lg font-bold text-headings mb-4">Get Pending Payments</Text>
                    <TextInput
                        placeholder="Phone Number"
                        className="bg-white p-4 rounded-xl mb-4 border border-gray-100"
                        value={pendingPhone}
                        onChangeText={setPendingPhone}
                    />
                    <TouchableOpacity
                        onPress={handleGetPending}
                        className="bg-amber-500 p-4 rounded-xl items-center"
                    >
                        <Text className="text-white font-bold">Fetch Pending</Text>
                    </TouchableOpacity>
                </View>

                {/* Manual Confirm Section */}
                <View className="bg-gray-50 p-5 rounded-3xl mb-6">
                    <Text className="text-lg font-bold text-headings mb-4">Manual Confirmation</Text>
                    <TextInput
                        placeholder="Payment Reference"
                        className="bg-white p-4 rounded-xl mb-3 border border-gray-100"
                        value={manualRef}
                        onChangeText={setManualRef}
                    />
                    <TextInput
                        placeholder="External Reference"
                        className="bg-white p-4 rounded-xl mb-4 border border-gray-100"
                        value={manualExtRef}
                        onChangeText={setManualExtRef}
                    />
                    <TouchableOpacity
                        onPress={handleManualConfirm}
                        className="bg-red-500 p-4 rounded-xl items-center"
                    >
                        <Text className="text-white font-bold">Confirm Manually</Text>
                    </TouchableOpacity>
                </View>

                {/* Health Check */}
                <TouchableOpacity
                    onPress={handleHealthCheck}
                    className="border border-gray-200 p-5 rounded-3xl items-center mb-10"
                >
                    <Text className="text-gray-500 font-bold">Check Service Health</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}
