import api from './api';
import type { ApiResponse, Customer } from '@/types';

export interface CustomerLoginForm {
  email: string;
  password: string;
}

export interface CustomerRegistroForm {
  name: string;
  email: string;
  phone: string;
  password: string;
  password_confirmation: string;
}

export async function customerLogin(
  slug: string,
  dados: CustomerLoginForm,
): Promise<Customer> {
  const response = await api.post<ApiResponse<Customer>>(
    `/api/${slug}/auth/login`,
    dados,
  );
  return response.data.data;
}

export async function customerRegistro(
  slug: string,
  dados: CustomerRegistroForm,
): Promise<Customer> {
  const response = await api.post<ApiResponse<Customer>>(
    `/api/${slug}/auth/registro`,
    dados,
  );
  return response.data.data;
}

export async function customerLogout(slug: string): Promise<void> {
  await api.post(`/api/${slug}/auth/logout`);
}

export async function getCustomerMe(slug: string): Promise<Customer | null> {
  try {
    const response = await api.get<ApiResponse<Customer>>(`/api/${slug}/auth/me`);
    return response.data.data;
  } catch {
    return null;
  }
}

export async function customerForgotPassword(slug: string, email: string): Promise<void> {
  await api.post(`/api/${slug}/auth/esqueci-senha`, { email });
}

export async function customerResetPassword(
  slug: string,
  data: {
    token: string;
    email: string;
    password: string;
    password_confirmation: string;
  },
): Promise<void> {
  await api.post(`/api/${slug}/auth/resetar-senha`, data);
}
