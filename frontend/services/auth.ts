import api from './api';
import type { ApiResponse, LoginForm, User, EsqueciSenhaForm, ResetarSenhaForm, TrocarSenhaForm, AceitarConviteForm, CadastroForm } from '@/types';

type AuthResponse = {
  user: User;
  role?: User['role'];
  tenant?: User['tenant'];
};

function extractAuthUser(payload: unknown): User {
  if (payload && typeof payload === 'object') {
    // Compatibilidade com formato padronizado: { data: user, ... }
    if ('data' in payload) {
      const data = (payload as { data?: unknown }).data;
      if (data && typeof data === 'object' && 'id' in data) {
        return data as User;
      }
    }

    // Formato atual do backend de auth: { user, role, tenant }
    if ('user' in payload) {
      const authPayload = payload as AuthResponse;
      if (authPayload.user) {
        return {
          ...authPayload.user,
          role: authPayload.role ?? authPayload.user.role,
          tenant: authPayload.tenant ?? authPayload.user.tenant,
        };
      }
    }
  }

  throw new Error('Formato de resposta de autenticação inválido.');
}

export async function login(data: LoginForm): Promise<User> {
  const response = await api.post<ApiResponse<User> | AuthResponse>('/api/auth/login', data);
  return extractAuthUser(response.data);
}

export async function getMe(): Promise<User> {
  const response = await api.get<ApiResponse<User> | AuthResponse>('/api/auth/me');
  return extractAuthUser(response.data);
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
  const response = await api.post<ApiResponse<User> | AuthResponse>('/api/auth/aceitar-convite', data);
  return extractAuthUser(response.data);
}

export async function cadastro(data: CadastroForm): Promise<User> {
  const response = await api.post<ApiResponse<User> | AuthResponse>('/api/auth/cadastro', data);
  return extractAuthUser(response.data);
}
