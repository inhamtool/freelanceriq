import { authClient } from './authClient';
import type { User, SignupRequest, LoginRequest } from './types';


export const signupApi = async (data: SignupRequest): Promise<User> => {
  const res = await authClient.post<User>('/api/v1/auth/signup', data);
  return res.data;
};

export const loginApi = async (data: LoginRequest): Promise<User> => {
  const res = await authClient.post<User>('/api/v1/auth/login', data);
  return res.data;
};

export const logoutApi = async (): Promise<{ success: boolean }> => {
  const res = await authClient.post<{ success: boolean }>('/api/v1/auth/logout');
  return res.data;
};

export const getMeApi = async (): Promise<User> => {
  const res = await authClient.get<User>('/api/v1/auth/me');
  return res.data;
};
