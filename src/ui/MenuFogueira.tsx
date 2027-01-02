import { useMemo, useState } from 'react';
import { Flame, Utensils, X } from 'lucide-react';
import {
  DURACAO_FOGUEIRA_HORAS,
  RECEITAS_FOGUEIRA,
  formatarHorasFogueira,
  podeAssarNaFogueira,
  type EstadoFogueira,
  type ReceitaFogueira,
} from '../jogo/culinariaLogica';
import {
  CATALOGO_ITENS,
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
  type BauProximoDados,
} from '../jogo/bausProximosLogica';
import {
  GradeItensPadrao,
  PainelDetalhesItemPadrao,
  SlotItemPadrao,
} from './GradeItensPadrao';
import { IconeItem } from './IconeItem';

interface MenuFogueiraProps {
  estado: EstadoFogueira;
  inventario: EstadoInventario;
  bausProximos?: ReadonlyArray<BauProximoDados>;
  onFechar: () => void;
  onAlternarFogueira: (acesa: boolean) => void;
  onAssar: (receita: ReceitaFogueira) => void;
}

export function MenuFogueira({
  estado,
  inventario,
  bausProximos = [],
  onFechar,
  onAlternarFogueira,
  onAssar,
}: MenuFogueiraProps) {
  const [aba, setAba] = useState<'acoes' | 'preparo'>('acoes');
  const [receitaSelId, setReceitaSelId] = useState<string>(RECEITAS_FOGUEIRA[0]?.id ?? '');
  const pct = Math.max(
    0,
    Math.min(100, (estado.horasRestantes / DURACAO_FOGUEIRA_HORAS) * 100),
  );
  const temPederneira = jogadorPossuiItemComBaus(inventario, bausProximos, 'pederneira_pedra');
  const bloqueadoSemPederneira = !estado.acesa && !temPederneira;
  const gruposReceitas = useMemo(
    () => agruparPorCategoriaAplicacao(RECEITAS_FOGUEIRA, (r) => r.resultadoId),
    [],
  );
  const receitaAtiva =
    RECEITAS_FOGUEIRA.find((r) => r.id === receitaSelId) ?? RECEITAS_FOGUEIRA[0] ?? null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4 pt-3 pb-28">
      <div
        className={`flex max-h-[calc(100vh-128px)] w-full flex-col overflow-hidden rounded-2xl border border-[#f4c668]/40 bg-[#0e161e]/95 p-4 shadow-2xl ${
          aba === 'preparo' ? 'max-w-[min(96vw,860px)]' : 'max-w-md'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-100">Fogueira</h2>
              <p className="text-xs text-slate-300">
                {estado.acesa
                  ? `Acesa · ${formatarHorasFogueira(estado.horasRestantes)} restantes`
                  : 'Apagada · Duração de 12h ao acender'}
                {bausProximos.length > 0
                  ? ` · ${bausProximos.length} ${bausProximos.length === 1 ? 'baú próximo' : 'baús próximos'}`
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full transition-all ${estado.acesa ? 'bg-amber-400' : 'bg-slate-600'}`}
            style={{ width: `${estado.acesa ? pct : 0}%` }}
          />
        </div>

        {aba === 'acoes' ? (
          <div className="mt-5 flex flex-col gap-2.5">
            {!estado.acesa && (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0b1219]/90 px-3 py-2 text-xs">
                <div className="flex items-center gap-2 text-slate-200">
                  <IconeItem itemId="pederneira_pedra" className="h-5 w-5" />
                  <span>
                    {bausProximos.length > 0 ? 'Pederneira (mochila/baús)' : 'Pederneira na mochila'}
                  </span>
                </div>
                <span className={`font-semibold ${temPederneira ? 'text-emerald-300' : 'text-red-300'}`}>
                  {temPederneira ? 'Disponível' : 'Faltando'}
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={bloqueadoSemPederneira}
              onClick={() => onAlternarFogueira(!estado.acesa)}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                estado.acesa
                  ? 'border-rose-400/45 bg-rose-500/20 text-rose-100 hover:bg-rose-500/30'
                  : bloqueadoSemPederneira
                    ? 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                    : 'border-amber-400/55 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35'
              }`}
            >
              <Flame className="h-4 w-4" />
              {estado.acesa
                ? 'Apagar'
                : bloqueadoSemPederneira
                  ? 'Requer pederneira'
                  : 'Acender (12h)'}
            </button>

            <button
              type="button"
              onClick={() => setAba('preparo')}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#f4c668]/45 bg-[#f4c668]/15 px-4 py-2.5 text-sm font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/25"
            >
              <Utensils className="h-4 w-4" />
              Preparar prato
            </button>

            <button
              type="button"
              onClick={onFechar}
              className="mt-1 inline-flex w-full items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/15"
            >
              Fechar
            </button>
          </div>
        ) : (
          <div className="mt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-amber-200">
                Preparar prato
              </span>
              <button
                type="button"
                onClick={() => setAba('acoes')}
                className="text-xs font-medium text-slate-300 underline-offset-2 hover:text-white hover:underline"
              >
                Voltar
              </button>
            </div>

            {/* Grades Y×Y agrupadas por categoria e aplicação (somente ícone e quantidade) */}
            <div className="scroll-fino max-h-[220px] space-y-3 overflow-y-auto rounded-lg border border-white/10 bg-[#121c26]/90 p-3">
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
                    {grupo.itens.map((r) => {
                      const check = podeAssarNaFogueira(inventario, r, estado.acesa, { bausProximos });
                      return (
                        <SlotItemPadrao
                          key={r.id}
                          itemId={r.resultadoId}
                          quantidade={contarItemComBaus(inventario, bausProximos, r.resultadoId)}
                          selecionado={receitaAtiva?.id === r.id}
                          semRecursos={!check.ok}
                          tamanhoIconeClassName="h-10 w-10"
                          onClick={() => setReceitaSelId(r.id)}
                        />
                      );
                    })}
                  </GradeItensPadrao>
                </section>
              ))}
            </div>

            {/* Painel inferior obrigatório: detalhes, ingredientes e botão Assar */}
            <PainelDetalhesItemPadrao className="mt-2.5 shrink-0" alturaClassName="min-h-[144px] max-h-[196px]">
              {receitaAtiva ? (() => {
                const check = podeAssarNaFogueira(inventario, receitaAtiva, estado.acesa, { bausProximos });
                const temIng = contarItemComBaus(inventario, bausProximos, receitaAtiva.ingredienteId);
                const defIng = CATALOGO_ITENS[receitaAtiva.ingredienteId];
                const defRes = CATALOGO_ITENS[receitaAtiva.resultadoId];
                return (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                        <IconeItem itemId={defRes.id} className="h-9 w-9" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-sm font-semibold text-slate-100">{defRes.nome}</span>
                          <span className="text-[11px] text-slate-400">
                            {GRUPOS_ORGANIZACAO_ITENS[classificarGrupoItem(defRes.id)].nome} ·{' '}
                            {obterAplicacaoItem(defRes.id)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-amber-200/90">{receitaAtiva.descricao}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs tabular-nums">
                          <span
                            className={`inline-flex items-center gap-2 ${
                              temIng >= receitaAtiva.ingredienteQtd
                                ? 'text-emerald-300'
                                : 'text-rose-300'
                            }`}
                          >
                            <IconeItem itemId={defIng.id} className="h-8 w-8 shrink-0" />
                            {receitaAtiva.ingredienteQtd} {defIng.nome} ({temIng}/
                            {receitaAtiva.ingredienteQtd})
                          </span>
                          {(receitaAtiva.ingredientesExtras ?? []).map((ex) => {
                            const temEx = contarItemComBaus(inventario, bausProximos, ex.itemId);
                            const defEx = CATALOGO_ITENS[ex.itemId];
                            return (
                              <span
                                key={ex.itemId}
                                className={`inline-flex items-center gap-2 ${
                                  temEx >= ex.qtd ? 'text-emerald-300' : 'text-rose-300'
                                }`}
                              >
                                <IconeItem itemId={defEx.id} className="h-8 w-8 shrink-0" />
                                {ex.qtd} {defEx.nome} ({temEx}/{ex.qtd})
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                      <span className="text-xs text-slate-400">
                        {!estado.acesa
                          ? 'Acenda a fogueira primeiro'
                          : check.ok
                            ? 'Pronto para assar'
                            : 'Ingredientes insuficientes'}
                      </span>
                      <button
                        type="button"
                        disabled={!check.ok}
                        onClick={() => onAssar(receitaAtiva)}
                        className={`rounded-lg border px-4 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                          check.ok
                            ? 'border-[#f4c668]/55 bg-[#f4c668]/20 text-[#f4c668] hover:bg-[#f4c668]/30'
                            : 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                        }`}
                      >
                        Assar
                      </button>
                    </div>
                  </div>
                );
              })() : (
                <div className="py-6 text-center text-xs text-slate-500">
                  Selecione um prato na grade.
                </div>
              )}
            </PainelDetalhesItemPadrao>
          </div>
        )}
      </div>
    </div>
  );
}
