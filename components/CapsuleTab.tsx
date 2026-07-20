import { PlatformPressable } from "@react-navigation/elements";
import * as Haptics from "expo-haptics";
import { View } from "react-native";

export function CapsuleTabButton({
  children,
  onPress,
  onLongPress,
  style,
  ...props
}: any) {
  const focused = props["aria-selected"] === true;

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <PlatformPressable
        {...props}
        onPress={(e) => {
          if (process.env.EXPO_OS === "ios") {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }
          onPress?.(e);
        }}
        onLongPress={onLongPress}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 10,
          paddingVertical: 10,
          borderRadius: 999,
          backgroundColor: focused ? "#08518F" : "transparent",
        }}
      >
        {children}
      </PlatformPressable>
    </View>
  );
}