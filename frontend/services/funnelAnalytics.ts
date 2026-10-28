import api from './api';

export type FunnelEventName =
  | 'store_view'
  | 'product_view'
  | 'add_to_cart'
  | 'checkout_start'
  | 'whatsapp_click';

const VISITOR_KEY = 'feirafy_visitor_id';

function getVisitorId(): string | undefined {
  if (typeof window === 'undefined') return undefined;

  let visitorId = localStorage.getItem(VISITOR_KEY);
  if (!visitorId) {
    visitorId = crypto.randomUUID();
    localStorage.setItem(VISITOR_KEY, visitorId);
  }

  return visitorId;
}

function getSource(slug: string): string | undefined {
  if (typeof window === 'undefined') return undefined;

  const key = `feirafy_source_${slug}`;
  const sourceFromUrl = new URLSearchParams(window.location.search).get('src');
  const safeSource = sourceFromUrl?.trim().slice(0, 50).replace(/[^a-zA-Z0-9_.-]/g, '_');

  if (safeSource) {
    sessionStorage.setItem(key, safeSource);
    return safeSource;
  }

  return sessionStorage.getItem(key) ?? 'direct';
}

export function getTrackingContext(slug: string): {
  tracking_source?: string;
  tracking_visitor_id?: string;
} {
  return {
    tracking_source: getSource(slug),
    tracking_visitor_id: getVisitorId(),
  };
}

export async function trackFunnelEvent(
  slug: string,
  event: FunnelEventName,
  productId?: string,
): Promise<void> {
  await api.post(`/api/${slug}/funil-eventos`, {
    event_id: crypto.randomUUID(),
    event,
    product_id: productId,
    source: getSource(slug),
    visitor_id: getVisitorId(),
  });
}
