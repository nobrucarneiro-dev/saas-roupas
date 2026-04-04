import api from './api';
import type { ApiResponse, MetricasPainel, MetricasAdmin } from '@/types';

export async function getMetricasPainel(): Promise<MetricasPainel> {
  const response = await api.get<ApiResponse<MetricasPainel>>('/api/painel/analytics');
  return response.data.data;
}

export async function getMetricasAdmin(): Promise<MetricasAdmin> {
  const response = await api.get<ApiResponse<MetricasAdmin>>('/api/admin/metricas');
  return response.data.data;
}
