'use client';

import { useState } from 'react';
import QRCode from 'qrcode';
import type { Product } from '@/types';
import { criarLinkRastreavel } from '@/services/trackedLinks';

export default function ShareProductModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const [source, setSource] = useState('instagram');
  const [campaign, setCampaign] = useState('');
  const [link, setLink] = useState('');
  const [qr, setQr] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  async function generate() {
    setLoading(true);
    setError('');
    try {
      const tracked = await criarLinkRastreavel(product.id, source, campaign);
      const url = `${window.location.origin}/l/${tracked.code}`;
      setLink(url);
      setQr(await QRCode.toDataURL(url, { width: 320, margin: 2, color: { dark: '#1b1d1b', light: '#ffffff' } }));
    } catch {
      setError('Não foi possível criar o link. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  const caption = `Olha essa novidade: ${product.name} por ${new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(product.price)}\n${link}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-gray-950/45 backdrop-blur-sm" />
      <div className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div><p className="text-xs font-bold uppercase tracking-wide text-indigo-600">Divulgar produto</p><h2 className="mt-1 text-xl font-bold text-gray-900">{product.name}</h2></div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100">×</button>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {['instagram', 'tiktok', 'whatsapp'].map((item) => <button type="button" key={item} onClick={() => { setSource(item); setLink(''); setQr(''); }}
            className={`rounded-lg border px-2 py-2 text-xs font-semibold capitalize ${source === item ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-600'}`}>{item}</button>)}
        </div>
        <input value={campaign} onChange={(event) => { setCampaign(event.target.value); setLink(''); setQr(''); }} placeholder="Nome da campanha (opcional)"
          className="mt-3 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200" />
        {!link && <button type="button" onClick={generate} disabled={loading} className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{loading ? 'Criando…' : 'Criar link e QR Code'}</button>}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {link && <div className="mt-5 space-y-3">
          {qr && <img src={qr} alt="QR Code do produto" className="mx-auto size-48 rounded-xl border border-gray-100" />}
          <p className="break-all rounded-lg bg-gray-50 p-3 font-mono text-xs text-gray-700">{link}</p>
          <button type="button" onClick={async () => { await navigator.clipboard.writeText(link); setCopied(true); }} className="w-full rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white">{copied ? 'Link copiado!' : 'Copiar link'}</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(caption)}`} target="_blank" rel="noreferrer" className="block w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white">Enviar legenda no WhatsApp</a>
          <a href={qr} download={`qr-${product.slug}.png`} className="block text-center text-sm font-semibold text-indigo-600">Baixar QR Code</a>
        </div>}
      </div>
    </div>
  );
}
