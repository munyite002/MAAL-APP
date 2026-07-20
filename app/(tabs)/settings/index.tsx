import BgPrimaryScreen from '@/components/BgPrimaryScreen';
import { useGlobalContext } from '@/context/GlobalProvider';
import { Href, router } from 'expo-router';
import { Activity, ChevronRight, Globe, HelpCircle, Info, Lock, LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, Switch, Text, TouchableOpacity, View, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { updateUserImage } from '@/app/api/profile';


// type SettingItem = {
//     title: string;
//     route: Href;
//     icon: React.ReactNode;
//     category: 'security' | 'preferences' | 'support' | 'account';
//     hasToggle?: boolean;
//     toggleState?: boolean;
//     isDestructive?: boolean;
// };

const SettingsScreen = () => {
    const { t } = useTranslation();
    const { user, avatarUrl, setAvatarUrl, refreshAvatar, logoutUser } = useGlobalContext();
    const fullName = user?.firstName + " " + user?.lastName;

    // State for toggles
    const [biometricsEnabled, setBiometricsEnabled] = useState(true);
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);

    // Categorized settings
    const settingsGroups = {
        // account: [
        //     {
        //         title: "settings.settings_routes.profile",
        //         route: "/settings/profile",
        //         icon: <User size={22} color="#4F46E5" />,
        //         category: 'account'
        //     },
        // ],
        security: [
            {
                title: "settings.settings_routes.pin",
                route: "/(forgot-pin)/requestOTP",
                icon: <Lock size={22} color="#10B981" />,
                category: 'security'
            },
        ],
        preferences: [
            {
                title: "settings.settings_routes.language",
                route: "/settings/SettingsLanguage",
                icon: <Globe size={22} color="#3B82F6" />,
                category: 'preferences'
            },
            // {
            //     title: "settings.settings_routes.notifications",
            //     route: "/settings/notifications",
            //     icon: <Bell size={22} color="#8B5CF6" />,
            //     category: 'preferences',
            //     hasToggle: true,
            //     toggleState: notificationsEnabled
            // },
        ],
        developer: [
            {
                title: "Payment Webhooks",
                route: "/pages/WebhookSimulation",
                icon: <Activity size={22} color="#F59E0B" />,
                category: 'support'
            },
        ],
        support: [
            {
                title: "settings.settings_routes.app_info",
                route: "/settings/appInfo",
                icon: <Info size={22} color="#6B7280" />,
                category: 'support'
            },
            {
                title: "settings.settings_routes.customer_support",
                route: "/settings/support",
                icon: <HelpCircle size={22} color="#6B7280" />,
                category: 'support'
            },
        ],
        actions: [
            {
                title: "settings.settings_routes.logout",
                route: "/(auth)/signin",
                icon: <LogOut size={22} color="#EF4444" />,
                category: 'account',
                isDestructive: true
            },
        ]
    };

    const onChangeAvatar = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });

        if (result.canceled) return;

        const asset = result.assets[0];

        await uploadAvatar(asset);
    };

    const uploadAvatar = async (image: ImagePicker.ImagePickerAsset) => {
        const formData = new FormData();

        if (!user?.phoneNumber) {
            console.warn('No user or phone number, abort upload');
            return;
        }

        formData.append('phoneNumber', user.phoneNumber);

        formData.append('file', {
            uri: image.uri,
            name: image.fileName ?? `avatar_${Date.now()}.jpg`,
            type: image.mimeType ?? 'image/jpeg',
        } as any);

        console.log("✅ Updating User Image:", formData);
        await updateUserImage(formData);
        await refreshAvatar();

        // update
        setAvatarUrl(image.uri);
    };

    const SettingGroup = ({ title, items }: any) => (
        <View className="mb-8">
            {title && (
                <Text className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-4">
                    {t(title)}
                </Text>
            )}
            <View className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {items.map((item: any, index: any) => (
                    <SettingItem key={index} item={item} isLast={index === items.length - 1} />
                ))}
            </View>
        </View>
    );

    const SettingItem = ({ item, isLast }: any) => {
        const [isPressed, setIsPressed] = useState(false);

        const handlePress = () => {
            if (item.hasToggle) return;
            if (item.isDestructive) {
                // Confirm before logout
                Alert.alert(
                    'Logout',
                    'Are you sure you want to logout?',
                    [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Logout', style: 'destructive', onPress: logoutUser }
                    ]
                );
                return;
            }
            router.push(item.route);
        };

        return (
            <TouchableOpacity
                onPressIn={() => setIsPressed(true)}
                onPressOut={() => setIsPressed(false)}
                onPress={handlePress}
                activeOpacity={0.7}
                className={`
          flex-row items-center justify-between px-4 py-4
          ${!isLast ? 'border-b border-gray-100' : ''}
          ${isPressed ? 'bg-gray-50' : 'bg-white'}
          ${item.isDestructive ? 'mt-6' : ''}
        `}
                accessibilityLabel={t(item.title)}
                accessibilityRole="button"
            >
                <View className="flex-row items-center flex-1">
                    <View className="w-10 h-10 rounded-xl bg-gray-50 items-center justify-center mr-3">
                        {item.icon}
                    </View>
                    <Text className={`text-base font-medium ${item.isDestructive ? 'text-red-600' : 'text-gray-900'}`}>
                        {t(item.title)}
                    </Text>
                </View>

                {item.hasToggle ? (
                    <Switch
                        value={item.toggleState}
                        onValueChange={(value) => {
                            if (item.title.includes('touch_id')) setBiometricsEnabled(value);
                            if (item.title.includes('notifications')) setNotificationsEnabled(value);
                        }}
                        trackColor={{ false: '#E5E7EB', true: '#4F46E5' }}
                        thumbColor="#FFFFFF"
                    />
                ) : (
                    <ChevronRight size={20} color={item.isDestructive ? '#EF4444' : '#9CA3AF'} />
                )}
            </TouchableOpacity>
        );
    };

    return (
        <BgPrimaryScreen
            onPress={() => router.push("/(tabs)")}
            screenTitle={t("settings.title")}
            color="white"
            userName={fullName}
            showUserName={false}
            avatarUrl={avatarUrl}
            onEditAvatar={onChangeAvatar}
        >
            <ScrollView
                className="flex-1"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 32 }}
            >
                {/* User Profile Card */}
                <View className="mx-4 mb-8 mt-6">
                    <View className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 shadow-lg">
                        <View className="flex-row items-center">
                            <View className="w-16 h-16 rounded-full bg-white/20 items-center justify-center mr-4 border-2 border-gray-500">
                                <Text className="text-2xl font-bold text-black">
                                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                                </Text>
                            </View>
                            <View className="flex-1">
                                <Text className="text-xl font-semibold text-black mb-1">
                                    {fullName}
                                </Text>
                                <Text className="text-sm text-black/80">
                                    {user?.email}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Settings Groups */}
                <View className="px-4">
                    {/* <SettingGroup title="settings.categories.account" items={settingsGroups.account} /> */}
                    <SettingGroup title="settings.categories.security" items={settingsGroups.security} />
                    <SettingGroup title="settings.categories.preferences" items={settingsGroups.preferences} />
                    {/* <SettingGroup title="Developer Tools" items={settingsGroups.developer} /> */}
                    <SettingGroup title="settings.categories.support" items={settingsGroups.support} />

                    {/* Destructive Actions */}
                    <View className="mt-8">
                        {settingsGroups.actions.map((item: any, index: any) => (
                            <SettingItem key={index} item={item} isLast={true} />
                        ))}
                    </View>
                </View>

                {/* App Version Footer */}
                <View className="mt-12 px-4">
                    <Text className="text-center text-sm text-gray-400">
                        v1.4.2 • Build 2024.01
                    </Text>
                </View>
            </ScrollView>
        </BgPrimaryScreen>
    );
};

export default SettingsScreen;