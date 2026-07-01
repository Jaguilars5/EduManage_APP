import apiClient from "../../../shared/services/api.client";
import { getTokenManager } from "../../../shared/services/token.service";
import {
  LoginPayload,
  LoginResponse,
  ResponseApi,
  UserT,
} from "../../../shared/types/api.types";

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const response = await apiClient.post<
      ResponseApi<{ access: string; refresh: string; user: UserT }>
    >("/api/iam/login/", payload);

    const { access, refresh, user } = response.data.data;
    await getTokenManager().setTokens(access, refresh);
    return { access, refresh, user };
  },

  async refreshSession(
    refreshToken: string,
  ): Promise<{ access: string; user: UserT }> {
    const response = await apiClient.post<
      ResponseApi<{ access: string; refresh: string; user: UserT }>
    >("/api/iam/refresh/", { refresh: refreshToken });

    const { access, refresh, user } = response.data.data;
    await getTokenManager().setTokens(access, refresh);
    return { access, user };
  },
};
