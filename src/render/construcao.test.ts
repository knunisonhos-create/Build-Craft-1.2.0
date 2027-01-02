import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALTURA_TIJOLO,
  INTERVALO_COLUNA_ESCADA,
  INTERVALO_COLUNA_PLANO,
  MAX_COMPRIMENTO_ESCADA,
  MAX_COMPRIMENTO_PLANO,
  calcularBlocosEstrutura,
  deveGerarColunaApoio,
} from './construcao';

test('constantes de ponte e escada definem coluna a cada 5 tiles e comprimento 12', () => {
  assert.equal(INTERVALO_COLUNA_PLANO, 5);
  assert.equal(INTERVALO_COLUNA_ESCADA, 5);
  assert.equal(MAX_COMPRIMENTO_PLANO, 12);
  assert.equal(MAX_COMPRIMENTO_ESCADA, 12);
});

test('deveGerarColunaApoio marca apenas tiles múltiplos de 5 em plano e escada', () => {
  for (let i = 0; i < 12; i++) {
    const esperado = i === 4 || i === 9;
    assert.equal(deveGerarColunaApoio(i, 'plano'), esperado, `plano i=${i}`);
    assert.equal(deveGerarColunaApoio(i, 'escada'), esperado, `escada i=${i}`);
    assert.equal(deveGerarColunaApoio(i, 'parede'), false, `parede i=${i}`);
  }
});

test('modo plano cria ponte oca sem tijolos embaixo e com coluna até o chão a cada 5 tiles', () => {
  const metadeMapa = 100;
  const yDeck = 2.0;
  const ySolo = 0.0;

  const { blocos, colisores, comprimento } = calcularBlocosEstrutura({
    modo: 'plano',
    ancora: { gx: 100, gz: 100, y: yDeck },
    cursorGx: 111,
    cursorGz: 100,
    alturaTijolos: 1,
    metadeMapa,
    amostrarSolo: () => ySolo,
  });

  assert.equal(comprimento, 12);

  for (let i = 0; i < comprimento; i++) {
    const sx = 100 + i - metadeMapa + 0.5;
    const blocosTile = blocos.filter((b) => Math.abs(b.sx - sx) < 1e-6);
    if (i === 4 || i === 9) {
      assert.ok(blocosTile.length > 1, `tile ${i + 1} deve ter coluna de apoio`);
      const menorY = Math.min(...blocosTile.map((b) => b.y));
      assert.ok(
        menorY <= ySolo + 0.04,
        `coluna no tile ${i + 1} deve alcançar o solo (menorY=${menorY})`,
      );
      const maiorY = Math.max(...blocosTile.map((b) => b.y));
      assert.ok(Math.abs(maiorY - yDeck) < 1e-6);
    } else {
      assert.equal(blocosTile.length, 1, `tile ${i + 1} deve ser oco embaixo`);
      assert.ok(Math.abs(blocosTile[0].y - yDeck) < 1e-6);
    }
  }

  const decks = colisores.filter((c) => c.ehPonte && c.subivel);
  assert.equal(decks.length, 12);
  const colunasColisao = colisores.filter((c) => !c.ehPonte);
  assert.equal(colunasColisao.length, 2);
});

test('modo escada cria degraus ocos e coluna até o chão a cada 5 tiles', () => {
  const metadeMapa = 100;
  const ySolo = 0.0;

  const { blocos, colisores, comprimento } = calcularBlocosEstrutura({
    modo: 'escada',
    ancora: { gx: 100, gz: 100, y: 0.0 },
    cursorGx: 111,
    cursorGz: 100,
    alturaTijolos: 1,
    metadeMapa,
    amostrarSolo: () => ySolo,
  });

  assert.equal(comprimento, 12);

  for (let i = 0; i < comprimento; i++) {
    const sx = 100 + i - metadeMapa + 0.5;
    const blocosTile = blocos.filter((b) => Math.abs(b.sx - sx) < 1e-6);
    const yEsperado = i * ALTURA_TIJOLO;
    if (i === 4 || i === 9) {
      assert.ok(blocosTile.length > 1, `degrau ${i + 1} deve ter coluna de apoio`);
      const menorY = Math.min(...blocosTile.map((b) => b.y));
      assert.ok(
        menorY <= ySolo + 0.04,
        `coluna no degrau ${i + 1} deve alcançar o solo (menorY=${menorY})`,
      );
      const maiorY = Math.max(...blocosTile.map((b) => b.y));
      assert.ok(Math.abs(maiorY - yEsperado) < 1e-6);
    } else {
      assert.equal(blocosTile.length, 1, `degrau ${i + 1} deve ser oco embaixo`);
      assert.ok(Math.abs(blocosTile[0].y - yEsperado) < 1e-6);
    }
  }

  const degraus = colisores.filter((c) => c.ehPonte && c.subivel);
  assert.equal(degraus.length, 12);
  const colunasColisao = colisores.filter((c) => !c.ehPonte);
  assert.equal(colunasColisao.length, 2);
});

test('modo parede continua preenchido sem colunas extras e respeita alturaTijolos', () => {
  const metadeMapa = 100;
  const alturaTijolos = 3;

  const { blocos, colisores, comprimento } = calcularBlocosEstrutura({
    modo: 'parede',
    ancora: { gx: 100, gz: 100, y: 1.0 },
    cursorGx: 105,
    cursorGz: 100,
    alturaTijolos,
    metadeMapa,
    amostrarSolo: () => 1.0,
  });

  assert.equal(comprimento, 6);
  assert.equal(blocos.length, 6 * alturaTijolos);
  assert.equal(colisores.length, 6);
  assert.ok(colisores.every((c) => !c.ehPonte));
});
