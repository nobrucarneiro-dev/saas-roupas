import api from './api';
import type { ApiResponse, Customer } from '@/types';

const CUSTOMER_TOKEN_KEY = 'customer_token';

export function getCustomerToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(CUSTOMER_TOKEN_KEY);
}

function setCustomerToken(token: string): void {
  localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
}

function clearCustomerToken(): void {
  localStorage.removeItem(CUSTOMER_TOKEN_KEY);
}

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
  const customer = response.data.data;
  if (customer.token) {
    setCustomerToken(customer.token);
  }
  return customer;
}

export async function customerRegistro(
  slug: string,
  dados: CustomerRegistroForm,
): Promise<Customer> {
  const response = await api.post<ApiResponse<Customer>>(
    `/api/${slug}/auth/registro`,
    dados,
  );
  const customer = response.data.data;
  if (customer.token) {
    setCustomerToken(customer.token);
  }
  return customer;
}

export async function customerLogout(slug: string): Promise<void> {
  await api.post(`/api/${slug}/auth/logout`);
  clearCustomerToken();
}

export async function getCustomerMe(slug: string): Promise<Customer | null> {
  try {
    const response = await api.get<ApiResponse<Customer>>(`/api/${slug}/auth/me`);
    return response.data.data;
  } catch {
    return null;
  }
}
