import { useState } from 'react';
import { X } from 'lucide-react';
import {
  CATALOGO_ITENS,
  LABEL_APLICACAO,
  LABEL_CATEGORIA_ECONOMIA,
  type EstadoInventario,
  type SlotInventario,
} from '../jogo/inventarioLogica';
import {
  GradeItensPadrao,
  PainelDetalhesItemPadrao,
  SlotItemPadrao,
} from './GradeItensPadrao';
import { IconeItem } from './IconeItem';

interface MenuBauProps {
  bau: Array<SlotInventario | null>;
  inventario: EstadoInventario;
  titulo?: string;
  podeRecolher?: boolean;
  estaVazio?: boolean;
  onRecolher?: () => void;
  onFechar: () => void;
  onPegar: (bauIdx: number) => void;
  onPegarTodos: () => void;
  onGuardar: (mochilaIdx: number) => void;
}

export function MenuBau({
  bau,
  inventario,
  titulo = 'Baú de equipamentos',
  podeRecolher = false,
  estaVazio = false,
  onRecolher,
  onFechar,
  onPegar,
  onPegarTodos,
  onGuardar,
}: MenuBauProps) {
  const [origemSel, setOrigemSel] = useState<'bau' | 'mochila'>('bau');
  const [slotSel, setSlotSel] = useState<number>(0);

  const slotAtivo =
    origemSel === 'bau' ? (bau[slotSel] ?? null) : (inventario.mochila[slotSel] ?? null);
  const defAtiva = slotAtivo ? CATALOGO_ITENS[slotAtivo.itemId] : null;
  const durAtual = slotAtivo?.durabilidade ?? defAtiva?.durabilidadeMax ?? null;
  const durMax = defAtiva?.durabilidadeMax ?? null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 px-4 pt-3 pb-28"
      onContextMenu={(e) => {
        e.preventDefault();
        onFechar();
      }}
    >
      <div className="flex max-h-[calc(100vh-128px)] w-full max-w-[min(97vw,1060px)] flex-col overflow-hidden rounded-xl border border-amber-300/25 bg-[#0e161e]/96 p-4 text-slate-100 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-wide text-[#f4c668]">
              {titulo}
            </h2>
            <p className="text-[11px] text-slate-400">
              Clique para inspecionar · Duplo clique transfere · Esc fecha
            </p>
          </div>
          <div className="flex items-center gap-2">
            {podeRecolher && onRecolher && (
              <button
                type="button"
                disabled={!estaVazio}
                onClick={onRecolher}
                title={
                  estaVazio
                    ? 'Recolher baú vazio para reposicionar'
                    : 'Esvazie o baú para poder recolher'
                }
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  estaVazio
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                    : 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                }`}
              >
                {estaVazio ? 'Recolher baú' : 'Esvazie p/ recolher'}
              </button>
            )}
            <button
              type="button"
              onClick={onPegarTodos}
              className="rounded-lg border border-[#f4c668]/45 bg-[#f4c668]/15 px-3 py-1.5 text-xs font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/25 whitespace-nowrap"
            >
              Pegar todos
            </button>
            <button
              type="button"
              onClick={onFechar}
              aria-label="Fechar baú"
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:border-[#f4c668]/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="scroll-fino grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto md:grid-cols-2">
          {/* Esquerda: Baú (grade 6×4 = 24 espaços, somente-ícone) */}
          <div className="rounded-lg border border-white/10 bg-[#121c26]/90 p-3">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wide text-[#f4c668]">Baú</span>
              <span className="text-slate-400 tabular-nums">
                {bau.filter(Boolean).length}/{bau.length}
              </span>
            </div>
            <GradeItensPadrao colunas={6}>
              {bau.map((slot, idx) => (
                <SlotItemPadrao
                  key={idx}
                  itemId={slot?.itemId ?? null}
                  quantidade={slot?.quantidade ?? null}
                  selecionado={origemSel === 'bau' && slotSel === idx}
                  tamanhoIconeClassName="h-10 w-10"
                  onClick={() => {
                    setOrigemSel('bau');
                    setSlotSel(idx);
                  }}
                  onDoubleClick={() => {
                    if (slot) onPegar(idx);
                  }}
                />
              ))}
            </GradeItensPadrao>
          </div>

          {/* Direita: Mochila (grade somente-ícone) */}
          <div className="rounded-lg border border-white/10 bg-[#121c26]/90 p-3">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wide text-slate-200">
                Sua mochila
              </span>
              <span className="text-slate-400 tabular-nums">
                {inventario.mochila.filter(Boolean).length}/{inventario.mochila.length}
              </span>
            </div>
            <GradeItensPadrao colunas={5}>
              {inventario.mochila.map((slot, idx) => (
                <SlotItemPadrao
                  key={idx}
                  itemId={slot?.itemId ?? null}
                  quantidade={slot?.quantidade ?? null}
                  selecionado={origemSel === 'mochila' && slotSel === idx}
                  tamanhoIconeClassName="h-10 w-10"
                  onClick={() => {
                    setOrigemSel('mochila');
                    setSlotSel(idx);
                  }}
                  onDoubleClick={() => {
                    if (slot) onGuardar(idx);
                  }}
                />
              ))}
            </GradeItensPadrao>
          </div>
        </div>

        {/* Painel inferior padrão: todas as informações e ações do item selecionado */}
        <PainelDetalhesItemPadrao className="mt-3 shrink-0" alturaClassName="min-h-[126px]">
          {slotAtivo && defAtiva ? (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                  <IconeItem itemId={defAtiva.id} className="h-11 w-11" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-base font-semibold text-slate-100">
                      {defAtiva.nome}
                    </span>
                    <span className="text-xs text-slate-400">
                      {LABEL_CATEGORIA_ECONOMIA[defAtiva.categoriaEconomia]}
                      {defAtiva.material ? ` · ${defAtiva.material}` : ''}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300 tabular-nums">
                    <span>
                      Quantidade:{' '}
                      <strong className="text-[#f4c668]">
                        {slotAtivo.quantidade}/{defAtiva.maxStack} un.
                      </strong>
                    </span>
                    {durAtual !== null && durMax !== null && (
                      <span>
                        Durabilidade:{' '}
                        <strong className="text-emerald-300">
                          {durAtual}/{durMax}
                        </strong>
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{defAtiva.descricao}</p>
                  {defAtiva.aplicacoes && defAtiva.aplicacoes.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-[#f4c668]">
                      {defAtiva.aplicacoes.map((ap) => (
                        <span
                          key={ap.tipo}
                          className="rounded border border-[#f4c668]/35 bg-[#f4c668]/10 px-2 py-0.5 font-medium"
                        >
                          {LABEL_APLICACAO[ap.tipo]}: nv. {ap.nivel}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {origemSel === 'bau' ? (
                  <button
                    type="button"
                    onClick={() => onPegar(slotSel)}
                    className="rounded-lg border border-[#f4c668]/55 bg-[#f4c668]/20 px-4 py-2 text-xs font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/30 whitespace-nowrap"
                  >
                    Pegar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onGuardar(slotSel)}
                    className="rounded-lg border border-sky-300/45 bg-sky-500/20 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/30 whitespace-nowrap"
                  >
                    Guardar no baú
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="py-6 text-center text-xs text-slate-500">
              Selecione um item na grade para ver detalhes e transferir.
            </div>
          )}
        </PainelDetalhesItemPadrao>
      </div>
    </div>
  );
}
