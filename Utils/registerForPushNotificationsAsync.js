import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export default async function registerForPushNotificationsAsync() {
    let token;
    let token2;
    if (Platform.OS === "android") {
        Notifications.setNotificationChannelAsync("default", {
            name: "default",
            importance: Notifications.AndroidImportance.MAX,
        });
    }
    const { status: existingStatus } =
        await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
    }
    if (finalStatus !== "granted") {
        alert("Failed to get push token for push notification!");
        return;
    }
    token = (await Notifications.getExpoPushTokenAsync()).data;
    token2 = (await Notifications.getDevicePushTokenAsync()).data;
    console.log(token);
    console.log(token2);
    return token2;
}