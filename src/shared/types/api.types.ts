export interface ResponseApi<T> {
  ok: boolean;
  msg: string;
  data: T;
}

export interface PaginatedData<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface LoginPayload {
  username: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: UserT;
}

export interface UserT {
  id: number;
  username: string;
  person: {
    id: number;
    names: string;
    last_names: string;
    email: string;
    phone: string;
  };
  is_active: boolean;
  must_change_password: boolean;
  user_category: string;
  roles: { id: number; code: string; name: string }[];
}
