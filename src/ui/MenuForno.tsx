import { useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import {
  CATALOGO_ITENS,
  RECEITAS_FORNO_SIMPLES,
  type EstadoInventario,
} from '../jogo/inventarioLogica';
import {
  GRUPOS_ORGANIZACAO_ITENS,
  agruparPorCategoriaAplicacao,
  classificarGrupoItem,
  obterAplicacaoItem,
} from '../jogo/organizacaoItensLogica';
import {
  contarItemComBaus,
  jogadorPossuiItemComBaus,
  maxFabricavelReceitaComBaus,
  type BauProximoDados,
} from '../jogo/bausProximosLogica';
import { TEMPO_PRODUCAO_ESTACAO_MS } from '../jogo/recursosForjasLogica';
import {
  GradeItensPadrao,
  PainelDetalhesItemPadrao,
  SlotItemPadrao,
} from './GradeItensPadrao';
import { IconeItem } from './IconeItem';
import { PainelSaidaEstacao, type ItemSaidaEstacao } from './PainelSaidaEstacao';

export type ReceitaFornoSimplesId =
  | 'tijolo_argila'
  | 'tijolo_barro'
  | 'bloco_pedra'
  | 'frasco_vidro'
  | 'pao_nozes'
  | 'torta_veu_sombrio'
  | 'torta_maca_noz'
  | 'torta_tres_amoras';

export interface EstadoFornoDados {
  id: string;
  filaRestante: number;
  progressoMs: number;
  prontos: number;
  /** Receita atualmente queimando na fila (padrão tijolo_argila para saves antigos). */
  receitaId?: ReceitaFornoSimplesId;
  /** Prontos acumulados por tipo de tijolo. */
  prontosPorTipo?: Partial<Record<ReceitaFornoSimplesId, number>>;
}

interface MenuFornoProps {
  forno: EstadoFornoDados;
  inventario: EstadoInventario;
  bausProximos?: ReadonlyArray<BauProximoDados>;
  onFechar: () => void;
  onIniciarFabricacao: (
    fornoId: string,
    quantidade: number,
    receitaId?: ReceitaFornoSimplesId,
  ) => void;
  onColetarProntos: (fornoId: string) => void;
  custoZero?: boolean;
}

export function MenuForno({
  forno,
  inventario,
  bausProximos = [],
  onFechar,
  onIniciarFabricacao,
  onColetarProntos,
  custoZero = false,
}: MenuFornoProps) {
  const [qtd, setQtd] = useState(1);
  const [selecao, setSelecao] = useState<
    | { tipo: 'receita'; receitaId: ReceitaFornoSimplesId }
    | { tipo: 'saida'; itemId: ReceitaFornoSimplesId }
  >({
    tipo: 'receita',
    receitaId: 'tijolo_argila',
  });

  const receitaAtiva =
    selecao.tipo === 'receita'
      ? (RECEITAS_FORNO_SIMPLES.find((r) => r.id === selecao.receitaId) ?? RECEITAS_FORNO_SIMPLES[0])
      : RECEITAS_FORNO_SIMPLES[0];

  const receitaNaFilaId: ReceitaFornoSimplesId = forno.receitaId ?? 'tijolo_argila';
  const prontosMapa: Partial<Record<ReceitaFornoSimplesId, number>> =
    forno.prontosPorTipo ?? (forno.prontos > 0 ? { tijolo_argila: forno.prontos } : {});
  const prontosLista: ItemSaidaEstacao[] = (
    [
      'tijolo_argila',
      'tijolo_barro',
      'bloco_pedra',
      'frasco_vidro',
      'pao_nozes',
      'torta_veu_sombrio',
      'torta_maca_noz',
      'torta_tres_amoras',
    ] as const
  )
    .filter((id) => (prontosMapa[id] ?? 0) > 0)
    .map((id) => ({ itemId: id, quantidade: prontosMapa[id] ?? 0 }));
  const totalProntos = prontosLista.reduce((acc, item) => acc + item.quantidade, 0);
  const saidaSel =
    selecao.tipo === 'saida'
      ? prontosLista.find((item) => item.itemId === selecao.itemId) ?? null
      : null;

  const gruposReceitas = useMemo(
    () => agruparPorCategoriaAplicacao(RECEITAS_FORNO_SIMPLES, (r) => r.resultadoId),
    [],
  );
  const tempoMs = (receitaAtiva.tempoSegundos ?? 2) * 1000;
  const tempoBaseMs = TEMPO_PRODUCAO_ESTACAO_MS;
  const temPederneira = jogadorPossuiItemComBaus(inventario, bausProximos, 'pederneira_pedra');
  const maxQtd = maxFabricavelReceitaComBaus(inventario, receitaAtiva, { custoZero, bausProximos });
  const qtdEfetiva = maxQtd > 0 ? Math.min(Math.max(1, qtd), maxQtd) : 1;
  const filaComOutraReceita = forno.filaRestante > 0 && receitaNaFilaId !== receitaAtiva.id;
  const progressoFrac = Math.max(0, Math.min(1, forno.progressoMs / tempoBaseMs));
  const segRestantes = Math.max(0, (tempoBaseMs - forno.progressoMs) / 1000).toFixed(1);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 px-3 pt-3 pb-28"
      onContextMenu={(e) => {
        e.preventDefault();
        onFechar();
      }}
    >
      <div className="flex max-h-[calc(100vh-128px)] w-full max-w-[min(97vw,920px)] flex-row items-stretch justify-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-amber-300/30 bg-[#0e161e]/96 p-4 text-slate-100 shadow-2xl">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-300/35 bg-[#1b242e]">
                <IconeItem itemId="forno_tijolos" className="h-9 w-9" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold tracking-wide text-[#f4c668]">
                  Forno de tijolos simples
                </h2>
                <p className="text-[11px] text-slate-400">
                  {forno.filaRestante > 0
                    ? `Queimando ${CATALOGO_ITENS[receitaNaFilaId].nome} · ${forno.filaRestante} na fila · ${segRestantes}s`
                    : 'Forno ocioso · 2s por tijolo'}
                  {bausProximos.length > 0
                    ? ` · Usando ${bausProximos.length} ${bausProximos.length === 1 ? 'baú próximo' : 'baús próximos'}`
                    : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onFechar}
              aria-label="Fechar forno"
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:border-[#f4c668]/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Barra de progresso da queima */}
          <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-black/60">
            <div
              className="h-full bg-gradient-to-r from-orange-600 to-amber-400 transition-[width] duration-100"
              style={{ width: `${forno.filaRestante > 0 ? progressoFrac * 100 : 0}%` }}
            />
          </div>

          {/* Grades padrão somente-ícone agrupadas por categoria e aplicação */}
          <div className="scroll-fino min-h-0 flex-1 space-y-3 overflow-y-auto rounded-lg border border-white/10 bg-[#121c26]/90 p-3">
            {gruposReceitas.map((grupo) => (
              <section key={grupo.id}>
                <div className="mb-1.5 flex items-center justify-between border-b border-white/10 pb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-200/90">
                    {grupo.nome}
                  </span>
                  <span className="text-[10px] text-slate-400 tabular-nums">
                    {grupo.itens.length} {grupo.itens.length === 1 ? 'item' : 'itens'}
                  </span>
                </div>
                <GradeItensPadrao colunas={6}>
                  {grupo.itens.map((rec) => {
                    const recMax = maxFabricavelReceitaComBaus(inventario, rec, { custoZero, bausProximos });
                    const recId = rec.id as ReceitaFornoSimplesId;
                    return (
                      <SlotItemPadrao
                        key={rec.id}
                        itemId={rec.resultadoId}
                        quantidade={contarItemComBaus(inventario, bausProximos, rec.resultadoId)}
                        selecionado={selecao.tipo === 'receita' && selecao.receitaId === recId}
                        semRecursos={recMax <= 0}
                        ariaLabel={`Receita: ${CATALOGO_ITENS[rec.resultadoId].nome}`}
                        onClick={() => {
                          setSelecao({ tipo: 'receita', receitaId: recId });
                          setQtd(1);
                        }}
                      />
                    );
                  })}
                </GradeItensPadrao>
              </section>
            ))}
          </div>

          {/* Painel inferior obrigatório: detalhes, ingredientes e botão */}
          <PainelDetalhesItemPadrao className="mt-2.5 shrink-0" alturaClassName="min-h-[150px] max-h-[210px]">
            {saidaSel ? (
              <div className="flex h-full flex-col justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                    <IconeItem itemId={saidaSel.itemId} className="h-9 w-9" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-slate-100">
                      {CATALOGO_ITENS[saidaSel.itemId].nome}
                    </div>
                    <p className="mt-1 text-xs text-slate-300 tabular-nums">
                      Pronto na saída do forno:{' '}
                      <strong className="text-[#f4c668]">{saidaSel.quantidade} un.</strong>
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {CATALOGO_ITENS[saidaSel.itemId].descricao}
                    </p>
                  </div>
                </div>
                <div className="border-t border-white/10 pt-2.5 text-xs text-slate-400">
                  Clique em Pegar na janela lateral para recolher para a mochila.
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                    <IconeItem itemId={receitaAtiva.resultadoId} className="h-9 w-9" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-100">
                      {CATALOGO_ITENS[receitaAtiva.resultadoId].nome}
                    </div>
                    <div className="text-xs text-slate-400 tabular-nums">
                      {GRUPOS_ORGANIZACAO_ITENS[classificarGrupoItem(receitaAtiva.resultadoId)].nome} ·{' '}
                      {obterAplicacaoItem(receitaAtiva.resultadoId)} · {Math.round(tempoMs / 1000)}s/un. · Prontos:{' '}
                      {totalProntos} un.
                    </div>
                    {receitaAtiva.nota && (
                      <div className="mt-0.5 text-[11px] text-slate-300">{receitaAtiva.nota}</div>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-xs tabular-nums">
                  {receitaAtiva.ingredientes.map((ing) => {
                    const tem = contarItemComBaus(inventario, bausProximos, ing.itemId);
                    const req = ing.quantidade * qtdEfetiva;
                    const ok = custoZero || tem >= req;
                    return (
                      <span
                        key={ing.itemId}
                        className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 font-medium ${
                          ok
                            ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                            : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
                        }`}
                      >
                        <IconeItem itemId={ing.itemId} className="h-8 w-8 shrink-0" />
                        {custoZero
                          ? `${CATALOGO_ITENS[ing.itemId].nome} (grátis)`
                          : `${CATALOGO_ITENS[ing.itemId].nome} (${tem}/${req})`}
                      </span>
                    );
                  })}
                  <span
                    className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 font-medium ${
                      custoZero || temPederneira
                        ? 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                        : 'border-rose-400/30 bg-rose-500/10 text-rose-200'
                    }`}
                  >
                    <IconeItem itemId="pederneira_pedra" className="h-8 w-8 shrink-0" />
                    {custoZero ? 'Pederneira (grátis)' : `Pederneira (${temPederneira ? 'OK' : 'Faltando'})`}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                  <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#121c26] p-1">
                    <button
                      type="button"
                      onClick={() => setQtd((v) => Math.max(1, v - 1))}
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
                      onClick={() => setQtd((v) => Math.min(Math.max(1, maxQtd), v + 1))}
                      className="rounded p-1 text-slate-300 transition hover:bg-white/10 hover:text-white"
                      aria-label="Aumentar quantidade"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    {maxQtd > 1 && (
                      <button
                        type="button"
                        onClick={() => setQtd(maxQtd)}
                        className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-white/20"
                      >
                        Máx
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={maxQtd <= 0 || filaComOutraReceita}
                    onClick={() =>
                      onIniciarFabricacao(forno.id, qtdEfetiva, receitaAtiva.id as ReceitaFornoSimplesId)
                    }
                    className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
                      maxQtd > 0 && !filaComOutraReceita
                        ? 'border-amber-300/60 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35'
                        : 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                    }`}
                  >
                    {filaComOutraReceita
                      ? `Aguarde fila de ${CATALOGO_ITENS[receitaNaFilaId].nome}`
                      : maxQtd > 0
                        ? `Fabricar ${qtdEfetiva} (${qtdEfetiva * 2}s)`
                        : !temPederneira
                          ? 'Requer pederneira'
                          : 'Recursos insuficientes'}
                  </button>
                </div>
              </div>
            )}
          </PainelDetalhesItemPadrao>
        </div>

        <PainelSaidaEstacao
          itens={prontosLista}
          totalProntos={totalProntos}
          itemSelecionado={saidaSel?.itemId ?? null}
          onSelecionarItem={(itemId) =>
            setSelecao({ tipo: 'saida', itemId: itemId as ReceitaFornoSimplesId })
          }
          onPegar={() => {
            onColetarProntos(forno.id);
            if (selecao.tipo === 'saida') {
              setSelecao({ tipo: 'receita', receitaId: 'tijolo_argila' });
            }
          }}
        />
      </div>
    </div>
  );
}
