import {
  CATALOGO_ITENS,
  contarItemNaMochila,
  jogadorPossuiItem,
  removerItemDaMochila,
  type EstadoInventario,
  type ReceitaFabricacao,
  type SlotInventario,
  type TipoItemId,
} from './inventarioLogica';

/** Raio máximo em metros/tiles entre a estação de produção e um baú para usar seus itens. */
export const RAIO_BAUS_PROXIMOS_TILES = 12;

export interface BauPosicionadoReferencia {
  id: string;
  x: number;
  z: number;
}

export interface BauProximoDados {
  id: string;
  rotulo: string;
  titulo: string;
  slots: Array<SlotInventario | null>;
  x?: number;
  z?: number;
  dist?: number;
  podeRecolher?: boolean;
}

export function filtrarBausPorRaio<T extends BauPosicionadoReferencia>(
  refX: number,
  refZ: number,
  baus: ReadonlyArray<T>,
  raio = RAIO_BAUS_PROXIMOS_TILES,
): Array<T & { dist: number }> {
  const raioSq = raio * raio;
  const encontrados: Array<T & { dist: number }> = [];
  for (let i = 0; i < baus.length; i++) {
    const b = baus[i];
    const dx = b.x - refX;
    const dz = b.z - refZ;
    const distSq = dx * dx + dz * dz;
    if (distSq <= raioSq) {
      encontrados.push({ ...b, dist: Math.sqrt(distSq) });
    }
  }
  encontrados.sort((a, b) => a.dist - b.dist);
  return encontrados;
}

export function contarItemEmBaus(
  bausProximos: ReadonlyArray<BauProximoDados> | undefined,
  itemId: TipoItemId,
): number {
  if (!bausProximos || bausProximos.length === 0) return 0;
  let total = 0;
  for (let b = 0; b < bausProximos.length; b++) {
    const slots = bausProximos[b].slots;
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (s && s.itemId === itemId && s.quantidade > 0) {
        total += s.quantidade;
      }
    }
  }
  return total;
}

export function contarItemComBaus(
  inv: EstadoInventario,
  bausProximos: ReadonlyArray<BauProximoDados> | undefined,
  itemId: TipoItemId,
): number {
  return contarItemNaMochila(inv, itemId) + contarItemEmBaus(bausProximos, itemId);
}

export function jogadorPossuiItemComBaus(
  inv: EstadoInventario,
  bausProximos: ReadonlyArray<BauProximoDados> | undefined,
  itemId: TipoItemId,
): boolean {
  if (jogadorPossuiItem(inv, itemId)) return true;
  return contarItemEmBaus(bausProximos, itemId) > 0;
}

export interface ResultadoConsumoComBaus {
  ok: boolean;
  inv: EstadoInventario;
  bausAtualizados: Record<string, Array<SlotInventario | null>>;
  faltandoItemId?: TipoItemId;
}

/**
 * Consome ingredientes usando a mochila primeiro e, para o restante,
 * todos os baús próximos em ordem de proximidade (sem modificar entrada em caso de falha).
 */
