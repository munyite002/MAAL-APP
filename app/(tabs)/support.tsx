import { View, Text, ScrollView, TextInput, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import HeaderComponent from "@/components/HeaderComponent";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";

const faqs = [
    {
      q: "How do I reset my password?",
      a: "Go to Settings → Security & Privacy → Pin. You'll receive an OTP to your phone number."
    },
    {
      q: "How can I track my order?",
      a: "Navigate to the 'My Products' section in your profile to see current status."
    },
    {
      q: "Who do I contact for technical issues?",
      a: "Use the contact form below or email support@maalapp.com."
    },
];

export default function Support() {
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
            <HeaderComponent 
                onPress={() => router.back()}
                screenTitle="Support"
                color="black"
            />

            <ScrollView contentContainerStyle={{ padding: 16 }}>
                {/* FAQ Section */}
                <Text style={{ fontSize: 20, fontWeight: "700", marginBottom: 16 }}>Frequently Asked Questions</Text>
                {faqs.map((faq, idx) => (
                    <View
                        key={idx}
                        style={{
                        backgroundColor: "#fff",
                        borderRadius: 12,
                        padding: 16,
                        marginBottom: 12,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 1 },
                        shadowOpacity: 0.1,
                        shadowRadius: 4,
                        elevation: 2,
                        }}
                    >
                        <Text style={{ fontWeight: "600", fontSize: 16, marginBottom: 8 }}>{faq.q}</Text>
                        <Text style={{ color: "#6B7280", fontSize: 14 }}>{faq.a}</Text>
                    </View>
                ))}
            </ScrollView>
        </SafeAreaView>
        
    )
}