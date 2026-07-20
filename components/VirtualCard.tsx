import { View, Text, ViewStyle, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

interface BalanceCardProps {
  name: string;
  accountNumber: string;
  accountName: string;
  balance: string;
  style?: ViewStyle;
  gradientColors?: readonly [string, string, ...string[]];
  onPress?: () => void;
}

export function BalanceCard({
    name,
    accountNumber,
    accountName,
    balance,
    style,
    gradientColors = ["#1E1E88", "#4D7CFE"],
  onPress
}: BalanceCardProps) {
    return (
        <Pressable
            onPress={onPress}
        >
            <LinearGradient
                colors={gradientColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                className="w-96 h-52 rounded-2xl overflow-hidden"
                style={[
                    {
                    elevation: 8,
                    shadowColor: "#000",
                    shadowOpacity: 0.25,
                    shadowRadius: 10,
                    shadowOffset: { width: 0, height: 6 },
                    },
                    style,
                ]}
            >
            
                {/* Decorative curves */}
                <View
                    className="absolute -top-10 -right-10 w-40 h-40 rounded-full"
                    style={{ backgroundColor: "#6EC1FF" }}
                />
                <View
                    className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full"
                    style={{ backgroundColor: "#14146B" }}
                />

                {/* Content */}
                <View className="flex-1 justify-between px-5 py-4">
                    <Text className="text-white font-semibold text-lg">
                    {name}
                    </Text>
                    <Text className="text-white font-semibold text-lg">{accountName}</Text>
                    <Text className="text-white font-semibold text-lg">{accountNumber}</Text>
                    <Text className="text-white text-sm font-semibold">
                    {balance}
                    </Text>
                </View>

            </LinearGradient>
        </Pressable>
    );
}