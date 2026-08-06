import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { languages } from "./languages";

const LANGUAGE_KEY = "app_language";

const getLanguage = async () => {
  const lang = await AsyncStorage.getItem(LANGUAGE_KEY);
  return lang || "en";
};

const initI18n = async () => {
  const lng = await getLanguage();

  i18n
    .use(initReactI18next)
    .init({
      compatibilityJSON: "v3",
      lng,
      fallbackLng: "en",
      resources: {
        en: { translation: languages.en },
        ta: { translation: languages.ta },
        hi: { translation: languages.hi },
        kn: { translation: languages.kn },
        ml: { translation: languages.ml },
      },
      interpolation: {
        escapeValue: false,
      },
    });
};

export default initI18n;
export { LANGUAGE_KEY };