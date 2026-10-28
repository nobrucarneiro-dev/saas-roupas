// ─── Enums e literais ────────────────────────────────────────────────────────

export type Role = 'super_admin' | 'tenant_owner' | 'tenant_member';

export type InvitationRole = 'tenant_owner' | 'tenant_member';

export type SubscriptionPlan = 'basic' | 'plus';

export type SubscriptionStatus = 'active' | 'inactive' | 'trial';

export type BusinessSegment = 'fashion' | 'crafts' | 'auto_parts' | 'beauty';

export type OrderStatus = 'new' | 'pending_payment' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export type ProductEventAction =
  | 'view'
  | 'whatsapp_click'
  | 'checkout_start'
  | 'purchase';

// ─── Models ──────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  tenant_id: string | null;
  name: string;
  email: string;
  role: Role;
  email_verified_at: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
  tenant?: Tenant;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  whatsapp: string;
  instagram: string;
  active: boolean;
  business_segment?: BusinessSegment;
  created_at: string;
  subscription?: Subscription;
  
  // Configurações de frete
  shipping_origin_cep?: string;
  shipping_default_weight?: number;
  shipping_default_height?: number;
  shipping_default_width?: number;
  shipping_default_length?: number;
  shipping_pickup_enabled?: boolean;
  shipping_pickup_address?: string;
  shipping_local_enabled?: boolean;
  shipping_local_fee?: number;
  shipping_arrange_enabled?: boolean;
  shipping_national_enabled?: boolean;
}

export interface Subscription {
  id: string;
  tenant_id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  expires_at: string;
  created_at: string;
}

export interface Product {
  id: string;
  tenant_id: string;
  name: string;
  slug: string;
  price: number;
  description: string;
  images: string[];
  sizes: string[];
  inventory_type: 'simple' | 'unique' | 'variants';
  sku?: string | null;
  barcode?: string | null;
  category?: string | null;
  attributes?: Record<string, string>;
  made_to_order?: boolean;
  production_days?: number | null;
  variants: ProductVariant[];
  stock: number;
  active: boolean;
  created_at: string;
  updated_at: string;
  is_new?: boolean;
  original_price?: number;
  rating?: number;
  reviews?: number;
  min_quantity?: number;
}

export interface ProductVariant {
  id?: string;
  size: string | null;
  color: string | null;
  stock: number;
  active?: boolean;
}

export interface Order {
  id: string;
  tenant_id: string;
  customer_name: string;
  customer_phone: string;
  status: OrderStatus;
  total: number;
  source?: string | null;
  sales_channel?: 'online' | 'whatsapp' | 'pos';
  payment_method?: 'cash' | 'pix' | 'credit_card' | 'debit_card' | 'other' | null;
  discount?: number;
  paid_at?: string | null;
  items?: OrderItem[];
  status_history?: Array<{
    id: string;
    from_status: OrderStatus | null;
    to_status: OrderStatus;
    created_at: string;
    responsible: string;
  }>;
  created_at: string;
  
  // Dados de frete
  shipping_method?: string;
  shipping_service?: string;
  shipping_cost?: number;
  shipping_delivery_days?: number;
  shipping_company?: string;
  
  // Endereço de entrega
  shipping_cep?: string;
  shipping_rua?: string;
  shipping_numero?: string;
  shipping_complemento?: string;
  shipping_bairro?: string;
  shipping_cidade?: string;
  shipping_estado?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_variant_id?: string | null;
  size?: string | null;
  color?: string | null;
  product?: Pick<Product, 'id' | 'name' | 'slug' | 'images'>;
  price: number;
  quantity: number;
}

export interface Invitation {
  id: string;
  tenant_id: string;
  email: string;
  role: InvitationRole;
  token: string;
  accepted_at: string | null;
  expires_at: string;
  created_at: string;
}

export interface ProductEvent {
  id: string;
  tenant_id: string;
  product_id: string;
  action: ProductEventAction;
  created_at: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf?: string;
  active?: boolean;
  email_verified_at?: string | null;
  created_at?: string;
}

export interface Review {
  id: string;
  tenant_id: string;
  customer_id: string;
  product_id: string | null;
  rating: number;
  comment: string | null;
  approved: boolean;
  created_at: string;
  customer?: Pick<Customer, 'id' | 'name'>;
  product?: Pick<Product, 'id' | 'name'>;
}

// ─── Respostas da API ─────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message: string;
  status: string;
}

export interface PaginationLinks {
  first: string | null;
  last: string | null;
  prev: string | null;
  next: string | null;
}

