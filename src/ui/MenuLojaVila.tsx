import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  CATALOGO_ITENS,
  calcularCapacidadeMochila,
  contarItemNaMochila,
  jogadorPossuiItem,
  type EstadoInventario,
  type TipoItemId,
} from '../jogo/inventarioLogica';
import {
  GRUPOS_ORGANIZACAO_ITENS,
  agruparPorCategoriaAplicacao,
  classificarGrupoItem,
  obterAplicacaoItem,
} from '../jogo/organizacaoItensLogica';
import {
  OFERTAS_LOJA_VILA,
  QTD_POR_MOEDA_LOTE_MINIMO,
  calcularValorVendaItem,
  contarMoedas,
  ehItemVendaLoteMinimo,
  type OfertaLojaVila,
  type OrigemOfertaLoja,
} from '../jogo/iaVilaLogica';
import type { OfertaLegumeLoja } from '../jogo/plantacaoVilaLogica';
import {
  GradeItensPadrao,
  PainelDetalhesItemPadrao,
  SlotItemPadrao,
} from './GradeItensPadrao';
import { IconeItem } from './IconeItem';

interface MenuLojaVilaProps {
  inventario: EstadoInventario;
  nivelVila?: number;
  nomeVila?: string;
  tituloCustomizado?: string;
  avisoTopo?: string;
  somenteCompra?: boolean;
  semRolagem?: boolean;
  ofertas?: ReadonlyArray<OfertaLojaVila>;
  ofertasLegumes?: readonly OfertaLegumeLoja[];
  esgotadosIds?: ReadonlySet<string>;
  precosOriginais?: ReadonlyMap<string, number>;
  onComprar: (ofertaId: string) => { sucesso: boolean; mensagem: string };
  onVender: (slotIdx: number, quantidade: number) => { sucesso: boolean; mensagem: string };
  onFechar: () => void;
}

type FiltroCompra = 'todos' | 'recursos' | 'criacao' | 'estacoes';

interface OfertaCompraUnificada {
  id: string;
  itemId: TipoItemId;
  quantidade: number;
  precoMoedas: number;
  custoMateriais?: number;
  origem?: OrigemOfertaLoja;
  estacaoOrigem?: TipoItemId;
  ingredientesReceita?: ReadonlyArray<{ itemId: TipoItemId; quantidade: number }>;
  descricaoExtra?: string;
  estoqueTexto?: string;
  esgotado: boolean;
  bolsaJaLiberada: boolean;
  precoOriginal?: number;
}

const SLOTS_GRADE_MIN_COMPRA = 18;
const SLOTS_GRADE_MIN_VENDA = 18;

const FILTROS_COMPRA: ReadonlyArray<{ id: FiltroCompra; label: string }> = [
  { id: 'todos', label: 'Todos' },
  { id: 'recursos', label: 'Recursos' },
  { id: 'criacao', label: 'Criação' },
  { id: 'estacoes', label: 'Estações' },
];

function formatarNumeroMoeda(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace('.', ',');
}

function textoOrigemOferta(oferta: OfertaCompraUnificada): string {
  if (oferta.origem === 'fazenda') return 'Fazenda da vila';
  if (oferta.origem === 'basico') {
    return oferta.itemId === 'pao' ? 'Alimento inicial (Nível 1+)' : 'Recurso básico (Nível 1+)';
  }
  if (oferta.origem === 'nivel_4') return 'Recurso liberado no Nível 4';
  if (oferta.origem === 'nivel_6') return 'Metal/minério liberado no Nível 6';
  if (oferta.origem === 'criacao_simples') return 'Criação simples (Nível 1+)';
  if (oferta.origem === 'estacao') {
    const nomeEst = oferta.estacaoOrigem ? CATALOGO_ITENS[oferta.estacaoOrigem].nome : 'Estação';
    return `Estação na vila: ${nomeEst}`;
  }
  return 'Especial da vila';
}

function correspondeFiltro(oferta: OfertaCompraUnificada, filtro: FiltroCompra): boolean {
  if (filtro === 'todos') return true;
  if (filtro === 'recursos') {
    return (
      oferta.origem === 'basico' ||
      oferta.origem === 'nivel_4' ||
      oferta.origem === 'nivel_6' ||
      oferta.origem === 'fazenda'
    );
  }
  if (filtro === 'criacao') {
    return oferta.origem === 'criacao_simples' || oferta.origem === 'especial';
  }
  return oferta.origem === 'estacao';
}

