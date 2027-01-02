import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  RAIO_BAUS_PROXIMOS_TILES,
  consumirIngredientesComBaus,
  contarItemComBaus,
  filtrarBausPorRaio,
  jogadorPossuiItemComBaus,
  maxFabricavelReceitaComBaus,
  podeFabricarReceitaComBaus,
  type BauProximoDados,
} from './bausProximosLogica';
import {
  RECEITAS_FORNO_SIMPLES,
  RECEITAS_MANUAIS,
  adicionarItemNaMochila,
  contarItemNaMochila,
  criarBauTesteInicial,
  criarEstadoInventarioInicial,
  fabricarReceitaManual,
  podeFabricarReceita,
  type SlotInventario,
} from './inventarioLogica';
import {
  RECEITAS_FOGUEIRA,
  assarNaFogueira,
  podeAssarNaFogueira,
} from './culinariaLogica';
import {
  RECEITAS_FORJA_COBRE,
  RECEITAS_MESA_ARTESANATO,
  fabricarNaForja,
  iniciarFilaEstacao,
  jogadorPossuiMartelo,
  maxFabricavelNaForja,
  podeFabricarNaForja,
} from './recursosForjasLogica';

function criarBauCom(itens: Array<{ itemId: NonNullable<SlotInventario>['itemId']; quantidade: number }>, id = 'bau_1', rotulo = 'Baú 1'): BauProximoDados {
  const slots = criarBauTesteInicial();
  itens.forEach((it, idx) => {
    slots[idx] = { itemId: it.itemId, quantidade: it.quantidade };
  });
  return { id, rotulo, titulo: rotulo, slots };
}

test('filtrarBausPorRaio inclui exatamente baús até 12 tiles e ordena do mais próximo ao mais distante', () => {
  const baus = [
    { id: 'longe', x: 22.01, z: 10 },
    { id: 'borda', x: 22, z: 10 },
    { id: 'perto', x: 11, z: 10 },
    { id: 'diagonal_ok', x: 18.4, z: 18.4 }, // sqrt(70.56+70.56)=11.8794
    { id: 'diagonal_fora', x: 19, z: 19 }, // sqrt(81+81)=12.7279
  ];
  const filtrados = filtrarBausPorRaio(10, 10, baus, RAIO_BAUS_PROXIMOS_TILES);
  assert.deepEqual(
    filtrados.map((b) => b.id),
    ['perto', 'diagonal_ok', 'borda'],
  );
  assert.equal(RAIO_BAUS_PROXIMOS_TILES, 12);
});

test('consumirIngredientesComBaus consome da mochila primeiro e depois dos baús na ordem de proximidade', () => {
  let inv = criarEstadoInventarioInicial();
  inv = adicionarItemNaMochila(inv, 'madeira', 2).inv;

  const bauPerto = criarBauCom([{ itemId: 'madeira', quantidade: 3 }], 'b1', 'Baú 1');
  const bauMedio = criarBauCom([{ itemId: 'madeira', quantidade: 5 }], 'b2', 'Baú 2');

  const res = consumirIngredientesComBaus(inv, [bauPerto, bauMedio], [
    { itemId: 'madeira', quantidade: 7 },
  ]);
  assert.equal(res.ok, true);
  assert.equal(contarItemNaMochila(res.inv, 'madeira'), 0);
  assert.equal(contarItemComBaus(res.inv, [{ ...bauPerto, slots: res.bausAtualizados.b1! }], 'madeira'), 0);
  assert.equal(
    contarItemComBaus(res.inv, [{ ...bauMedio, slots: res.bausAtualizados.b2! }], 'madeira'),
    3,
  );
});

test('consumirIngredientesComBaus falha sem modificar mochila ou baús quando falta recurso', () => {
  let inv = criarEstadoInventarioInicial();
  inv = adicionarItemNaMochila(inv, 'madeira', 1).inv;
  const bau = criarBauCom([{ itemId: 'madeira', quantidade: 2 }], 'b1', 'Baú 1');

  const res = consumirIngredientesComBaus(inv, [bau], [{ itemId: 'madeira', quantidade: 5 }]);
  assert.equal(res.ok, false);
  assert.equal(res.faltandoItemId, 'madeira');
  assert.deepEqual(res.bausAtualizados, {});
  assert.equal(contarItemNaMochila(inv, 'madeira'), 1);
  assert.equal(bau.slots[0]?.quantidade, 2);
});

