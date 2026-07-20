// //@ts-nocheck
// import { useGlobalContext } from "@/context/GlobalProvider";
// import { router } from "expo-router";
// import { StatusBar } from 'expo-status-bar';
// import { ArrowLeft } from "lucide-react-native";
// import React, { useState } from 'react';
// import { useTranslation } from "react-i18next";
// import {
//     StyleSheet,
//     Text,
//     TouchableOpacity,
//     View,
// } from 'react-native';
// import { SafeAreaView } from "react-native-safe-area-context";
// import CountrySelect from 'react-native-country-select';

// const CountrySelector = () => {
//     const { t } = useTranslation();
//     const { setUserCountry, setHasChosenCountry, setCountry } = useGlobalContext();
//     const [selectedCountry, setSelectedCountry] = useState(null);
//     const [showPicker, setShowPicker] = useState(false);

//     const handleContinue = () => {
//         if (selectedCountry) {
//             router.push('/(auth)/signin');
//         }
//     };

//     const handleBack = () => {
//         router.back();
//     };

//     const handleSelectCountry = (country) => {
//         setSelectedCountry(country);
//         const countryName = country.name?.common;
//         setUserCountry(countryName);
//         setHasChosenCountry(true);
//         setCountry(countryName);
//         setShowPicker(false);
//     }

//     return (
//         <SafeAreaView style={styles.container}>
//             <StatusBar style="light" className="bg-blue-700" />

//             {/* Header */}
//             <View style={styles.header}>
//                 <View className="flex-row items-center gap-4">
//                     <TouchableOpacity onPress={handleBack} className="">
//                         <ArrowLeft size={32} color="#000" />
//                     </TouchableOpacity>
//                     <View>
//                         <Text style={styles.title}>{t('country.title')}</Text>
//                     </View>
//                 </View>
//             </View>

//             {/* Country Options */}
//             <View style={styles.optionsContainer}>
//                 <TouchableOpacity
//                     style={[
//                         styles.optionCard,
//                         selectedCountry && styles.selectedCard,
//                     ]}
//                     onPress={() => setShowPicker(true)}
//                 >
//                     {selectedCountry ? (
//                         <>
//                             <Text style={styles.flag}>{selectedCountry.flag}</Text>
//                             <Text style={[
//                                 styles.countryName,
//                                 styles.selectedText,
//                             ]}>
//                                 {selectedCountry.name?.common}
//                             </Text>

//                             {/* Check mark */}
//                             <View style={styles.checkmark}>
//                                 <Text style={styles.checkmarkText}>✓</Text>
//                             </View>
//                         </>
//                     ) : (
//                         <Text style={styles.countryName}>
//                             Tap to select a country
//                         </Text>
//                     )}
//                 </TouchableOpacity>

//                 <CountrySelect
//                     visible={showPicker}
//                     onClose={() => setShowPicker(false)}
//                     onSelect={handleSelectCountry}
//                     theme="light"
//                     showAlphabetFilter
//                 />
//             </View>

//             {/* Continue Button */}
//             <View style={styles.footer}>
//                 <TouchableOpacity
//                     className="bg-primary py-4 rounded-xl items-center"
//                     onPress={handleContinue}
//                     disabled={!selectedCountry}
//                 >
//                     <Text style={[
//                         styles.continueText,
//                         !selectedCountry && styles.continueTextDisabled,
//                     ]}>
//                         {t('common_phrases.continue')}
//                     </Text>
//                 </TouchableOpacity>
//             </View>
//         </SafeAreaView>
//     );
// };

// const styles = StyleSheet.create({
//     container: {
//         flex: 1,
//         backgroundColor: '#fff',
//     },
//     header: {
//         paddingTop: 20,
//         paddingHorizontal: 10,
//         marginTop: 20,
//         marginBottom: 40,
//     },
//     title: {
//         fontSize: 32,
//         fontWeight: '800',
//         color: '#000',
//         marginBottom: 8,
//     },
//     optionsContainer: {
//         flex: 1,
//         paddingHorizontal: 20,
//         gap: 16,
//     },
//     optionCard: {
//         flexDirection: 'row',
//         alignItems: 'center',
//         padding: 10,
//         borderRadius: 16,
//         backgroundColor: '#f8f9fa',
//         borderWidth: 2,
//         borderColor: '#f8f9fa',
//     },
//     selectedCard: {
//         backgroundColor: '#e3f2fd',
//         borderColor: '#2196f3',
//     },
//     flag: {
//         fontSize: 40,
//         marginRight: 20,
//     },
//     countryName: {
//         fontSize: 22,
//         fontWeight: '600',
//         color: '#333',
//         flex: 1,
//     },
//     selectedText: {
//         color: '#2196f3',
//     },
//     checkmark: {
//         width: 28,
//         height: 28,
//         borderRadius: 14,
//         backgroundColor: '#2196f3',
//         justifyContent: 'center',
//         alignItems: 'center',
//     },
//     checkmarkText: {
//         color: '#fff',
//         fontSize: 16,
//         fontWeight: '700',
//     },
//     footer: {
//         paddingHorizontal: 30,
//         paddingBottom: 30,
//     },
//     continueText: {
//         color: '#fff',
//         fontSize: 18,
//         fontWeight: '700',
//     },
//     continueTextDisabled: {
//         color: '#999',
//     },
// });

// export default CountrySelector;