export interface PaginationMeta {
  current_page: number;
  from?: number | null;
  last_page: number;
  per_page: number;
  to?: number | null;
  total: number;
  path?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  links?: PaginationLinks;
  meta: PaginationMeta;
  message: string;
  status: string;
}

// ─── Formulários de auth ──────────────────────────────────────────────────────

export interface LoginForm {
  email: string;
  password: string;
}

export interface EsqueciSenhaForm {
  email: string;
}

export interface ResetarSenhaForm {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface TrocarSenhaForm {
  senha_atual: string;
  nova_senha: string;
  nova_senha_confirmation: string;
}

export interface AceitarConviteForm {
  token: string;
  name: string;
  password: string;
  password_confirmation: string;
}

export interface CadastroForm {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  loja_nome: string;
  loja_slug: string;
  whatsapp: string;
  instagram: string;
  business_segment: BusinessSegment;
  plan: 'basic';
}

// ─── Formulários do painel ────────────────────────────────────────────────────

export interface ProdutoForm {
  name: string;
  price: number;
  description: string;
  images: string[];
  sizes: string[];
  inventory_type: 'simple' | 'unique' | 'variants';
  sku: string;
  barcode: string;
  category: string;
  attributes: Record<string, string>;
  made_to_order: boolean;
  production_days: number | null;
  variants: ProductVariant[];
  stock: number;
  active: boolean;
}

export interface LojaForm {
  name: string;
  business_segment: BusinessSegment;
  whatsapp: string;
  instagram: string;
  shipping_origin_cep: string;
  shipping_pickup_enabled: boolean;
  shipping_pickup_address: string;
  shipping_local_enabled: boolean;
  shipping_local_fee: number;
  shipping_arrange_enabled: boolean;
  shipping_national_enabled: boolean;
}

export interface ConvidarMembroForm {
  email: string;
  role: InvitationRole;
}

// ─── Formulário público (pedido via WhatsApp) ─────────────────────────────────

export interface PedidoPublicoForm {
  customer_name: string;
  customer_phone: string;
  items: Array<{
    product_id: string;
    quantity: number;
  }>;
}

export interface EventoPublicoForm {
  product_id: string;
  action: ProductEventAction;
}

export interface ReviewForm {
  product_id?: string;
  rating: number;
  comment?: string;
}

// ─── Frete ────────────────────────────────────────────────────────────────────

export interface ShippingOption {
  id: number | string;
  method?: 'pickup' | 'local' | 'arrange' | 'national';
  name: string;
  company: string;
  price: number;
  delivery_time: number;
  custom_delivery_time: number;
  delivery_range: {
    min: number;
    max: number;
  };
  description?: string;
}

export interface ShippingData {
  method?: string;
  service?: string;
  cost?: number;
  delivery_days?: number;
  company?: string;
}

// ─── Analytics e métricas ─────────────────────────────────────────────────────

export interface MetricasPainel {
  total_produtos: number;
  produtos_ativos: number;
  total_pedidos: number;
  pedidos_novos: number;
  receita_total: number;
  visualizacoes_mes: number;
  cliques_whatsapp_mes: number;
  funil_30_dias: Record<FunnelEventName, number>;
  funil_por_origem_30_dias: FunnelBreakdownBySource[];
  funil_por_produto_30_dias: FunnelBreakdownByProduct[];
  taxas_conversao_30_dias: {
    visita_para_carrinho: number;
    checkout_para_pagamento: number;
  };
  mais_vistos_30_dias: Array<{ product_id: string; product_name: string; total: number }>;
  mais_vendidos_30_dias: Array<{ product_id: string; product_name: string; total: number }>;
}

export type FunnelEventName =
  | 'store_view'
  | 'product_view'
  | 'add_to_cart'
  | 'checkout_start'
  | 'payment_created'
  | 'payment_approved'
  | 'whatsapp_click';

export interface FunnelBreakdownBySource {
  source: string;
  event: FunnelEventName;
  total: number;
}

export interface FunnelBreakdownByProduct {
  product_id: string;
  product_name: string;
  event: FunnelEventName;
  total: number;
}

export interface MetricasAdmin {
  total_tenants: number;
  tenants_ativos: number;
  total_usuarios: number;
  total_pedidos: number;
  receita_plataforma: number;
}

export interface TenantComUsuarios extends Tenant {
  subscription?: Subscription;
  usuarios_count: number;
}

export interface TenantAdmin extends Tenant {
  active_subscription: Subscription | null;
  owner: Pick<User, 'id' | 'name' | 'email'> | null;
}

export interface AdminTenantMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface TenantForm {
  name: string;
  slug: string;
  whatsapp: string;
  instagram: string;
  owner_email: string;
}
