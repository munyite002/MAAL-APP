import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Linking,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function AdvisorScreen() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [serviceProfit, setServiceProfit] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name || !phone || !serviceProfit) {
      Alert.alert('Missing Information', 'Please fill in all required fields');
      return;
    }

    setLoading(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      Alert.alert(
        'Request Submitted!',
        'Our financial advisor will contact you within 24 hours. You can also call us directly at +252 771 842 677.',
        [
          {
            text: 'Call Now',
            onPress: () => Linking.openURL('tel:+252771842677')
          },
          {
            text: 'OK',
            onPress: () => router.back()
          }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to submit request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />

      {/* Header */}
      <View className="px-4 py-4 border-b border-gray-200">
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => router.back()}
            className="mr-3"
          >
            <Ionicons name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-xl font-bold text-gray-900">Financial Advisor</Text>
            <Text className="text-gray-600 text-sm">Get personalized financial advice</Text>
          </View>
        </View>
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="p-4 space-y-6">
          {/* Hero Section */}
          <View className="bg-gradient-to-r from-primary to-blue-600 p-6 rounded-2xl">
            <View className="flex-row items-center mb-4">
              <View className="w-16 h-16 rounded-full bg-white/20 items-center justify-center mr-4">
                <MaterialCommunityIcons name="account-tie-voice" size={32} color="white" />
              </View>
              <View className="flex-1">
                <Text className="text-white text-xl font-bold">Expert Financial Guidance</Text>
                <Text className="text-white/90 mt-1">
                  Our certified advisors will help you choose the right financial services
                </Text>
              </View>
            </View>
          </View>

          {/* Contact Form */}
          <View className="bg-gray-50 p-4 rounded-xl">
            <Text className="font-bold text-gray-900 text-lg mb-4">Request Consultation</Text>

            <View className="space-y-4">
              <View>
                <Text className="text-gray-700 mb-2">Full Name *</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your full name"
                  className="bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                />
              </View>

              <View>
                <Text className="text-gray-700 mb-2">Phone Number *</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Enter your phone number"
                  keyboardType="phone-pad"
                  className="bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                />
              </View>

              <View>
                <Text className="text-gray-700 mb-2">Email Address</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter your email"
                  keyboardType="email-address"
                  className="bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                />
              </View>

              <View>
                <Text className="text-gray-700 mb-2">Service Selection *</Text>
                <TextInput
                  value={serviceProfit}
                  onChangeText={setServiceProfit}
                  placeholder="Which service are you interested in?"
                  className="bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900"
                />
              </View>

              <View>
                <Text className="text-gray-700 mb-2">Additional Message</Text>
                <TextInput
                  value={message}
                  onChangeText={setMessage}
                  placeholder="Tell us about your financial goals"
                  multiline
                  numberOfLines={4}
                  className="bg-white border border-gray-300 rounded-lg px-4 py-3 text-gray-900 h-32"
                />
              </View>
            </View>
          </View>

          {/* Quick Contact Options */}
          <View className="bg-white border border-gray-200 rounded-xl p-4">
            <Text className="font-bold text-gray-900 text-lg mb-4">Or Contact Us Directly</Text>

            <TouchableOpacity
              className="flex-row items-center p-4 bg-green-50 rounded-lg mb-3"
              onPress={() => Linking.openURL('tel:+252771842677')}
            >
              <View className="w-10 h-10 rounded-full bg-green-100 items-center justify-center mr-3">
                <Ionicons name="call-outline" size={20} color="#16a34a" />
              </View>
              <View className="flex-1">
                <Text className="font-medium text-gray-900">Call Us</Text>
                <Text className="text-gray-600">+252 771 842 677</Text>
              </View>
              <Ionicons name="arrow-forward" size={20} color="#9ca3af" />
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center p-4 bg-blue-50 rounded-lg"
              onPress={() => Linking.openURL('mailto:operations@maalmicrofinance.com')}
            >
              <View className="w-10 h-10 rounded-full bg-blue-100 items-center justify-center mr-3">
                <Ionicons name="mail-outline" size={20} color="#2563eb" />
              </View>
              <View className="flex-1">
                <Text className="font-medium text-gray-900">Email Us</Text>
                <Text className="text-gray-600">operations@maalmicrofinance.com</Text>
              </View>
              <Ionicons name="arrow-forward" size={20} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          <View className="h-32" />
        </View>
      </ScrollView>

      {/* Submit Button */}
      <View className="bg-white border-t border-gray-200 p-4">
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          className={`rounded-xl py-4 px-6 ${loading ? 'bg-gray-300' : 'bg-greenPrimary'}`}
        >
          {loading ? (
            <Text className="text-white font-bold text-center text-lg">Submitting...</Text>
          ) : (
            <Text className="text-white font-bold text-center text-lg">Submit Request</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}