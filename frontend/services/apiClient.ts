import axios, {
  type AxiosInstance,
  type InternalAxiosRequestConfig,
  type AxiosResponse,
  type AxiosError,
} from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost';

const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

const CSRF_METHODS = new Set(['post', 'put', 'patch', 'delete']);

async function ensureCsrfToken(): Promise<void> {
  await axios.get(`${API_URL}/sanctum/csrf-cookie`, { withCredentials: true });
}

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig): Promise<InternalAxiosRequestConfig> => {
    if (CSRF_METHODS.has(config.method?.toLowerCase() ?? '')) {
      await ensureCsrfToken();
    }

    // Inject customer Bearer token only for slug-based customer routes (not admin/painel/auth)
    if (typeof window !== 'undefined') {
      const customerToken = localStorage.getItem('customer_token');
      if (customerToken) {
        const url = config.url ?? '';
        const SYSTEM_PREFIXES = /^\/api\/(painel|admin|auth|webhook|health|cliente)\//;
        if (!SYSTEM_PREFIXES.test(url)) {
          config.headers = config.headers ?? {};
          config.headers['Authorization'] = `Bearer ${customerToken}`;
        }
      }
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      
      // Não redirecionar se já estiver em páginas de auth
      const isAuthPage = currentPath.includes('/login') || 
                        currentPath.includes('/entrar') || 
                        currentPath.includes('/cadastro') ||
                        currentPath.includes('/esqueci-senha') ||
                        currentPath.includes('/resetar-senha') ||
                        currentPath.includes('/verificar-email');
      
      // Não redirecionar se estiver em rotas públicas da loja (que não começam com /painel, /admin, /login, /cadastro)
      const isPublicStorePage = !currentPath.startsWith('/painel') && 
                                !currentPath.startsWith('/admin') && 
                                !currentPath.startsWith('/login') && 
                                !currentPath.startsWith('/cadastro') &&
                                !currentPath.startsWith('/esqueci-senha') &&
                                !currentPath.startsWith('/resetar-senha') &&
                                !currentPath.startsWith('/convite');
      
      if (!isAuthPage && !isPublicStorePage) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
