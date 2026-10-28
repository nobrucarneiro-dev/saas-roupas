const BENEFITS = [
  {
    title: 'Compra segura',
    description: 'Seus dados trafegam em ambiente protegido',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="size-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 5.5 5.7v5.7c0 4.2 2.5 7.7 6.5 9.6 4-1.9 6.5-5.4 6.5-9.6V5.7L12 3Z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="m9.2 12 1.8 1.8 3.8-4" />
      </svg>
    ),
  },
  {
    title: 'Troca descomplicada',
    description: 'Suporte direto com a loja após a compra',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="size-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h10a4 4 0 0 1 4 4v1M8 5 5 8l3 3M19 16H9a4 4 0 0 1-4-4v-1m11 8 3-3-3-3" />
      </svg>
    ),
  },
  {
    title: 'Pedido acompanhado',
    description: 'Consulte o andamento da compra facilmente',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="size-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 6.5h11v10H3v-10Zm11 3h3.5l3.5 3.7v3.3h-7v-7Z" />
        <circle cx="7" cy="18" r="2" /><circle cx="18" cy="18" r="2" />
      </svg>
    ),
  },
  {
    title: 'Atendimento próximo',
    description: 'Fale com a loja sempre que precisar',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} className="size-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 5.5h16v11H9l-5 3v-14Z" />
        <path strokeLinecap="round" d="M8 10h8M8 13h5" />
      </svg>
    ),
  },
];

export function SecureShoppingSection() {
  return (
    <section className="border-y border-[#e8ebe8] bg-white py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          {BENEFITS.map((benefit) => (
            <div key={benefit.title} className="flex items-center gap-4 rounded-2xl px-2 py-2 lg:px-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#eff7f1] text-[#668f71]">
                {benefit.icon}
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#242624]">{benefit.title}</h3>
                <p className="mt-1 text-xs leading-5 text-[#777d78]">{benefit.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-9 flex flex-col items-center justify-between gap-4 border-t border-[#eef0ee] pt-7 sm:flex-row">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#777d78]">Formas de pagamento disponíveis na loja</p>
          <div className="flex flex-wrap justify-center gap-2">
            {['Cartão', 'PIX', 'Boleto', 'Até 12x'].map((method) => (
              <span key={method} className="rounded-lg border border-[#e1e6e2] bg-[#f8faf8] px-3 py-1.5 text-xs font-semibold text-[#5f665f]">
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
