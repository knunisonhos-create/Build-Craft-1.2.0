import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CATALOGO_ITENS,
  RECEITAS_MANUAIS,
  SLOTS_BAU_TESTE,
  bauEstaVazio,
  classificarReceitaCriacao,
  criarBauTesteInicial,
  normalizarSlotsBau,
  ehEstacaoPosicionavel,
  ehItemPosicionavelConstrucao,
} from './inventarioLogica';
import { RECEITAS_MESA_ARTESANATO } from './recursosForjasLogica';
import {
  MENSAGEM_SONO_FRIO,
  RAIO_AQUECIMENTO_FOGUEIRA,
  estaPertoDeFogueiraAcesa,
} from './culinariaLogica';
import { criarZonaEstacaoConstrucao } from './zonasExclusaoConstrucao';
import { temSpritePixelArt } from '../ui/pixelArtSprites';

test('fogueira eh item de construcao posicionavel feito apenas de madeira e pedra', () => {
  assert.equal(ehEstacaoPosicionavel('fogueira'), true);
  assert.equal(ehItemPosicionavelConstrucao('fogueira'), true);
  assert.equal(CATALOGO_ITENS.fogueira.categoria, 'construcao');
  assert.equal(temSpritePixelArt('fogueira'), true);

  const receita = RECEITAS_MANUAIS.find((r) => r.resultadoId === 'fogueira');
  assert.ok(receita, 'Receita da fogueira deve existir na aba Criação');
  assert.equal(classificarReceitaCriacao(receita), 'construcao');
  assert.equal(receita.ingredientes.length, 2);
  const ids = receita.ingredientes.map((i) => i.itemId).sort();
  assert.deepEqual(ids, ['madeira', 'pedra']);

  const zona = criarZonaEstacaoConstrucao('fogueira', 'f1', 10, 20, 0);
  assert.equal(zona.tipo, 'circulo');
  assert.equal(zona.id, 'estacao:fogueira:f1');
});

test('bau_madeira eh fabricado na mesa de artesanato com madeira e ferro e eh posicionavel', () => {
  assert.equal(ehEstacaoPosicionavel('bau_madeira'), true);
  assert.equal(ehItemPosicionavelConstrucao('bau_madeira'), true);
  assert.equal(CATALOGO_ITENS.bau_madeira.categoria, 'construcao');
  assert.equal(temSpritePixelArt('bau_madeira'), true);

  const receita = RECEITAS_MESA_ARTESANATO.find((r) => r.resultadoId === 'bau_madeira');
  assert.ok(receita, 'Receita do baú deve existir na Bancada de Artesanato');
  assert.equal(receita.forja, 'mesa_artesanato');
  assert.equal(receita.ingredientes.length, 2);
  const ids = receita.ingredientes.map((i) => i.itemId).sort();
  assert.deepEqual(ids, ['barra_ferro', 'madeira']);

  const zona = criarZonaEstacaoConstrucao('bau_madeira', 'b1', 5, 6, 0.5);
  assert.equal(zona.tipo, 'caixa_rotacionada');
  assert.equal(zona.id, 'estacao:bau_madeira:b1');
});

test('bauEstaVazio identifica corretamente bau vazio e bau com itens', () => {
  const bau = criarBauTesteInicial();
  assert.equal(SLOTS_BAU_TESTE, 24);
  assert.equal(bau.length, 24);
  assert.equal(bauEstaVazio(bau), true);
  bau[23] = { itemId: 'pedra', quantidade: 2 };
  assert.equal(bauEstaVazio(bau), false);
  bau[23] = null;
  assert.equal(bauEstaVazio(bau), true);
});

test('normalizarSlotsBau expande baus antigos de 16 espacos para 24 preservando itens', () => {
  const antigo: Array<ReturnType<typeof criarBauTesteInicial>[number]> = Array.from({ length: 16 }, () => null);
  antigo[0] = { itemId: 'madeira', quantidade: 10 };
  antigo[15] = { itemId: 'pedra', quantidade: 5 };
  const migrado = normalizarSlotsBau(antigo);
  assert.equal(migrado.length, 24);
  assert.deepEqual(migrado[0], { itemId: 'madeira', quantidade: 10 });
  assert.deepEqual(migrado[15], { itemId: 'pedra', quantidade: 5 });
  assert.equal(migrado[16], null);
  assert.equal(migrado[23], null);
});

test('estaPertoDeFogueiraAcesa detecta calor apenas de fogueiras acesas no raio', () => {
  assert.equal(
    estaPertoDeFogueiraAcesa(0, 0, [
      { x: 2, z: 2, acesa: false },
      { x: RAIO_AQUECIMENTO_FOGUEIRA + 5, z: 0, acesa: true },
    ]),
    false,
  );
  assert.equal(
    estaPertoDeFogueiraAcesa(0, 0, [
      { x: 30, z: 30, acesa: false },
      { x: 4, z: 3, acesa: true },
    ]),
    true,
  );
  assert.equal(
    MENSAGEM_SONO_FRIO,
    'Você dormiu ao relento no frio... não recuperou seus ferimentos.',
  );
});
