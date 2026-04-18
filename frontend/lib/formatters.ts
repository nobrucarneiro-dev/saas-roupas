/**
 * Utilitários de formatação
 * Centraliza todas as funções de formatação para garantir consistência
 */

/**
 * Converte qualquer valor para número float válido
 * @param value - valor a ser convertido
 * @returns número válido ou 0 se inválido
 */
export function toFloat(value: unknown): number {
  const num = parseFloat(String(value ?? 0));
  return isNaN(num) ? 0 : num;
}

/**
 * Formata valor numérico para moeda brasileira (BRL)
 * @param value - valor a ser formatado
 * @returns string formatada como R$ 0,00
 */
export function formatBRL(value: unknown): string {
  return toFloat(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/**
 * Formata valor numérico como moeda sem símbolo
 * @param value - valor a ser formatado
 * @returns string formatada como 0,00
 */
export function formatNumber(value: unknown): string {
  return toFloat(value).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formata CEP no padrão brasileiro
 * @param value - CEP com ou sem formatação
 * @returns string formatada como 00000-000
 */
export function formatCEP(value: string): string {
  const apenasNumeros = value.replace(/\D/g, '');
  return apenasNumeros.replace(/^(\d{5})(\d{3})$/, '$1-$2');
}

/**
 * Formata telefone no padrão brasileiro
 * @param value - telefone com ou sem formatação
 * @returns string formatada como (00) 00000-0000
 */
export function formatPhone(value: string): string {
  const apenasNumeros = value.replace(/\D/g, '');
  
  if (apenasNumeros.length === 11) {
    return apenasNumeros.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
  }
  
  if (apenasNumeros.length === 10) {
    return apenasNumeros.replace(/^(\d{2})(\d{4})(\d{4})$/, '($1) $2-$3');
  }
  
  return value;
}

/**
 * Valida e formata data
 * @param value - string de data ISO ou timestamp
 * @returns string formatada ou mensagem de erro
 */
export function formatDate(value: string | null | undefined, fallback = 'Data não disponível'): string {
  if (!value) return fallback;
  
  const date = new Date(value);
  
  if (isNaN(date.getTime()) || date.getTime() <= 0) {
    return fallback;
  }
  
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/**
 * Formata data curta (DD/MM/YYYY)
 */
export function formatDateShort(value: string | null | undefined, fallback = 'Data não disponível'): string {
  if (!value) return fallback;
  
  const date = new Date(value);
  
  if (isNaN(date.getTime()) || date.getTime() <= 0) {
    return fallback;
  }
  
  return new Intl.DateTimeFormat('pt-BR').format(date);
}

/**
 * Remove caracteres não numéricos
 */
export function onlyNumbers(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Trunca texto com reticências
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
}
