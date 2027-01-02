import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CATALOGO_ITENS,
  classificarTipoColetaPa,
  ehPa,
  ehTileDeAreiaDeserto,
} from './inventarioLogica';
import { selecionarAlvosColetaPa } from '../render/indicadorPa';
import { temSpritePixelArt } from '../ui/pixelArtSprites';

test('item areia existe no catálogo, é distinto de terra_seca (argila) e possui sprite 32x32', () => {
  const areia = CATALOGO_ITENS.areia;
  const argila = CATALOGO_ITENS.terra_seca;
  assert.ok(areia, 'areia deve existir em CATALOGO_ITENS');
  assert.equal(areia.nome, 'Areia');
  assert.notEqual(areia.id, argila.id);
  assert.notEqual(areia.nome, argila.nome);
  assert.ok(areia.valorBase > 0);
  assert.ok(areia.peso > 0);
  assert.equal(areia.categoria, 'recurso');
  assert.equal(temSpritePixelArt('areia'), true);
});

test('classificarTipoColetaPa distingue areia de deserto, argila/terra e tiles não coletáveis', () => {
  // Terrenos áridos/desérticos -> areia
  for (const id of ['areia_clara', 'areia_dourada', 'areia_vermelha', 'areia_compactada', 'duna_alta', 'terra_salgada']) {
    assert.equal(ehTileDeAreiaDeserto(id), true, `${id} deve ser areia de deserto`);
    assert.equal(classificarTipoColetaPa(id), 'areia', `${id} deve coletar areia`);
  }

  // Argila e solos de terra -> terra_seca
  for (const id of ['argila_seca', 'terra_comum', 'terra_fertil', 'margem_de_rio_lama']) {
    assert.equal(ehTileDeAreiaDeserto(id), false, `${id} não deve ser areia de deserto`);
    assert.equal(classificarTipoColetaPa(id), 'terra_seca', `${id} deve coletar terra_seca`);
  }

  // Praia costeira, grama, água e pedra não são areia de deserto
  for (const id of ['praia_areia_clara', 'praia_areia_molhada', 'grama_baixa', 'mar', 'rocha_escura']) {
    assert.equal(ehTileDeAreiaDeserto(id), false, `${id} não deve ser areia de deserto`);
    assert.equal(classificarTipoColetaPa(id), null, `${id} não deve ser coletável pela pá`);
  }
});

test('ehPa identifica corretamente ferramentas de pá', () => {
  assert.equal(ehPa('pa_madeira'), true);
  assert.equal(ehPa('espada'), false);
  assert.equal(ehPa('machado_pedra'), false);
  assert.equal(ehPa(null), false);
});

test('selecionarAlvosColetaPa retorna no máximo 1 tile por tipo mesmo com 20+ tiles de cada à frente', () => {
  const tamanhoMapa = 64;
  const metade = tamanhoMapa * 0.5;
  const grade = new Map<string, string>();

  // 25 tiles de argila à frente (dz de -2 a -6, dx de -2 a +2)
  for (let dz = -2; dz >= -6; dz--) {
    for (let dx = -2; dx <= 2; dx++) {
      grade.set(`${metade + dx},${metade + dz}`, 'argila_seca');
    }
  }
  // 25 tiles de areia desértica mais à frente (dz de -8 a -12, dx de -2 a +2)
  for (let dz = -8; dz >= -12; dz--) {
    for (let dx = -2; dx <= 2; dx++) {
      grade.set(`${metade + dx},${metade + dz}`, 'areia_dourada');
    }
  }
  // Tile atrás do jogador e tile além de 15 blocos devem ser ignorados
  grade.set(`${metade},${metade + 3}`, 'areia_clara');
  grade.set(`${metade},${metade - 18}`, 'terra_comum');

  const res = selecionarAlvosColetaPa({
    jogadorX: 0.5,
    jogadorZ: 0.5,
    forwardX: 0,
    forwardZ: -1,
    tamanhoMapa,
    obterTileId: (gx, gz) => grade.get(`${gx},${gz}`) ?? 'grama_baixa',
  });

  // Exatamente 1 tile de argila (o mais próximo à frente: dx=0, dz=-2)
  assert.ok(res.terra_seca, 'deve encontrar 1 tile de argila');
  assert.equal(res.terra_seca.gx, metade);
  assert.equal(res.terra_seca.gz, metade - 2);
  assert.equal(res.terra_seca.tipo, 'terra_seca');

  // Exatamente 1 tile de areia (o mais próximo à frente: dx=0, dz=-8, ignorando o que está atrás)
  assert.ok(res.areia, 'deve encontrar 1 tile de areia');
  assert.equal(res.areia.gx, metade);
  assert.equal(res.areia.gz, metade - 8);
  assert.equal(res.areia.tipo, 'areia');
});

test('selecionarAlvosColetaPa ignora tiles fora do campo de 15 blocos', () => {
  const tamanhoMapa = 64;
  const metade = tamanhoMapa * 0.5;
  const res = selecionarAlvosColetaPa({
    jogadorX: 0.5,
    jogadorZ: 0.5,
    forwardX: 0,
    forwardZ: -1,
    tamanhoMapa,
    obterTileId: (gx, gz) =>
      gx === metade && gz === metade - 16 ? 'areia_dourada' : 'grama_baixa',
  });
  assert.equal(res.areia, null);
  assert.equal(res.terra_seca, null);
});
