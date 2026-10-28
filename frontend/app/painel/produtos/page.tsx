'use client';

import { useEffect, useState, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation'; // used in SuccessParamReader only
import Link from 'next/link';
import Image from 'next/image';
import type { Product, PaginationMeta } from '@/types';
import { listarProdutos, toggleAtivoProduto, deletarProduto, duplicarProduto, reporEstoque } from '@/services/produtos';
import { buscarLoja } from '@/services/loja';
import ShareProductModal from '@/components/painel/ShareProductModal';

// ─── Formatadores ─────────────────────────────────────────────────────────────

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconPlus() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function IconPencil() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  );
}

function IconTrash() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  );
}

function IconChevronLeft() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
    </svg>
  );
}

function IconChevronRight() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

function IconCube() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-10 text-gray-300">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0" />
          <div className="space-y-1.5">
            <div className="h-4 w-36 bg-gray-200 rounded" />
            <div className="h-3 w-24 bg-gray-100 rounded" />
          </div>
        </div>
      </td>
      <td className="px-6 py-4"><div className="h-4 w-20 bg-gray-200 rounded" /></td>
      <td className="px-6 py-4"><div className="h-4 w-12 bg-gray-200 rounded" /></td>
      <td className="px-6 py-4"><div className="h-5 w-16 bg-gray-200 rounded-full" /></td>
      <td className="px-6 py-4"><div className="flex gap-2"><div className="h-8 w-20 bg-gray-200 rounded-lg" /><div className="h-8 w-20 bg-gray-200 rounded-lg" /></div></td>
    </tr>
  );
}

// ─── Badge de status ──────────────────────────────────────────────────────────

function StatusBadge({ active }: { active: boolean }) {
  if (active) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
        Ativo
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      Inativo
    </span>
  );
}

// ─── Thumbnail ────────────────────────────────────────────────────────────────

