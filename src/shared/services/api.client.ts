import axios from "axios";
import { NativeModules, Platform } from "react-native";
import { getTokenManager } from "./token.service";
import { API_TIMEOUT } from "../../constants/index";
import { getCustomApiUrl, setCustomApiUrl, clearCustomApiUrl } from "./api-url.service";

const BACKEND_PORT = "8000";
const AUTH_ENDPOINTS_WITHOUT_REFRESH = new Set([
  "/api/iam/login/",
  "/api/iam/refresh/",
]);

function getDevServerUrl(): string | undefined {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return window.location.origin;
  }

  const sourceCode = NativeModules.SourceCode as
    | { scriptURL?: string }
    | undefined;

  return sourceCode?.scriptURL;
}

function resolveDefaultBaseUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
  if (configuredUrl) return configuredUrl;

  const devServerUrl = getDevServerUrl();
  if (devServerUrl) {
    try {
      const url = new URL(devServerUrl);
      url.port = BACKEND_PORT;
      url.pathname = "";
      url.search = "";
      url.hash = "";
      return url.toString().replace(/\/$/, "");
    } catch {
      // Keep the static fallback below.
    }
  }

  return "http://localhost:8000";
}

export const DEFAULT_BASE_URL =
  resolveDefaultBaseUrl();

const apiClient = axios.create({
  baseURL: DEFAULT_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function initializeApiClient(): Promise<void> {
  try {
    const customUrl = await getCustomApiUrl();
    if (customUrl) {
      apiClient.defaults.baseURL = customUrl;
    }
  } catch {
    // Silently ignore — we keep the default URL
  }
}

export async function updateApiBaseUrl(url: string): Promise<void> {
  apiClient.defaults.baseURL = url;
  await setCustomApiUrl(url);
}

export async function resetApiBaseUrlToDefault(): Promise<void> {
  apiClient.defaults.baseURL = DEFAULT_BASE_URL;
  await clearCustomApiUrl();
}

apiClient.interceptors.request.use(
  async (config) => {
    const token = await getTokenManager().getAccessTokenAsync();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else if (token) {
      prom.resolve(token);
    }
  });
  failedQueue = [];
}

function shouldSkipTokenRefresh(url?: string): boolean {
  if (!url) return false;
  return Array.from(AUTH_ENDPOINTS_WITHOUT_REFRESH).some((endpoint) =>
    url.endsWith(endpoint),
  );
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { msg?: string; detail?: string; data?: { detail?: string } }
      | undefined;

    return (
      data?.msg ??
      data?.detail ??
      data?.data?.detail ??
      error.message
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Ocurrio un error inesperado";
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!error.response) {
      const msg = `No se puede conectar con el servidor (${apiClient.defaults.baseURL}). Verifica que el backend esté corriendo y que la IP en .env sea correcta.`;
      return Promise.reject(new Error(msg));
    }
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !shouldSkipTokenRefresh(originalRequest.url)
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({
            resolve: (token: string) => {
              originalRequest.headers.Authorization = `Bearer ${token}`;
              resolve(apiClient(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await getTokenManager().getRefreshToken();
        if (!refreshToken) {
          throw new Error("No refresh token available");
        }

        const response = await axios.post(
          `${apiClient.defaults.baseURL}/api/iam/refresh/`,
          { refresh: refreshToken },
        );

        const { access } = response.data.data;
        await getTokenManager().setAccessToken(access);
        processQueue(null, access);

        originalRequest.headers.Authorization = `Bearer ${access}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        try {
          await getTokenManager().clearTokens();
        } catch {
          // limpieza de tokens no debe enmascarar el error original
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;
