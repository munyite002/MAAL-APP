/* eslint-disable import/no-named-as-default-member */

import i18n from "i18next";
import { I18nManager } from "react-native";
import { initReactI18next } from "react-i18next";
import * as Localization from "expo-localization";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Updates from "expo-updates";

import en from "./locales/en.json";
import so from "./locales/so.json";
import ar from "./locales/ar.json";

export type SupportedLocale = 'en' | 'so' | 'ar';

export type TranslationKeys = keyof typeof en; // All languages must match keys

export const resources = {
  en: { translation: en },
  so: { translation: so },
  ar: { translation: ar },
} as const;

const LANGUAGE_KEY = "user-language";

export const initI18n = async () => {
  let savedLang = await AsyncStorage.getItem(LANGUAGE_KEY);

  let device = Localization.getLocales()[0]?.languageCode || "en";
  let defaultLang = ["en", "so", "ar"].includes(device) ? device : "en";

  let initialLang = savedLang || defaultLang;

  // Handle RTL for Arabic
  I18nManager.allowRTL(initialLang === "ar");
  I18nManager.forceRTL(initialLang === "ar");

    await  i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLang,
    fallbackLng: "en",
    
    interpolation: {
      escapeValue: false,
    },
  });

  return initialLang;
};

export const changeLanguage = async (lang: "en" | "so" | "ar") => {

  const shouldBeRTL = lang === "ar";

  if (I18nManager.isRTL !== shouldBeRTL) {
    I18nManager.allowRTL(shouldBeRTL);
    I18nManager.forceRTL(shouldBeRTL);
    
    await AsyncStorage.setItem("lang", lang);
    await i18n.changeLanguage(lang);
  
    await Updates.reloadAsync();
  } else {
    // language change only, no direction change
    await AsyncStorage.setItem("lang", lang);
    await i18n.changeLanguage(lang);
  }

};

export default i18n;