export const MenuLojaVila: React.FC<MenuLojaVilaProps> = ({
  inventario,
  nivelVila = 1,
  nomeVila,
  tituloCustomizado,
  avisoTopo,
  somenteCompra = false,
  semRolagem = false,
  ofertas = OFERTAS_LOJA_VILA,
  ofertasLegumes = [],
  esgotadosIds,
  precosOriginais,
  onComprar,
  onVender,
  onFechar,
}) => {
  const [aba, setAba] = useState<'comprar' | 'vender'>('comprar');
  const [filtroCompra, setFiltroCompra] = useState<FiltroCompra>('todos');
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const moedas = contarMoedas(inventario);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyE') {
        e.preventDefault();
        onFechar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onFechar]);

  const todasOfertasCompra: OfertaCompraUnificada[] = [
    ...ofertasLegumes.map((oferta) => ({
      id: oferta.id,
      itemId: oferta.itemId,
      quantidade: 1,
      precoMoedas: oferta.precoMoedas,
      origem: 'fazenda' as const,
      descricaoExtra: 'Colheita fresca da fazenda da vila.',
      estoqueTexto: `${oferta.estoqueRestante}/${oferta.estoqueMax} hoje`,
      esgotado: oferta.estoqueRestante <= 0,
      bolsaJaLiberada: false,
    })),
    ...ofertas.map((oferta) => {
      const bolsaJaLiberada =
        oferta.itemId === 'bolsa_mercador_15' &&
        (calcularCapacidadeMochila(inventario).slotsMax >= 18 ||
          jogadorPossuiItem(inventario, 'bolsa_mercador_15'));
      return {
        id: oferta.id,
        itemId: oferta.itemId,
        quantidade: oferta.quantidade,
        precoMoedas: oferta.precoMoedas,
        custoMateriais: oferta.custoMateriais,
        origem: oferta.origem,
        estacaoOrigem: oferta.estacaoOrigem,
        ingredientesReceita: oferta.ingredientesReceita,
        esgotado: Boolean(esgotadosIds?.has(oferta.id)),
        bolsaJaLiberada,
        precoOriginal: precosOriginais?.get(oferta.id),
      };
    }),
  ];

  const ofertasCompra = useMemo(
    () => todasOfertasCompra.filter((o) => correspondeFiltro(o, filtroCompra)),
    [todasOfertasCompra, filtroCompra],
  );
  const gruposCompra = useMemo(
    () => agruparPorCategoriaAplicacao(ofertasCompra, (o) => o.itemId),
    [ofertasCompra],
  );
  const qtdEstacoes = todasOfertasCompra.filter((o) => o.origem === 'estacao').length;

  const itensVendaveis = useMemo(
    () =>
      inventario.mochila
        .map((slot, idx) => ({ slot, idx }))
        .filter((x): x is { slot: NonNullable<EstadoInventario['mochila'][number]>; idx: number } =>
          Boolean(x.slot && x.slot.itemId !== 'moeda'),
        ),
    [inventario.mochila],
  );
  const gruposVenda = useMemo(
    () => agruparPorCategoriaAplicacao(itensVendaveis, (v) => v.slot.itemId),
    [itensVendaveis],
  );

  const ofertaAtiva =
    aba === 'comprar'
      ? (ofertasCompra.find((o) => o.id === selecionadoId) ?? gruposCompra[0]?.itens[0] ?? null)
      : null;

  const vendavelAtivo =
    aba === 'vender'
      ? (itensVendaveis.find((v) => String(v.idx) === selecionadoId) ?? gruposVenda[0]?.itens[0] ?? null)
      : null;

  const colunasCompra = semRolagem && ofertasCompra.length <= 3 ? 3 : 7;

  const tituloLoja =
    tituloCustomizado ??
    (nomeVila ? `Loja · ${nomeVila} · Nível ${nivelVila}` : `Loja da Vila · Nível ${nivelVila}`);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 pt-3 pb-28"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        onFechar();
      }}
    >
      <div className="flex max-h-[calc(100vh-128px)] w-full max-w-[min(97vw,1080px)] flex-col overflow-hidden rounded-2xl border border-amber-300/30 bg-[#0e161e]/96 text-slate-100 shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0b1219]/90 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-semibold tracking-wide text-[#f4c668]">
              {tituloLoja}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-200 tabular-nums">
              <IconeItem itemId="moeda" className="h-4 w-4" />
              {moedas} {moedas === 1 ? 'moeda' : 'moedas'}
            </span>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar loja"
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:border-[#f4c668]/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Abas Comprar / Vender + filtros */}
        {!somenteCompra && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#121c26]/90 px-5 py-2.5">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAba('comprar');
                  setSelecionadoId(null);
                  setFeedback('');
                }}
                className={`rounded-lg border px-4 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  aba === 'comprar'
                    ? 'border-[#f4c668] bg-[#f4c668]/20 text-[#f4c668]'
                    : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Comprar ({todasOfertasCompra.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setAba('vender');
                  setSelecionadoId(null);
                  setFeedback('');
                }}
                className={`rounded-lg border px-4 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  aba === 'vender'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Vender ({itensVendaveis.length})
              </button>
            </div>

            {aba === 'comprar' && (
              <div className="flex gap-1.5">
                {FILTROS_COMPRA.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setFiltroCompra(f.id);
                      setSelecionadoId(null);
                      setFeedback('');
                    }}
                    className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap ${
                      filtroCompra === f.id
                        ? 'border-amber-300/60 bg-amber-400/15 text-amber-200'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f.id === 'estacoes' ? `${f.label} (${qtdEstacoes})` : f.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {avisoTopo && (
          <div className="border-b border-amber-300/20 bg-[#1b1420]/90 px-5 py-2.5 text-center text-xs italic text-amber-200">
            &ldquo;{avisoTopo}&rdquo;
          </div>
        )}

        {/* Grades Y×Y agrupadas por categoria e aplicação (somente ícones e quantidades nos slots) */}
        <div className={semRolagem ? 'space-y-3 p-4' : 'scroll-fino min-h-0 flex-1 space-y-3 overflow-y-auto p-4'}>
          {aba === 'comprar' ? (
            gruposCompra.length > 0 ? (
              gruposCompra.map((grupo) => {
                const slotsVaziosGrupo =
                  gruposCompra.length === 1
                    ? Math.max(
                        0,
                        (semRolagem
                          ? Math.max(colunasCompra, Math.ceil(grupo.itens.length / colunasCompra) * colunasCompra)
                          : Math.max(SLOTS_GRADE_MIN_COMPRA, Math.ceil(grupo.itens.length / 7) * 7)) -
                          grupo.itens.length,
                      )
                    : 0;
                return (
                  <section key={grupo.id}>
                    <div className="mb-1.5 flex items-center justify-between border-b border-white/10 pb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-200/90">
                        {grupo.nome}
                      </span>
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {grupo.itens.length} {grupo.itens.length === 1 ? 'oferta' : 'ofertas'}
                      </span>
                    </div>
                    <GradeItensPadrao colunas={colunasCompra}>
                      {grupo.itens.map((oferta) => {
                        const podePagar = moedas >= oferta.precoMoedas;
                        const indisponivel = oferta.esgotado || oferta.bolsaJaLiberada || !podePagar;
                        return (
                          <SlotItemPadrao
                            key={oferta.id}
                            itemId={oferta.itemId}
                            quantidade={contarItemNaMochila(inventario, oferta.itemId)}
                            selecionado={ofertaAtiva?.id === oferta.id}
                            indisponivel={indisponivel}
                            tamanhoIconeClassName="h-10 w-10"
                            onClick={() => {
                              setSelecionadoId(oferta.id);
                              setFeedback('');
                            }}
                          />
                        );
                      })}
                      {Array.from({ length: slotsVaziosGrupo }, (_, i) => (
                        <SlotItemPadrao key={`vazio-c-${grupo.id}-${i}`} itemId={null} />
                      ))}
                    </GradeItensPadrao>
                  </section>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-slate-500">
                Nenhuma oferta disponível nesta categoria.
              </div>
            )
          ) : gruposVenda.length > 0 ? (
            gruposVenda.map((grupo) => {
              const slotsVaziosGrupo =
                gruposVenda.length === 1
                  ? Math.max(
                      0,
                      Math.max(SLOTS_GRADE_MIN_VENDA, Math.ceil(grupo.itens.length / 7) * 7) -
                        grupo.itens.length,
                    )
                  : 0;
              return (
                <section key={grupo.id}>
                  <div className="mb-1.5 flex items-center justify-between border-b border-white/10 pb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-200/90">
                      {grupo.nome}
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {grupo.itens.length} {grupo.itens.length === 1 ? 'item' : 'itens'}
                    </span>
                  </div>
                  <GradeItensPadrao colunas={7}>
                    {grupo.itens.map((entry) => {
                      const loteMin = ehItemVendaLoteMinimo(entry.slot.itemId);
                      const semLote = loteMin && entry.slot.quantidade < QTD_POR_MOEDA_LOTE_MINIMO;
                      return (
                        <SlotItemPadrao
                          key={`${entry.idx}-${entry.slot.itemId}`}
                          itemId={entry.slot.itemId}
                          quantidade={entry.slot.quantidade}
                          selecionado={vendavelAtivo?.idx === entry.idx}
                          indisponivel={semLote}
                          tamanhoIconeClassName="h-10 w-10"
                          onClick={() => {
                            setSelecionadoId(String(entry.idx));
                            setFeedback('');
                          }}
                        />
                      );
                    })}
                    {Array.from({ length: slotsVaziosGrupo }, (_, i) => (
                      <SlotItemPadrao key={`vazio-v-${grupo.id}-${i}`} itemId={null} />
                    ))}
                  </GradeItensPadrao>
                </section>
              );
            })
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              Você não tem itens para vender na mochila.
            </div>
          )}
        </div>

        {/* Painel inferior obrigatório: todas as informações e botões de compra/venda */}
        <div className="shrink-0 px-4 pb-3.5">
          <PainelDetalhesItemPadrao alturaClassName="min-h-[156px] max-h-[192px]">
            {aba === 'comprar' ? (
              ofertaAtiva ? (() => {
                const def = CATALOGO_ITENS[ofertaAtiva.itemId];
                const podePagar = moedas >= ofertaAtiva.precoMoedas;
                const desabilitado =
                  ofertaAtiva.esgotado || ofertaAtiva.bolsaJaLiberada || !podePagar;
                const resumoIngredientes =
                  ofertaAtiva.ingredientesReceita && ofertaAtiva.ingredientesReceita.length > 0
                    ? ofertaAtiva.ingredientesReceita
                        .map((ing) => `${ing.quantidade}× ${CATALOGO_ITENS[ing.itemId].nome}`)
                        .join(' + ')
                    : null;
                return (
                  <div className="flex h-full flex-col justify-between gap-2">
                    <div className="flex items-start gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                        <IconeItem itemId={def.id} className="h-11 w-11" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-base font-semibold text-slate-100">
                            {ofertaAtiva.quantidade > 1 ? `${ofertaAtiva.quantidade}× ` : ''}
                            {def.nome}
                          </span>
                          <span className="text-xs text-slate-400">
                            {GRUPOS_ORGANIZACAO_ITENS[classificarGrupoItem(def.id)].nome} ·{' '}
                            {obterAplicacaoItem(def.id)} ·{' '}
                            {textoOrigemOferta(ofertaAtiva)}
                            {ofertaAtiva.estoqueTexto ? ` · ${ofertaAtiva.estoqueTexto}` : ''}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300">
                          {ofertaAtiva.descricaoExtra ?? def.descricao}
                        </p>
                        {ofertaAtiva.custoMateriais !== undefined && (
                          <p className="mt-1 text-[11px] text-amber-200/85 tabular-nums">
                            {resumoIngredientes
                              ? `Receita (${resumoIngredientes}): ${formatarNumeroMoeda(ofertaAtiva.custoMateriais)} + 100% = ${ofertaAtiva.precoMoedas}`
                              : `Base de venda: ${formatarNumeroMoeda(ofertaAtiva.custoMateriais)} + 100% = ${ofertaAtiva.precoMoedas}`}
                          </p>
                        )}
                        {feedback && (
                          <p className="mt-1 text-xs font-medium text-amber-200">{feedback}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2.5">
                      <div className="flex items-center gap-2 text-sm font-semibold text-amber-200 tabular-nums">
                        <IconeItem itemId="moeda" className="h-5 w-5" />
                        <span>
                          Preço: {ofertaAtiva.precoMoedas}{' '}
                          {ofertaAtiva.precoMoedas === 1 ? 'moeda' : 'moedas'}
                        </span>
                        {ofertaAtiva.precoOriginal !== undefined && ofertaAtiva.precoOriginal > ofertaAtiva.precoMoedas && (
                          <span className="text-xs font-normal text-slate-400 line-through">
                            {ofertaAtiva.precoOriginal}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={desabilitado}
                        title={
                          ofertaAtiva.bolsaJaLiberada
                            ? 'Você já tem até 18 slots liberados'
                            : undefined
                        }
                        onClick={() => {
                          const res = onComprar(ofertaAtiva.id);
                          setFeedback(res.mensagem);
                        }}
                        className={`rounded-lg border px-4 py-2 text-xs font-semibold transition whitespace-nowrap ${
                          ofertaAtiva.bolsaJaLiberada
                            ? 'cursor-not-allowed border-emerald-500/40 bg-emerald-900/50 text-emerald-200'
                            : ofertaAtiva.esgotado || !podePagar
                              ? 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                              : 'border-[#f4c668]/55 bg-[#f4c668]/20 text-[#f4c668] hover:bg-[#f4c668]/30'
                        }`}
                      >
                        {ofertaAtiva.bolsaJaLiberada
                          ? 'Já liberada (até 18 slots)'
                          : ofertaAtiva.esgotado
                            ? somenteCompra
                              ? 'Comprado'
                              : 'Esgotado hoje'
                            : !podePagar
                              ? 'Moedas insuficientes'
                              : `Comprar (${ofertaAtiva.precoMoedas})`}
                      </button>
                    </div>
                  </div>
                );
              })() : (
                <div className="py-10 text-center text-xs text-slate-500">
                  {filtroCompra === 'estacoes'
                    ? 'Construa bancadas, fornos ou forjas dentro do perímetro da vila para liberar novos itens aqui.'
                    : 'Nenhuma oferta disponível nesta categoria.'}
                </div>
              )
            ) : vendavelAtivo ? (() => {
              const { slot, idx } = vendavelAtivo;
              const def = CATALOGO_ITENS[slot.itemId];
              const loteMin = ehItemVendaLoteMinimo(slot.itemId);
              const valorUnit = calcularValorVendaItem(slot.itemId);
              const lotesDisp = loteMin
                ? Math.floor(slot.quantidade / QTD_POR_MOEDA_LOTE_MINIMO)
                : 0;
              const qtdLoteTotal = lotesDisp * QTD_POR_MOEDA_LOTE_MINIMO;
              const total = loteMin ? lotesDisp : valorUnit * slot.quantidade;

              return (
                <div className="flex h-full flex-col justify-between gap-2.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                      <IconeItem itemId={def.id} className="h-11 w-11" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-base font-semibold text-slate-100">{def.nome}</span>
                        <span className="text-xs text-slate-400 tabular-nums">
                          {GRUPOS_ORGANIZACAO_ITENS[classificarGrupoItem(def.id)].nome} ·{' '}
                          {obterAplicacaoItem(def.id)} · Na mochila: {slot.quantidade} un.
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-300 tabular-nums">
                        {loteMin
                          ? `1 moeda a cada ${QTD_POR_MOEDA_LOTE_MINIMO} unidades`
                          : `${valorUnit} ${valorUnit === 1 ? 'moeda' : 'moedas'} por unidade`}
                      </p>
                      {feedback && (
                        <p className="mt-1 text-xs font-medium text-amber-200">{feedback}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                    <span className="text-xs text-slate-400 tabular-nums">
                      Valor máximo disponível: {total} {total === 1 ? 'moeda' : 'moedas'}
                    </span>
                    <div className="flex items-center gap-2">
                      {loteMin ? (
                        <>
                          <button
                            type="button"
                            disabled={lotesDisp < 1}
                            onClick={() => {
                              const res = onVender(idx, QTD_POR_MOEDA_LOTE_MINIMO);
                              setFeedback(res.mensagem);
                            }}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                              lotesDisp >= 1
                                ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                                : 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                            }`}
                          >
                            {lotesDisp >= 1
                              ? `Vender ${QTD_POR_MOEDA_LOTE_MINIMO} (+1)`
                              : `Mín. ${QTD_POR_MOEDA_LOTE_MINIMO} un.`}
                          </button>
                          {lotesDisp >= 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = onVender(idx, qtdLoteTotal);
                                setFeedback(res.mensagem);
                              }}
                              className="rounded-lg border border-emerald-400/45 bg-emerald-950/70 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-900 whitespace-nowrap"
                            >
                              Tudo ({qtdLoteTotal}) (+{total})
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const res = onVender(idx, 1);
                              setFeedback(res.mensagem);
                            }}
                            className="rounded-lg border border-emerald-400/55 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 whitespace-nowrap"
                          >
                            Vender 1 (+{valorUnit})
                          </button>
                          {slot.quantidade > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = onVender(idx, slot.quantidade);
                                setFeedback(res.mensagem);
                              }}
                              className="rounded-lg border border-emerald-400/45 bg-emerald-950/70 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-900 whitespace-nowrap"
                            >
                              Tudo (+{total})
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })() : (
              <div className="py-10 text-center text-xs text-slate-400">
                Você não tem itens para vender na mochila.
              </div>
            )}
          </PainelDetalhesItemPadrao>
        </div>
      </div>
    </div>
  );
};
