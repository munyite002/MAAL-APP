import { LinearGradient } from "expo-linear-gradient";
import { Text, View, ViewStyle } from "react-native";

interface BalanceCardProps {
  name: string;
  balance: string;
  style?: ViewStyle;
  gradientColors?: readonly [string, string, ...string[]];
  accentColor?: string;
  bottomAccentColor?: string;
  accountId: any;
}

export default function LayeredBalanceCard({
  name,
  balance,
  style,
  gradientColors = ["#1E1E88", "#4D7CFE"],
  accentColor = "#FF4267",
  bottomAccentColor = "#5655B9",
  accountNumber = "#12345678",
  accountTypeLabel = "CBS ACCOUNT",
  accountId
}: BalanceCardProps & { accountNumber?: string, accountTypeLabel?: string }) {

  return (
    <View className="relative items-center w-full">
      {/* Premium Shadow Layers */}
      <View
        className="absolute -bottom-3 rounded-[32px] w-[85%] h-12"
        style={{
          backgroundColor: bottomAccentColor,
          opacity: 0.3,
          transform: [{ translateY: 4 }]
        }}
      />
      <View
        className="absolute -bottom-1.5 rounded-[32px] w-[92%] h-10"
        style={{
          backgroundColor: accentColor,
          opacity: 0.4,
          transform: [{ translateY: 2 }]
        }}
      />

      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          {
            width: "100%",
            height: 200,
            borderRadius: 32,
            overflow: "hidden",
            elevation: 12,
            shadowColor: gradientColors[0],
            shadowOpacity: 0.4,
            shadowRadius: 15,
            shadowOffset: { width: 0, height: 10 },
          },
          style,
        ]}
      >
        {/* Abstract Light Glare Shapes */}
        <View
          className="absolute -top-20 -right-20 w-64 h-64 rounded-full"
          style={{ backgroundColor: "rgba(255, 255, 255, 0.15)" }}
        />
        <View
          className="absolute top-10 right-10 w-24 h-24 rounded-full"
          style={{ backgroundColor: "rgba(110, 193, 255, 0.2)" }}
        />
        <View
          className="absolute -bottom-24 -left-20 w-72 h-72 rounded-full"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.2)" }}
        />

        {/* Card Content Interior */}
        <View className="flex-1 p-6 justify-between">
          <View className="flex-row justify-between items-start">
            <View>
              <Text className="text-white/70 text-[10px] font-bold uppercase tracking-[2px] mb-1">
                {accountTypeLabel || "Savings Account"}
              </Text>
              <Text className="text-white font-bold text-xl tracking-tight capitalize">
                {name.toLowerCase()}
              </Text>
            </View>
            <View className="bg-white/20 px-3 py-1.5 rounded-full border border-white/30">
              <Text className="text-white text-[10px] font-black uppercase">Active</Text>
            </View>
          </View>

          <View>
            <Text className="text-white/60 text-[10px] font-bold uppercase tracking-wider mb-2">Total Balance</Text>
            <Text className="text-white font-black text-4xl tracking-tighter">
              {balance}
            </Text>
          </View>

          <View className="flex-row items-center justify-between mt-2">
            <View className="w-full bg-black/20 px-3 py-2 rounded-xl border border-white/10 flex-row justify-between items-center">
              <Text className="text-white font-mono text-xs tracking-[3px]">
                •••• {accountNumber.slice(-4)}
              </Text>
              <Text className="text-white font-mono text-xs tracking-[3px]">
                {accountId}
              </Text>
            </View>
            <View className="w-10 h-6 bg-white/10 rounded-md border border-white/20 items-center justify-center">
              <View className="w-6 h-4 bg-white/20 rounded-sm" />
            </View>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}
