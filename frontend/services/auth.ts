import api from './api';
import type { ApiResponse, LoginForm, User, EsqueciSenhaForm, ResetarSenhaForm, TrocarSenhaForm, AceitarConviteForm, CadastroForm } from '@/types';

export async function login(data: LoginForm): Promise<User> {
  const response = await api.post<ApiResponse<User>>('/api/auth/login', data);
  return response.data.data;
}

export async function getMe(): Promise<User> {
  const response = await api.get<ApiResponse<User>>('/api/auth/me');
  return response.data.data;
}

export async function logout(): Promise<void> {
  await api.post('/api/auth/logout');
}

export async function esqueciSenha(data: EsqueciSenhaForm): Promise<string> {
  const response = await api.post<ApiResponse<null>>('/api/auth/esqueci-senha', data);
  return response.data.message;
}

export async function resetarSenha(data: ResetarSenhaForm): Promise<string> {
  const response = await api.post<ApiResponse<null>>('/api/auth/resetar-senha', data);
  return response.data.message;
}

export async function trocarSenha(dados: TrocarSenhaForm): Promise<void> {
  await api.post('/api/auth/trocar-senha', dados);
}

export async function aceitarConvite(data: AceitarConviteForm): Promise<User> {
  const response = await api.post<ApiResponse<User>>('/api/auth/aceitar-convite', data);
  return response.data.data;
}

export async function cadastro(data: CadastroForm): Promise<User> {
  const response = await api.post<ApiResponse<User>>('/api/auth/cadastro', data);
  return response.data.data;
}
