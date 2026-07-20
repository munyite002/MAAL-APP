import { images } from "@/constants";
import { useGlobalContext } from "@/context/GlobalProvider";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";
import { Image, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Index() {
  const {  hasChosenLanguage, loading, userOnBoarded, isLogged } = useGlobalContext();
  useEffect(() => {
    if (loading || userOnBoarded === null) return;

    if (!userOnBoarded) {
      router.replace('/pages/OnBoarding');
      return;
    }

    if (!hasChosenLanguage) {
      router.replace('/settings/Language');
      return;
    }

    // if (!hasChosenCountry) {
    //   router.replace('/pages/Country');
    //   return;
    // }

    if (isLogged && userOnBoarded) {
      router.replace('/(tabs)');
      return;
    }

    router.replace('/(auth)/signin');
  }, [userOnBoarded, hasChosenLanguage, loading, isLogged]);

  console.log("onboarding status on loading:", userOnBoarded)

  return (
    <>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.container}>
        <Image
          source={images.logo}
          style={styles.splashLogo}
          resizeMode="contain"
        />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  splashLogo: {
    width: 200,
    height: 200,
  },
});
