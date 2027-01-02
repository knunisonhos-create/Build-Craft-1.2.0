import { useEffect, useRef, useState } from 'react';
import { Hammer, Lock, Shield, Sparkles, X } from 'lucide-react';
import {
  CATALOGO_ITENS,
  LABEL_APLICACAO,
  LABEL_CATEGORIA_ECONOMIA,
  SLOTS_MOCHILA_MAX,
  SUBABAS_CRIACAO,
  calcularSlotsFerramentasMax,
  contarItemNaMochila,
  ehArmaDuasMaos,
  ehEscudoFisico,
  receitasCriacaoDaSubAba,
  type SubAbaCriacao,
  podeFabricarReceita,
  type AtributosJogador,
  type EstadoInventario,
  type ReceitaFabricacao,
  type SlotEquipamentoId,
  ehItemPosicionavelConstrucao,
  obterQtdConstrucaoBarra,
  obterQtdConsumivelBarra,
  verificarPodeDesequipar,
  type IndiceConstrucao,
  type IndiceSlotArma,
  type SelecaoAtalhoEquipado,
  type TipoItemId,
} from '../jogo/inventarioLogica';
import {
  DEFINICOES_FEITICOS,
  ehEncantamento,
  ehFeitico,
  ehItemExploracao,
  obterDescricaoEncantoArma,
  obterEncantoArmaAtiva,
} from '../jogo/magiaLogica';
import { ehEquipavelBarraRapida } from '../jogo/culinariaLogica';
import { temPederneira } from '../jogo/tochaLogica';
import {
  GradeItensPadrao,
  PainelDetalhesItemPadrao,
  SlotItemPadrao,
} from './GradeItensPadrao';
import { IconeItem } from './IconeItem';
import { PreviaPersonagem3D } from './PreviaPersonagem3D';
import type { BauProximoDados } from '../jogo/bausProximosLogica';

interface MenuInventarioProps {
  inventario: EstadoInventario;
  atributos: AtributosJogador;
  energiaAtual: number;
  onFechar: () => void;
  onUsarItemSlot: (slotIdx: number) => void;
  onEquiparSlot: (slotIdx: number) => void;
  onDesequipar: (slotEquip: SlotEquipamentoId) => void;
  onDesequiparArmaAB?: (idx: IndiceSlotArma) => void;
  onDescartarSlot: (slotIdx: number) => void;
  onCriarItem: (receita: ReceitaFabricacao) => { ok: boolean; erro?: string };
  onEquiparConstrucaoSlot: (slotIdx: number) => void;
  onDesequiparConstrucao?: (idx: IndiceConstrucao) => void;
  onEquiparConsumivelSlot?: (slotIdx: number) => void;
  onDesequiparConsumivel?: (idx: 0 | 1 | 2 | 3) => void;
  onDesequiparFeitico?: (idx: 0 | 1 | 2) => void;
  onEncantarArmaSlot?: (slotIdx: number) => void;
  onEquiparFeiticoSlot?: (slotIdx: number) => void;
  onUsarExploracaoSlot?: (slotIdx: number) => void;
  tochaMaoEsquerda?: { equipada: boolean; acesa: boolean; restanteSeg: number };
  onAlternarTocha?: () => void;
  atalhoSel?: SelecaoAtalhoEquipado | null;
  onSelecionarAtalho?: (sel: SelecaoAtalhoEquipado | null) => void;
  custoZero?: boolean;
  onAbrirHabilidades?: () => void;
  pontosHabilidades?: number;
  abaEsquerda?: 'equipamentos' | 'criar';
  onMudarAbaEsquerda?: (aba: 'equipamentos' | 'criar') => void;
  bausProximos?: ReadonlyArray<BauProximoDados>;
  onPegarDoBauProximo?: (bauId: string, bauIdx: number) => void;
  onPegarTodosBauProximo?: (bauId: string) => void;
  onGuardarNoBauProximo?: (bauId: string, mochilaIdx: number) => void;
  onBauProximoAtivoChange?: (bauId: string | null) => void;
}

interface SlotEquipCardProps {
  label: string;
  itemId: TipoItemId | null;
  ativo?: boolean;
  selecionado?: boolean;
  bloqueado?: boolean;
  tituloBloqueado?: string;
  onClick: () => void;
  badgeExtra?: string;
}

function SlotEquipCard({
  label,
  itemId,
  ativo = false,
  selecionado = false,
  bloqueado = false,
  tituloBloqueado,
  onClick,
  badgeExtra,
}: SlotEquipCardProps) {
  const def = itemId ? CATALOGO_ITENS[itemId] : null;
  const mostrarSomenteCadeado = bloqueado && !def;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-disabled={mostrarSomenteCadeado || undefined}
      aria-pressed={def ? selecionado : undefined}
      title={
        bloqueado
          ? tituloBloqueado ?? `${label} bloqueado`
          : def
            ? def.nome
            : label
      }
      className={`group relative flex h-[76px] w-[76px] flex-col items-center justify-center rounded-xl border transition ${
        mostrarSomenteCadeado
          ? 'cursor-not-allowed border-rose-400/35 bg-[#120d10]/85 text-rose-300/80'
          : selecionado
            ? 'border-[#f4c668] bg-[#243242] ring-2 ring-[#f4c668]/45 shadow-[0_0_12px_rgba(244,198,104,0.35)]'
            : ativo
              ? 'border-orange-300 bg-[#3a2210] shadow-[0_0_12px_rgba(255,150,50,0.38)]'
              : def
                ? 'border-[#f4c668]/55 bg-[#1b2733] hover:border-[#f4c668]'
                : 'border-white/20 bg-[#0b1219]/90 hover:border-white/35'
      }`}
    >
      {mostrarSomenteCadeado ? (
        <div className="flex flex-col items-center gap-1">
          <Lock className="h-5 w-5 text-rose-300/85" />
          <span className="px-1 text-center text-[9.5px] font-semibold uppercase leading-tight tracking-wide text-rose-200/85">
            Bloqueado
          </span>
        </div>
      ) : def ? (
        <IconeItem itemId={def.id} className="h-12 w-12" />
      ) : (
        <span className="px-1 text-center text-[10.5px] font-semibold uppercase leading-tight tracking-wide text-slate-300">
          {label}
        </span>
      )}
      {def && (
        <span className="absolute -bottom-2 whitespace-nowrap rounded border border-white/10 bg-[#0e161e] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[#f4c668]">
          {label}
        </span>
      )}
      {bloqueado && def && (
        <span className="absolute left-1 top-1 rounded bg-rose-950/90 p-0.5 text-rose-200" title={tituloBloqueado}>
          <Lock className="h-3 w-3" />
        </span>
      )}
      {badgeExtra && !mostrarSomenteCadeado && (
        <span className="absolute right-1 top-1 rounded bg-black/75 px-1 text-[9px] font-bold text-orange-200 tabular-nums">
          {badgeExtra}
        </span>
      )}
    </button>
  );
}

