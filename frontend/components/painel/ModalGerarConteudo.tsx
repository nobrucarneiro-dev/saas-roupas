'use client';

import { useState } from 'react';
import { gerarConteudo, type GerarConteudoRequest } from '@/services/conteudo';
import { isAxiosError } from 'axios';

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconSparkles() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  );
}

function IconX() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function IconRefresh() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-4">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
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

// ─── Props ────────────────────────────────────────────────────────────────────

interface ModalGerarConteudoProps {
  product_id: string;
  onAplicar: (legenda: string) => void;
  onFechar: () => void;
}

// ─── Componente ───────────────────────────────────────────────────────────────

export default function ModalGerarConteudo({
  product_id,
  onAplicar,
  onFechar,
}: ModalGerarConteudoProps) {
  const [tipo, setTipo] = useState<GerarConteudoRequest['tipo']>('post_instagram');
  const [tom, setTom] = useState<GerarConteudoRequest['tom']>('profissional');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<{
    legenda: string;
    hashtags: string[];
    copy_anuncio: string;
    cta: string;
  } | null>(null);
  const [erro, setErro] = useState<string>('');

  const handleGerar = async () => {
    setLoading(true);
    setErro('');
    setResultado(null);

    try {
      const dados = await gerarConteudo({ product_id, tipo, tom });
      setResultado(dados);
    } catch (err: unknown) {
      // Tratamento de erros específicos
      if (isAxiosError<{ message?: string }>(err) && err.response?.status === 422) {
        const mensagem = err.response.data?.message || '';
        
        if (mensagem.includes('plano plus') || mensagem.includes('Disponível apenas')) {
          setErro('⚡ Esta funcionalidade está disponível apenas no plano Plus. Faça upgrade para gerar conteúdo com IA!');
        } else if (mensagem.includes('Limite mensal') || mensagem.includes('limite')) {
          setErro('📊 Você atingiu o limite mensal de gerações de conteúdo. Aguarde a renovação do seu plano ou faça upgrade!');
        } else {
          setErro(mensagem || 'Erro ao gerar conteúdo. Verifique os dados e tente novamente.');
        }
      } else {
        setErro('Erro ao gerar conteúdo. Tente novamente mais tarde.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAplicar = () => {
    if (resultado) {
      onAplicar(resultado.legenda);
      onFechar();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-purple-100 rounded-lg">
              <IconSparkles />
            </div>
            <h2 className="text-lg font-semibold text-gray-900">Gerar Conteúdo com IA</h2>
          </div>
          <button
            onClick={onFechar}
            className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Fechar"
          >
            <IconX />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Formulário de configuração */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tipo de conteúdo */}
            <div>
              <label htmlFor="tipo" className="block text-sm font-medium text-gray-700 mb-1">
                Tipo de Conteúdo
              </label>
              <select
                id="tipo"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as GerarConteudoRequest['tipo'])}
                disabled={loading}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
              >
                <option value="post_instagram">Post Instagram</option>
                <option value="story">Story</option>
                <option value="anuncio_meta">Anúncio Meta</option>
              </select>
            </div>

            {/* Tom */}
            <div>
              <label htmlFor="tom" className="block text-sm font-medium text-gray-700 mb-1">
                Tom
              </label>
              <select
                id="tom"
                value={tom}
                onChange={(e) => setTom(e.target.value as GerarConteudoRequest['tom'])}
                disabled={loading}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-500"
              >
                <option value="divertido">Divertido</option>
                <option value="profissional">Profissional</option>
                <option value="urgente">Urgente</option>
                <option value="informativo">Informativo</option>
              </select>
            </div>
          </div>

          {/* Botão Gerar */}
          <div>
            <button
              onClick={handleGerar}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <svg className="size-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>Gerando...</span>
                </>
              ) : (
                <>
                  <IconSparkles />
                  <span>Gerar Conteúdo</span>
                </>
              )}
            </button>
          </div>

          {/* Erro */}
          {erro && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800">{erro}</p>
            </div>
          )}

          {/* Resultado */}
          {resultado && (
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Resultado Gerado</h3>
                <button
                  onClick={handleGerar}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-md transition-colors disabled:opacity-50"
                >
                  <IconRefresh />
                  <span>Gerar Novamente</span>
                </button>
              </div>

              {/* Legenda */}
              <div>
                <h4 className="text-xs font-medium text-gray-700 mb-1">Legenda:</h4>
                <p className="text-sm text-gray-900 whitespace-pre-wrap">{resultado.legenda}</p>
              </div>

              {/* Hashtags */}
              {resultado.hashtags.length > 0 && (
                <div>
                  <h4 className="text-xs font-medium text-gray-700 mb-1">Hashtags:</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {resultado.hashtags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Copy de Anúncio */}
              {resultado.copy_anuncio && (
                <div>
                  <h4 className="text-xs font-medium text-gray-700 mb-1">Copy de Anúncio:</h4>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">{resultado.copy_anuncio}</p>
                </div>
              )}

              {/* CTA */}
              {resultado.cta && (
                <div>
                  <h4 className="text-xs font-medium text-gray-700 mb-1">Call to Action (CTA):</h4>
                  <p className="text-sm text-gray-900 font-medium">{resultado.cta}</p>
                </div>
              )}

              {/* Botão Aplicar */}
              <div className="pt-2">
                <button
                  onClick={handleAplicar}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
                >
                  <IconCheck />
                  <span>Aplicar Legenda à Descrição</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
