//@ts-nocheck
import * as LocalAuthentication from "expo-local-authentication";
import AsyncStorage from "@react-native-async-storage/async-storage";

export class BiometricService {
    /**
     * Check if the device supports biometric authentication
     */
    static async hasHardwareSupport(): Promise<{
        hasHardware: boolean;
        isEnrolled: boolean;
        supportedTypes: LocalAuthentication.AuthenticationType[];
    }> {
        try {
            const hasHardware = await LocalAuthentication.hasHardwareAsync();
            const isEnrolled = await LocalAuthentication.isEnrolledAsync();
            const supportedTypes =
                await LocalAuthentication.supportedAuthenticationTypesAsync();

            return {
                hasHardware,
                isEnrolled,
                supportedTypes
            };
        } catch (error) {
            console.error("Error checking biometrics hardware:", error);
            return {
                hasHardware: false,
                isEnrolled: false,
                supportedTypes: []
            };
        }
    }

    /**
     * Authenticate using biometrics
     */
    static async authenticate(
        promptMessage: string = "Authenticate to continue"
    ): Promise<{
        success: boolean;
        error?: string;
    }> {
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage,
                fallbackLabel: "Use passcode",
                disableDeviceFallback: false
            });

            return {
                success: result.success,
                error: result.error
            };
        } catch (error) {
            console.error("Biometric authentication error:", error);
            return {
                success: false,
                error: "Authentication failed"
            };
        }
    }

    /**
     * Get biometrics type as string
     */
    static async getBiometricsType(): Promise<string> {
        const { supportedTypes } = await this.hasHardwareSupport();

        if (
            supportedTypes.includes(
                LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
            )
        ) {
            return "Face ID";
        }
        if (
            supportedTypes.includes(
                LocalAuthentication.AuthenticationType.FINGERPRINT
            )
        ) {
            return "Fingerprint";
        }
        if (
            supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)
        ) {
            return "Iris Scan";
        }

        return "Biometrics";
    }

    /**
     * Save biometrics preference to SecureStore
     */
    static async saveBiometricsPreference(enabled: boolean): Promise<void> {
        try {
            // You can use AsyncStorage or SecureStore to save preference
            await AsyncStorage.setItem(
                "@biometrics_enabled",
                JSON.stringify(enabled)
            );
        } catch (error) {
            console.error("Error saving biometrics preference:", error);
        }
    }

    /**
     * Check if biometrics is enabled
     */
    static async isBiometricsEnabled(): Promise<boolean> {
        try {
            const enabled = await AsyncStorage.getItem("@biometrics_enabled");
            return enabled === "true";
        } catch (error) {
            console.error("Error reading biometrics preference:", error);
            return false;
        }
    }
}