export function MenuInventario({
  inventario,
  atributos,
  energiaAtual,
  onFechar,
  onUsarItemSlot,
  onEquiparSlot,
  onDesequipar,
  onDesequiparArmaAB,
  onDescartarSlot,
  onCriarItem,
  onEquiparConstrucaoSlot,
  onDesequiparConstrucao,
  onEquiparConsumivelSlot,
  onDesequiparConsumivel,
  onDesequiparFeitico,
  onEncantarArmaSlot,
  onEquiparFeiticoSlot,
  onUsarExploracaoSlot,
  tochaMaoEsquerda,
  onAlternarTocha,
  atalhoSel: atalhoSelProp,
  onSelecionarAtalho,
  custoZero = false,
  onAbrirHabilidades,
  pontosHabilidades = 0,
  abaEsquerda: abaEsquerdaProp,
  onMudarAbaEsquerda,
  bausProximos = [],
  onPegarDoBauProximo,
  onPegarTodosBauProximo,
  onGuardarNoBauProximo,
  onBauProximoAtivoChange,
}: MenuInventarioProps) {
  const [slotSel, setSlotSel] = useState<number>(0);
  const [slotHover, setSlotHover] = useState<number | null>(null);
  const [atalhoSelLocal, setAtalhoSelLocal] = useState<SelecaoAtalhoEquipado | null>(null);
  const [abaEsquerdaLocal, setAbaEsquerdaLocal] = useState<'equipamentos' | 'criar'>('equipamentos');
  const abaEsquerda = abaEsquerdaProp ?? abaEsquerdaLocal;
  const definirAbaEsquerda = (
    proxima: 'equipamentos' | 'criar' | ((atual: 'equipamentos' | 'criar') => 'equipamentos' | 'criar'),
  ) => {
    const resolvido = typeof proxima === 'function' ? proxima(abaEsquerda) : proxima;
    if (onMudarAbaEsquerda) onMudarAbaEsquerda(resolvido);
    else setAbaEsquerdaLocal(resolvido);
  };
  const [subAbaCriacao, setSubAbaCriacao] = useState<SubAbaCriacao>('equipamentos');
  const [receitaSelId, setReceitaSelId] = useState<string | null>(null);
  const [msgCraft, setMsgCraft] = useState<{ texto: string; erro: boolean } | null>(null);
  const [bauProximoAbertoId, setBauProximoAbertoId] = useState<string | null>(
    () => bausProximos[0]?.id ?? null,
  );
  const [bauSlotSel, setBauSlotSel] = useState<number>(0);
  const [bauSlotHover, setBauSlotHover] = useState<number | null>(null);
  const jaAutoAbriuBauRef = useRef<boolean>(bausProximos.length > 0);

  useEffect(() => {
    if (bausProximos.length === 0) {
      jaAutoAbriuBauRef.current = false;
      if (bauProximoAbertoId !== null) setBauProximoAbertoId(null);
      return;
    }
    if (!jaAutoAbriuBauRef.current) {
      jaAutoAbriuBauRef.current = true;
      setBauProximoAbertoId(bausProximos[0].id);
      setBauSlotSel(0);
      return;
    }
    if (bauProximoAbertoId !== null && !bausProximos.some((b) => b.id === bauProximoAbertoId)) {
      setBauProximoAbertoId(bausProximos[0].id);
      setBauSlotSel(0);
    }
  }, [bausProximos, bauProximoAbertoId]);

  const bauAtivoProximo = bauProximoAbertoId
    ? (bausProximos.find((b) => b.id === bauProximoAbertoId) ?? null)
    : null;

  useEffect(() => {
    onBauProximoAtivoChange?.(bauAtivoProximo?.id ?? null);
  }, [bauAtivoProximo?.id, onBauProximoAtivoChange]);

  useEffect(
    () => () => {
      onBauProximoAtivoChange?.(null);
    },
    [onBauProximoAtivoChange],
  );

  const atalhoSel = onSelecionarAtalho ? (atalhoSelProp ?? null) : atalhoSelLocal;
  const definirAtalhoSel = (sel: SelecaoAtalhoEquipado | null) => {
    setSlotHover(null);
    if (onSelecionarAtalho) onSelecionarAtalho(sel);
    else setAtalhoSelLocal(sel);
  };

  const receitasDaSubAba = receitasCriacaoDaSubAba(subAbaCriacao);
  const receitaAtiva =
    receitasDaSubAba.find((r) => r.id === receitaSelId) ?? receitasDaSubAba[0] ?? null;

  const estaminaExibida = Math.min(Math.round(energiaAtual), atributos.estaminaMax);

  const slotsFerramentasMax = calcularSlotsFerramentasMax(inventario);
  const arcoAtivo = ehArmaDuasMaos(inventario.armasAB[inventario.armaAtivaIdx] ?? inventario.equipados.arma);
  const encantoAtivoArma = obterEncantoArmaAtiva(inventario);
  const descEncantoAtivoArma = obterDescricaoEncantoArma(encantoAtivoArma);
  const escudoId = inventario.equipados.escudo;
  const tochaEquipada = !!tochaMaoEsquerda?.equipada;
  const possuiPederneira = temPederneira(inventario);
  const bracoEsqItemId: TipoItemId | null = arcoAtivo
    ? null
    : (escudoId ?? (tochaEquipada ? 'tocha_improvisada' : null));
  const tempoTochaStr =
    !escudoId && tochaEquipada && !arcoAtivo && tochaMaoEsquerda
      ? `${Math.floor(Math.max(0, Math.ceil(tochaMaoEsquerda.restanteSeg)) / 60)}:${(
          Math.max(0, Math.ceil(tochaMaoEsquerda.restanteSeg)) % 60
        )
          .toString()
          .padStart(2, '0')}`
      : undefined;

  const detalheAtalho = (() => {
    if (!atalhoSel) return null;
    if (atalhoSel.tipo === 'tocha') {
      if (!tochaEquipada || !tochaMaoEsquerda || escudoId) return null;
      return {
        sel: atalhoSel,
        itemId: 'tocha_improvisada' as TipoItemId,
        qtd: 1,
        dur: null as number | null,
        local: `Braço esquerdo · ${tochaMaoEsquerda.acesa ? 'Acesa' : 'Apagada'}${tempoTochaStr ? ` (${tempoTochaStr})` : ''}`,
      };
    }
    if (atalhoSel.tipo === 'equip') {
      const id = inventario.equipados[atalhoSel.slot];
      if (!id) return null;
      const nomesLocal: Record<Exclude<SlotEquipamentoId, 'arma'>, string> = {
        elmo: 'Elmo',
        adorno: 'Adorno',
        armadura: 'Armadura',
        botas: 'Botas',
        mochila: 'Mochila',
        escudo: 'Braço esquerdo',
        pet: 'Pet',
      };
      return {
        sel: atalhoSel,
        itemId: id,
        qtd: 1,
        dur: inventario.durabilidadesEquip[atalhoSel.slot] ?? null,
        local: `Equipado · ${nomesLocal[atalhoSel.slot]}`,
      };
    }
    if (atalhoSel.tipo === 'arma') {
      const id = inventario.armasAB[atalhoSel.idx] ?? null;
      if (!id) return null;
      const letras = ['A', 'B', 'C', 'D'];
      return {
        sel: atalhoSel,
        itemId: id,
        qtd: 1,
        dur: inventario.armasABDur[atalhoSel.idx] ?? null,
        local: `Atalho · Arma ${atalhoSel.idx + 1} (${letras[atalhoSel.idx]})`,
      };
    }
    if (atalhoSel.tipo === 'consumivel') {
      const id = inventario.consumiveisBarra[atalhoSel.idx];
      const qtd = obterQtdConsumivelBarra(inventario, atalhoSel.idx);
      if (!id || qtd <= 0) return null;
      return {
        sel: atalhoSel,
        itemId: id,
        qtd,
        dur: null as number | null,
        local: `Atalho · Consumível ${atalhoSel.idx + 1}`,
      };
    }
    if (atalhoSel.tipo === 'construcao') {
      const id = inventario.construcaoBarra[atalhoSel.idx];
      const qtd = obterQtdConstrucaoBarra(inventario, atalhoSel.idx);
      if (!id || qtd <= 0) return null;
      return {
        sel: atalhoSel,
        itemId: id,
        qtd,
        dur: null as number | null,
        local: `Atalho · Construção ${atalhoSel.idx + 1}`,
      };
    }
    const id = inventario.feiticosBarra?.[atalhoSel.idx] ?? null;
    if (!id) return null;
    return {
      sel: atalhoSel,
      itemId: id,
      qtd: 1,
      dur: null as number | null,
      local: `Atalho · Feitiço F${atalhoSel.idx + 1}`,
    };
  })();

  const hoverValido =
    slotHover !== null && slotHover < atributos.slotsMax && !!inventario.mochila[slotHover];
  const slotAtivo =
    hoverValido
      ? (inventario.mochila[slotHover!] ?? null)
      : detalheAtalho
        ? null
        : slotSel < atributos.slotsMax
          ? (inventario.mochila[slotSel] ?? null)
          : null;
  const idxDetalhe = hoverValido ? slotHover! : slotSel;
  const defAtiva = slotAtivo ? CATALOGO_ITENS[slotAtivo.itemId] : null;
  const defAtalho = detalheAtalho ? CATALOGO_ITENS[detalheAtalho.itemId] : null;
  const statusDesequipar =
    detalheAtalho ? verificarPodeDesequipar(inventario, detalheAtalho.sel) : null;
  const ehSlotSel = (s: SelecaoAtalhoEquipado) => {
    if (!atalhoSel || atalhoSel.tipo !== s.tipo) return false;
    if (s.tipo === 'equip' && atalhoSel.tipo === 'equip') return s.slot === atalhoSel.slot;
    if (s.tipo === 'arma' && atalhoSel.tipo === 'arma') return s.idx === atalhoSel.idx;
    if (s.tipo === 'consumivel' && atalhoSel.tipo === 'consumivel') return s.idx === atalhoSel.idx;
    if (s.tipo === 'construcao' && atalhoSel.tipo === 'construcao') return s.idx === atalhoSel.idx;
    if (s.tipo === 'feitico' && atalhoSel.tipo === 'feitico') return s.idx === atalhoSel.idx;
    return true;
  };
  const executarDesequiparAtalho = (sel: SelecaoAtalhoEquipado) => {
    if (sel.tipo === 'equip') {
      onDesequipar(sel.slot);
    } else if (sel.tipo === 'arma') {
      if (onDesequiparArmaAB) onDesequiparArmaAB(sel.idx);
      else if (inventario.armaAtivaIdx === sel.idx) onDesequipar('arma');
    } else if (sel.tipo === 'consumivel') {
      onDesequiparConsumivel?.(sel.idx);
    } else if (sel.tipo === 'construcao') {
      onDesequiparConstrucao?.(sel.idx);
    } else if (sel.tipo === 'feitico') {
      onDesequiparFeitico?.(sel.idx);
    }
    if (verificarPodeDesequipar(inventario, sel).pode) {
      definirAtalhoSel(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 px-4 pb-28 pt-3"
      onContextMenu={(e) => {
        e.preventDefault();
        onFechar();
      }}
    >
      <div
        data-janela-inventario="tamanho-maximo-fixo"
        className="flex h-[min(92vh,760px)] w-[min(97vw,1280px)] max-h-[calc(100vh-128px)] flex-col overflow-hidden rounded-2xl border border-slate-200/15 bg-[#0e161e]/96 p-4 text-slate-100 shadow-2xl sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
          <h2 className="font-display text-xl font-semibold tracking-wide text-[#f4c668]">
            Inventário &amp; Equipamento
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMsgCraft(null);
                definirAbaEsquerda((a) => (a === 'criar' ? 'equipamentos' : 'criar'));
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                abaEsquerda === 'criar'
                  ? 'border-[#f4c668] bg-[#f4c668]/25 text-[#f4c668]'
                  : 'border-[#f4c668]/45 bg-[#f4c668]/12 text-[#f4c668] hover:bg-[#f4c668]/22'
              }`}
            >
              {abaEsquerda === 'criar' ? (
                <>
                  <Shield className="h-3.5 w-3.5" />
                  Equipamentos
                </>
              ) : (
                <>
                  <Hammer className="h-3.5 w-3.5" />
                  Criar item
                </>
              )}
            </button>
            {onAbrirHabilidades && (
              <button
                type="button"
                onClick={onAbrirHabilidades}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/50 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/28"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Habilidades
                {pontosHabilidades > 0 && (
                  <span className="ml-0.5 rounded-full bg-[#f4c668] px-1.5 py-0.2 text-[10px] font-bold text-slate-950">
                    {pontosHabilidades}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onFechar}
              aria-label="Fechar inventário"
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-300 transition hover:border-[#f4c668]/50 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          className={`scroll-fino grid min-h-0 flex-1 grid-cols-1 overflow-y-auto ${
            bauAtivoProximo
              ? 'gap-3 md:grid-cols-[1.15fr_1fr] xl:grid-cols-[1.15fr_1fr_0.76fr] xl:grid-rows-[minmax(0,1fr)] xl:overflow-hidden'
              : 'gap-4 md:grid-cols-[1.15fr_1fr] md:grid-rows-[minmax(0,1fr)] md:overflow-hidden'
          }`}
        >
          {/* LADO ESQUERDO: Equipamentos ou Criação */}
          <div
            data-painel-esquerdo={abaEsquerda}
            className={`flex min-h-0 flex-col gap-3 overflow-hidden rounded-lg border border-white/10 bg-[#121c26]/90 ${
              bauAtivoProximo ? 'p-3 max-xl:overflow-y-auto' : 'p-3.5 max-md:overflow-y-auto'
            }`}
          >
            {abaEsquerda === 'equipamentos' ? (
              <div
                data-aba-equipamentos="sem-rolagem"
                className="flex h-full min-h-0 flex-col justify-between gap-3"
              >
                <div
                  className={`relative flex min-h-0 flex-1 items-center justify-center rounded-lg border border-white/10 bg-[radial-gradient(circle_at_50%_50%,#24374a_0%,#0f1821_75%)] py-4 ${
                    bauAtivoProximo ? 'gap-2.5 px-2.5' : 'gap-6 px-4'
                  }`}
                >
                  {/* Lado esquerdo do modelo 3D: Mochila, Braço esquerdo, Arma 1 e Arma 2 */}
                  <div className="flex flex-col items-center justify-center gap-3.5" data-slots-esquerda-modelo="4">
                    <SlotEquipCard
                      label="Mochila"
                      itemId={inventario.equipados.mochila}
                      selecionado={ehSlotSel({ tipo: 'equip', slot: 'mochila' })}
                      onClick={() => {
                        if (inventario.equipados.mochila) {
                          definirAtalhoSel({ tipo: 'equip', slot: 'mochila' });
                        }
                      }}
                    />
                    <SlotEquipCard
                      label="Braço esq."
                      itemId={bracoEsqItemId}
                      bloqueado={arcoAtivo}
                      tituloBloqueado="Mão esquerda bloqueada com arco ou cajado equipado"
                      ativo={!arcoAtivo && !escudoId && tochaEquipada && !!tochaMaoEsquerda?.acesa}
                      selecionado={
                        escudoId
                          ? ehSlotSel({ tipo: 'equip', slot: 'escudo' })
                          : tochaEquipada
                            ? ehSlotSel({ tipo: 'tocha' })
                            : false
                      }
                      badgeExtra={tempoTochaStr}
                      onClick={() => {
                        if (arcoAtivo) return;
                        if (escudoId) {
                          definirAtalhoSel({ tipo: 'equip', slot: 'escudo' });
                        } else if (tochaEquipada) {
                          definirAtalhoSel({ tipo: 'tocha' });
                        }
                      }}
                    />
                    <SlotEquipCard
                      label="Arma 1"
                      itemId={inventario.armasAB[0] ?? null}
                      selecionado={ehSlotSel({ tipo: 'arma', idx: 0 })}
                      onClick={() => {
                        if (inventario.armasAB[0]) {
                          definirAtalhoSel({ tipo: 'arma', idx: 0 });
                        }
                      }}
                    />
                    <SlotEquipCard
                      label="Arma 2"
                      itemId={inventario.armasAB[1] ?? null}
                      selecionado={ehSlotSel({ tipo: 'arma', idx: 1 })}
                      onClick={() => {
                        if (inventario.armasAB[1]) {
                          definirAtalhoSel({ tipo: 'arma', idx: 1 });
                        }
                      }}
                    />
                  </div>

                  {/* Centro: modelo 3D (e Arma 3/4 + Pet abaixo) */}
                  <div className="flex flex-col items-center justify-center gap-4">
                    <PreviaPersonagem3D equipados={inventario.equipados} />
                    <div className="flex items-center justify-center gap-3.5">
                      {slotsFerramentasMax === 4 && (
                        <>
                          <SlotEquipCard
                            label="Arma 3"
                            itemId={inventario.armasAB[2] ?? null}
                            selecionado={ehSlotSel({ tipo: 'arma', idx: 2 })}
                            onClick={() => {
                              if (inventario.armasAB[2]) {
                                definirAtalhoSel({ tipo: 'arma', idx: 2 });
                              }
                            }}
                          />
                          <SlotEquipCard
                            label="Arma 4"
                            itemId={inventario.armasAB[3] ?? null}
                            selecionado={ehSlotSel({ tipo: 'arma', idx: 3 })}
                            onClick={() => {
                              if (inventario.armasAB[3]) {
                                definirAtalhoSel({ tipo: 'arma', idx: 3 });
                              }
                            }}
                          />
                        </>
                      )}
                      <SlotEquipCard
                        label="Pet"
                        itemId={inventario.equipados.pet}
                        selecionado={ehSlotSel({ tipo: 'equip', slot: 'pet' })}
                        onClick={() => {
                          if (inventario.equipados.pet) {
                            definirAtalhoSel({ tipo: 'equip', slot: 'pet' });
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Lado direito do modelo 3D: Elmo, Adorno, Armadura e Botas */}
                  <div className="flex flex-col items-center justify-center gap-3.5">
                    <SlotEquipCard
                      label="Elmo"
                      itemId={inventario.equipados.elmo}
                      selecionado={ehSlotSel({ tipo: 'equip', slot: 'elmo' })}
                      onClick={() => {
                        if (inventario.equipados.elmo) {
                          definirAtalhoSel({ tipo: 'equip', slot: 'elmo' });
                        }
                      }}
                    />
                    <SlotEquipCard
                      label="Adorno"
                      itemId={inventario.equipados.adorno}
                      selecionado={ehSlotSel({ tipo: 'equip', slot: 'adorno' })}
                      onClick={() => {
                        if (inventario.equipados.adorno) {
                          definirAtalhoSel({ tipo: 'equip', slot: 'adorno' });
                        }
                      }}
                    />
                    <SlotEquipCard
                      label="Armadura"
                      itemId={inventario.equipados.armadura}
                      selecionado={ehSlotSel({ tipo: 'equip', slot: 'armadura' })}
                      onClick={() => {
                        if (inventario.equipados.armadura) {
                          definirAtalhoSel({ tipo: 'equip', slot: 'armadura' });
                        }
                      }}
                    />
                    <SlotEquipCard
                      label="Botas"
                      itemId={inventario.equipados.botas}
                      selecionado={ehSlotSel({ tipo: 'equip', slot: 'botas' })}
                      onClick={() => {
                        if (inventario.equipados.botas) {
                          definirAtalhoSel({ tipo: 'equip', slot: 'botas' });
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Atributos com leitura ampliada */}
                <div className="grid shrink-0 grid-cols-4 gap-x-4 gap-y-2 rounded-lg border border-white/10 bg-[#0b1219]/92 px-4 py-3">
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Vida</span>
                    <span className="text-[15px] font-bold leading-tight text-rose-300 tabular-nums">
                      {atributos.vidaTotal}/{atributos.vidaMax}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Dano</span>
                    <span className="text-[15px] font-bold leading-tight text-amber-200 tabular-nums">
                      {atributos.dano}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Estamina</span>
                    <span className="text-[15px] font-bold leading-tight text-emerald-300 tabular-nums">
                      {estaminaExibida}/{atributos.estaminaMax}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Proteção</span>
                    <span className="text-[15px] font-bold leading-tight text-sky-300 tabular-nums">
                      {atributos.protecao}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Fome</span>
                    <span className="text-[15px] font-bold leading-tight text-slate-100 tabular-nums">
                      {atributos.fome}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Sono</span>
                    <span className="text-[15px] font-bold leading-tight text-slate-100 tabular-nums">
                      {atributos.sono}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Slots</span>
                    <span className="text-[15px] font-bold leading-tight text-slate-100 tabular-nums">
                      {atributos.slotsUsados}/{atributos.slotsMax}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-0 flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[#f4c668]">
                    Fabricação manual
                  </h3>
                  {msgCraft && (
                    <span
                      className={`text-xs font-medium ${
                        msgCraft.erro ? 'text-red-300' : 'text-emerald-300'
                      }`}
                    >
                      {msgCraft.texto}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-1.5" role="tablist" aria-label="Categorias de criação">
                  {SUBABAS_CRIACAO.map((sub) => {
                    const ativa = subAbaCriacao === sub.id;
                    const qtd = receitasCriacaoDaSubAba(sub.id).length;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        role="tab"
                        aria-selected={ativa}
                        onClick={() => {
                          setSubAbaCriacao(sub.id);
                          setReceitaSelId(null);
                          setMsgCraft(null);
                        }}
                        className={
                          'rounded-md border px-2 py-1.5 text-[11px] font-semibold transition whitespace-nowrap ' +
                          (ativa
                            ? 'border-[#f4c668] bg-[#f4c668]/22 text-[#f4c668]'
                            : 'border-white/12 bg-white/5 text-slate-300 hover:bg-white/10')
                        }
                      >
                        {sub.label} ({qtd})
                      </button>
                    );
                  })}
                </div>

                {/* Grade Y×Y somente com ícone (sem texto e sem botão dentro do slot) */}
                <div
                  data-lista-criacao="grade-padrao"
                  className="scroll-fino min-h-0 flex-1 overflow-y-auto pr-1"
                >
                  <GradeItensPadrao colunas={6}>
                    {receitasDaSubAba.map((receita) => {
                      const def = CATALOGO_ITENS[receita.resultadoId];
                      const status = podeFabricarReceita(inventario, receita, 1, { custoZero });
                      const sel = receitaAtiva?.id === receita.id;
                      return (
                        <SlotItemPadrao
                          key={receita.id}
                          itemId={def.id}
                          quantidade={contarItemNaMochila(inventario, def.id)}
                          selecionado={sel}
                          semRecursos={!status.pode}
                          ariaLabel={def.nome}
                          tamanhoIconeClassName="h-9 w-9"
                          onClick={() => {
                            setReceitaSelId(receita.id);
                            setMsgCraft(null);
                          }}
                        />
                      );
                    })}
                  </GradeItensPadrao>
                </div>

                {/* Painel inferior de detalhes e botão Criar da receita selecionada */}
                <PainelDetalhesItemPadrao alturaClassName="h-[210px] shrink-0">
                  {receitaAtiva ? (() => {
                    const def = CATALOGO_ITENS[receitaAtiva.resultadoId];
                    const status = podeFabricarReceita(inventario, receitaAtiva, 1, { custoZero });
                    return (
                      <div className="flex flex-col gap-2">
                        <div className="flex items-start gap-2.5">
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                            <IconeItem itemId={def.id} className="h-11 w-11" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-base font-semibold leading-tight text-slate-100">
                              {def.nome}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-400 tabular-nums">
                              {LABEL_CATEGORIA_ECONOMIA[def.categoriaEconomia]}
                              {receitaAtiva.resultadoQtd && receitaAtiva.resultadoQtd > 1
                                ? ` · Produz ${receitaAtiva.resultadoQtd} un.`
                                : ''}
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-slate-300">
                              {def.descricao}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 text-xs">
                          {receitaAtiva.ingredientes.map((ing) => {
                            const ingDef = CATALOGO_ITENS[ing.itemId];
                            const tem = contarItemNaMochila(inventario, ing.itemId);
                            const ok = custoZero || tem >= ing.quantidade;
                            return (
                              <span
                                key={ing.itemId}
                                className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium tabular-nums ${
                                  ok
                                    ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                                    : 'border-red-400/30 bg-red-500/10 text-red-200'
                                }`}
                              >
                                <IconeItem itemId={ing.itemId} className="h-8 w-8 shrink-0" />
                                {custoZero
                                  ? `0 un. ${ingDef.nome} (grátis)`
                                  : `${ing.quantidade} un. ${ingDef.nome} (${tem}/${ing.quantidade})`}
                              </span>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-xs text-slate-400">
                            {custoZero
                              ? 'Grátis no modo voo'
                              : status.pode
                                ? 'Pronto para fabricar'
                                : (status.motivo ?? 'Sem recursos suficientes')}
                          </span>
                          <button
                            type="button"
                            disabled={!status.pode}
                            onClick={() => {
                              const res = onCriarItem(receitaAtiva);
                              if (res.ok) {
                                setMsgCraft({ texto: `Criado: ${def.nome}`, erro: false });
                              } else {
                                setMsgCraft({ texto: res.erro ?? 'Sem recursos', erro: true });
                              }
                            }}
                            className={`shrink-0 rounded-md border px-4 py-1.5 text-xs font-semibold transition ${
                              status.pode
                                ? 'border-[#f4c668]/55 bg-[#f4c668]/20 text-[#f4c668] hover:bg-[#f4c668]/30'
                                : 'cursor-not-allowed border-white/10 bg-white/5 text-slate-500'
                            }`}
                          >
                            Criar
                          </button>
                        </div>
                      </div>
                    );
                  })() : (
                    <div className="py-5 text-center text-xs text-slate-500">
                      Selecione um item na grade para ver requisitos e criar.
                    </div>
                  )}
                </PainelDetalhesItemPadrao>
              </div>
            )}
          </div>

          {/* MOCHILA: Grade 7×4 (28 slots máx; sem mochila apenas 10 disponíveis) */}
          <div
            className={`flex min-h-0 flex-col justify-between gap-2.5 rounded-lg border border-white/10 bg-[#121c26]/90 ${
              bauAtivoProximo ? 'p-3' : 'p-3.5'
            }`}
          >
            <div className={`min-h-0 ${bauAtivoProximo ? 'xl:flex-1 xl:overflow-hidden' : 'md:flex-1 md:overflow-hidden'}`}>
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold uppercase tracking-wide text-slate-100">
                    Mochila ({atributos.slotsUsados}/{atributos.slotsMax})
                  </span>
                  {bausProximos.length > 0 && (
                    <div
                      data-baus-proximos="lista"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      {bausProximos.map((b) => {
                        const ativo = bauAtivoProximo?.id === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            aria-pressed={ativo}
                            title={`${ativo ? 'Fechar' : 'Abrir'} ${b.titulo}`}
                            onClick={() => {
                              setBauSlotHover(null);
                              setBauSlotSel(0);
                              setBauProximoAbertoId((atual) => (atual === b.id ? null : b.id));
                            }}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold transition whitespace-nowrap ${
                              ativo
                                ? 'border-[#f4c668] bg-[#f4c668]/25 text-[#f4c668]'
                                : 'border-[#f4c668]/40 bg-[#f4c668]/10 text-amber-200 hover:bg-[#f4c668]/20'
                            }`}
                          >
                            {b.rotulo}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                <span className="font-semibold text-slate-300 tabular-nums">
                  {atributos.slotsMax - atributos.slotsUsados} liv.
                </span>
              </div>

              <GradeItensPadrao colunas={7}>
                {Array.from({ length: SLOTS_MOCHILA_MAX }, (_, idx) => {
                  const bloqueado = idx >= atributos.slotsMax;
                  const slot = !bloqueado ? (inventario.mochila[idx] ?? null) : null;
                  const def = slot ? CATALOGO_ITENS[slot.itemId] : null;
                  const selecionado = !bloqueado && !detalheAtalho && slotSel === idx;

                  return (
                    <SlotItemPadrao
                      key={idx}
                      itemId={def?.id ?? null}
                      quantidade={slot?.quantidade ?? null}
                      selecionado={selecionado}
                      bloqueado={bloqueado}
                      tamanhoIconeClassName="h-9 w-9"
                      onClick={() => {
                        if (!bloqueado) {
                          definirAtalhoSel(null);
                          setSlotSel(idx);
                        }
                      }}
                      onMouseEnter={() => {
                        if (!bloqueado) setSlotHover(idx);
                      }}
                      onMouseLeave={() => setSlotHover(null)}
                      onDoubleClick={() => {
                        if (!def || bloqueado) return;
                        if (def.categoria === 'consumivel') onUsarItemSlot(idx);
                        else if (def.categoria === 'equipamento') onEquiparSlot(idx);
                      }}
                    />
                  );
                })}
              </GradeItensPadrao>
            </div>

            {/* Painel de detalhes com altura fixa e rolagem interna */}
            <div
              data-card-detalhes="altura-fixa"
              className="scroll-fino h-[210px] shrink-0 overflow-y-auto rounded-lg border border-white/10 bg-[#0b1219]/90 p-3"
            >
              {detalheAtalho && defAtalho && !hoverValido ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/40 bg-[#16222e]">
                        <IconeItem itemId={defAtalho.id} className="h-12 w-12" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-lg font-semibold text-slate-100">
                            {defAtalho.nome}
                          </span>
                          <span className="rounded border border-[#f4c668]/40 bg-[#f4c668]/15 px-2 py-0.5 text-[11px] font-semibold text-[#f4c668]">
                            {detalheAtalho.local}
                          </span>
                          <span className="rounded border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                            {LABEL_CATEGORIA_ECONOMIA[defAtalho.categoriaEconomia]}
                          </span>
                          <span className="rounded border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                            {defAtalho.valorBase}
                          </span>
                          {defAtalho.tierFerramenta && (
                            <span className="rounded border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-200">
                              T{defAtalho.tierFerramenta} · ×{defAtalho.multiplicadorColeta ?? defAtalho.tierFerramenta}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-300">
                          {detalheAtalho.qtd}/{defAtalho.maxStack} un.
                          {defAtalho.durabilidadeMax && (
                            <>
                              {' '}
                              · Dur.{' '}
                              <span className="font-semibold text-emerald-300">
                                {detalheAtalho.dur ?? defAtalho.durabilidadeMax}/
                                {defAtalho.durabilidadeMax}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-[13px] leading-relaxed text-slate-200">
                    {defAtalho.descricao}
                  </p>
                  {detalheAtalho.sel.tipo === 'feitico' && DEFINICOES_FEITICOS[defAtalho.id] && (
                    <p className="text-[11px] font-medium text-violet-200">
                      Energia: {DEFINICOES_FEITICOS[defAtalho.id]!.energia} · Recarga: {DEFINICOES_FEITICOS[defAtalho.id]!.recargaSeg}s — {DEFINICOES_FEITICOS[defAtalho.id]!.efeito}
                    </p>
                  )}
                  {detalheAtalho.sel.tipo === 'arma' &&
                    inventario.encantosArmas?.[detalheAtalho.sel.idx] &&
                    obterDescricaoEncantoArma(inventario.encantosArmas[detalheAtalho.sel.idx]!) && (
                      <p className="text-[11px] font-medium text-violet-200">
                        Encantamento: {CATALOGO_ITENS[inventario.encantosArmas[detalheAtalho.sel.idx]!].nome} —{' '}
                        {obterDescricaoEncantoArma(inventario.encantosArmas[detalheAtalho.sel.idx]!)}
                      </p>
                    )}
                  {defAtalho.aplicacoes && defAtalho.aplicacoes.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {defAtalho.aplicacoes.map((ap) => (
                        <span
                          key={ap.tipo}
                          className="rounded border border-[#f4c668]/35 bg-[#f4c668]/10 px-1.5 py-0.5 text-[9px] font-medium text-[#f4c668]"
                        >
                          {LABEL_APLICACAO[ap.tipo]}: nv. {ap.nivel}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    {detalheAtalho.sel.tipo === 'tocha' ? (
                      onAlternarTocha && (
                        <>
                          <button
                            type="button"
                            disabled={arcoAtivo}
                            onClick={() => onAlternarTocha()}
                            title={
                              arcoAtivo
                                ? 'A mão esquerda fica bloqueada enquanto um arco ou cajado estiver equipado.'
                                : !tochaMaoEsquerda?.acesa && !possuiPederneira
                                  ? 'Você precisa de uma Pederneira na mochila para acender a tocha.'
                                  : undefined
                            }
                            className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                              arcoAtivo
                                ? 'cursor-not-allowed border-rose-400/35 bg-rose-500/15 text-rose-200/80'
                                : 'border-orange-300/50 bg-orange-500/20 text-orange-200 hover:bg-orange-500/30'
                            }`}
                          >
                            {arcoAtivo
                              ? 'Bloqueado (2 mãos)'
                              : tochaMaoEsquerda?.acesa
                                ? 'Apagar tocha'
                                : 'Acender tocha'}
                          </button>
                          {!arcoAtivo && !tochaMaoEsquerda?.acesa && !possuiPederneira && (
                            <span className="text-[11px] font-medium text-amber-300">
                              Requer uma Pederneira na mochila para acender a tocha.
                            </span>
                          )}
                        </>
                      )
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={!statusDesequipar?.pode}
                          onClick={() => {
                            if (statusDesequipar?.pode) {
                              executarDesequiparAtalho(detalheAtalho.sel);
                            }
                          }}
                          title={
                            statusDesequipar?.pode
                              ? 'Devolver para um espaço livre do inventário'
                              : (statusDesequipar?.motivo ?? 'Sem espaço no inventário')
                          }
                          className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                            statusDesequipar?.pode
                              ? 'border-sky-300/50 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                              : 'cursor-not-allowed border-white/15 bg-white/5 text-slate-500'
                          }`}
                        >
                          Desequipar
                        </button>
                        {!statusDesequipar?.pode && statusDesequipar?.motivo && (
                          <span className="text-[11px] font-medium text-rose-300">
                            {statusDesequipar.motivo}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ) : slotAtivo && defAtiva ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                        <IconeItem itemId={defAtiva.id} className="h-12 w-12" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-lg font-semibold text-slate-100">
                            {defAtiva.nome}
                          </span>
                          <span className="rounded border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-200">
                            {LABEL_CATEGORIA_ECONOMIA[defAtiva.categoriaEconomia]}
                          </span>
                          <span className="rounded border border-amber-400/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
                            {defAtiva.valorBase}
                          </span>
                          {defAtiva.tierFerramenta && (
                            <span className="rounded border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-200">
                              T{defAtiva.tierFerramenta} · ×{defAtiva.multiplicadorColeta ?? defAtiva.tierFerramenta}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-300">
                          {slotAtivo.quantidade}/{defAtiva.maxStack} un.
                          {defAtiva.durabilidadeMax && (
                            <>
                              {' '}
                              · Dur.{' '}
                              <span className="font-semibold text-emerald-300">
                                {slotAtivo.durabilidade ?? defAtiva.durabilidadeMax}/
                                {defAtiva.durabilidadeMax}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <p className="text-[13px] leading-relaxed text-slate-200">
                    {defAtiva.descricao}
                  </p>
                  {ehEncantamento(defAtiva.id) && obterDescricaoEncantoArma(defAtiva.id) && (
                    <p className="text-[11px] font-medium text-violet-200">
                      Na arma ativa: {obterDescricaoEncantoArma(defAtiva.id)}
                    </p>
                  )}
                  {encantoAtivoArma && descEncantoAtivoArma && (
                    <p className="text-[10px] text-amber-200/85">
                      Arma ativa encantada com {CATALOGO_ITENS[encantoAtivoArma].nome}: {descEncantoAtivoArma}
                    </p>
                  )}
                  {defAtiva.aplicacoes && defAtiva.aplicacoes.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {defAtiva.aplicacoes.map((ap) => (
                        <span
                          key={ap.tipo}
                          className="rounded border border-[#f4c668]/35 bg-[#f4c668]/10 px-1.5 py-0.5 text-[9px] font-medium text-[#f4c668]"
                        >
                          {LABEL_APLICACAO[ap.tipo]}: nv. {ap.nivel}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="mt-1 flex flex-wrap gap-2">
                    {ehEquipavelBarraRapida(defAtiva.id) && onEquiparConsumivelSlot && (
                      <button
                        type="button"
                        onClick={() => onEquiparConsumivelSlot(slotSel)}
                        className="rounded-md border border-emerald-300/50 bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30"
                      >
                        {inventario.consumiveisBarra.includes(defAtiva.id) ? 'Empilhar no atalho' : 'Equipar'}
                      </button>
                    )}
                    {defAtiva.categoria === 'consumivel' && (
                      <button
                        type="button"
                        onClick={() => onUsarItemSlot(slotSel)}
                        className="rounded-md border border-[#f4c668]/50 bg-[#f4c668]/20 px-3 py-1.5 text-xs font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/30"
                      >
                        Usar
                      </button>
                    )}
                    {ehFeitico(defAtiva.id) && onEquiparFeiticoSlot && (
                      <button
                        type="button"
                        onClick={() => onEquiparFeiticoSlot(idxDetalhe)}
                        className="rounded-md border border-violet-300/50 bg-violet-500/20 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/30"
                      >
                        {inventario.feiticosBarra?.includes(defAtiva.id)
                          ? 'Equipado no cajado ✓'
                          : 'Equipar no cajado'}
                      </button>
                    )}
                    {ehItemExploracao(defAtiva.id) && onUsarExploracaoSlot && (
                      <button
                        type="button"
                        onClick={() => onUsarExploracaoSlot(idxDetalhe)}
                        className="rounded-md border border-cyan-300/50 bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/30"
                      >
                        Usar
                      </button>
                    )}
                    {(defAtiva.categoria === 'equipamento' || defAtiva.id === 'corda') && (() => {
                      const bloqueadoArco =
                        arcoAtivo &&
                        (defAtiva.id === 'tocha_improvisada' || ehEscudoFisico(defAtiva.id));
                      const faltaPederneiraTocha =
                        !bloqueadoArco && defAtiva.id === 'tocha_improvisada' && !possuiPederneira;
                      return (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={bloqueadoArco}
                            onClick={() => {
                              if (bloqueadoArco) return;
                              onEquiparSlot(slotSel);
                            }}
                            title={
                              bloqueadoArco
                                ? 'A mão esquerda fica bloqueada enquanto um arco ou cajado estiver equipado.'
                                : faltaPederneiraTocha
                                  ? 'Você precisa de uma Pederneira na mochila para acender a tocha.'
                                  : undefined
                            }
                            className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                              bloqueadoArco
                                ? 'cursor-not-allowed border-rose-400/35 bg-rose-500/15 text-rose-200/80'
                                : faltaPederneiraTocha
                                  ? 'border-amber-300/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                                  : 'border-sky-300/40 bg-sky-500/20 text-sky-200 hover:bg-sky-500/30'
                            }`}
                          >
                            {bloqueadoArco
                              ? 'Bloqueado (2 mãos)'
                              : defAtiva.id === 'tocha_improvisada'
                                ? 'Equipar mão esq.'
                                : defAtiva.id === 'corda'
                                  ? 'Equipar nas ferramentas'
                                  : 'Equipar'}
                          </button>
                          {faltaPederneiraTocha && (
                            <span className="text-[11px] font-medium text-amber-300">
                              Requer uma Pederneira na mochila para acender a tocha.
                            </span>
                          )}
                        </div>
                      );
                    })()}
                    {ehEncantamento(defAtiva.id) && onEncantarArmaSlot && (() => {
                      const temArmaAtiva = !!(inventario.armasAB[inventario.armaAtivaIdx] ?? inventario.equipados.arma);
                      return (
                        <button
                          type="button"
                          disabled={!temArmaAtiva}
                          onClick={() => {
                            if (!temArmaAtiva) return;
                            onEncantarArmaSlot(idxDetalhe);
                          }}
                          title={
                            !temArmaAtiva
                              ? 'Equipe uma arma ou cajado primeiro.'
                              : 'Consome este encantamento para aplicá-lo na arma ativa.'
                          }
                          className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${
                            !temArmaAtiva
                              ? 'cursor-not-allowed border-slate-500/40 bg-slate-700/30 text-slate-400'
                              : 'border-fuchsia-300/50 bg-fuchsia-500/20 text-fuchsia-200 hover:bg-fuchsia-500/30'
                          }`}
                        >
                          Encantar arma ativa
                        </button>
                      );
                    })()}
                    {ehItemPosicionavelConstrucao(defAtiva.id) && (
                      <button
                        type="button"
                        onClick={() => onEquiparConstrucaoSlot(idxDetalhe)}
                        className="rounded-md border border-amber-300/50 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30"
                      >
                        {inventario.construcaoBarra.includes(defAtiva.id)
                          ? 'Empilhar na construção'
                          : 'Equipar na construção'}
                      </button>
                    )}
                    {bauAtivoProximo && onGuardarNoBauProximo && (
                      <button
                        type="button"
                        onClick={() => onGuardarNoBauProximo(bauAtivoProximo.id, idxDetalhe)}
                        className="rounded-md border border-sky-300/45 bg-sky-500/20 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/30"
                      >
                        Guardar no baú
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDescartarSlot(slotSel)}
                      className="rounded-md border border-red-400/35 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/25"
                    >
                      Descartar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-5 text-center text-xs text-slate-500">
                  Slot vazio
                </div>
              )}
            </div>
          </div>

          {/* BAÚ PRÓXIMO ABERTO AUTOMATICAMENTE (raio de 12 tiles) */}
          {bauAtivoProximo && (() => {
            const bauHoverValido =
              bauSlotHover !== null &&
              bauSlotHover < bauAtivoProximo.slots.length &&
              !!bauAtivoProximo.slots[bauSlotHover];
            const idxBauDetalhe = bauHoverValido ? bauSlotHover! : bauSlotSel;
            const slotBauAtivo =
              idxBauDetalhe >= 0 && idxBauDetalhe < bauAtivoProximo.slots.length
                ? (bauAtivoProximo.slots[idxBauDetalhe] ?? null)
                : null;
            const defBauAtiva = slotBauAtivo ? CATALOGO_ITENS[slotBauAtivo.itemId] : null;
            const durBauAtual = slotBauAtivo?.durabilidade ?? defBauAtiva?.durabilidadeMax ?? null;
            const durBauMax = defBauAtiva?.durabilidadeMax ?? null;
            const ocupadosBau = bauAtivoProximo.slots.filter(Boolean).length;

            return (
              <div
                data-painel-bau-proximo={bauAtivoProximo.id}
                className="flex min-h-0 flex-col justify-between gap-2.5 rounded-lg border border-amber-300/25 bg-[#121c26]/90 p-3 md:col-span-2 xl:col-span-1"
              >
                <div className="scroll-fino min-h-0 overflow-y-auto xl:flex-1">
                  <div className="mb-2.5 flex items-center justify-between gap-2 text-sm">
                    <div className="min-w-0">
                      <span className="font-bold uppercase tracking-wide text-[#f4c668]">
                        {bauAtivoProximo.rotulo}
                      </span>
                      <span className="ml-2 text-xs font-semibold text-slate-300 tabular-nums">
                        {ocupadosBau}/{bauAtivoProximo.slots.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {onPegarTodosBauProximo && (
                        <button
                          type="button"
                          onClick={() => onPegarTodosBauProximo(bauAtivoProximo.id)}
                          className="rounded-md border border-[#f4c668]/45 bg-[#f4c668]/15 px-2.5 py-1 text-[11px] font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/25 whitespace-nowrap"
                        >
                          Pegar todos
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setBauProximoAbertoId(null)}
                        aria-label={`Fechar ${bauAtivoProximo.rotulo}`}
                        className="rounded-md border border-white/15 bg-white/5 p-1 text-slate-300 transition hover:border-[#f4c668]/50 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <GradeItensPadrao colunas={6}>
                    {bauAtivoProximo.slots.map((slot, idx) => (
                      <SlotItemPadrao
                        key={idx}
                        itemId={slot?.itemId ?? null}
                        quantidade={slot?.quantidade ?? null}
                        selecionado={bauSlotSel === idx}
                        tamanhoIconeClassName="h-8 w-8"
                        onClick={() => setBauSlotSel(idx)}
                        onMouseEnter={() => setBauSlotHover(idx)}
                        onMouseLeave={() => setBauSlotHover(null)}
                        onDoubleClick={() => {
                          if (slot) onPegarDoBauProximo?.(bauAtivoProximo.id, idx);
                        }}
                      />
                    ))}
                  </GradeItensPadrao>
                </div>

                <PainelDetalhesItemPadrao alturaClassName="h-[210px] shrink-0">
                  {slotBauAtivo && defBauAtiva ? (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-start gap-2.5">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#f4c668]/30 bg-[#16222e]">
                          <IconeItem itemId={defBauAtiva.id} className="h-10 w-10" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-base font-semibold leading-tight text-slate-100">
                              {defBauAtiva.nome}
                            </span>
                            <span className="rounded border border-emerald-400/30 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                              {LABEL_CATEGORIA_ECONOMIA[defBauAtiva.categoriaEconomia]}
                            </span>
                            <span className="rounded border border-amber-400/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                              {defBauAtiva.valorBase}
                            </span>
                          </div>
                          <div className="mt-0.5 text-xs text-slate-300 tabular-nums">
                            {slotBauAtivo.quantidade}/{defBauAtiva.maxStack} un.
                            {durBauAtual !== null && durBauMax !== null && (
                              <>
                                {' · '}Dur.{' '}
                                <span className="font-semibold text-emerald-300">
                                  {durBauAtual}/{durBauMax}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {defBauAtiva.descricao}
                      </p>
                      {defBauAtiva.aplicacoes && defBauAtiva.aplicacoes.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {defBauAtiva.aplicacoes.map((ap) => (
                            <span
                              key={ap.tipo}
                              className="rounded border border-[#f4c668]/35 bg-[#f4c668]/10 px-1.5 py-0.5 text-[9px] font-medium text-[#f4c668]"
                            >
                              {LABEL_APLICACAO[ap.tipo]}: nv. {ap.nivel}
                            </span>
                          ))}
                        </div>
                      )}
                      {onPegarDoBauProximo && (
                        <div className="mt-0.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => onPegarDoBauProximo(bauAtivoProximo.id, idxBauDetalhe)}
                            className="rounded-md border border-[#f4c668]/55 bg-[#f4c668]/20 px-3 py-1.5 text-xs font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/30"
                          >
                            Pegar do baú
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-5 text-center text-xs text-slate-500">
                      Selecione um item do baú para ver detalhes e pegar.
                    </div>
                  )}
                </PainelDetalhesItemPadrao>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