test('forja e mesa de artesanato usam recursos e martelo dos baús próximos em 4 tiles', () => {
  let inv = criarEstadoInventarioInicial();
  inv = adicionarItemNaMochila(inv, 'barra_cobre', 1).inv;

  const bauMartelo = criarBauCom(
    [
      { itemId: 'martelo_pedra', quantidade: 1 },
      { itemId: 'barra_cobre', quantidade: 3 },
      { itemId: 'madeira', quantidade: 2 },
      { itemId: 'couro', quantidade: 1 },
    ],
    'inicial',
    'Baú inicial',
  );

  // Sem baús próximos não pode forjar nem tem martelo
  const recEspadaCobre = RECEITAS_FORJA_COBRE.find((r) => r.resultadoId === 'espada_cobre')!;
  assert.equal(jogadorPossuiMartelo(inv), false);
  assert.equal(podeFabricarNaForja(inv, recEspadaCobre).ok, false);

  // Com baú próximo detecta martelo e ingredientes combinados (1 barra na mochila + 3 no baú = 4)
  assert.equal(jogadorPossuiMartelo(inv, [bauMartelo]), true);
  assert.equal(podeFabricarNaForja(inv, recEspadaCobre, { bausProximos: [bauMartelo] }).ok, true);
  assert.equal(maxFabricavelNaForja(inv, recEspadaCobre, { bausProximos: [bauMartelo] }), 1);

  const forjado = fabricarNaForja(inv, recEspadaCobre, { bausProximos: [bauMartelo] });
  assert.equal(forjado.ok, true, forjado.erro);
  assert.equal(contarItemNaMochila(forjado.inv, 'espada_cobre'), 1);
  assert.equal(contarItemNaMochila(forjado.inv, 'barra_cobre'), 0);
  // O martelo permanece intacto no baú e os ingredientes consumidos foram descontados
  const slotsDepois = forjado.bausAtualizados!.inicial!;
  assert.equal(slotsDepois[0]?.itemId, 'martelo_pedra');
  assert.equal(slotsDepois[1], null);

  // Fila de mesa de artesanato também consome dos baús
  const recTabua = RECEITAS_MESA_ARTESANATO.find((r) => r.resultadoId === 'tabua_madeira')!;
  const bauMadeira = criarBauCom([{ itemId: 'madeira', quantidade: 4 }], 'b2', 'Baú 1');
  const estacao = {
    id: 'forja_1',
    tipo: 'mesa_artesanato' as const,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    filaRestante: 0,
    progressoMs: 0,
  };
  const filaRes = iniciarFilaEstacao(criarEstadoInventarioInicial(), estacao, recTabua, 2, {
    bausProximos: [bauMadeira],
  });
  assert.equal(filaRes.ok, true, filaRes.erro);
  assert.equal(filaRes.estacao.filaRestante, 2);
  assert.equal(filaRes.bausAtualizados?.b2?.[0], null);
});

test('forno simples e fogueira usam pederneira e ingredientes dos baús próximos sem vazar se mochila estiver cheia', () => {
  const recTijolo = RECEITAS_FORNO_SIMPLES.find((r) => r.id === 'tijolo_argila')!;
  const invVazio = criarEstadoInventarioInicial();
  const bauForno = criarBauCom(
    [
      { itemId: 'pederneira_pedra', quantidade: 1 },
      { itemId: 'terra_seca', quantidade: 8 },
      { itemId: 'madeira', quantidade: 6 },
    ],
    'b1',
  );
  assert.equal(jogadorPossuiItemComBaus(invVazio, [bauForno], 'pederneira_pedra'), true);
  assert.equal(podeFabricarReceitaComBaus(invVazio, recTijolo, 2, { bausProximos: [bauForno] }).pode, true);
  assert.equal(maxFabricavelReceitaComBaus(invVazio, recTijolo, { bausProximos: [bauForno] }), 2);

  // Fogueira
  const recCarne = RECEITAS_FOGUEIRA[0];
  const bauFogueira = criarBauCom([{ itemId: recCarne.ingredienteId, quantidade: recCarne.ingredienteQtd }], 'bf');
  assert.equal(podeAssarNaFogueira(invVazio, recCarne, true, { bausProximos: [bauFogueira] }).ok, true);
  const assado = assarNaFogueira(invVazio, recCarne, true, { bausProximos: [bauFogueira] });
  assert.equal(assado.ok, true, assado.erro);
  assert.equal(contarItemNaMochila(assado.inv, recCarne.resultadoId), recCarne.resultadoQtd);
  assert.equal(assado.bausAtualizados?.bf?.[0], null);

  // Com mochila lotada, assarNaFogueira falha sem consumir o item do baú
  let invCheia = criarEstadoInventarioInicial();
  invCheia = {
    ...invCheia,
    mochila: invCheia.mochila.map(() => ({ itemId: 'pedra' as const, quantidade: 99 })),
  };
  const bauCheioTeste = criarBauCom([{ itemId: recCarne.ingredienteId, quantidade: 2 }], 'bf2');
  const falhouCheia = assarNaFogueira(invCheia, recCarne, true, { bausProximos: [bauCheioTeste] });
  assert.equal(falhouCheia.ok, false);
  assert.equal(bauCheioTeste.slots[0]?.quantidade, 2);
});

test('fabricação manual NUNCA usa itens de baús próximos (exceção obrigatória)', () => {
  const recCorda = RECEITAS_MANUAIS.find((r) => r.resultadoId === 'corda')!;
  const invVazio = criarEstadoInventarioInicial();
  const bauFibra = criarBauCom([{ itemId: 'fibra_grama', quantidade: 10 }], 'b_manual');
  assert.equal(contarItemComBaus(invVazio, [bauFibra], 'fibra_grama'), 10);
  assert.equal(podeFabricarReceita(invVazio, recCorda).pode, false);
  assert.equal(fabricarReceitaManual(invVazio, recCorda).ok, false);
  assert.equal(bauFibra.slots[0]?.quantidade, 10);
});

test('MenuInventario exibe botões dos baús ao lado de MOCHILA e painel de baú seguindo o padrão de grade quadrada', () => {
  const ui = readFileSync(new URL('../ui/MenuInventario.tsx', import.meta.url), 'utf8');
  assert.ok(ui.includes('data-baus-proximos="lista"'));
  assert.ok(ui.includes('data-painel-bau-proximo={bauAtivoProximo.id}'));
  assert.ok(ui.includes('Pegar todos'));
  assert.ok(ui.includes('Pegar do baú'));
  assert.ok(ui.includes('Guardar no baú'));
  // Botões de baús próximos aparecem dentro do cabeçalho de Mochila
  const idxMochilaHeader = ui.indexOf('Mochila ({atributos.slotsUsados}/{atributos.slotsMax})');
  const idxBausLista = ui.indexOf('data-baus-proximos="lista"');
  assert.ok(idxMochilaHeader > 0 && idxBausLista > idxMochilaHeader && idxBausLista - idxMochilaHeader < 400);
});
