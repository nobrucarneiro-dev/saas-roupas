import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';

type AuthPageShellProps = {
  children: ReactNode;
  wide?: boolean;
};

const benefits = [
  { icon: '🏪', title: 'Sua loja no ar em minutos', description: 'Configure seu catálogo e comece a vender' },
  { icon: '📦', title: 'Catálogo organizado', description: 'Gerencie produtos, estoque e preços' },
  { icon: '💬', title: 'Vendas pelo WhatsApp', description: 'Seus clientes compram direto do chat' },
];

function Flags() {
  const colors = ['#F97316', '#FACC15', '#8B5CF6', '#F97316', '#FACC15', '#8B5CF6'];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 flex h-12 justify-around overflow-hidden" aria-hidden="true">
      {colors.map((color, index) => (
        <svg key={`${color}-${index}`} width="48" height="48" viewBox="0 0 40 48" className="opacity-80">
          <polygon points="0,0 40,0 20,40" fill={color} />
        </svg>
      ))}
    </div>
  );
}

export function AuthPageShell({ children, wide = false }: AuthPageShellProps) {
  return (
    <main className="min-h-[100svh] bg-white lg:grid lg:grid-cols-[minmax(360px,45%)_1fr]">
      <aside className="relative hidden min-h-[100svh] overflow-hidden bg-gradient-to-br from-[#1E1B4B] via-[#312e81] to-[#4C1D95] lg:flex">
        <Flags />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(45deg, transparent 46%, white 47%, white 49%, transparent 50%), linear-gradient(-45deg, transparent 46%, white 47%, white 49%, transparent 50%)',
            backgroundSize: '60px 60px',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex w-full flex-col px-10 py-12">
          <div className="space-y-3 pt-10">
            <Logo variant="light" size="lg" />
            <p className="text-lg font-medium text-[#FACC15]">A Feira da Madrugada agora online</p>
          </div>

          <div className="flex flex-1 items-center py-12">
            <div className="space-y-8">
              {benefits.map((benefit) => (
                <div key={benefit.title} className="flex items-start gap-4">
                  <span className="text-3xl" aria-hidden="true">{benefit.icon}</span>
                  <div>
                    <p className="text-lg font-semibold text-white">{benefit.title}</p>
                    <p className="text-sm text-gray-300">{benefit.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="border-t border-white/10 pt-6 text-sm text-gray-400">
            ✨ Tudo o que você precisa para começar a vender online
          </p>
        </div>
      </aside>

      <section className="flex min-h-[100svh] flex-col">
        <header className="p-5 lg:hidden">
          <Logo variant="dark" size="sm" />
        </header>

        <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-8 lg:py-10">
          <div className={`w-full ${wide ? 'max-w-xl' : 'max-w-md'}`}>
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-lg sm:p-8">
              {children}
            </div>
          </div>
        </div>

        <footer className="px-4 py-4 text-center text-xs text-gray-400">
          &copy; {new Date().getFullYear()} Feirafy. Todos os direitos reservados.
        </footer>
      </section>
    </main>
  );
}
