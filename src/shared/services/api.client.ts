import axios from "axios";
import { getTokenManager } from "./token.service";
import { API_TIMEOUT } from "../../constants/index";
import { getCustomApiUrl, setCustomApiUrl, clearCustomApiUrl } from "./api-url.service";

export const DEFAULT_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000";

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

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!error.response) {
      const msg = `No se puede conectar con el servidor (${apiClient.defaults.baseURL}). Verifica que el backend esté corriendo y que la IP en .env sea correcta.`;
      return Promise.reject(new Error(msg));
    }
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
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
        await getTokenManager().clearTokens();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

export default apiClient;
