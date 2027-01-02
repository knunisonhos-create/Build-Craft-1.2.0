import { useMemo, useState } from 'react';
import { Flame, Hammer, CheckCircle2, AlertTriangle, Minus, Plus, X } from 'lucide-react';
import {
  CATALOGO_ITENS,
  LABEL_CATEGORIA_ECONOMIA,
  type EstadoInventario,
  type TipoItemId,
} from '../jogo/inventarioLogica';
import {
  GRUPOS_ORGANIZACAO_ITENS,
  agruparPorCategoriaAplicacao,
  classificarGrupoItem,
  obterAplicacaoItem,
  type GrupoOrganizacaoItemId,
} from '../jogo/organizacaoItensLogica';
import {
  contarItemComBaus,
  jogadorPossuiItemComBaus,
  type BauProximoDados,
} from '../jogo/bausProximosLogica';
import {
  TEMPO_PRODUCAO_ESTACAO_MS,
  contarProntosEstacao,
  encontrarReceitaEstacaoPorId,
  maxFabricavelNaForja,
  obterListaProntosEstacao,
  obterMarteloDoJogador,
  obterReceitasForja,
  podeFabricarNaForja,
  type ReceitaForja,
  type TipoForja,
} from '../jogo/recursosForjasLogica';
import {
  GradeItensPadrao,
  PainelDetalhesItemPadrao,
  SlotItemPadrao,
} from './GradeItensPadrao';
import { IconeItem } from './IconeItem';
import { PainelSaidaEstacao } from './PainelSaidaEstacao';

export interface EstadoForjaDados {
  id: string;
  tipo: TipoForja;
  x: number;
  y: number;
  z: number;
  yaw: number;
  filaRestante?: number;
  progressoMs?: number;
  receitaId?: string;
  prontosPorItem?: Partial<Record<TipoItemId, number>>;
}

interface MenuForjaProps {
  forja: EstadoForjaDados;
  inventario: EstadoInventario;
  bausProximos?: ReadonlyArray<BauProximoDados>;
  onForjar: (receita: ReceitaForja) => { ok: boolean; erro?: string };
  onIniciarMesa?: (
    forjaId: string,
    receita: ReceitaForja,
    quantidade: number,
  ) => { ok: boolean; erro?: string };
  onColetarProntosMesa?: (forjaId: string) => { ok: boolean; erro?: string; coletado?: number };
  onFechar: () => void;
  custoZero?: boolean;
}

