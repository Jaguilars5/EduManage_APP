import { useState } from "react";
import { useAuthStore } from "../store/auth.store";
import { authService } from "../services/auth.service";
import {
  authenticateWithBiometrics,
  isBiometricsAvailable,
  saveRefreshTokenWithBiometrics,
  getRefreshTokenWithBiometrics,
} from "../../../shared/services/biometric.service";
import { getTokenManager } from "../../../shared/services/token.service";

export const useAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setUser, logout: storeLogout } = useAuthStore();

  async function login(
    username: string,
    password: string,
    enableBiometrics = false,
  ) {
    setIsLoading(true);
    setError(null);
    try {
      const { user, refresh } = await authService.login({
        username,
        password,
      });
      setUser(user);

      if (enableBiometrics) {
        const available = await isBiometricsAvailable();
        if (available) {
          await saveRefreshTokenWithBiometrics(refresh);
        }
      }

      return user;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Error al iniciar sesión";
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }

  // async function tryBiometricLogin() {
  //   const available = await isBiometricsAvailable();
  //   if (!available) return false;

  //   const authenticated = await authenticateWithBiometrics();
  //   if (!authenticated) return false;

  //   const refreshToken = await getRefreshTokenWithBiometrics();
  //   if (!refreshToken) return false;

  //   setIsLoading(true);
  //   try {
  //     const { user } = await authService.refreshSession(refreshToken);
  //     if (user) {
  //       setUser(user);
  //       return true;
  //     }
  //     return false;
  //   } catch {
  //     return false;
  //   } finally {
  //     setIsLoading(false);
  //   }
  // }

  function logout() {
    getTokenManager().clearTokens();
    storeLogout();
  }

  return { login, logout, isLoading, error };
};
