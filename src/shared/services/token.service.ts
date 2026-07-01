import { Platform } from "react-native";

const isNative = Platform.OS === "ios" || Platform.OS === "android";
const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";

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

const createTokenManager = () => {
  const storage = getSecureStorage();

  let accessTokenPromise: Promise<string | null> =
    storage.getItem(ACCESS_TOKEN_KEY);

  return {
    getAccessToken: () => null,

    getAccessTokenAsync: async () => {
      return storage.getItem(ACCESS_TOKEN_KEY);
    },

    setTokens: async (access: string, refresh: string) => {
      await storage.setItem(ACCESS_TOKEN_KEY, access);
      await storage.setItem(REFRESH_TOKEN_KEY, refresh);
    },

    setAccessToken: async (access: string) => {
      await storage.setItem(ACCESS_TOKEN_KEY, access);
    },

    getRefreshToken: async () => {
      return storage.getItem(REFRESH_TOKEN_KEY);
    },

    clearTokens: async () => {
      await storage.removeItem(ACCESS_TOKEN_KEY);
      await storage.removeItem(REFRESH_TOKEN_KEY);
    },

    hasTokens: async () => {
      const access = await storage.getItem(ACCESS_TOKEN_KEY);
      return access !== null;
    },
  };
};

let tokenManager: ReturnType<typeof createTokenManager> | null = null;

export const getTokenManager = () => {
  if (!tokenManager) {
    tokenManager = createTokenManager();
  }
  return tokenManager;
};