export function consumirIngredientesComBaus(
  inv: EstadoInventario,
  bausProximos: ReadonlyArray<BauProximoDados> | undefined,
  ingredientes: ReadonlyArray<{ itemId: TipoItemId; quantidade: number }>,
): ResultadoConsumoComBaus {
  const totaisPorItem = new Map<TipoItemId, number>();
  for (let i = 0; i < ingredientes.length; i++) {
    const ing = ingredientes[i];
    if (ing.quantidade <= 0) continue;
    totaisPorItem.set(ing.itemId, (totaisPorItem.get(ing.itemId) ?? 0) + ing.quantidade);
  }

  for (const [itemId, qtd] of totaisPorItem.entries()) {
    if (contarItemComBaus(inv, bausProximos, itemId) < qtd) {
      return { ok: false, inv, bausAtualizados: {}, faltandoItemId: itemId };
    }
  }

  let invAtual = inv;
  const clones = new Map<string, Array<SlotInventario | null>>();

  for (const [itemId, qtd] of totaisPorItem.entries()) {
    const naMochila = contarItemNaMochila(invAtual, itemId);
    const daMochila = Math.min(naMochila, qtd);
    if (daMochila > 0) {
      const r = removerItemDaMochila(invAtual, itemId, daMochila);
      if (!r.ok) {
        return { ok: false, inv, bausAtualizados: {}, faltandoItemId: itemId };
      }
      invAtual = r.inv;
    }

    let restante = qtd - daMochila;
    if (restante > 0 && bausProximos && bausProximos.length > 0) {
      for (let b = 0; b < bausProximos.length && restante > 0; b++) {
        const bau = bausProximos[b];
        const slotsBase = clones.get(bau.id) ?? bau.slots;
        let slotsCopia: Array<SlotInventario | null> | null = clones.get(bau.id) ?? null;

        for (let i = slotsBase.length - 1; i >= 0 && restante > 0; i--) {
          const slot = (slotsCopia ?? slotsBase)[i];
          if (!slot || slot.itemId !== itemId || slot.quantidade <= 0) continue;
          if (!slotsCopia) {
            slotsCopia = slotsBase.slice();
          }
          if (slot.quantidade <= restante) {
            restante -= slot.quantidade;
            slotsCopia[i] = null;
          } else {
            slotsCopia[i] = { ...slot, quantidade: slot.quantidade - restante };
            restante = 0;
          }
        }

        if (slotsCopia) {
          clones.set(bau.id, slotsCopia);
        }
      }
    }

    if (restante > 0) {
      return { ok: false, inv, bausAtualizados: {}, faltandoItemId: itemId };
    }
  }

  const bausAtualizados: Record<string, Array<SlotInventario | null>> = {};
  for (const [id, slots] of clones.entries()) {
    bausAtualizados[id] = slots;
  }

  return { ok: true, inv: invAtual, bausAtualizados };
}

export function podeFabricarReceitaComBaus(
  inv: EstadoInventario,
  receita: ReceitaFabricacao,
  qtd = 1,
  opcoes?: { custoZero?: boolean; bausProximos?: ReadonlyArray<BauProximoDados> },
): { pode: boolean; motivo?: string } {
  if (qtd <= 0) return { pode: false, motivo: 'Quantidade inválida' };
  if (opcoes?.custoZero) return { pode: true };
  if (
    receita.equipamentoNecessario &&
    !jogadorPossuiItemComBaus(inv, opcoes?.bausProximos, receita.equipamentoNecessario)
  ) {
    return {
      pode: false,
      motivo: `Requer ${CATALOGO_ITENS[receita.equipamentoNecessario].nome}`,
    };
  }
  for (let i = 0; i < receita.ingredientes.length; i++) {
    const ing = receita.ingredientes[i];
    if (contarItemComBaus(inv, opcoes?.bausProximos, ing.itemId) < ing.quantidade * qtd) {
      return {
        pode: false,
        motivo: `Falta ${CATALOGO_ITENS[ing.itemId].nome}`,
      };
    }
  }
  return { pode: true };
}

export function maxFabricavelReceitaComBaus(
  inv: EstadoInventario,
  receita: ReceitaFabricacao,
  opcoes?: { custoZero?: boolean; bausProximos?: ReadonlyArray<BauProximoDados> },
): number {
  if (opcoes?.custoZero) return 99;
  if (
    receita.equipamentoNecessario &&
    !jogadorPossuiItemComBaus(inv, opcoes?.bausProximos, receita.equipamentoNecessario)
  ) {
    return 0;
  }
  let max = Infinity;
  for (let i = 0; i < receita.ingredientes.length; i++) {
    const ing = receita.ingredientes[i];
    const disponivel = contarItemComBaus(inv, opcoes?.bausProximos, ing.itemId);
    const possivel = Math.floor(disponivel / ing.quantidade);
    if (possivel < max) max = possivel;
  }
  return Number.isFinite(max) ? Math.max(0, max) : 0;
}
