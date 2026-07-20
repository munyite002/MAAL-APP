import { CartProvider } from "@/context/CartContext";
import GlobalProvider from "@/context/GlobalProvider";
import { NotificationProvider } from "@/context/NotificationContext";
import { initI18n } from "@/i18n";
import { useFonts } from "expo-font";
import * as Notifications from "expo-notifications";
import { SplashScreen, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from 'react-native-toast-message';
import '../global.css';

//  Set up Notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true
  })
});

SplashScreen.preventAutoHideAsync();

const RootLayout = () => {
  const [fontsLoaded, error] = useFonts({
    "Poppins-Black": require("@/assets/fonts/Poppins-Black.ttf"),
    "Poppins-Bold": require("@/assets/fonts/Poppins-Bold.ttf"),
    "Poppins-ExtraBold": require("@/assets/fonts/Poppins-ExtraBold.ttf"),
    "Poppins-ExtraLight": require("@/assets/fonts/Poppins-ExtraLight.ttf"),
    "Poppins-Light": require("@/assets/fonts/Poppins-Light.ttf"),
    "Poppins-Medium": require("@/assets/fonts/Poppins-Medium.ttf"),
    "Poppins-Regular": require("@/assets/fonts/Poppins-Regular.ttf"),
    "Poppins-SemiBold": require("@/assets/fonts/Poppins-SemiBold.ttf"),
    "Poppins-Thin": require("@/assets/fonts/Poppins-Thin.ttf"),
    "SpaceMono-Regular": require("@/assets/fonts/SpaceMono-Regular.ttf")
  });

  useEffect(() => {
    if (error) throw error;

    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, error]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <NotificationProvider>
        <GlobalProvider>
          <CartProvider>
            <RootLayoutContent />
          </CartProvider>
        </GlobalProvider>
      </NotificationProvider>
    </SafeAreaProvider>
  );
};

export default RootLayout;

function RootLayoutContent() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const load = async () => {
      await initI18n();
      setReady(true);
    };
    load();
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }



  return (
    <>
      <Stack screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="pages/OnBoarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="pages/Language" />
        <Stack.Screen name="pages/Country" />
        <Stack.Screen name="(forgot-pin)" />
        <Stack.Screen name="pages/Upgrade" />
        <Stack.Screen name="pages/AppUnavailable" options={{ gestureEnabled: false }} />
        <Stack.Screen name="(loans)" />
        <Stack.Screen name="chat/[chatId]" />
        <Stack.Screen name="accounts/[accountId]" />
      </Stack>
      <Toast />
      {/* <StatusBar style="dark"/> */}
    </>
  );
}