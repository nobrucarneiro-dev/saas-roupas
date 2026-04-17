import apiClient from '@/services/apiClient';
import type {
  ApiResponse,
  User,
  LoginForm,
  CadastroForm,
  EsqueciSenhaForm,
  ResetarSenhaForm,
  TrocarSenhaForm,
  AceitarConviteForm,
} from '@/types';

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export type { LoginForm, CadastroForm, EsqueciSenhaForm, ResetarSenhaForm, TrocarSenhaForm, AceitarConviteForm };

// ─── Helpers ──────────────────────────────────────────────────────────────────

type AuthPayload = {
  user: User;
  role?: User['role'];
  tenant?: User['tenant'];
};

function extractAuthUser(payload: unknown): User {
  if (payload && typeof payload === 'object') {
    // Formato padronizado: { data: user, ... }
    if ('data' in payload) {
      const data = (payload as { data?: unknown }).data;
      if (data && typeof data === 'object' && 'id' in data) {
        return data as User;
      }
    }

    // Formato atual do backend de auth: { user, role, tenant }
    if ('user' in payload) {
      const p = payload as AuthPayload;
      if (p.user) {
        return {
          ...p.user,
          role:   p.role   ?? p.user.role,
          tenant: p.tenant ?? p.user.tenant,
        };
      }
    }
  }

  throw new Error('Formato de resposta de autenticação inválido.');
}

// ─── Service ──────────────────────────────────────────────────────────────────

export async function login(data: LoginForm): Promise<User> {
  const response = await apiClient.post<ApiResponse<User> | AuthPayload>('/api/auth/login', data);
  return extractAuthUser(response.data);
}

export async function getMe(): Promise<User> {
  const response = await apiClient.get<ApiResponse<User> | AuthPayload>('/api/auth/me');
  return extractAuthUser(response.data);
}

export async function logout(): Promise<void> {
  await apiClient.post('/api/auth/logout');
}

export async function esqueciSenha(data: EsqueciSenhaForm): Promise<string> {
  const response = await apiClient.post<ApiResponse<null>>('/api/auth/esqueci-senha', data);
  return response.data.message;
}

export async function resetarSenha(data: ResetarSenhaForm): Promise<string> {
  const response = await apiClient.post<ApiResponse<null>>('/api/auth/resetar-senha', data);
  return response.data.message;
}

export async function trocarSenha(dados: TrocarSenhaForm): Promise<void> {
  await apiClient.post('/api/auth/trocar-senha', dados);
}

export async function aceitarConvite(data: AceitarConviteForm): Promise<User> {
  const response = await apiClient.post<ApiResponse<User> | AuthPayload>('/api/auth/aceitar-convite', data);
  return extractAuthUser(response.data);
}

export async function cadastro(data: CadastroForm): Promise<User> {
  const response = await apiClient.post<ApiResponse<User> | AuthPayload>('/api/auth/cadastro', data);
  return extractAuthUser(response.data);
}
