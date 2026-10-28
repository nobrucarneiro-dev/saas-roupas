'use client';

import Link from 'next/link';
import type { Tenant } from '@/types';

interface LojaFooterProps {
  loja: Tenant | null;
  lojaSlug: string;
}

function IconInstagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  );
}

function IconWhatsApp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export function LojaFooter({ loja, lojaSlug }: LojaFooterProps) {
  const whatsappUrl = loja?.whatsapp
    ? `https://wa.me/${loja.whatsapp}`
    : null;

  const instagramUrl = loja?.instagram
    ? `https://instagram.com/${loja.instagram.replace('@', '')}`
    : null;

  const categories = {
    fashion: ['Moda Feminina', 'Moda Masculina', 'Moda Infantil', 'Acessórios'],
    crafts: ['Personalizados', 'Decoração', 'Presentes', 'Feito à mão'],
    auto_parts: ['Faróis', 'Iluminação', 'Peças', 'Acessórios'],
    beauty: ['Perfumes', 'Cosméticos', 'Cuidados pessoais', 'Maquiagem'],
  }[loja?.business_segment ?? 'fashion'];

  return (
    <footer className="border-t border-black bg-[#151715] text-white">
      <div className="mx-auto max-w-7xl px-4 pb-10 pt-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Col 1: sobre a loja */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex size-10 flex-shrink-0 items-center justify-center rounded-full bg-[#D8EDDE] text-[#294b32]">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="size-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 8.25h10.5l.75 12H6l.75-12ZM9 9V6.75a3 3 0 0 1 6 0V9" /></svg>
              </div>
              <span className="font-bold text-base text-white">{loja?.name || 'Feirafy'}</span>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed mb-5">
              Uma vitrine Feirafy feita para aproximar você de produtos escolhidos com cuidado.
            </p>
            <div className="flex gap-2">
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex size-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 transition-colors hover:border-[#91b99c] hover:bg-[#91b99c]/10"
                >
                  <IconInstagram className="size-4 text-slate-300" />
                </a>
              )}
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="size-9 bg-slate-800 border border-slate-700 hover:border-emerald-500 hover:bg-emerald-500/10 rounded-lg flex items-center justify-center transition-colors"
                >
                  <IconWhatsApp className="size-4 text-slate-300" />
                </a>
              )}
            </div>
          </div>

          {/* Col 2: institucional */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-4">
              Institucional
            </h3>
            <ul className="space-y-2.5">
              {['Sobre nós', 'Como comprar', 'Política de trocas', 'Fale conosco'].map((item) => (
                <li key={item}>
                  <Link
                    href={`/${lojaSlug}`}
                    className="text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: categorias */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-4">
              Categorias
            </h3>
            <ul className="space-y-2.5">
              {categories.map((item) => (
                <li key={item}>
                  <Link
                    href={`/${lojaSlug}/produtos`}
                    className="text-sm text-slate-400 hover:text-white transition-colors"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: formas de pagamento */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-4">
              Pagamento
            </h3>
            <p className="text-sm text-slate-400 mb-3">
              Opções disponíveis conforme a configuração da loja.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {['Cartão de Crédito', 'PIX', 'Boleto', 'Parcele em 12x'].map((item) => (
                <span
                  key={item}
                  className="text-xs bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-md text-slate-400"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Barra inferior */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {loja?.name || 'Feirafy'} via Feirafy. Todos os direitos reservados.</p>
          <p className="flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-emerald-400 inline-block" />
            Navegação protegida
          </p>
        </div>
      </div>
    </footer>
  );
}
