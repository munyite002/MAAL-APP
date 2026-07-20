
/* eslint-disable import/no-named-as-default-member */

import { checkAppIntegrity, IntegrityStatus } from "@/app/api/integrity";
import AppUnavailableScreen from "@/app/pages/AppUnavailable";
import { getUserImage } from "@/app/api/profile";
import { icons } from "@/constants";
import { useNotification } from "@/context/NotificationContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import * as Device from 'expo-device';
import * as Localization from 'expo-localization';
import * as Location from "expo-location";
import * as NavigationBar from "expo-navigation-bar";
import { router } from "expo-router";
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from "expo-status-bar";
import { createContext, Dispatch, ReactNode, SetStateAction, useContext, useEffect, useState } from "react";
import {
    ActivityIndicator,
    I18nManager,
    Image,
    Platform,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import i18n, { SupportedLocale, TranslationKeys, } from "../i18n";

interface User {
    firstName: string;
    lastName: string;
    userId: string;
    customerId: number;
    phoneNumber?: string;
    country?: string;
    language?: string;
    name?: string;
    email?: string;
    gender?: string;
    createdAt: string;
    avatarUrl?: string;
}

export interface SavedCountry {
    cca2: string;
    callingCode: string;
    name: string;
}

interface GlobalContextType {
    isLogged: boolean;
    setIsLogged: Dispatch<SetStateAction<boolean>>;
    user: User | null;
    setUser: Dispatch<SetStateAction<User | null>>;
    deviceId: string | null;
    clientId: string;
    location: { latitude: string, longitude: string };
    loading: boolean;
    isConnected: boolean;
    userOnBoarded: boolean | null;
    setUserOnBoarded: Dispatch<SetStateAction<boolean | null>>;
    locale: SupportedLocale;
    changeLanguage: (locale: SupportedLocale) => void;
    hasChosenLanguage: boolean,
    t: (key: TranslationKeys, options?: Record<string, unknown>) => string;
    isRTL: boolean;
    storeSecureData: (key: string, value: unknown) => Promise<void>;
    getSecureData: <T>(key: string) => Promise<T | null>;
    logoutUser: () => Promise<void>;
    savedCountry: SavedCountry;
    saveCountry: (country: SavedCountry) => Promise<void>;
    hasChosenCountry: boolean;
    setHasChosenCountry: Dispatch<SetStateAction<boolean>>;
    // setCountry: (country: string) => void;
    expoPushToken: string | null;
    /** device initializer (OTP request) */
    createDeviceId: () => Promise<string>;
    avatarUrl?: string;
    setAvatarUrl: Dispatch<SetStateAction<string | undefined>>;
    refreshAvatar: () => Promise<void>;
    /** Current application integrity status */
    appStatus: IntegrityStatus | 'checking';
    /** Re-run the integrity check (exposed for the AppUnavailableScreen retry button) */
    retryIntegrityCheck: () => Promise<void>;
}

interface GlobalProviderProps {
    children: ReactNode;
}

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

export const useGlobalContext = () => {
    const ctx = useContext(GlobalContext);
    if (!ctx) throw new Error("useGlobalContext must be used inside provider");
    return ctx;
};

const DEFAULT_COUNTRY: SavedCountry = {
    cca2: 'SO',
    callingCode: '252',
    name: 'Somalia',
};

const GlobalProvider = ({ children }: GlobalProviderProps) => {
    const [location, setLocation] = useState({ latitude: '', longitude: '' });
    const [isLogged, setIsLogged] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
    const [isConnected, setIsConnected] = useState(true);
    const [userOnBoarded, setUserOnBoarded] = useState<boolean | null>(null);
    const [locale, setLocale] = useState<SupportedLocale>("en");
    const [hasChosenLanguage, setHasChosenLanguage] = useState(false);
    const [savedCountry, setSavedCountry] = useState<SavedCountry>(DEFAULT_COUNTRY);
    const [hasChosenCountry, setHasChosenCountry] = useState(false);
    const [deviceId, setDeviceId] = useState<string | null>(null);
    const [clientId, setClientId] = useState<string>("");

    // ─── Application Integrity Check ──────────────────────────────────────────
    // Result is cached in-memory only (session-scoped). Never persisted to
    // AsyncStorage or SecureStore — this prevents an attacker from replaying
    // a stale 'ok' result across app launches.
    const [appStatus, setAppStatus] = useState<IntegrityStatus | 'checking'>('checking');
    // Tracks whether the app was ever blocked so we can navigate properly on recovery
    const [wasBlocked, setWasBlocked] = useState(false);

    const runIntegrityCheck = async () => {
        setAppStatus('checking');
        try {
            const status = await checkAppIntegrity();
            setAppStatus(status);
        } catch {
            // checkAppIntegrity is designed to never throw; be defensive anyway
            setAppStatus('error');
        }
    };

    // Runs once on provider mount — before any child route can render
    useEffect(() => {
        runIntegrityCheck();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Track when the app enters a blocked state
    useEffect(() => {
        if (appStatus === 'unavailable' || appStatus === 'error') {
            setWasBlocked(true);
        }
    }, [appStatus]);

    // When recovering from a blocked state, navigate to root so Expo Router
    // doesn't fall back to its sitemap screen (which exposes all routes).
    useEffect(() => {
        if (wasBlocked && appStatus === 'ok') {
            setWasBlocked(false);
            // Give the Stack navigator time to mount before navigating
            const timer = setTimeout(() => {
                router.replace('/');
            }, 150);
            return () => clearTimeout(timer);
        }
    }, [wasBlocked, appStatus]);

    /** Exposed in context so AppUnavailableScreen can trigger a retry */
    const retryIntegrityCheck = async () => {
        await runIntegrityCheck();
    };
    // ──────────────────────────────────────────────────────────────────────────

    const isRTL = I18nManager.isRTL;


    // Get notification data using the hook
    const { expoPushToken } = useNotification();

    // Monitor network connectivity
    useEffect(() => {
        const unsubscribe = NetInfo.addEventListener((state) => {
            setIsConnected(Boolean(state.isConnected));
        });

        return () => {
            unsubscribe();
        };
    }, []);

    // Initialize theme
    useEffect(() => {
        const initializeTheme = async () => {
            NavigationBar.setBackgroundColorAsync("#FFFFFF");
        };

        //  Set Navigation Bar Color
        NavigationBar.setBackgroundColorAsync("#FFFFFF");
        NavigationBar.setButtonStyleAsync("dark");

        initializeTheme();
    }, []);

    // language
    useEffect(() => {
        // Load saved language preference on startup
        const loadLanguagePreference = async () => {
            try {
                const savedLanguage = await AsyncStorage.getItem('user-language');
                if (savedLanguage === "en" || savedLanguage === "so" || savedLanguage === "ar") {
                    await i18n.changeLanguage(savedLanguage);
                    setLocale(savedLanguage);
                    setHasChosenLanguage(true);

                } else {
                    // Use device locale if no saved preference
                    const deviceLocale = Localization.getLocales()[0]?.languageCode ?? 'en';
                    const auto = deviceLocale === "ar" ? "ar" : deviceLocale === "so" ? "so" : "en";

                    i18n.changeLanguage(auto);
                    setLocale(auto);

                }
            } catch (error) {
                console.error('Error loading language preference', error);
            }
        };

        const loadCountry = async () => {
            try {
                const raw = await AsyncStorage.getItem('user-country');
                if (raw) {
                    const parsed: SavedCountry = JSON.parse(raw);
                    setSavedCountry(parsed);
                    setHasChosenCountry(true);
                }
                setHasChosenCountry(true);
            } catch (error) {
                console.error('Error loading country:', error);
            } finally {
                setLoading(false);
            }
        };

        loadLanguagePreference();
        loadCountry();
    }, []);

    // Initialize authentication
    useEffect(() => {
        const initializeAuth = async () => {
            try {
                // 1. Client ID
                const cid = await generateClientId();
                setClientId(cid);

                // 2. Device ID
                const did = await createDeviceId();
                setDeviceId(did);

                // 3. Auth data
                const token = await getSecureData<string>('auth_token');
                const userData = await getSecureData<User>('userData');


                if (token && token.length > 50 && userData) {
                    setIsLogged(true);
                    setUser(userData);
                } else {
                    setIsLogged(false);
                    setUser(null);
                }
                // 4. Onboarding (STRING → BOOLEAN)
                const onboarded = await AsyncStorage.getItem('onBoarded');
                setUserOnBoarded(onboarded === 'true');

            } catch (error) {
                console.error('Error initializing auth:', error);
                setUserOnBoarded(false);
            } finally {
                setLoading(false);
            }
        };

        initializeAuth();
    }, []);

    const generateClientId = async (): Promise<string> => {
        let id = await SecureStore.getItemAsync('client_id');
        if (!id) {
            const timestamp = Date.now();
            const random = Math.random().toString(36).slice(2, 12).toUpperCase();
            id = `CLIENT_${timestamp}_${random}`;
            await SecureStore.setItemAsync('client_id', id);
        }
        return id;
    };

    // location
    useEffect(() => {

        const getLocation = async () => {
            try {
                const { status } = await Location.requestForegroundPermissionsAsync();
                if (status !== 'granted') {
                    setLocation({ latitude: '-1.2921', longitude: '36.8219' });
                    return;
                }

                const loc = await Location.getCurrentPositionAsync({});
                setLocation({
                    latitude: loc.coords.latitude.toString(),
                    longitude: loc.coords.longitude.toString(),
                });
            } catch (error) {
                setLocation({ latitude: '-1.2921', longitude: '36.8219' });
                console.log("❌ Error getting location:", error);
            }
        };

        getLocation();
    }, []);

    useEffect(() => {
        if (!user?.phoneNumber) {
            setAvatarUrl(undefined);
            return;
        }

        refreshAvatar();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.phoneNumber]);


    // check if device id exists
    const createDeviceId = async () => {
        let deviceId = await SecureStore.getItemAsync('device_id');

        if (!deviceId) {
            deviceId = `DEVICE_${Platform.OS}_${Device.modelName}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
            await SecureStore.setItemAsync('device_id', deviceId);
        }

        setDeviceId(deviceId);
        return deviceId;
    };


    const changeLanguage = async (languageCode: SupportedLocale) => {
        i18n.changeLanguage(languageCode);
        setLocale(languageCode);
        setHasChosenLanguage(true);
        try {
            await AsyncStorage.setItem('user-language', languageCode);
        } catch (error) {
            console.error('Error saving language preference', error);
        }
    };

    const t = (key: TranslationKeys, options?: Record<string, unknown>) => {
        return i18n.t(key, options);
    };

    // Save country selection
    const saveCountry = async (country: SavedCountry) => {
        try {
            await AsyncStorage.setItem('user-country', JSON.stringify(country));
            setSavedCountry(country);
        } catch (error) {
            console.error('Error saving country:', error);
        }
    };

    // Save securely
    const storeSecureData = async (key: string, value: unknown) => {
        try {
            await SecureStore.setItemAsync(key, JSON.stringify(value));
        } catch (e) {
            console.error("Error saving secure data", e);
        }
    };

    // Retrieve securely
    const getSecureData = async <T,>(key: string): Promise<T | null> => {
        try {
            const value = await SecureStore.getItemAsync(key);
            return value ? (JSON.parse(value) as T) : null;
        } catch (e) {
            console.error("Error retrieving secure data", e);
            return null;
        }
    };

    const refreshAvatar = async () => {
        if (!user?.phoneNumber) return;
        try {
            const imageBase64 = await getUserImage(user.phoneNumber);
            setAvatarUrl(imageBase64);
        } catch (err) {
            console.log("Failed to fetch avatar:", err);
            setAvatarUrl(undefined);
        }
    };

    const logoutUser = async () => {
        await SecureStore.deleteItemAsync('auth_token');
        await SecureStore.deleteItemAsync('userData');
        await SecureStore.deleteItemAsync('user_cif');
        await AsyncStorage.removeItem("appMode");
        setIsLogged(false);
        setUser(null);
        setAvatarUrl(undefined);
        router.push("/(auth)/signin");
    };

    return (
        <GlobalContext.Provider
            value={{
                isLogged,
                isConnected,
                setIsLogged,
                deviceId,
                clientId,
                location,
                createDeviceId,
                user,
                setUser,
                loading,
                userOnBoarded,
                setUserOnBoarded,
                expoPushToken,
                storeSecureData,
                getSecureData,
                logoutUser,
                locale,
                changeLanguage,
                hasChosenLanguage,
                t,
                isRTL,
                savedCountry,
                hasChosenCountry,
                setHasChosenCountry,
                saveCountry,
                avatarUrl,
                setAvatarUrl,
                refreshAvatar,
                appStatus,
                retryIntegrityCheck,
            }}
        >
            {/* ── Integrity gate — renders before ANY route content ────────────
                Priority order:
                  1. No internet             → NoInternetScreen
                  2. Integrity 'checking'    → IntegrityLoadingScreen (spinner)
                  3. Integrity 'ok'          → render children normally
                  4. Integrity 'unavailable'
                     or 'error'              → AppUnavailableScreen (full block)

                Because this gate lives in GlobalProvider — the topmost React
                context wrapping ALL routes — it is physically impossible for
                any screen to render before the check resolves. Deep-link
                navigation cannot bypass it.
            ─────────────────────────────────────────────────────────────────── */}
            {!isConnected ? (
                <NoInternetScreen />
            ) : appStatus === 'checking' ? (
                <IntegrityLoadingScreen />
            ) : appStatus === 'ok' ? (
                children
            ) : (
                <AppUnavailableScreen
                    isNetworkError={appStatus === 'error'}
                    onRetrySuccess={() => setAppStatus('ok')}
                />
            )}
        </GlobalContext.Provider>
    );
};

// ─── Integrity Loading Screen ─────────────────────────────────────────────────
// Brief spinner shown while the status check is in-flight. Prevents any route
// from flashing on screen before the result is known.
const IntegrityLoadingScreen = () => (
    <View style={styles.integrityLoading}>
        <StatusBar style="dark" backgroundColor="#FFFFFF" />
        <ActivityIndicator size="large" color="#1E7B5B" />
        <Text style={styles.integrityLoadingText}>Verifying application…</Text>
    </View>
);

// ─── No Internet Connection Screen ───────────────────────────────────────────
const NoInternetScreen = () => {
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = async () => {
        setRefreshing(true);
        const state = await NetInfo.fetch();
        if (state.isConnected) {
            // Connection restored; no need to display this screen
            setRefreshing(false);
            return;
        }
        // Still offline
        setRefreshing(false);
    };

    return (
        <ScrollView
            contentContainerStyle={[
                styles.noConnection,
                { backgroundColor: "#FFFFFF" }
            ]}
            refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
        >
            {/* Dynamic StatusBar */}
            <StatusBar
                style={"dark"}
                backgroundColor={"#FFFFFF"}
            />

            {/* No wifi image */}
            <Image
                source={icons.wifi}
                style={{
                    width: 200,
                    height: 200,
                    tintColor: "#CDCDCD"
                }}
            />
            <Text
                style={[
                    styles.noConnectionText,
                    { color: "#FF0000" }
                ]}
            >
                No Internet Connection
            </Text>
            <Text
                style={[
                    styles.subText,
                    { color: "#333333" }
                ]}
            >
                Pull down to Refresh.
            </Text>
        </ScrollView>
    );
};

const styles = StyleSheet.create({
    noConnection: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center"
    },
    noConnectionText: {
        fontSize: 20,
        fontWeight: "bold",
        marginBottom: 10
    },
    subText: {
        fontSize: 16
    },
    integrityLoading: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
        gap: 16,
    },
    integrityLoadingText: {
        fontSize: 14,
        color: "#888888",
        fontFamily: "Poppins-Regular",
    },
});

export default GlobalProvider;