function ProductThumb({ images, name }: { images: string[]; name: string }) {
  const src = images?.[0];

  if (!src) {
    return (
      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
        <IconCube />
      </div>
    );
  }

  return (
    <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 border border-gray-200 bg-gray-50">
      <Image
        src={src}
        alt={name}
        width={48}
        height={48}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

// ─── Paginação ────────────────────────────────────────────────────────────────

interface PaginacaoProps {
  meta: PaginationMeta;
  onPage: (page: number) => void;
}

function Paginacao({ meta, onPage }: PaginacaoProps) {
  const { current_page, last_page, from, to, total } = meta;

  if (last_page <= 1) return null;

  const pages: (number | '...')[] = [];

  if (last_page <= 7) {
    for (let i = 1; i <= last_page; i++) pages.push(i);
  } else {
    pages.push(1);
    if (current_page > 3) pages.push('...');
    for (let i = Math.max(2, current_page - 1); i <= Math.min(last_page - 1, current_page + 1); i++) {
      pages.push(i);
    }
    if (current_page < last_page - 2) pages.push('...');
    pages.push(last_page);
  }

  return (
    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
      <p className="text-sm text-gray-500">
        Mostrando <span className="font-medium text-gray-700">{from ?? 0}</span>–<span className="font-medium text-gray-700">{to ?? 0}</span> de{' '}
        <span className="font-medium text-gray-700">{total}</span> produtos
      </p>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPage(current_page - 1)}
          disabled={current_page === 1}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Página anterior"
        >
          <IconChevronLeft />
        </button>

        {pages.map((p, i) =>
          p === '...' ? (
            <span key={`ellipsis-${i}`} className="px-2 text-gray-400 text-sm select-none">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p as number)}
              className={`min-w-[36px] h-9 px-2 rounded-lg text-sm font-medium transition-colors ${
                p === current_page
                  ? 'bg-orange-500 text-white'
                  : 'text-gray-600 hover:bg-orange-50 hover:text-orange-600'
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button
          onClick={() => onPage(current_page + 1)}
          disabled={current_page === last_page}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Próxima página"
        >
          <IconChevronRight />
        </button>
      </div>
    </div>
  );
}

// ─── Modal de confirmação ─────────────────────────────────────────────────────

interface ConfirmModalProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
  danger?: boolean;
}

function ConfirmModal({ message, onConfirm, onCancel, loading, danger }: ConfirmModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
        <p className="text-sm text-gray-700 leading-relaxed">{message}</p>
        <div className="flex gap-3 mt-6 justify-end">
          <button
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors disabled:opacity-50 ${
              danger
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {loading ? 'Aguarde...' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Estado vazio ─────────────────────────────────────────────────────────────

function EstadoVazio() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center px-6">
      <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center mb-4">
        <IconCube />
      </div>
      <h3 className="text-base font-semibold text-gray-900">Nenhum produto cadastrado</h3>
      <p className="mt-1 text-sm text-gray-500 max-w-xs">
        Adicione seu primeiro produto e comece a vender
      </p>
      <Link
        href="/painel/produtos/novo"
        className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors"
      >
        <IconPlus />
        Adicionar produto
      </Link>
    </div>
  );
}

// ─── Linha da tabela ──────────────────────────────────────────────────────────

interface ProdutoRowProps {
  produto: Product;
  onToggleAtivo: (produto: Product) => void;
  onDeletar: (produto: Product) => void;
  onDuplicar: (produto: Product) => void;
  onRepor: (produto: Product) => void;
  onCompartilhar: (produto: Product) => void;
  actionLoading: string | null;
}

function ProdutoRow({ produto, onToggleAtivo, onDeletar, onDuplicar, onRepor, onCompartilhar, actionLoading }: ProdutoRowProps) {
  const isLoading = actionLoading === produto.id;

  return (
    <tr className="hover:bg-orange-50 transition-colors">
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <ProductThumb images={produto.images} name={produto.name} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate max-w-xs">{produto.name}</p>
            <p className="text-xs text-gray-400 truncate">/produtos/{produto.slug}</p>
          </div>
        </div>
      </td>
      <td className="px-6 py-4 text-sm font-semibold text-gray-900 whitespace-nowrap">
        {formatCurrency(produto.price)}
      </td>
      <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
        {produto.stock} un.
      </td>
      <td className="px-6 py-4">
        <StatusBadge active={produto.active} />
      </td>
      <td className="px-6 py-4">
        <div className="flex items-center gap-2">
          <Link
            href={`/painel/produtos/${produto.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 hover:text-orange-600 rounded-lg transition-colors"
          >
            <IconPencil />
            Editar
          </Link>

          <button
            onClick={() => onCompartilhar(produto)}
            className="px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors"
          >Divulgar</button>

          <button
            onClick={() => onDuplicar(produto)}
            disabled={isLoading}
            className="px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors disabled:opacity-50"
          >Duplicar</button>

          {produto.inventory_type === 'variants' ? (
            <Link href={`/painel/produtos/${produto.id}`} className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg">Repor</Link>
          ) : (
            <button onClick={() => onRepor(produto)} disabled={isLoading}
              className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg disabled:opacity-50">+1 estoque</button>
          )}

          <button
            onClick={() => onToggleAtivo(produto)}
            disabled={isLoading}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 ${
              produto.active
                ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                : 'text-green-700 bg-green-50 hover:bg-green-100'
            }`}
          >
            {isLoading ? '...' : produto.active ? 'Desativar' : 'Ativar'}
          </button>

          <button
            onClick={() => onDeletar(produto)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 hover:bg-red-100 hover:text-red-500 rounded-lg transition-colors disabled:opacity-50"
          >
            <IconTrash />
            Excluir
          </button>
        </div>
      </td>
    </tr>
  );
}

// ─── Leitor de query params (isolado para Suspense) ───────────────────────────

function SuccessParamReader({ onCriado }: { onCriado: (onboarding: boolean) => void }) {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get('criado') === '1') {
      onCriado(searchParams.get('onboarding') === '1');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

// ─── Página principal ─────────────────────────────────────────────────────────

interface ModalState {
  type: 'toggle' | 'delete';
  produto: Product;
}

export default function ProdutosPage() {
  const router = useRouter();
  const [produtos, setProdutos] = useState<Product[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [publicLink, setPublicLink] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [shareProduct, setShareProduct] = useState<Product | null>(null);

  const handleCriado = useCallback(async (isOnboarding: boolean) => {
    setSuccessMsg('Produto criado com sucesso!');
    if (isOnboarding) {
      try {
        const loja = await buscarLoja();
        setPublicLink(`${window.location.origin}/${loja.slug}`);
      } catch {
        // A criação já foi concluída; o link pode ser consultado depois em Minha loja.
      }
    }
  }, []);

  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(null), 4000);
    return () => clearTimeout(t);
  }, [successMsg]);

  const carregar = useCallback(async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await listarProdutos({ page: p, per_page: 15 });
      setProdutos(res.data);
      setMeta(res.meta);
    } catch {
      setError('Não foi possível carregar os produtos. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar(page);
  }, [page, carregar]);

  const handlePage = (p: number) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleAtivo = (produto: Product) => {
    setModal({ type: 'toggle', produto });
  };

  const handleDeletar = (produto: Product) => {
    setModal({ type: 'delete', produto });
  };

  const handleDuplicar = async (produto: Product) => {
    setActionLoading(produto.id);
    try {
      const copy = await duplicarProduto(produto.id);
      router.push(`/painel/produtos/${copy.id}`);
    } catch {
      setError('Não foi possível duplicar o produto.');
      setActionLoading(null);
    }
  };

  const handleRepor = async (produto: Product) => {
    setActionLoading(produto.id);
    try {
      const atualizado = await reporEstoque(produto.id);
      setProdutos((prev) => prev.map((item) => item.id === atualizado.id ? atualizado : item));
      setSuccessMsg(`Estoque de “${produto.name}” atualizado.`);
    } catch {
      setError('Não foi possível repor o estoque.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleConfirm = async () => {
    if (!modal) return;
    setActionLoading(modal.produto.id);
    try {
      if (modal.type === 'toggle') {
        const atualizado = await toggleAtivoProduto(modal.produto);
        setProdutos((prev) => prev.map((p) => (p.id === atualizado.id ? atualizado : p)));
      } else {
        await deletarProduto(modal.produto.id);
        await carregar(page);
      }
    } catch {
      setError('Ocorreu um erro ao processar a ação. Tente novamente.');
    } finally {
      setActionLoading(null);
      setModal(null);
    }
  };

  const modalMessage =
    modal?.type === 'toggle'
      ? modal.produto.active
        ? `Desativar "${modal.produto.name}"? O produto ficará oculto na loja.`
        : `Ativar "${modal.produto.name}"? O produto aparecerá no catálogo.`
      : `Excluir "${modal?.produto.name}" permanentemente? Esta ação não pode ser desfeita.`;

  return (
    <>
      <Suspense fallback={null}>
        <SuccessParamReader onCriado={handleCriado} />
      </Suspense>

      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">Produtos</h1>
              {meta && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                  {meta.total} produto{meta.total !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {meta ? 'Gerencie seu catálogo de produtos' : 'Carregando...'}
            </p>
          </div>
          <Link
            href="/painel/produtos/novo"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-medium rounded-lg transition-colors shadow-sm self-start sm:self-auto"
          >
            <IconPlus />
            Adicionar produto
          </Link>
        </div>

        {/* Feedback de sucesso */}
        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl px-4 py-3 text-sm">
            {successMsg}
          </div>
        )}

        {publicLink && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Sua loja está pronta</p>
            <h2 className="mt-1 text-lg font-bold text-emerald-950">Compartilhe seu primeiro link</h2>
            <p className="mt-2 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs text-gray-700 ring-1 ring-emerald-100">{publicLink}</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={async () => { await navigator.clipboard.writeText(publicLink); setLinkCopied(true); }}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">{linkCopied ? 'Link copiado!' : 'Copiar link'}</button>
              <a href={`https://wa.me/?text=${encodeURIComponent(`Conheça minha loja: ${publicLink}`)}`} target="_blank" rel="noreferrer"
                className="rounded-lg border border-emerald-300 bg-white px-4 py-2 text-center text-sm font-semibold text-emerald-800">Enviar pelo WhatsApp</a>
            </div>
          </div>
        )}

        {/* Erro global */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* Tabela */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Produto</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Preço</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Estoque</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
                ) : produtos.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <EstadoVazio />
                    </td>
                  </tr>
                ) : (
                  produtos.map((produto) => (
                    <ProdutoRow
                      key={produto.id}
                      produto={produto}
                      onToggleAtivo={handleToggleAtivo}
                      onDeletar={handleDeletar}
                      onDuplicar={handleDuplicar}
                      onRepor={handleRepor}
                      onCompartilhar={setShareProduct}
                      actionLoading={actionLoading}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Paginação */}
          {!loading && meta && <Paginacao meta={meta} onPage={handlePage} />}
        </div>
      </div>

      {/* Modal de confirmação */}
      {modal && (
        <ConfirmModal
          message={modalMessage}
          onConfirm={handleConfirm}
          onCancel={() => setModal(null)}
          loading={actionLoading !== null}
          danger={modal.type === 'delete'}
        />
      )}
      {shareProduct && <ShareProductModal product={shareProduct} onClose={() => setShareProduct(null)} />}
    </>
  );
}
