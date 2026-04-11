'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { buscarProduto, atualizarProduto, uploadImagem } from '@/services/produtos';
import type { ProdutoForm } from '@/types';
import ModalGerarConteudo from '@/components/painel/ModalGerarConteudo';

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconArrowLeft() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

function IconPlus() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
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

function IconImage() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-8 text-gray-300">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
    </svg>
  );
}

function IconUpload() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function IconAlertCircle() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
    </svg>
  );
}

function IconSparkles() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  );
}

// ─── Tipos internos ───────────────────────────────────────────────────────────

interface FormErrors {
  name?: string;
  price?: string;
  description?: string;
  stock?: string;
  images?: string;
  global?: string;
}

interface PendingUpload {
  uid: string;
  file: File;
  preview: string;
  status: 'uploading' | 'error';
  errorMsg?: string;
}

// ─── Skeleton de carregamento ─────────────────────────────────────────────────

function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded-lg ${className ?? ''}`} />;
}

function FormSkeleton() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="size-9" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-52" />
          <Skeleton className="h-4 w-72" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <Skeleton className="h-4 w-36" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <Skeleton className="h-4 w-36" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="aspect-square" />
          <Skeleton className="aspect-square" />
          <Skeleton className="aspect-square" />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="h-6 w-11 rounded-full" />
        </div>
      </div>

      <div className="flex justify-end gap-3 pb-6">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-36" />
      </div>
    </div>
  );
}

// ─── Prévia de imagem existente ───────────────────────────────────────────────

function ImagePreview({ url, onRemove }: { url: string; onRemove: () => void }) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="relative group rounded-lg overflow-hidden border border-gray-200 bg-gray-50 aspect-square">
      {imgError ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-gray-400">
          <IconImage />
          <span className="text-xs">Inválida</span>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt="Prévia"
          className="w-full h-full object-cover"
          onError={() => setImgError(true)}
        />
      )}
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-1.5 right-1.5 p-1 bg-red-600 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-700"
        aria-label="Remover imagem"
      >
        <IconTrash />
      </button>
    </div>
  );
}

// ─── Card de upload em andamento ──────────────────────────────────────────────

function UploadingCard({ item, onRetry, onCancel }: {
  item: PendingUpload;
  onRetry: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="relative rounded-lg overflow-hidden border border-gray-200 bg-gray-50 aspect-square">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={item.preview} alt="Upload" className="w-full h-full object-cover opacity-50" />

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/30">
        {item.status === 'uploading' ? (
          <>
            <svg className="size-5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <span className="text-xs text-white font-medium">Enviando…</span>
          </>
        ) : (
          <>
            <span className="text-xs text-white font-medium text-center px-1">Falha</span>
            <div className="flex gap-1 mt-0.5">
              <button
                type="button"
                onClick={onRetry}
                className="text-xs text-white underline hover:no-underline"
              >
                Tentar novamente
              </button>
              <span className="text-white/50">·</span>
              <button
                type="button"
                onClick={onCancel}
                className="text-xs text-white/70 underline hover:no-underline"
              >
                Cancelar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Campo de URL de imagem ───────────────────────────────────────────────────

function ImageUrlInput({ onAdd }: { onAdd: (url: string) => void }) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAdd = () => {
    const trimmed = value.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setValue('');
    inputRef.current?.focus();
  };

  return (
    <div className="flex gap-2">
      <input
        ref={inputRef}
        type="url"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleAdd();
          }
        }}
        placeholder="https://exemplo.com/imagem.jpg"
        className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      />
      <button
        type="button"
        onClick={handleAdd}
        disabled={!value.trim()}
        className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <IconPlus />
        Adicionar
      </button>
    </div>
  );
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const TAMANHOS_PREDEFINIDOS = ['PP', 'P', 'M', 'G', 'GG', 'XGG', 'Único'];

// ─── Página principal ─────────────────────────────────────────────────────────

export default function EditarProdutoPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [productName, setProductName] = useState('');

  const [form, setForm] = useState<ProdutoForm>({
    name: '',
    price: 0,
    description: '',
    images: [],
    sizes: [],
    stock: 0,
    active: true,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);

  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [showModalIA, setShowModalIA] = useState(false);

  // ─── Carregar produto ─────────────────────────────────────────────────────

  useEffect(() => {
    async function load() {
      try {
        const produto = await buscarProduto(id);
        setProductName(produto.name);
        setForm({
          name: produto.name,
          price: produto.price,
          description: produto.description,
          images: produto.images ?? [],
          sizes: produto.sizes ?? [],
          stock: produto.stock,
          active: produto.active,
        });
      } catch {
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [id]);

  // ─── Handlers de campo ────────────────────────────────────────────────────

  function handleChange(field: keyof ProdutoForm, value: ProdutoForm[typeof field]) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined, global: undefined }));
    setSaved(false);
  }

  function handleAddImageUrl(url: string) {
    setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
    setErrors((prev) => ({ ...prev, images: undefined }));
    setSaved(false);
  }

  function handleRemoveImage(index: number) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }));
    setSaved(false);
  }

  // ─── Upload de arquivos ───────────────────────────────────────────────────

  const doUpload = useCallback(async (pending: PendingUpload) => {
    try {
      const url = await uploadImagem(pending.file);

      setPendingUploads((prev) => prev.filter((p) => p.uid !== pending.uid));
      setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
    } catch {
      setPendingUploads((prev) =>
        prev.map((p) =>
          p.uid === pending.uid ? { ...p, status: 'error' as const } : p,
        ),
      );
    }
  }, []);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;

    const newUploads: PendingUpload[] = files.map((file) => ({
      uid: `${Date.now()}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
      status: 'uploading' as const,
    }));

    setPendingUploads((prev) => [...prev, ...newUploads]);
    setSaved(false);

    newUploads.forEach((p) => doUpload(p));

    e.target.value = '';
  }

  function handleRetryUpload(pending: PendingUpload) {
    setPendingUploads((prev) =>
      prev.map((p) => (p.uid === pending.uid ? { ...p, status: 'uploading' as const } : p)),
    );
    doUpload(pending);
  }

  function handleCancelUpload(uid: string) {
    setPendingUploads((prev) => {
      const item = prev.find((p) => p.uid === uid);
      if (item) URL.revokeObjectURL(item.preview);
      return prev.filter((p) => p.uid !== uid);
    });
  }

  // ─── Validação ────────────────────────────────────────────────────────────

  function validate(): boolean {
    const newErrors: FormErrors = {};

    if (!form.name.trim()) {
      newErrors.name = 'O nome do produto é obrigatório.';
    } else if (form.name.trim().length < 3) {
      newErrors.name = 'O nome deve ter ao menos 3 caracteres.';
    }

    if (form.price <= 0) {
      newErrors.price = 'O preço deve ser maior que zero.';
    }

    if (!form.description.trim()) {
      newErrors.description = 'A descrição é obrigatória.';
    } else if (form.description.trim().length < 10) {
      newErrors.description = 'A descrição deve ter ao menos 10 caracteres.';
    }

    if (form.stock < 0) {
      newErrors.stock = 'O estoque não pode ser negativo.';
    }

    if (pendingUploads.some((p) => p.status === 'uploading')) {
      newErrors.images = 'Aguarde o término dos uploads antes de salvar.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // ─── Submit ───────────────────────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setErrors({});

    try {
      await atualizarProduto(id, form);
      setProductName(form.name);
      setSaved(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: {
          status?: number;
          data?: { message?: string; errors?: Record<string, string[]> };
        };
      };

      const status = axiosErr?.response?.status;
      const data = axiosErr?.response?.data;

      if (status === 422 && data?.errors) {
        const apiErrors: FormErrors = {};
        for (const [field, messages] of Object.entries(data.errors)) {
          apiErrors[field as keyof FormErrors] = messages[0];
        }
        setErrors(apiErrors);
      } else if (status === 403) {
        setErrors({ global: data?.message ?? 'Sem permissão para editar este produto.' });
      } else if (status === 404) {
        router.replace('/painel/produtos');
      } else {
        setErrors({ global: data?.message ?? 'Ocorreu um erro ao salvar. Tente novamente.' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  // ─── Estados especiais ────────────────────────────────────────────────────

  if (loading) return <FormSkeleton />;

  if (notFound) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link
            href="/painel/produtos"
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Voltar para produtos"
          >
            <IconArrowLeft />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Editar produto</h1>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-12 flex flex-col items-center text-center gap-4">
          <div className="size-14 rounded-full bg-red-50 flex items-center justify-center text-red-400">
            <IconAlertCircle />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Produto não encontrado</h2>
            <p className="mt-1 text-sm text-gray-500">Este produto não existe ou foi removido.</p>
          </div>
          <Link
            href="/painel/produtos"
            className="mt-2 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
          >
            <IconArrowLeft />
            Voltar para produtos
          </Link>
        </div>
      </div>
    );
  }

  const totalImages = form.images.length + pendingUploads.length;

  // ─── UI ───────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex items-center gap-4">
        <Link
          href="/painel/produtos"
          className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          aria-label="Voltar para produtos"
        >
          <IconArrowLeft />
        </Link>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 truncate">
            {productName || 'Editar produto'}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">Edite os dados do produto</p>
        </div>
      </div>

      {/* Banner de sucesso */}
      {saved && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-3 text-sm">
          <IconCheck />
          <span>Produto atualizado com sucesso.</span>
        </div>
      )}

      {/* Erro global */}
      {errors.global && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm leading-relaxed">
          {errors.global}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Card: Informações básicas */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Informações básicas</h2>

          {/* Nome */}
          <div className="space-y-1.5">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700">
              Nome do produto <span className="text-red-500">*</span>
            </label>
            <input
              id="name"
              type="text"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Ex: Camiseta Básica Feminina"
              maxLength={255}
              className={`w-full px-3 py-2.5 text-sm border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors ${
                errors.name ? 'border-red-400 bg-red-50' : 'border-gray-300'
              }`}
            />
            {errors.name && <p className="text-xs text-red-600">{errors.name}</p>}
          </div>

          {/* Descrição */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                Descrição <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowModalIA(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-md transition-colors"
              >
                <IconSparkles />
                Gerar com IA
              </button>
            </div>
            <textarea
              id="description"
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Descreva o produto: material, tamanhos disponíveis, cores, etc."
              rows={4}
              className={`w-full px-3 py-2.5 text-sm border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors resize-none ${
                errors.description ? 'border-red-400 bg-red-50' : 'border-gray-300'
              }`}
            />
            {errors.description && <p className="text-xs text-red-600">{errors.description}</p>}
          </div>
        </section>

        {/* Card: Tamanhos */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Tamanhos</h2>
            <p className="mt-1 text-xs text-gray-500">Selecione os tamanhos disponíveis para este produto.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {TAMANHOS_PREDEFINIDOS.map((size) => {
              const selected = form.sizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => {
                    handleChange(
                      'sizes',
                      selected
                        ? form.sizes.filter((s) => s !== size)
                        : [...form.sizes, size],
                    );
                  }}
                  className={`px-3 py-1.5 text-sm font-medium rounded-lg border transition-colors ${
                    selected
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white border-gray-300 text-gray-700 hover:border-indigo-400 hover:text-indigo-600'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>

          {form.sizes.length > 0 && (
            <p className="text-xs text-gray-500">
              Selecionados: <span className="font-medium text-gray-700">{form.sizes.join(', ')}</span>
            </p>
          )}
        </section>

        {/* Card: Preço e estoque */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Preço e estoque</h2>

          <div className="grid grid-cols-2 gap-4">
            {/* Preço */}
            <div className="space-y-1.5">
              <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                Preço (R$) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 select-none">R$</span>
                <input
                  id="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price === 0 ? '' : form.price}
                  onChange={(e) => handleChange('price', parseFloat(e.target.value) || 0)}
                  placeholder="0,00"
                  className={`w-full pl-9 pr-3 py-2.5 text-sm border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors ${
                    errors.price ? 'border-red-400 bg-red-50' : 'border-gray-300'
                  }`}
                />
              </div>
              {errors.price && <p className="text-xs text-red-600">{errors.price}</p>}
            </div>

            {/* Estoque */}
            <div className="space-y-1.5">
              <label htmlFor="stock" className="block text-sm font-medium text-gray-700">
                Estoque (un.)
              </label>
              <input
                id="stock"
                type="number"
                min="0"
                step="1"
                value={form.stock === 0 ? '' : form.stock}
                onChange={(e) => handleChange('stock', parseInt(e.target.value) || 0)}
                placeholder="0"
                className={`w-full px-3 py-2.5 text-sm border rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors ${
                  errors.stock ? 'border-red-400 bg-red-50' : 'border-gray-300'
                }`}
              />
              {errors.stock && <p className="text-xs text-red-600">{errors.stock}</p>}
            </div>
          </div>
        </section>

        {/* Card: Imagens */}
        <section className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">Imagens</h2>
              <p className="mt-1 text-xs text-gray-500">A primeira imagem será usada como capa no catálogo.</p>
            </div>
            {totalImages > 0 && (
              <span className="shrink-0 text-xs text-gray-400 font-medium mt-1">
                {totalImages} {totalImages === 1 ? 'imagem' : 'imagens'}
              </span>
            )}
          </div>

          {/* Botões de ação */}
          <div className="flex flex-col sm:flex-row gap-2">
            {/* Upload de arquivo */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-lg transition-colors"
            >
              <IconUpload />
              Enviar do computador
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={handleFileChange}
            />
          </div>

          {/* Campo de URL */}
          <div className="space-y-1">
            <p className="text-xs text-gray-500">Ou cole uma URL:</p>
            <ImageUrlInput onAdd={handleAddImageUrl} />
          </div>

          {errors.images && <p className="text-xs text-red-600">{errors.images}</p>}

          {/* Grid de imagens */}
          {totalImages > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
              {form.images.map((url, index) => (
                <ImagePreview
                  key={`${url}-${index}`}
                  url={url}
                  onRemove={() => handleRemoveImage(index)}
                />
              ))}
              {pendingUploads.map((item) => (
                <UploadingCard
                  key={item.uid}
                  item={item}
                  onRetry={() => handleRetryUpload(item)}
                  onCancel={() => handleCancelUpload(item.uid)}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 border-2 border-dashed border-gray-200 rounded-xl text-gray-400">
              <IconImage />
              <p className="mt-2 text-sm">Nenhuma imagem adicionada</p>
              <p className="text-xs mt-0.5">Envie do computador ou cole uma URL</p>
            </div>
          )}
        </section>

        {/* Card: Visibilidade */}
        <section className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Produto ativo</h2>
              <p className="mt-0.5 text-xs text-gray-500">
                Quando ativo, o produto aparece no catálogo público da loja.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.active}
              onClick={() => handleChange('active', !form.active)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                form.active ? 'bg-indigo-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  form.active ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Ações */}
        <div className="flex items-center justify-between pb-6">
          <Link
            href="/painel/produtos"
            className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors"
          >
            Voltar
          </Link>

          <button
            type="submit"
            disabled={submitting || pendingUploads.some((p) => p.status === 'uploading')}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <svg className="size-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Salvando…
              </>
            ) : (
              'Salvar alterações'
            )}
          </button>
        </div>
      </form>

      {/* Modal de geração de conteúdo com IA */}
      {showModalIA && (
        <ModalGerarConteudo
          product_id={id}
          onAplicar={(legenda) => {
            handleChange('description', legenda);
          }}
          onFechar={() => setShowModalIA(false)}
        />
      )}
    </div>
  );
}
