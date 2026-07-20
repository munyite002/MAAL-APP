import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";

export const logoutUser = async () => {
  await AsyncStorage.multiRemove([
    "accessToken",
    "refreshToken",
    "user",
  ]);

  router.replace("/(auth)/signin");
};
