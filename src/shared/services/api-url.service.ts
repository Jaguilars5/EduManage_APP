import { Platform } from "react-native";

const isNative = Platform.OS === "ios" || Platform.OS === "android";
const CUSTOM_API_URL_KEY = "custom_api_url";

const webStorage = {
  async getItem(key: string): Promise<string | null> {
    return localStorage.getItem(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    localStorage.setItem(key, value);
  },
  async removeItem(key: string): Promise<void> {
    localStorage.removeItem(key);
  },
};

const getSecureStorage = () => {
  if (isNative) {
    try {
      const SecureStore = require("expo-secure-store");
      return {
        getItem: (key: string): Promise<string | null> =>
          SecureStore.getItemAsync(key),
        setItem: (key: string, value: string): Promise<void> =>
          SecureStore.setItemAsync(key, value),
        removeItem: (key: string): Promise<void> =>
          SecureStore.deleteItemAsync(key),
      };
    } catch {
      return webStorage;
    }
  }
  return webStorage;
};

const storage = getSecureStorage();

export async function getCustomApiUrl(): Promise<string | null> {
  return storage.getItem(CUSTOM_API_URL_KEY);
}

export async function setCustomApiUrl(url: string): Promise<void> {
  await storage.setItem(CUSTOM_API_URL_KEY, url);
}

export async function clearCustomApiUrl(): Promise<void> {
  await storage.removeItem(CUSTOM_API_URL_KEY);
}
