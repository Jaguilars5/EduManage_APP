import { useState } from "react";
import { useAuthStore } from "../store/auth.store";
import { authService } from "../services/auth.service";
import { getTokenManager } from "../../../shared/services/token.service";

export const useAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setUser, logout: storeLogout } = useAuthStore();

  async function login(username: string, password: string) {
    setIsLoading(true);
    setError(null);
    try {
      const { user } = await authService.login({
        username,
        password,
      });
      setUser(user);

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

  function logout() {
    getTokenManager().clearTokens();
    storeLogout();
  }

  return { login, logout, isLoading, error };
};