export function MenuForja({
  forja,
  inventario,
  bausProximos = [],
  onForjar,
  onIniciarMesa,
  onColetarProntosMesa,
  onFechar,
  custoZero = false,
}: MenuForjaProps) {
  const ehCulinaria = forja.tipo === 'bancada_culinaria';
  const ehFornoProf = forja.tipo === 'forno_tijolos_profissional';
  const ehMesaArtesanato = forja.tipo === 'mesa_artesanato';
  const ehMesaEncantamento = forja.tipo === 'mesa_encantamento';
  const ehBarrilFermentacao = forja.tipo === 'barril_fermentacao';
  const ehBancadaAlquimia = forja.tipo === 'bancada_alquimia';
  const ehBancadaMagia = forja.tipo === 'bancada_magia';
  const ehMesa =
    ehMesaArtesanato ||
    ehMesaEncantamento ||
    ehCulinaria ||
    ehFornoProf ||
    ehBarrilFermentacao ||
    ehBancadaAlquimia ||
    ehBancadaMagia;
  const [aba, setAba] = useState<'fundicao' | 'forja'>(ehMesa ? 'forja' : 'fundicao');
  const [abaCulinaria, setAbaCulinaria] = useState<'culinaria' | 'fermentacao' | 'magia'>('culinaria');
  const [filtroGrupo, setFiltroGrupo] = useState<'todos' | GrupoOrganizacaoItemId>('todos');
  const [receitaSelId, setReceitaSelId] = useState<string | null>(null);
  const [saidaSelId, setSaidaSelId] = useState<TipoItemId | null>(null);
  const [qtdFila, setQtdFila] = useState(1);
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean } | null>(null);

  const temBarrilFermentacao = jogadorPossuiItemComBaus(inventario, bausProximos, 'barril_fermentacao');
  const temBancadaMagia = jogadorPossuiItemComBaus(inventario, bausProximos, 'bancada_magia');
  const ehFerro = forja.tipo === 'forja_ferro';
  const receitasBase = useMemo(
    () =>
      ehCulinaria
        ? obterReceitasForja(
            abaCulinaria === 'fermentacao'
              ? 'barril_fermentacao'
              : abaCulinaria === 'magia'
                ? 'bancada_magia'
                : 'bancada_culinaria',
          )
        : ehMesa
          ? obterReceitasForja(forja.tipo)
          : obterReceitasForja(forja.tipo).filter((r) => r.categoriaForja === aba),
    [ehCulinaria, abaCulinaria, ehMesa, forja.tipo, aba],
  );
  const gruposTodos = useMemo(
    () => agruparPorCategoriaAplicacao(receitasBase, (r) => r.resultadoId),
    [receitasBase],
  );
  const filtroGrupoEfetivo =
    filtroGrupo !== 'todos' && gruposTodos.some((g) => g.id === filtroGrupo) ? filtroGrupo : 'todos';
  const gruposVisiveis = useMemo(
    () =>
      filtroGrupoEfetivo === 'todos'
        ? gruposTodos
        : gruposTodos.filter((g) => g.id === filtroGrupoEfetivo),
    [gruposTodos, filtroGrupoEfetivo],
  );
  const receitas = useMemo(
    () => gruposVisiveis.flatMap((g) => g.itens),
    [gruposVisiveis],
  );
  const receitaAtiva = receitas.find((r) => r.id === receitaSelId) ?? receitas[0] ?? null;
  const martelo = obterMarteloDoJogador(inventario, bausProximos);
  const defMartelo = martelo ? CATALOGO_ITENS[martelo] : null;

  const filaRestante = forja.filaRestante ?? 0;
  const progressoMs = forja.progressoMs ?? 0;
  const prontosMapa = forja.prontosPorItem ?? {};
  const prontosLista = obterListaProntosEstacao(prontosMapa);
  const prontosTotal = contarProntosEstacao(prontosMapa);
  const saidaSelecionada = saidaSelId
    ? prontosLista.find((item) => item.itemId === saidaSelId) ?? null
    : null;
  const receitaNaFila = encontrarReceitaEstacaoPorId(forja.receitaId) ?? null;
  const progressoFrac = Math.max(0, Math.min(1, progressoMs / TEMPO_PRODUCAO_ESTACAO_MS));
  const segRestantes = Math.max(0, (TEMPO_PRODUCAO_ESTACAO_MS - progressoMs) / 1000).toFixed(1);

  const maxQtd = receitaAtiva ? maxFabricavelNaForja(inventario, receitaAtiva, { custoZero, bausProximos }) : 0;
  const qtdEfetiva = maxQtd > 0 ? Math.min(Math.max(1, qtdFila), maxQtd) : 1;
  const filaComOutraReceita =
    filaRestante > 0 &&
    Boolean(forja.receitaId) &&
    Boolean(receitaAtiva) &&
    forja.receitaId !== receitaAtiva?.id;

  const verboAcao = ehFornoProf
    ? 'Queimar'
    : ehCulinaria
      ? 'Cozinhar'
      : ehMesaEncantamento
        ? 'Encantar'
        : ehMesaArtesanato
          ? 'Fabricar'
          : aba === 'fundicao'
            ? 'Fundir'
            : 'Forjar';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-3 pt-3 pb-28"
      onContextMenu={(e) => {
        e.preventDefault();
        onFechar();
      }}
    >
      <div className="flex max-h-[calc(100vh-128px)] w-full max-w-[min(97vw,1160px)] flex-row items-stretch justify-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-orange-300/25 bg-[#0e161e]/96 p-4 text-slate-100 shadow-2xl">
          <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-orange-400/35 bg-orange-500/15">
                <IconeItem itemId={forja.tipo} className="h-9 w-9" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold tracking-wide text-[#f4c668]">
                  {ehFornoProf
                    ? 'Forno de Tijolos Profissional'
                    : ehCulinaria
                      ? 'Bancada Culinária'
                      : ehMesaEncantamento
                        ? 'Mesa de Encantamento'
                        : ehMesaArtesanato
                          ? 'Mesa de Artesanato'
                          : ehFerro
                            ? 'Forja de Ferro'
                            : 'Forja de Cobre'}
                </h2>
                <p className="text-xs text-slate-400">
                  {filaRestante > 0 && receitaNaFila
                    ? `Produzindo ${CATALOGO_ITENS[receitaNaFila.resultadoId].nome} · ${filaRestante} na fila · ${segRestantes}s`
                    : ehFornoProf
                      ? 'Queima tijolos e carvão · 2s por produção'
                      : ehCulinaria
                        ? 'Prepara sopas e geleias · 2s por produção'
                        : ehMesaEncantamento
                          ? 'Cria encantamentos de adorno · 2s por produção'
                          : ehMesaArtesanato
                            ? 'Mesa ociosa · 2s por fabricação'
                            : ehFerro
                              ? 'Funde e forja equipamentos Tier 3 · 2s por produção'
                              : 'Funde e forja ferramentas Tier 2 · 2s por produção'}
                  {bausProximos.length > 0
                    ? ` · Usando ${bausProximos.length} ${bausProximos.length === 1 ? 'baú próximo' : 'baús próximos'}`
                    : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onFechar}
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:border-[#f4c668]/50 hover:text-white"
              aria-label="Fechar forja"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-3 h-2 w-full shrink-0 overflow-hidden rounded-full bg-black/60">
            <div
              className="h-full bg-gradient-to-r from-amber-600 to-amber-400 transition-[width] duration-100"
              style={{ width: `${filaRestante > 0 ? progressoFrac * 100 : 0}%` }}
            />
          </div>

          {ehCulinaria && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAbaCulinaria('culinaria');
                    setFiltroGrupo('todos');
                    setReceitaSelId(null);
                    setMensagem(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    abaCulinaria === 'culinaria'
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  Culinária e Alquimia
                </button>
                <button
                  type="button"
                  disabled={!temBarrilFermentacao}
                  title={
                    temBarrilFermentacao
                      ? 'Fermentar vinhos, hidromel e sidra'
                      : 'Fabrique um Barril de Fermentação na Mesa de Artesanato para liberar esta aba.'
                  }
                  onClick={() => {
                    if (!temBarrilFermentacao) return;
                    setAbaCulinaria('fermentacao');
                    setFiltroGrupo('todos');
                    setReceitaSelId(null);
                    setMensagem(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    !temBarrilFermentacao
                      ? 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                      : abaCulinaria === 'fermentacao'
                        ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                        : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {temBarrilFermentacao ? 'Barril de Fermentação' : 'Barril (requer item)'}
                </button>
                <button
                  type="button"
                  disabled={!temBancadaMagia}
                  title={
                    temBancadaMagia
                      ? 'Fabricar Altar Lunar e Obelisco de Retorno'
                      : 'Fabrique uma Bancada de Magia na Mesa de Artesanato para liberar esta aba.'
                  }
                  onClick={() => {
                    if (!temBancadaMagia) return;
                    setAbaCulinaria('magia');
                    setFiltroGrupo('todos');
                    setReceitaSelId(null);
                    setMensagem(null);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    !temBancadaMagia
                      ? 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                      : abaCulinaria === 'magia'
                        ? 'border-violet-400 bg-violet-500/20 text-violet-200'
                        : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {temBancadaMagia ? 'Bancada de Magia' : 'Magia (requer item)'}
                </button>
              </div>
            </div>
          )}

          {!ehMesa && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAba('fundicao');
                    setFiltroGrupo('todos');
                    setReceitaSelId(null);
                    setSaidaSelId(null);
                    setMensagem(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                    aba === 'fundicao'
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  Fundir Barras
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAba('forja');
                    setFiltroGrupo('todos');
                    setReceitaSelId(null);
                    setSaidaSelId(null);
                    setMensagem(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                    aba === 'forja'
                      ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Hammer className="h-3.5 w-3.5" />
                  Forjar
                </button>
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs">
                {defMartelo ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                    <span className="text-emerald-200">{defMartelo.nome}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-300" />
                    <span className="text-rose-200">Sem martelo</span>
                  </>
                )}
              </div>
            </div>
          )}

          {gruposTodos.length >= 2 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setFiltroGrupo('todos');
                  setReceitaSelId(null);
                  setMensagem(null);
                }}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap ${
                  filtroGrupoEfetivo === 'todos'
                    ? 'border-[#f4c668]/60 bg-[#f4c668]/15 text-[#f4c668]'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
                }`}
              >
                Todos ({receitasBase.length})
              </button>
              {gruposTodos.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    setFiltroGrupo(g.id);
                    setReceitaSelId(null);
                    setMensagem(null);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition whitespace-nowrap ${
                    filtroGrupoEfetivo === g.id
                      ? 'border-[#f4c668]/60 bg-[#f4c668]/15 text-[#f4c668]'
                      : 'border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {g.nome} ({g.itens.length})
                </button>
              ))}
            </div>
          )}

          {/* Grades Y×Y agrupadas por categoria e aplicação (somente ícone e quantidade nos slots) */}
          <div className="scroll-fino min-h-0 flex-1 space-y-3 overflow-y-auto rounded-lg border border-white/10 bg-[#121c26]/90 p-3">
            {gruposVisiveis.map((grupo) => {
              const slotsVaziosGrupo =
                gruposVisiveis.length === 1
                  ? Math.max(0, Math.max(14, Math.ceil(grupo.itens.length / 7) * 7) - grupo.itens.length)
                  : 0;
              return (
                <section key={grupo.id}>
                  <div className="mb-1.5 flex items-center justify-between border-b border-white/10 pb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-200/90">
                      {grupo.nome}
                    </span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {grupo.itens.length} {grupo.itens.length === 1 ? 'item' : 'itens'}
                    </span>
                  </div>
                  <GradeItensPadrao colunas={7}>
                    {grupo.itens.map((rec) => {
                      const check = podeFabricarNaForja(inventario, rec, { custoZero, bausProximos });
                      return (
                        <SlotItemPadrao
                          key={rec.id}
                          itemId={rec.resultadoId}
                          quantidade={contarItemComBaus(inventario, bausProximos, rec.resultadoId)}
                          selecionado={!saidaSelecionada && receitaAtiva?.id === rec.id}
                          semRecursos={!check.ok}
                          tamanhoIconeClassName="h-10 w-10"
                          ariaLabel={`Receita: ${CATALOGO_ITENS[rec.resultadoId].nome}`}
                          onClick={() => {
                            setSaidaSelId(null);
                            setReceitaSelId(rec.id);
                            setQtdFila(1);
                            setMensagem(null);
                          }}
                        />
                      );
                    })}
                    {Array.from({ length: slotsVaziosGrupo }, (_, i) => (
                      <SlotItemPadrao key={`vazio-${grupo.id}-${i}`} itemId={null} />
                    ))}
                  </GradeItensPadrao>
                </section>
              );
            })}
          </div>

          {/* Painel inferior obrigatório: informações, ingredientes e botão da receita */}
          <PainelDetalhesItemPadrao className="mt-2.5 shrink-0" alturaClassName="min-h-[146px] max-h-[210px]">
            {saidaSelecionada ? (() => {
              const defPronto = CATALOGO_ITENS[saidaSelecionada.itemId];
              return (
                <div className="flex h-full flex-col justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                      <IconeItem itemId={defPronto.id} className="h-11 w-11" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-base font-semibold text-slate-100">
                          {defPronto.nome}
                        </span>
                        <span className="text-xs text-slate-400 tabular-nums">
                          {LABEL_CATEGORIA_ECONOMIA[defPronto.categoriaEconomia]}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300 tabular-nums">
                        Pronto para recolher na saída:{' '}
                        <strong className="text-[#f4c668]">{saidaSelecionada.quantidade} un.</strong>
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {defPronto.descricao}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5 text-xs">
                    <span className={mensagem?.erro ? 'text-rose-300' : 'text-slate-400'}>
                      {mensagem?.texto ?? 'Clique em Pegar na janela lateral para guardar na mochila.'}
                    </span>
                  </div>
                </div>
              );
            })() : receitaAtiva ? (() => {
              const defRes = CATALOGO_ITENS[receitaAtiva.resultadoId];
              const check = podeFabricarNaForja(inventario, receitaAtiva, { custoZero, bausProximos });
              return (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                      <IconeItem itemId={defRes.id} className="h-11 w-11" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-base font-semibold text-slate-100">
                          {defRes.nome}
                        </span>
                        <span className="text-xs text-slate-400 tabular-nums">
                          {GRUPOS_ORGANIZACAO_ITENS[classificarGrupoItem(defRes.id)].nome} ·{' '}
                          {obterAplicacaoItem(defRes.id)}
                          {receitaAtiva.resultadoQtd > 1 ? ` · Produz ${receitaAtiva.resultadoQtd} un.` : ''}
                          {` · 2s por produção · Prontos: ${prontosTotal} un.`}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                        {receitaAtiva.nota || defRes.descricao}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {receitaAtiva.ingredientes.map((ing) => {
                      const tem = contarItemComBaus(inventario, bausProximos, ing.itemId);
                      const req = ing.quantidade * qtdEfetiva;
                      const okIng = custoZero || tem >= req;
                      return (
                        <span
                          key={ing.itemId}
                          className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium tabular-nums ${
                            okIng
                              ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                              : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
                          }`}
                        >
                          <IconeItem itemId={ing.itemId} className="h-8 w-8 shrink-0" />
                          {custoZero
                            ? `0 un. ${CATALOGO_ITENS[ing.itemId].nome} (grátis)`
                            : `${req} un. ${CATALOGO_ITENS[ing.itemId].nome} (${tem}/${req})`}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                    <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#121c26] p-1">
                      <button
                        type="button"
                        onClick={() => setQtdFila((v) => Math.max(1, v - 1))}
                        className="rounded p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
                        aria-label="Diminuir quantidade"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[2rem] text-center text-xs font-bold text-[#f4c668] tabular-nums">
                        {qtdEfetiva}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQtdFila((v) => Math.min(Math.max(1, maxQtd), v + 1))}
                        className="rounded p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
                        aria-label="Aumentar quantidade"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      {maxQtd > 1 && (
                        <button
                          type="button"
                          onClick={() => setQtdFila(maxQtd)}
                          className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-white/20"
                        >
                          Máx
                        </button>
                      )}
                    </div>

                    <span
                      className={`text-xs ${
                        mensagem
                          ? mensagem.erro
                            ? 'text-rose-300'
                            : 'text-emerald-300'
                          : 'text-slate-400'
                      }`}
                    >
                      {mensagem
                        ? mensagem.texto
                        : filaComOutraReceita && receitaNaFila
                          ? `Aguarde fila de ${CATALOGO_ITENS[receitaNaFila.resultadoId].nome}`
                          : custoZero
                            ? 'Grátis no modo voo'
                            : check.ok
                              ? 'Pronto para produzir'
                              : check.motivo}
                    </span>

                    <button
                      type="button"
                      disabled={!check.ok || maxQtd <= 0 || filaComOutraReceita}
                      onClick={() => {
                        if (onIniciarMesa) {
                          const r = onIniciarMesa(forja.id, receitaAtiva, qtdEfetiva);
                          setMensagem({
                            texto: r.ok
                              ? `Na fila: ${qtdEfetiva}× ${defRes.nome} (${qtdEfetiva * 2}s)`
                              : (r.erro ?? 'Não foi possível iniciar.'),
                            erro: !r.ok,
                          });
                          return;
                        }
                        const r = onForjar(receitaAtiva);
                        setMensagem({
                          texto: r.ok
                            ? `Produzido: ${receitaAtiva.resultadoQtd} un. ${defRes.nome}!`
                            : (r.erro ?? 'Não foi possível produzir.'),
                          erro: !r.ok,
                        });
                      }}
                      className={`rounded-lg border px-4 py-2 text-xs font-semibold transition whitespace-nowrap ${
                        check.ok && maxQtd > 0 && !filaComOutraReceita
                          ? 'border-[#f4c668]/55 bg-[#f4c668]/20 text-[#f4c668] hover:bg-[#f4c668]/30'
                          : 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                      }`}
                    >
                      {filaComOutraReceita && receitaNaFila
                        ? `Aguarde fila de ${CATALOGO_ITENS[receitaNaFila.resultadoId].nome}`
                        : maxQtd > 0
                          ? `${verboAcao} ${qtdEfetiva} (${qtdEfetiva * 2}s)`
                          : check.motivo?.toLowerCase().includes('martelo')
                            ? 'Requer martelo'
                            : 'Recursos insuficientes'}
                    </button>
                  </div>
                </div>
              );
            })() : (
              <div className="py-8 text-center text-xs text-slate-500">
                Selecione uma receita na grade para ver ingredientes e produzir.
              </div>
            )}
          </PainelDetalhesItemPadrao>
        </div>

        <PainelSaidaEstacao
          itens={prontosLista}
          totalProntos={prontosTotal}
          itemSelecionado={saidaSelecionada?.itemId ?? null}
          onSelecionarItem={(itemId) => {
            setSaidaSelId(itemId);
            setMensagem(null);
          }}
          onPegar={() => {
            if (!onColetarProntosMesa) return;
            const r = onColetarProntosMesa(forja.id);
            setMensagem({
              texto: r.ok
                ? `Pegou ${r.coletado ?? prontosTotal} un. para a mochila!`
                : (r.erro ?? 'Não foi possível pegar os itens.'),
              erro: !r.ok,
            });
            if (r.ok) setSaidaSelId(null);
          }}
        />
      </div>
    </div>
  );
}
