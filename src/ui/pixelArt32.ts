/**
 * Catálogo completo de sprites 32×32 em pixel art para TODOS os 291 itens do jogo.
 *
 * Prioridade de origem (100% dos 291 itens cobertos em pixel art 32×32 fiel à referência):
 * 1. `SPRITES_REF_32` — 4 sprites extraídos diretamente da imagem de referência do usuário.
 * 2. `SPRITES_SHEETS_32` — 95 sprites artesanais do 1º lote (6 folhas 4×4).
 * 3. `SPRITES_SHEETS2_32` — 96 sprites artesanais do 2º lote (6 folhas 4×4).
 * 4. `pixelArtVariantes32` — 96 variações cromáticas seletivas fiéis derivadas dos 195 sprites acima.
 */

import type { TipoItemId } from '../jogo/inventarioLogica';
import { criarSprite, RAMPA, type RampaCor } from './pixelArt32Base';
import {
  pAdaga,
  pAmora,
  pAnel,
  pArco,
  pArmadura,
  pBarco,
  pBarra,
  pBau,
  pBloco,
  pBolsa,
  pBotas,
  pBracelete,
  pBrincos,
  pCajado,
  pCama,
  pCapa,
  pCarne,
  pCasa,
  pChave,
  pCinto,
  pCogumelo,
  pColar,
  pCorda,
  pCouro,
  pCranio,
  pCristal,
  pElmo,
  pEncantamento,
  pErva,
  pEscada,
  pEscama,
  pEscudo,
  pEspada,
  pEstacao,
  pFeitico,
  pFlecha,
  pFlor,
  pFogueira,
  pFoice,
  pFrutaRedonda,
  pGarrafa,
  pGel,
  pLanca,
  pLanterna,
  pLivro,
  pMachado,
  pManopla,
  pMapa,
  pMartelo,
  pMinerio,
  pMochila,
  pMoeda,
  pOsso,
  pPa,
  pPao,
  pPeixe,
  pPena,
  pPicareta,
  pPocao,
  pPresa,
  pSemente,
  pTabua,
  pTesoura,
  pTiara,
  pTigelaComida,
  pTijolo,
  pTocha,
  pTorta,
  pTronco,
  pVaraPesca,
} from './pixelArt32Formas';
import { SPRITES_REF_32 } from './pixelArtRef32';
import { SPRITES_SHEETS_32 } from './pixelArtSheets32';
import { SPRITES_SHEETS2_32 } from './pixelArtSheets2_32';
import { construirVariantes32 } from './pixelArtVariantes32';
import type { SpritePixelArtDef } from './pixelArtSprites';

// ---------------------------------------------------------------------------
// SILHUETAS 32×32 ESPECÍFICAS (itens únicos fora dos arquétipos genéricos)
// ---------------------------------------------------------------------------

const pRocha = (r: RampaCor, seed: number) =>
  criarSprite((t) => {
    t.elipse(16, 18, 10.5, 8.2, r, seed, -10);
    t.poligono([[9, 13], [16, 7], [24, 12], [22, 19], [11, 20]], r, seed + 1);
    t.linha(12, 10, 18, 9, r[4]);
    t.linha(10, 18, 18, 22, r[0]);
  });

const pTerra = (r: RampaCor, seed: number) =>
  criarSprite((t) => {
    t.poligono([[5, 22], [10, 11], [17, 9], [23, 14], [27, 23], [16, 26]], r, seed);
    t.disco(13, 18, 2.0, RAMPA.pedra, seed + 1, false);
    t.disco(21, 20, 1.5, RAMPA.areia, seed + 2, false);
    t.linha(11, 13, 17, 11, r[4]);
  });

const pAreia = (r: RampaCor, seed: number) =>
  criarSprite((t) => {
    // Monte fino de areia dourada do deserto com grãos brilhantes
    t.poligono([[3, 24], [10, 14], [16, 9], [22, 14], [29, 24], [16, 26]], r, seed);
    t.linha(12, 13, 16, 10, r[4]);
    t.linha(16, 10, 21, 15, r[3]);
    t.linha(8, 22, 15, 24, r[1]);
    t.linha(17, 24, 25, 23, r[0]);
    t.px(12, 18, r[4]);
    t.px(18, 17, r[4]);
    t.px(15, 20, r[3]);
    t.px(21, 21, r[3]);
    t.px(9, 21, r[2]);
    t.px(24, 22, r[1]);
  });

const pCarvao = () =>
  criarSprite((t) => {
    t.poligono([[7, 20], [11, 9], [20, 7], [26, 16], [22, 25], [11, 26]], RAMPA.carvao, 101);
    t.poligono([[11, 10], [19, 8], [21, 14], [13, 16]], RAMPA.silex, 102);
    t.linha(12, 11, 18, 10, RAMPA.carvao[4]);
    t.px(19, 20, RAMPA.fogo[2]);
    t.px(16, 22, RAMPA.fogo[3]);
  });

const pSilex = () =>
  criarSprite((t) => {
    t.poligono([[8, 24], [10, 12], [19, 5], [25, 11], [22, 23], [13, 26]], RAMPA.silex, 103, 'lamina');
    t.linha(12, 12, 19, 6, RAMPA.silex[4]);
    t.linha(19, 6, 22, 16, RAMPA.silex[1]);
  });

const pCenoura = () =>
  criarSprite((t) => {
    t.capsula(9, 24, 21, 12, 4.4, RAMPA.cenoura, 110);
    t.poligono([[6, 26], [10, 20], [14, 23]], RAMPA.cenoura, 111);
    t.linha(14, 15, 16, 17, RAMPA.cenoura[1]);
    t.linha(17, 12, 19, 14, RAMPA.cenoura[1]);
    // Folhas
    t.poligono([[20, 11], [23, 4], [26, 6], [22, 12]], RAMPA.folha, 112);
    t.poligono([[21, 12], [27, 8], [28, 11], [22, 14]], RAMPA.folha, 113);
    t.poligono([[19, 10], [19, 4], [22, 5], [21, 11]], RAMPA.folha, 114);
  });

const pBatata = () =>
  criarSprite((t) => {
    t.elipse(16, 17, 10.2, 7.6, RAMPA.areia, 120, -20);
    t.disco(12, 15, 1.0, RAMPA.terra, 121, false);
    t.disco(19, 19, 1.1, RAMPA.terra, 122, false);
    t.disco(17, 13, 0.9, RAMPA.terra, 123, false);
    t.px(11, 13, RAMPA.areia[4]);
  });

const pBeterraba = () =>
  criarSprite((t) => {
    t.elipse(16, 19, 8.6, 7.8, RAMPA.beterraba, 125);
    t.poligono([[15, 26], [17, 26], [16, 30]], RAMPA.beterraba, 126);
    t.poligono([[14, 12], [10, 5], [14, 6], [16, 12]], RAMPA.folha, 127);
    t.poligono([[16, 12], [17, 4], [20, 6], [18, 12]], RAMPA.folha, 128);
    t.linha(12, 15, 14, 14, RAMPA.beterraba[4]);
  });

const pAbobora = () =>
  criarSprite((t) => {
    t.elipse(11, 18, 5.6, 7.8, RAMPA.abobora, 130);
    t.elipse(21, 18, 5.6, 7.8, RAMPA.abobora, 131);
    t.elipse(16, 18, 6.2, 8.4, RAMPA.abobora, 132);
    t.capsula(16, 10, 18, 5, 1.8, RAMPA.folha, 133);
    t.px(13, 13, RAMPA.abobora[4]);
  });

const pPepino = () =>
  criarSprite((t) => {
    t.capsula(8, 22, 23, 10, 4.2, RAMPA.folha, 135);
    t.px(12, 18, RAMPA.folha[4]);
    t.px(16, 14, RAMPA.folha[4]);
    t.px(19, 13, RAMPA.folha[1]);
    t.px(14, 21, RAMPA.folha[1]);
    t.px(23, 8, RAMPA.madeira[2]);
  });

const pTomate = () =>
  criarSprite((t) => {
    t.elipse(16, 18, 9.6, 8.2, RAMPA.vermelho, 138);
    t.elipse(12, 10, 4.0, 1.6, RAMPA.folha, 139, -25);
    t.elipse(20, 10, 4.0, 1.6, RAMPA.folha, 140, 25);
    t.capsula(16, 10, 16, 6, 1.2, RAMPA.folha, 141);
    t.px(11, 15, '#ffffff');
    t.px(12, 14, RAMPA.vermelho[4]);
  });

const pBrocolis = () =>
  criarSprite((t) => {
    t.capsula(16, 17, 16, 26, 3.6, RAMPA.cacto, 144);
    t.disco(11, 13, 5.2, RAMPA.folha, 145);
    t.disco(21, 13, 5.2, RAMPA.folha, 146);
    t.disco(16, 9, 5.6, RAMPA.folha, 147);
    t.disco(15, 14, 4.2, RAMPA.cacto, 148);
  });

const pArroz = () =>
  criarSprite((t) => {
    t.elipse(16, 19, 9.8, 6.2, RAMPA.madeira, 150);
    t.elipse(16, 15, 8.8, 4.8, RAMPA.branco, 151);
    t.elipse(16, 12, 6.2, 3.2, RAMPA.neve, 152);
    t.px(14, 12, '#ffffff');
    t.px(18, 13, '#ffffff');
  });

const pFeijao = () =>
  criarSprite((t) => {
    for (const [cx, cy, rot] of [[11, 18, -35], [19, 13, 25], [20, 21, -20]]) {
      t.elipse(cx, cy, 4.8, 3.0, RAMPA.marrom, 155 + cx, rot);
      t.px(cx - 1, cy - 1, RAMPA.branco[4]);
    }
  });

const pTrigo = () =>
  criarSprite((t) => {
    for (const dx of [-5, 0, 5]) {
      t.capsula(16 + dx * 0.4, 27, 16 + dx, 10, 1.0, RAMPA.trigo, 160 + dx);
      t.elipse(16 + dx, 10, 2.2, 5.2, RAMPA.trigo, 162 + dx, dx * 3);
    }
    t.rect(12, 20, 8, 2, RAMPA.corda, 166);
  });

const pBanana = () =>
  criarSprite((t) => {
    for (let i = 0; i <= 18; i++) {
      const a = 0.35 + (i / 18) * 2.15;
      const x = 18 - Math.cos(a) * 9.5;
      const y = 11 + Math.sin(a) * 11.5;
      const r = 3.2 - Math.abs(i - 9) * 0.14;
      t.disco(x, y, Math.max(1.4, r), RAMPA.amarelo, 170);
    }
    t.rect(14, 4, 3, 3, RAMPA.madeira, 171);
    t.px(25, 19, RAMPA.marrom[1]);
  });

const pCoco = () =>
  criarSprite((t) => {
    t.disco(16, 17, 9.6, RAMPA.marrom, 174);
    t.elipse(16, 17, 8.8, 8.8, RAMPA.marrom, 175);
    t.disco(13, 12, 1.4, RAMPA.preto, 176, false);
    t.disco(18, 12, 1.4, RAMPA.preto, 177, false);
    t.disco(16, 15, 1.4, RAMPA.preto, 178, false);
    t.px(11, 17, RAMPA.madeiraClara[3]);
  });

const pNoz = () =>
  criarSprite((t) => {
    t.elipse(16, 18, 7.6, 8.2, RAMPA.madeira, 180);
    t.linha(16, 10, 16, 25, RAMPA.madeira[0]);
    t.linha(12, 15, 14, 15, RAMPA.madeira[4]);
    t.poligono([[11, 11], [16, 8], [21, 11], [18, 13], [14, 13]], RAMPA.madeiraClara, 181);
  });

const pFrutaCacto = () =>
  criarSprite((t) => {
    t.elipse(16, 17, 7.2, 9.2, RAMPA.rosa, 184);
    t.elipse(16, 9, 4.2, 2.2, RAMPA.vermelho, 185);
    t.px(13, 15, RAMPA.branco[4]);
    t.px(19, 19, RAMPA.branco[4]);
    t.px(15, 22, RAMPA.branco[4]);
    t.px(12, 13, RAMPA.rosa[4]);
  });

const pOvo = () =>
  criarSprite((t) => {
    t.elipse(16, 18, 7.8, 9.2, RAMPA.miolo, 188);
    t.elipse(16, 13, 6.2, 6.4, RAMPA.branco, 189);
    t.px(13, 11, '#ffffff');
    t.px(12, 12, '#ffffff');
  });

const pLeite = () =>
  criarSprite((t) => {
    t.rect(10, 11, 12, 16, RAMPA.vidro, 191);
    t.rect(11, 14, 10, 12, RAMPA.branco, 192);
    t.elipse(16, 11, 6.0, 2.8, RAMPA.branco, 193);
    t.rect(12, 6, 8, 5, RAMPA.vidro, 194);
    t.rect(12, 4, 8, 3, RAMPA.vermelho, 195);
    t.linha(12, 15, 12, 24, '#ffffff');
  });

const pMel = () =>
  criarSprite((t) => {
    t.aura(16, 17, 8, RAMPA.mel[3]);
    t.elipse(16, 18, 8.8, 8.4, RAMPA.mel, 197);
    t.elipse(16, 10, 7.2, 2.6, RAMPA.mel, 198);
    t.rect(11, 6, 10, 4, RAMPA.areia, 199);
    t.rect(11, 9, 10, 2, RAMPA.corda, 200);
    // Gota escorrendo
    t.capsula(20, 11, 20, 17, 1.5, RAMPA.mel, 201);
    t.px(12, 15, '#fff7cc');
  });

const pOdre = () =>
  criarSprite((t) => {
    t.elipse(16, 19, 8.6, 8.2, RAMPA.couro, 204, -12);
    t.capsula(16, 11, 18, 6, 2.0, RAMPA.couroClaro, 205);
    t.rect(15, 5, 6, 2, RAMPA.madeira, 206);
    t.linha(11, 15, 14, 24, RAMPA.corda[3]);
    t.linha(21, 15, 18, 24, RAMPA.corda[3]);
  });

const pMinhoca = () =>
  criarSprite((t) => {
    for (let i = 0; i <= 22; i++) {
      const f = i / 22;
      const x = 6 + f * 20;
      const y = 17 + Math.sin(f * Math.PI * 2.3) * 5.2;
      t.disco(x, y, 2.2, RAMPA.rosa, 208);
    }
    t.px(25, 16, RAMPA.preto[0]);
  });

const pFrascoVidro = () =>
  criarSprite((t) => {
    t.disco(16, 19, 7.6, RAMPA.vidro, 210);
    t.rect(13, 7, 6, 6, RAMPA.vidro, 211);
    t.rect(12, 5, 8, 2, RAMPA.vidro, 212);
    t.disco(16, 19, 5.2, RAMPA.agua, 213);
    t.px(12, 15, '#ffffff');
    t.px(11, 17, '#ffffff');
  });

const pBussola = () =>
  criarSprite((t) => {
    t.disco(16, 17, 10.0, RAMPA.ouro, 215);
    t.disco(16, 17, 7.6, RAMPA.areia, 216);
    t.poligono([[16, 10], [18, 17], [14, 17]], RAMPA.vermelho, 217);
    t.poligono([[16, 24], [18, 17], [14, 17]], RAMPA.ferro, 218);
    t.disco(16, 6, 2.4, RAMPA.ouro, 219);
    t.px(16, 6, null);
  });

const pLuneta = () =>
  criarSprite((t) => {
    t.capsula(6, 24, 15, 17, 2.4, RAMPA.couro, 221);
    t.capsula(13, 18, 22, 11, 3.2, RAMPA.ouro, 222);
    t.capsula(20, 12, 26, 7, 3.8, RAMPA.ouro, 223);
    t.disco(26, 7, 2.8, RAMPA.vidro, 224);
    t.px(25, 6, '#ffffff');
  });

const pSela = () =>
  criarSprite((t) => {
    t.poligono([[5, 16], [10, 9], [16, 12], [23, 9], [27, 16], [25, 22], [7, 22]], RAMPA.couro, 226);
    t.elipse(16, 16, 6.2, 3.2, RAMPA.couroClaro, 227);
    t.linha(12, 21, 10, 27, RAMPA.couro[2]);
    t.rect(8, 25, 4, 3, RAMPA.ferro, 228);
  });

const pBolaCristal = () =>
  criarSprite((t) => {
    t.aura(16, 14, 10, RAMPA.roxo[3]);
    t.disco(16, 14, 8.6, RAMPA.lunar, 230);
    t.elipse(16, 15, 6.2, 6.2, RAMPA.roxo, 231);
    t.poligono([[9, 24], [23, 24], [25, 27], [7, 27]], RAMPA.ouro, 232);
    t.rect(12, 21, 8, 3, RAMPA.ouro, 233);
    t.px(12, 10, '#ffffff');
    t.px(11, 12, '#ffffff');
  });

const pOlhoVidro = () =>
  criarSprite((t) => {
    t.disco(16, 16, 9.2, RAMPA.branco, 235);
    t.disco(16, 16, 5.2, RAMPA.turquesa, 236);
    t.disco(16, 16, 2.5, RAMPA.preto, 237, false);
    t.px(14, 13, '#ffffff');
    t.px(15, 13, '#ffffff');
    t.px(19, 18, RAMPA.vermelho[3]);
  });

const pBombaFogo = () =>
  criarSprite((t) => {
    t.aura(23, 7, 6, RAMPA.fogo[3]);
    t.disco(15, 18, 8.6, RAMPA.ferro, 240);
    t.rect(12, 8, 6, 4, RAMPA.ouro, 241);
    t.linha(15, 8, 22, 6, RAMPA.corda[3]);
    t.disco(23, 6, 2.6, RAMPA.fogo, 242);
    t.px(23, 6, '#ffffff');
    t.px(11, 14, RAMPA.ferro[4]);
  });

const pPederneira = () =>
  criarSprite((t) => {
    t.poligono([[6, 22], [11, 12], [18, 13], [16, 24]], RAMPA.silex, 244);
    t.poligono([[18, 14], [25, 10], [26, 20], [19, 23]], RAMPA.ferro, 245);
    t.px(17, 9, RAMPA.solar[4]);
    t.px(19, 6, RAMPA.fogo[3]);
    t.px(14, 7, RAMPA.solar[3]);
  });

const pMudaArvore = () =>
  criarSprite((t) => {
    t.capsula(16, 26, 16, 14, 1.4, RAMPA.madeira, 248);
    t.elipse(16, 11, 7.6, 6.2, RAMPA.folha, 249);
    t.disco(12, 13, 4.2, RAMPA.folha, 250);
    t.disco(20, 12, 4.0, RAMPA.folha, 251);
    t.elipse(16, 26, 5.2, 2.2, RAMPA.terra, 252);
  });

const pResina = () =>
  criarSprite((t) => {
    t.aura(16, 17, 7, RAMPA.mel[3]);
    t.poligono([[16, 5], [22, 15], [23, 21], [19, 26], [13, 26], [9, 21], [10, 15]], RAMPA.mel, 255);
    t.px(13, 15, '#fff5cc');
    t.px(12, 17, '#fff5cc');
  });

const pLa = () =>
  criarSprite((t) => {
    t.disco(12, 17, 5.8, RAMPA.branco, 258);
    t.disco(20, 17, 5.8, RAMPA.branco, 259);
    t.disco(16, 12, 6.0, RAMPA.branco, 260);
    t.disco(16, 20, 5.5, RAMPA.neve, 261);
  });

const pEspinho = () =>
  criarSprite((t) => {
    t.poligono([[7, 25], [14, 13], [26, 5], [21, 17], [13, 27]], RAMPA.cacto, 263, 'lamina');
    t.linha(11, 21, 25, 6, RAMPA.cacto[4]);
  });

const pPagina = (cor: RampaCor = RAMPA.areia, sombria = false) =>
  criarSprite((t) => {
    t.poligono([[8, 5], [24, 5], [24, 27], [8, 27]], cor, 266);
    for (let y = 10; y <= 22; y += 4) {
      t.linha(11, y, 21, y, sombria ? RAMPA.sombrio[4] : RAMPA.terra[2]);
    }
    t.px(22, 6, cor[4]);
  });

const pGazua = () =>
  criarSprite((t) => {
    t.capsula(7, 25, 21, 11, 1.3, RAMPA.ferro, 269);
    t.linha(21, 11, 26, 10, RAMPA.prata[4]);
    t.linha(26, 10, 25, 6, RAMPA.prata[4]);
    t.disco(7, 25, 2.2, RAMPA.couro, 270);
  });

const pKitArrombamento = () =>
  criarSprite((t) => {
    t.rect(6, 12, 20, 14, RAMPA.couro, 272);
    t.rect(6, 12, 20, 5, RAMPA.couroClaro, 273);
    t.linha(11, 7, 15, 20, RAMPA.ferro[4]);
    t.linha(16, 6, 18, 20, RAMPA.prata[4]);
    t.linha(21, 8, 22, 20, RAMPA.ouro[4]);
    t.rect(14, 17, 4, 3, RAMPA.ouro, 274);
  });

const pColmeia = () =>
  criarSprite((t) => {
    for (let i = 0; i < 4; i++) {
      t.elipse(16, 8 + i * 5, 6 + i * 1.4 - (i === 3 ? 2 : 0), 3.6, RAMPA.mel, 276 + i);
    }
    t.disco(16, 18, 2.2, RAMPA.preto, 280, false);
    t.px(11, 10, RAMPA.mel[4]);
    t.px(23, 12, RAMPA.amarelo[4]);
  });

const pGalinheiro = () =>
  criarSprite((t) => {
    t.rect(6, 15, 20, 12, RAMPA.madeira, 282);
    t.poligono([[4, 16], [16, 6], [28, 16]], RAMPA.trigo, 283);
    t.rect(12, 18, 8, 9, RAMPA.preto, 284);
    t.linha(13, 19, 13, 26, RAMPA.madeiraClara[3]);
    t.linha(18, 19, 18, 26, RAMPA.madeiraClara[3]);
    t.disco(22, 22, 2.0, RAMPA.branco, 285);
    t.px(23, 21, RAMPA.vermelho[3]);
  });

const pColetorAgua = () =>
  criarSprite((t) => {
    t.rect(8, 15, 16, 12, RAMPA.madeira, 287);
    t.elipse(16, 15, 8.0, 3.0, RAMPA.agua, 288);
    t.poligono([[5, 9], [16, 15], [27, 9], [16, 6]], RAMPA.couroClaro, 289);
    t.px(16, 12, RAMPA.agua[4]);
    t.px(14, 14, '#ffffff');
  });

const pBarril = () =>
  criarSprite((t) => {
    t.elipse(16, 17, 8.8, 10.2, RAMPA.madeira, 291);
    t.elipse(16, 9, 6.8, 2.4, RAMPA.madeiraClara, 292);
    t.rect(8, 12, 16, 2, RAMPA.ferro, 293);
    t.rect(8, 21, 16, 2, RAMPA.ferro, 294);
    t.px(16, 17, RAMPA.ouro[3]);
  });

const pBraseiro = () =>
  criarSprite((t) => {
    t.aura(16, 10, 9, RAMPA.fogo[3]);
    t.poligono([[8, 14], [24, 14], [21, 20], [11, 20]], RAMPA.ferro, 296);
    t.rect(14, 20, 4, 7, RAMPA.ferro, 297);
    t.rect(10, 26, 12, 2, RAMPA.ferro, 298);
    t.poligono([[11, 14], [12, 7], [16, 4], [20, 8], [21, 14]], RAMPA.fogo, 299);
    t.elipse(16, 11, 2.8, 3.4, RAMPA.amarelo, 300);
  });

const pTorreVigia = () =>
  criarSprite((t) => {
    t.rect(11, 11, 10, 17, RAMPA.madeira, 302);
    t.rect(8, 9, 16, 4, RAMPA.madeiraClara, 303);
    t.poligono([[6, 9], [16, 3], [26, 9]], RAMPA.argila, 304);
    t.rect(14, 20, 4, 8, RAMPA.preto, 305);
    t.px(16, 13, RAMPA.solar[4]);
  });

const pAltarLunar = () =>
  criarSprite((t) => {
    t.aura(16, 11, 9, RAMPA.lunar[3]);
    t.caixaIso(16, 17, 11, 4.5, 6, RAMPA.pedra, RAMPA.pedra, RAMPA.silex, 307);
    t.disco(16, 9, 4.6, RAMPA.lunar, 308);
    t.disco(18, 8, 3.4, RAMPA.sombrio, 309, false);
  });

const pObelisco = () =>
  criarSprite((t) => {
    t.aura(16, 13, 9, RAMPA.turquesa[3]);
    t.poligono([[16, 3], [20, 8], [22, 27], [10, 27], [12, 8]], RAMPA.silex, 311);
    t.linha(16, 8, 16, 22, RAMPA.turquesa[4]);
    t.px(14, 13, RAMPA.turquesa[3]);
    t.px(18, 13, RAMPA.turquesa[3]);
    t.rect(8, 25, 16, 3, RAMPA.pedra, 312);
  });

const pCercaEspinhos = () =>
  criarSprite((t) => {
    for (const x of [9, 16, 23]) {
      t.poligono([[x - 2, 26], [x - 2, 10], [x, 5], [x + 2, 10], [x + 2, 26]], RAMPA.madeira, 315 + x);
    }
    t.rect(6, 14, 20, 3, RAMPA.madeiraClara, 319);
    t.rect(6, 21, 20, 3, RAMPA.madeiraClara, 320);
    t.px(12, 12, RAMPA.osso[4]);
    t.px(20, 19, RAMPA.osso[4]);
  });

const pArmadilha = () =>
  criarSprite((t) => {
    t.elipse(16, 18, 11.2, 6.2, RAMPA.ferro, 322);
    t.elipse(16, 18, 7.6, 3.8, RAMPA.lodo, 323);
    for (const x of [9, 13, 19, 23]) {
      t.px(x, 14, RAMPA.prata[4]);
      t.px(x, 22, RAMPA.prata[4]);
    }
    t.disco(16, 18, 2.4, RAMPA.veneno, 324);
  });

const pTotemOssos = () =>
  criarSprite((t) => {
    t.capsula(16, 27, 16, 10, 2.8, RAMPA.madeira, 326);
    t.disco(16, 9, 4.6, RAMPA.osso, 327);
    t.px(14, 9, RAMPA.vermelho[3]);
    t.px(18, 9, RAMPA.vermelho[3]);
    t.linha(8, 15, 24, 15, RAMPA.osso[3]);
    t.px(8, 16, RAMPA.branco[4]);
    t.px(24, 16, RAMPA.vermelho[3]);
  });

const pEsqueleto = () =>
  criarSprite((t) => {
    t.aura(16, 14, 9, RAMPA.sombrio[3]);
    t.disco(16, 9, 4.8, RAMPA.osso, 330);
    t.px(14, 9, RAMPA.turquesa[4]);
    t.px(18, 9, RAMPA.turquesa[4]);
    t.rect(11, 15, 10, 7, RAMPA.osso, 331);
    t.linha(12, 17, 20, 17, RAMPA.preto[0]);
    t.linha(12, 20, 20, 20, RAMPA.preto[0]);
    t.capsula(9, 15, 8, 23, 1.3, RAMPA.osso, 332);
    t.capsula(23, 15, 24, 23, 1.3, RAMPA.osso, 333);
    t.capsula(13, 22, 13, 28, 1.4, RAMPA.osso, 334);
    t.capsula(19, 22, 19, 28, 1.4, RAMPA.osso, 335);
  });

const pEspetinho = () =>
  criarSprite((t) => {
    t.capsula(6, 26, 26, 6, 1.0, RAMPA.madeiraClara, 338);
    t.disco(11, 21, 3.2, RAMPA.carneAssada, 339);
    t.disco(16, 16, 3.2, RAMPA.abobora, 340);
    t.disco(21, 11, 3.2, RAMPA.carneAssada, 341);
    t.px(10, 20, RAMPA.carneAssada[4]);
    t.px(20, 10, RAMPA.carneAssada[4]);
  });

const pOmelete = () =>
  criarSprite((t) => {
    t.elipse(16, 18, 10.6, 6.2, RAMPA.amarelo, 343, -10);
    t.linha(9, 18, 23, 16, RAMPA.mel[2]);
    t.disco(13, 15, 1.3, RAMPA.hortela, 344);
    t.disco(19, 15, 1.2, RAMPA.vermelho, 345);
    t.px(11, 14, RAMPA.amarelo[4]);
  });

const pCarneDefumada = () =>
  criarSprite((t) => {
    t.poligono([[6, 20], [12, 11], [24, 9], [26, 17], [18, 24], [8, 24]], RAMPA.carneAssada, 347);
    t.linha(10, 18, 22, 13, RAMPA.couroClaro[3]);
    t.linha(12, 21, 23, 16, RAMPA.carneAssada[0]);
  });

const pPeixeHortela = () =>
  criarSprite((t) => {
    t.elipse(16, 17, 10.0, 5.4, RAMPA.peixe, 349, -12);
    t.poligono([[8, 19], [4, 14], [5, 24]], RAMPA.peixe, 350);
    t.elipse(16, 12, 4.0, 2.0, RAMPA.hortela, 351, -25);
    t.elipse(20, 14, 3.6, 1.8, RAMPA.hortela, 352, 25);
    t.px(23, 15, RAMPA.preto[0]);
  });

const pSacoDormir = () =>
  criarSprite((t) => {
    t.elipse(16, 18, 10.8, 7.6, RAMPA.musgo, 354, -22);
    t.elipse(10, 14, 5.2, 4.2, RAMPA.couroClaro, 355, -22);
    t.linha(11, 18, 22, 12, RAMPA.corda[3]);
    t.linha(13, 21, 24, 15, RAMPA.corda[2]);
  });

const pGarra = (r: RampaCor, seed: number) =>
  criarSprite((t) => {
    t.poligono([[8, 24], [12, 13], [24, 5], [22, 15], [14, 25]], r, seed, 'lamina');
    t.linha(13, 15, 23, 6, r[4]);
    t.rect(6, 22, 8, 4, RAMPA.couro, seed + 1);
  });

const pMandibula = () =>
  criarSprite((t) => {
    t.poligono([[6, 20], [10, 10], [22, 10], [26, 20], [21, 22], [16, 17], [11, 22]], RAMPA.osso, 358);
    for (const x of [9, 13, 19, 23]) {
      t.poligono([[x - 1, 12], [x, 7], [x + 1, 12]], RAMPA.osso, 359 + x);
    }
  });

const pSucata = () =>
  criarSprite((t) => {
    t.disco(13, 18, 6.2, RAMPA.ferro, 362);
    t.disco(13, 18, 2.5, RAMPA.preto, 363, false);
    t.rect(16, 9, 10, 5, RAMPA.cobre, 364);
    t.px(20, 18, RAMPA.areia[3]);
    t.px(22, 22, RAMPA.ferro[4]);
  });

const pPelagem = (r: RampaCor, seed: number) =>
  criarSprite((t) => {
    t.poligono([[8, 8], [16, 5], [24, 8], [26, 18], [22, 26], [16, 24], [10, 26], [6, 18]], r, seed);
    t.linha(11, 12, 13, 19, r[4]);
    t.linha(19, 12, 21, 19, r[4]);
    t.linha(16, 9, 16, 21, r[1]);
  });

const pTigela = () =>
  criarSprite((t) => {
    t.elipse(16, 18, 10.6, 6.8, RAMPA.madeira, 368);
    t.elipse(16, 14, 10.0, 4.4, RAMPA.madeiraClara, 369);
    t.elipse(16, 14, 7.6, 3.0, RAMPA.madeira, 370);
  });

const pCurativo = () =>
  criarSprite((t) => {
    t.elipse(16, 16, 10.0, 6.5, RAMPA.branco, 372, -30);
    t.elipse(16, 16, 5.2, 5.2, RAMPA.musgo, 373);
    t.linha(14, 16, 18, 16, RAMPA.folha[4]);
    t.linha(16, 14, 16, 18, RAMPA.folha[4]);
  });

const pAmuleto = (gema: RampaCor, corda: RampaCor, aura?: string, seed = 375) =>
  criarSprite((t) => {
    if (aura) t.aura(16, 18, 8, aura);
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * 0.1 + (i / 20) * Math.PI * 0.8;
      t.px(16 + Math.cos(a) * 8, 5 + Math.sin(a) * 10, corda[3]);
    }
    t.disco(16, 19, 6.6, gema, seed);
    t.disco(16, 19, 4.2, RAMPA.ouro, seed + 1);
    t.disco(16, 19, 2.8, gema, seed + 2);
    t.px(14, 16, '#ffffff');
  });

const pMesaCartografia = () =>
  criarSprite((t) => {
    t.caixaIso(16, 14, 11, 5.5, 9, RAMPA.madeiraClara, RAMPA.madeira, RAMPA.madeiraNobre, 380);
    t.poligono([[9, 13], [16, 9], [23, 13], [16, 17]], RAMPA.areia, 381);
    t.linha(13, 12, 19, 14, RAMPA.vermelho[3]);
    t.px(19, 14, RAMPA.ouro[4]);
  });

const pBananaAssadaMel = () =>
  criarSprite((t) => {
    t.capsula(9, 20, 23, 13, 4.2, RAMPA.pao, 384);
    t.linha(11, 17, 21, 12, RAMPA.mel[4]);
    t.disco(15, 16, 1.8, RAMPA.mel, 385);
    t.disco(20, 14, 1.5, RAMPA.mel, 386);
  });

const pCompota = (r: RampaCor) =>
  criarSprite((t) => {
    t.rect(10, 12, 12, 14, RAMPA.vidro, 388);
    t.rect(11, 14, 10, 11, r, 389);
    t.rect(10, 8, 12, 4, RAMPA.argila, 390);
    t.rect(9, 11, 14, 2, RAMPA.corda, 391);
    t.px(12, 15, '#ffffff');
  });

const pTendaGrande = () =>
  criarSprite((t) => {
    // Postes de madeira e estacas nas pontas
    t.capsula(16, 4, 16, 25, 1.4, RAMPA.madeira, 392);
    t.capsula(5, 22, 4, 27, 1.1, RAMPA.madeiraNobre, 393);
    t.capsula(27, 22, 28, 27, 1.1, RAMPA.madeiraNobre, 394);
    // Lona triangular ampla
    t.poligono(
      [[16, 6], [28, 22], [25, 26], [7, 26], [4, 22]],
      RAMPA.areia,
      395,
    );
    // Faixa de couro/lã decorativa superior
    t.poligono([[16, 6], [21, 13], [11, 13]], RAMPA.couro, 396);
    // Entrada acolhedora iluminada por dentro (sem precisar de fogueira)
    t.poligono([[16, 13], [21, 26], [11, 26]], RAMPA.marrom, 397);
    t.poligono([[16, 16], [19, 25], [13, 25]], RAMPA.solar, 398);
    t.disco(16, 19, 2.2, RAMPA.fogo, 399);
    // Dobras da aba da tenda
    t.linha(16, 6, 6, 23, RAMPA.madeira[0]);
    t.linha(16, 6, 26, 23, RAMPA.couroClaro[4]);
  });

const pGaiolaGrande = () =>
  criarSprite((t) => {
    // Estrutura de madeira superior e inferior em perspectiva 3/4
    t.rect(5, 22, 22, 5, RAMPA.madeira, 401);
    t.rect(6, 6, 20, 4, RAMPA.madeiraClara, 402);
    t.rect(5, 6, 3, 21, RAMPA.madeiraNobre, 403);
    t.rect(24, 6, 3, 21, RAMPA.madeiraNobre, 404);
    // Grades de ferro verticais e travessa
    for (const x of [10, 14, 18, 22]) {
      t.rect(x, 9, 2, 14, RAMPA.ferro, 405 + x);
      t.px(x, 12, RAMPA.prata[4]);
    }
    t.rect(8, 15, 16, 2, RAMPA.ferro, 428);
    // Fecho/cadeado de bronze
    t.rect(14, 14, 4, 4, RAMPA.ouro, 429);
    t.px(16, 16, RAMPA.preto[0]);
  });

const pPetLobo = () =>
  criarSprite((t) => {
    t.aura(16, 16, 10, RAMPA.prata[3]);
    // Orelhas pontudas
    t.poligono([[7, 13], [8, 5], [13, 10]], RAMPA.pedra, 431);
    t.poligono([[25, 13], [24, 5], [19, 10]], RAMPA.pedra, 432);
    t.px(9, 8, RAMPA.rosa[2]);
    t.px(23, 8, RAMPA.rosa[2]);
    // Cabeça peluda de lobo
    t.poligono([[8, 11], [16, 9], [24, 11], [25, 19], [20, 25], [12, 25], [7, 19]], RAMPA.pedra, 433);
    // Focinho claro + nariz escuro
    t.elipse(16, 21, 5.2, 3.8, RAMPA.neve, 434);
    t.disco(16, 20, 1.8, RAMPA.preto, 435);
    // Olhos âmbar brilhantes
    t.px(12, 15, RAMPA.amarelo[4]);
    t.px(20, 15, RAMPA.amarelo[4]);
    // Coleira azulada de pet
    t.rect(11, 25, 10, 3, RAMPA.azul, 436);
    t.px(16, 26, RAMPA.ouro[4]);
  });

const pPetJavali = () =>
  criarSprite((t) => {
    t.aura(16, 16, 10, RAMPA.couro[3]);
    // Crina arrepiada e orelhas
    t.poligono([[11, 9], [16, 5], [21, 9]], RAMPA.madeiraNobre, 438);
    t.poligono([[7, 13], [9, 8], [12, 12]], RAMPA.couro, 439);
    t.poligono([[25, 13], [23, 8], [20, 12]], RAMPA.couro, 440);
    // Cabeça robusta de javali
    t.elipse(16, 17, 9.2, 7.6, RAMPA.couro, 441);
    // Focinho largo + narinas
    t.elipse(16, 20, 4.8, 3.2, RAMPA.rosa, 442);
    t.px(14, 20, RAMPA.preto[0]);
    t.px(18, 20, RAMPA.preto[0]);
    // Presas curvas de marfim
    t.poligono([[10, 21], [8, 15], [11, 18]], RAMPA.osso, 443);
    t.poligono([[22, 21], [24, 15], [21, 18]], RAMPA.osso, 444);
    // Olhos brilhantes e coleira
    t.px(12, 14, RAMPA.solar[4]);
    t.px(20, 14, RAMPA.solar[4]);
    t.rect(11, 25, 10, 3, RAMPA.vermelho, 445);
    t.px(16, 26, RAMPA.ouro[4]);
  });

const pPetCrocodilo = () =>
  criarSprite((t) => {
    t.aura(16, 16, 10, RAMPA.folha[3]);
    // Cristas dorsais e cabeça alongada
    t.poligono([[7, 13], [16, 8], [25, 13], [27, 21], [16, 26], [5, 21]], RAMPA.musgo, 447);
    t.elipse(16, 20, 8.8, 4.8, RAMPA.folha, 448);
    // Olhos reptilianos saltados
    t.disco(12, 12, 2.3, RAMPA.musgo, 449);
    t.disco(20, 12, 2.3, RAMPA.musgo, 450);
    t.px(12, 12, RAMPA.amarelo[4]);
    t.px(20, 12, RAMPA.amarelo[4]);
    // Dentes brancos na mandíbula
    t.linha(9, 22, 23, 22, RAMPA.preto[0]);
    for (const x of [10, 13, 16, 19, 22]) {
      t.px(x, 21, RAMPA.branco[4]);
    }
    // Coleira dourada de pet
    t.rect(11, 25, 10, 3, RAMPA.ouro, 451);
    t.px(16, 26, RAMPA.turquesa[4]);
  });

const pPetRaposa = () =>
  criarSprite((t) => {
    t.aura(16, 16, 10, RAMPA.laranja[3]);
    // Orelhas grandes de raposa com ponta preta
    t.poligono([[6, 13], [8, 4], [13, 10]], RAMPA.laranja, 453);
    t.poligono([[26, 13], [24, 4], [19, 10]], RAMPA.laranja, 454);
    t.px(8, 5, RAMPA.preto[0]);
    t.px(9, 6, RAMPA.preto[0]);
    t.px(24, 5, RAMPA.preto[0]);
    t.px(23, 6, RAMPA.preto[0]);
    // Cabeça laranja e bochechas creme
    t.poligono([[7, 12], [16, 9], [25, 12], [25, 19], [19, 24], [13, 24], [7, 19]], RAMPA.laranja, 455);
    t.elipse(11, 20, 4.0, 2.8, RAMPA.branco, 456);
    t.elipse(21, 20, 4.0, 2.8, RAMPA.branco, 457);
    // Focinho fino e nariz preto
    t.elipse(16, 21, 3.2, 2.5, RAMPA.branco, 458);
    t.disco(16, 21, 1.5, RAMPA.preto, 459);
    // Olhos âmbar brilhantes
    t.px(12, 15, RAMPA.amarelo[4]);
    t.px(20, 15, RAMPA.amarelo[4]);
    // Coleira esmeralda de pet
    t.rect(11, 25, 10, 3, RAMPA.folha, 460);
    t.px(16, 26, RAMPA.ouro[4]);
  });

// ---------------------------------------------------------------------------
// MAPA COMPLETO DE TODOS OS 291 ITENS
// ---------------------------------------------------------------------------

const SPRITES_BASE_32: Record<TipoItemId, SpritePixelArtDef> = {
  // === 4 sprites exatos extraídos da imagem de referência enviada ===
  madeira: SPRITES_REF_32.madeira!,
  machado_pedra: SPRITES_REF_32.machado_pedra!,
  fibra_grama: SPRITES_REF_32.fibra_grama!,
  pao: SPRITES_REF_32.pao!,

  // === Construção & estações ===
  forno_tijolos: pEstacao(RAMPA.argila, RAMPA.pedra, RAMPA.fogo, 401),
  forno_tijolos_profissional: pEstacao(RAMPA.argila, RAMPA.ferro, RAMPA.fogo, 402),
  forja_cobre: pEstacao(RAMPA.cobre, RAMPA.pedra, RAMPA.fogo, 403),
  forja_ferro: pEstacao(RAMPA.ferro, RAMPA.silex, RAMPA.fogo, 404),
  mesa_artesanato: pEstacao(RAMPA.madeira, RAMPA.madeiraClara, undefined, 405),
  mesa_encantamento: pEstacao(RAMPA.sombrio, RAMPA.roxo, RAMPA.lunar, 406),
  bancada_culinaria: pEstacao(RAMPA.madeira, RAMPA.areia, RAMPA.fogo, 407),
  bancada_alquimia: pEstacao(RAMPA.madeiraNobre, RAMPA.vidro, RAMPA.veneno, 408),
  bancada_magia: pEstacao(RAMPA.sombrio, RAMPA.turquesa, RAMPA.lunar, 409),
  mesa_cartografia: pMesaCartografia(),
  tijolo_argila: pTijolo(RAMPA.argila, 410),
  tijolo_barro: pTijolo(RAMPA.barro, 411),
  bloco_pedra: pBloco(RAMPA.pedra, 412),
  tabua_madeira: pTabua(RAMPA.madeiraClara, 413),
  escada_madeira_amarrada: pEscada(414),
  saco_dormir: pSacoDormir(),
  fogueira: pFogueira(415),
  bau_madeira: pBau(RAMPA.madeira, RAMPA.ouro, 416),
  casa_pequena_madeira: pCasa(RAMPA.argila, RAMPA.madeira, 417),
  tenda_grande: pTendaGrande(),
  gaiola_grande: pGaiolaGrande(),
  barco: pBarco(418),
  barril_fermentacao: pBarril(),
  caixa_fria: pBau(RAMPA.gelo, RAMPA.prata, 419),
  totem_ossos: pTotemOssos(),
  cama_peles: pCama(RAMPA.couroClaro, 420),
  armadilha_pegajosa: pArmadilha(),
  coletor_agua: pColetorAgua(),
  colmeia: pColmeia(),
  galinheiro: pGalinheiro(),
  cerca_espinhos: pCercaEspinhos(),
  torre_vigia: pTorreVigia(),
  braseiro: pBraseiro(),
  altar_lunar: pAltarLunar(),
  obelisco_retorno: pObelisco(),

  // === Ferramentas ===
  pa_madeira: pPa(RAMPA.madeiraClara, RAMPA.madeira, 430),
  pederneira_pedra: pPederneira(),
  martelo_pedra: pMartelo(RAMPA.pedra, RAMPA.madeira, 431),
  martelo_cobre: pMartelo(RAMPA.cobre, RAMPA.madeira, 432),
  martelo_ferro: pMartelo(RAMPA.ferro, RAMPA.madeiraNobre, 433),
  foice_pedra: pFoice(RAMPA.pedra, RAMPA.madeira, 434),
  foice_cobre: pFoice(RAMPA.cobre, RAMPA.madeira, 435),
  foice_ferro: pFoice(RAMPA.ferro, RAMPA.madeiraNobre, 436),
  foice_mandibula: pFoice(RAMPA.osso, RAMPA.couro, 437, true),
  picareta_cobre: pPicareta(RAMPA.cobre, RAMPA.madeira, 438),
  picareta_ferro: pPicareta(RAMPA.ferro, RAMPA.madeiraNobre, 439),
  machado_cobre: pMachado(RAMPA.cobre, RAMPA.madeira, 440),
  machado_ferro: pMachado(RAMPA.ferro, RAMPA.madeiraNobre, 441, true),
  tesoura_la: pTesoura(RAMPA.ferro, 442),
  vara_pesca_simples: pVaraPesca(443),

  // === Armas & munições ===
  adaga: pAdaga(RAMPA.pedra, RAMPA.madeira, RAMPA.couro, 450),
  adaga_ferro: pAdaga(RAMPA.ferro, RAMPA.ouro, RAMPA.couro, 451),
  adaga_dentes: pAdaga(RAMPA.osso, RAMPA.couro, RAMPA.couroClaro, 452, true),
  espada: pEspada(RAMPA.pedra, RAMPA.madeira, RAMPA.couro, undefined, 453),
  espada_cobre: pEspada(RAMPA.cobre, RAMPA.ouro, RAMPA.couro, undefined, 454),
  espada_ferro: pEspada(RAMPA.ferro, RAMPA.ouro, RAMPA.couro, undefined, 455),
  espada_lunar: pEspada(RAMPA.lunar, RAMPA.prata, RAMPA.sombrio, RAMPA.lunar[3], 456),
  lanca_madeira: pLanca(RAMPA.pedra, RAMPA.madeira, 457),
  lanca_cobre: pLanca(RAMPA.cobre, RAMPA.madeira, 458),
  lanca_militar: pLanca(RAMPA.ferro, RAMPA.madeiraNobre, 459),
  lanca_presas: pLanca(RAMPA.osso, RAMPA.madeiraNobre, 460, true),
  arco_simples: pArco(RAMPA.madeira, RAMPA.branco, 461),
  arco_ferro: pArco(RAMPA.ferro, RAMPA.azul, 462),
  arco_harpia: pArco(RAMPA.osso, RAMPA.ouro, 463),
  cajado_aprendiz: pCajado(RAMPA.madeira, RAMPA.azul, RAMPA.azul[3], 464),
  cajado_nivel_2: pCajado(RAMPA.madeiraNobre, RAMPA.roxo, RAMPA.roxo[3], 465),
  cajado_lunar: pCajado(RAMPA.prata, RAMPA.lunar, RAMPA.lunar[3], 466),
  cajado_cristal: pCajado(RAMPA.ouro, RAMPA.turquesa, RAMPA.turquesa[3], 467),
  manoplas_garras: pManopla(RAMPA.couro, RAMPA.prata, 468),
  flecha: pFlecha(RAMPA.pedra, RAMPA.branco, 469),
  flecha_perfurante: pFlecha(RAMPA.ferro, RAMPA.vermelho, 470),
  flecha_envenenada: pFlecha(RAMPA.veneno, RAMPA.folha, 471, true),
  bomba_fogo: pBombaFogo(),

  // === Armaduras, escudos, mochilas, capas ===
  elmo_couro: pElmo(RAMPA.couro, RAMPA.couroClaro, 480),
  armadura_couro: pArmadura(RAMPA.couro, RAMPA.couroClaro, 481),
  botas_couro: pBotas(RAMPA.couro, RAMPA.couroClaro, 482),
  elmo_cobre: pElmo(RAMPA.cobre, RAMPA.ouro, 483),
  armadura_cobre: pArmadura(RAMPA.cobre, RAMPA.couro, 484),
  botas_cobre: pBotas(RAMPA.cobre, RAMPA.couro, 485),
  elmo_ferro: pElmo(RAMPA.ferro, RAMPA.prata, 486),
  armadura_ferro: pArmadura(RAMPA.ferro, RAMPA.ouro, 487),
  botas_ferro: pBotas(RAMPA.ferro, RAMPA.couro, 488),
  elmo_prata: pElmo(RAMPA.prata, RAMPA.lunar, 489),
  armadura_prata: pArmadura(RAMPA.prata, RAMPA.azul, 490),
  botas_prata: pBotas(RAMPA.prata, RAMPA.lunar, 491),
  armadura_quitina: pArmadura(RAMPA.quitina, RAMPA.sombrio, 492),
  escudo_madeira: pEscudo(RAMPA.madeira, RAMPA.ferro, 493),
  escudo_cobre: pEscudo(RAMPA.cobre, RAMPA.ouro, 494),
  escudo_ferro: pEscudo(RAMPA.ferro, RAMPA.prata, 495),
  escudo_escamas: pEscudo(RAMPA.escama, RAMPA.ouro, 496),
  botas_vento: pBotas(RAMPA.turquesa, RAMPA.branco, 497, true),
  manto_neve: pCapa(RAMPA.neve, RAMPA.azul, 498),
  capa_lunar: pCapa(RAMPA.sombrio, RAMPA.lunar, 499),
  cinto_equipamentos: pCinto(500),
  mochila_simples: pMochila(RAMPA.couroClaro, RAMPA.couro, 501, false),
  mochila_aventureiro: pMochila(RAMPA.couro, RAMPA.ferro, 502, true),
  mochila_expedicao: pMochila(RAMPA.musgo, RAMPA.couro, 503, true),
  mochila_troll: pMochila(RAMPA.troll, RAMPA.osso, 504, true),
  bolsa_fibra: pBolsa(RAMPA.fibra, RAMPA.corda, 505),
  bolsa_couro: pBolsa(RAMPA.couro, RAMPA.couroClaro, 506),
  bolsa_mercador_15: pBolsa(RAMPA.ouro, RAMPA.vinho, 507),

  // === Joias, amuletos, encantamentos & feitiços ===
  amuleto: pAmuleto(RAMPA.turquesa, RAMPA.corda, RAMPA.turquesa[3], 510),
  amuleto_congelado: pAmuleto(RAMPA.gelo, RAMPA.prata, RAMPA.gelo[3], 511),
  amuleto_inverno: pAmuleto(RAMPA.neve, RAMPA.azul, RAMPA.gelo[3], 512),
  colar_cacador: pAmuleto(RAMPA.osso, RAMPA.couro, undefined, 513),
  talisma_ancestral: pAmuleto(RAMPA.ouro, RAMPA.sombrio, RAMPA.solar[3], 514),
  anel_prata: pAnel(RAMPA.prata, RAMPA.lunar, 515),
  colar_lunar_prata: pColar(RAMPA.prata, RAMPA.lunar, 516, RAMPA.lunar[3]),
  brincos_prata: pBrincos(RAMPA.prata, RAMPA.azul, 517),
  bracelete_prata: pBracelete(RAMPA.prata, RAMPA.lunar, 518),
  anel_ouro: pAnel(RAMPA.ouro, RAMPA.vermelho, 519),
  colar_solar_ouro: pColar(RAMPA.ouro, RAMPA.solar, 520, RAMPA.solar[3]),
  tiara_ouro: pTiara(RAMPA.ouro, RAMPA.vermelho, 521),
  bracelete_ouro: pBracelete(RAMPA.ouro, RAMPA.solar, 522),
  encantamento_igneo: pEncantamento(RAMPA.fogo, RAMPA.fogo[3], 523),
  encantamento_vital: pEncantamento(RAMPA.vermelho, RAMPA.rosa[3], 524),
  encantamento_sereno: pEncantamento(RAMPA.agua, RAMPA.agua[3], 525),
  encantamento_gelido: pEncantamento(RAMPA.gelo, RAMPA.gelo[3], 526),
  encantamento_venenoso: pEncantamento(RAMPA.veneno, RAMPA.veneno[3], 527),
  encantamento_veloz: pEncantamento(RAMPA.amarelo, RAMPA.amarelo[3], 528),
  encantamento_luminoso: pEncantamento(RAMPA.solar, RAMPA.solar[3], 529),
  encantamento_guardiao: pEncantamento(RAMPA.prata, RAMPA.lunar[3], 530),
  encantamento_sombrio: pEncantamento(RAMPA.sombrio, RAMPA.roxo[3], 531),
  feitico_bola_fogo: pFeitico(RAMPA.fogo, RAMPA.fogo[3], 532),
  feitico_lanca_gelo: pFeitico(RAMPA.gelo, RAMPA.gelo[3], 533),
  feitico_cura: pFeitico(RAMPA.folha, RAMPA.veneno[3], 534),
  feitico_luz_guia: pFeitico(RAMPA.solar, RAMPA.solar[3], 535),
  feitico_raizes: pFeitico(RAMPA.musgo, RAMPA.folha[3], 536),
  feitico_passo_sombrio: pFeitico(RAMPA.sombrio, RAMPA.roxo[3], 537),
  feitico_escudo_arcano: pFeitico(RAMPA.azul, RAMPA.lunar[3], 538),
  feitico_erguer_pedra: pFeitico(RAMPA.pedra, RAMPA.areia[3], 539),

  // === Luzes, exploração, livros, chaves ===
  tocha_improvisada: pTocha(RAMPA.fogo, 540),
  tocha_banha: pTocha(RAMPA.solar, 541),
  lanterna_azul: pLanterna(RAMPA.azul, RAMPA.ferro, 542),
  lanterna_sombria: pLanterna(RAMPA.roxo, RAMPA.preto, 543),
  bussola: pBussola(),
  luneta: pLuneta(),
  corda_gancho: pCorda(RAMPA.corda, true, 544),
  sela: pSela(),
  mapa_tesouro: pMapa(true, 545),
  fragmento_mapa: pMapa(false, 546),
  chave_enferrujada: pChave(RAMPA.cobre, 547),
  chave_restaurada: pChave(RAMPA.ouro, 548),
  gazua: pGazua(),
  kit_arrombamento: pKitArrombamento(),
  grimorio_sombrio: pLivro(RAMPA.sombrio, RAMPA.roxo, 549),
  pagina: pPagina(RAMPA.areia, false),
  bola_cristal: pBolaCristal(),
  esqueleto_ajudante: pEsqueleto(),
  pet_lobo: pPetLobo(),
  pet_javali: pPetJavali(),
  pet_crocodilo: pPetCrocodilo(),
  pet_raposa: pPetRaposa(),

  // === Minérios, barras, pedras, cristais ===
  terra_seca: pTerra(RAMPA.terra, 555),
  areia: pAreia(RAMPA.areia, 554),
  pedra: pRocha(RAMPA.pedra, 556),
  silex: pSilex(),
  carvao: pCarvao(),
  minerio_cobre: pMinerio(RAMPA.pedra, RAMPA.cobre, 557),
  barra_cobre: pBarra(RAMPA.cobre, 558),
  minerio_ferro: pMinerio(RAMPA.pedra, RAMPA.ferro, 559),
  barra_ferro: pBarra(RAMPA.ferro, 560),
  minerio_prata: pMinerio(RAMPA.silex, RAMPA.prata, 561),
  barra_prata: pBarra(RAMPA.prata, 562),
  minerio_ouro: pMinerio(RAMPA.pedra, RAMPA.ouro, 563),
  barra_ouro: pBarra(RAMPA.ouro, 564),
  moeda: pMoeda(565),
  pedra_lua: pCristal(RAMPA.lunar, RAMPA.lunar[3], 566),
  fragmento_lua_sangue: pCristal(RAMPA.vermelho, RAMPA.fogo[3], 599),
  coracao_gelo: pCristal(RAMPA.gelo, RAMPA.gelo[3], 567),
  nucleo_azul: pCristal(RAMPA.azul, RAMPA.turquesa[3], 568),
  fragmento_sombrio: pCristal(RAMPA.sombrio, RAMPA.roxo[3], 569),
  essencia_sombria: pFeitico(RAMPA.sombrio, RAMPA.roxo[3], 570),
  sucata_goblin: pSucata(),
  frasco_vidro: pFrascoVidro(),
  cranio: pCranio(RAMPA.osso, RAMPA.preto[0], 571),

  // === Madeira, couro, fibra, drops de criaturas ===

  madeira_nobre: pTronco(RAMPA.madeiraNobre, 575),
  resina: pResina(),
  tigela_madeira: pTigela(),
  espinho_gigante: pEspinho(),
  couro: pCouro(RAMPA.couro, 576),
  pele_lobo: pPelagem(RAMPA.pedra, 577),
  pele_troll: pPelagem(RAMPA.troll, 578),
  pelagem_branca: pPelagem(RAMPA.neve, 579),
  pelo_lunar: pPelagem(RAMPA.lunar, 580),
  la: pLa(),
  corda: pCorda(RAMPA.corda, false, 581),
  odre_couro: pOdre(),
  pena: pPena(RAMPA.branco, 582),
  pluma_dourada: pPena(RAMPA.ouro, 583),
  osso: pOsso(RAMPA.osso, undefined, 584),
  osso_amaldicoado: pOsso(RAMPA.ossoVelho, RAMPA.sombrio[3], 585),
  escama: pEscama(RAMPA.escama, 586),
  quitina: pEscama(RAMPA.quitina, 587),
  garra_fera: pGarra(RAMPA.osso, 588),
  garra_harpia: pGarra(RAMPA.ouro, 589),
  mandibula: pMandibula(),
  presa_lobo: pPresa(RAMPA.osso, 590),
  presa_javali: pPresa(RAMPA.miolo, 591),
  dente_crocodilo: pPresa(RAMPA.branco, 592),
  presa_ancestral: pPresa(RAMPA.ouro, 593),
  olho_vidro: pOlhoVidro(),
  nucleo_viscoso: pGel(RAMPA.veneno, '#e8ffbe', 594),
  sangue_troll: pPocao(RAMPA.troll, RAMPA.veneno[3], false, 595),
  glandula: pGel(RAMPA.roxo, '#f0ccff', 596),
  gel_azul: pGel(RAMPA.azul, '#d6f0ff', 597),
  lodo_negro: pGel(RAMPA.lodo, '#859476', 598),
  cola_slime: pGel(RAMPA.turquesa, '#d9fffb', 599),
  musgo: pErva(RAMPA.musgo, 600),
  banha: pGel(RAMPA.miolo, '#fff8e0', 601),
  minhoca: pMinhoca(),

  // === Plantas, frutas, amoras, vegetais ===
  semente: pSemente(605),
  erva_medicinal: pErva(RAMPA.folha, 606),
  hortela: pErva(RAMPA.hortela, 607),
  cogumelo: pCogumelo(RAMPA.vermelho, undefined, 608),
  cogumelo_luminoso: pCogumelo(RAMPA.turquesa, RAMPA.turquesa[3], 609),
  flor_lunar: pFlor(RAMPA.lunar, RAMPA.branco, RAMPA.lunar[3], 610),
  flor_cacto: pFlor(RAMPA.rosa, RAMPA.amarelo, undefined, 611),
  amora_roxa: pAmora(RAMPA.roxo, '#ffffff', 612),
  amora_vermelha: pAmora(RAMPA.vermelho, '#ffffff', 613),
  amora_branca: pAmora(RAMPA.neve, '#ffffff', 614),
  amora_negra: pAmora(RAMPA.preto, '#b5b8cc', 615),
  amora_azul: pAmora(RAMPA.azul, '#d6f0ff', 616),
  amora_dourada: pAmora(RAMPA.ouro, '#fff9c4', 617),
  maca_silvestre: pFrutaRedonda(RAMPA.vermelho, RAMPA.madeira, true, 618),
  banana_selvagem: pBanana(),
  coco: pCoco(),
  noz: pNoz(),
  fruta_cacto: pFrutaCacto(),
  cenoura: pCenoura(),
  batata: pBatata(),
  beterraba: pBeterraba(),
  abobora: pAbobora(),
  pepino: pPepino(),
  tomate: pTomate(),
  brocolis: pBrocolis(),
  arroz: pArroz(),
  feijao: pFeijao(),
  trigo: pTrigo(),
  ovo: pOvo(),
  leite: pLeite(),
  mel_silvestre: pMel(),

  // === Carnes, peixes & pratos ===
  carne_crua: pCarne(RAMPA.carneCrua, false, 630),
  carne_assada: pCarne(RAMPA.carneAssada, true, 631),
  carne_ave_crua: pCarne(RAMPA.aveCrua, false, 632),
  carne_ave_assada: pCarne(RAMPA.pao, true, 633),
  peixe_cru: pPeixe(RAMPA.peixe, 634),
  peixe_assado: pPeixe(RAMPA.pao, 635),
  sopa_cogumelo_roxa: pTigelaComida(RAMPA.roxo, RAMPA.osso, true, 636),
  geleia_amora: pCompota(RAMPA.roxo),
  geleia_dourada: pCompota(RAMPA.ouro),
  compota_maca: pCompota(RAMPA.vermelho),
  ensopado_viajante: pTigelaComida(RAMPA.carneAssada, RAMPA.cenoura, true, 637),
  caldo_ossos: pTigelaComida(RAMPA.areia, RAMPA.osso, true, 638),
  peixe_folha_hortela: pPeixeHortela(),
  carne_defumada_trilha: pCarneDefumada(),
  cha_amora_azul: pTigelaComida(RAMPA.azul, undefined, true, 639),
  cha_lua: pTigelaComida(RAMPA.lunar, RAMPA.branco, true, 640),
  sopa_lumina: pTigelaComida(RAMPA.turquesa, RAMPA.amarelo, true, 641),
  pao_nozes: pPao(RAMPA.pao, RAMPA.madeira, 642),
  espetinho_cacador: pEspetinho(),
  omelete_explorador: pOmelete(),
  arroz_coco: pTigelaComida(RAMPA.branco, RAMPA.areia, false, 643),
  feijoada_javali: pTigelaComida(RAMPA.marrom, RAMPA.carneAssada, true, 644),
  pure_abobora: pTigelaComida(RAMPA.abobora, RAMPA.mel, true, 645),
  salada_minerador: pTigelaComida(RAMPA.folha, RAMPA.vermelho, false, 646),
  torta_veu_sombrio: pTorta(RAMPA.sombrio, 647),
  torta_maca_noz: pTorta(RAMPA.vermelho, 648),
  torta_tres_amoras: pTorta(RAMPA.roxo, 649),
  banana_assada_mel: pBananaAssadaMel(),

  // === Poções, elixires, vinhos, bebidas & utilidades ===
  pocao_vida: pPocao(RAMPA.vermelho, RAMPA.vermelho[3], false, 650),
  pocao_energia: pPocao(RAMPA.amarelo, RAMPA.amarelo[3], false, 651),
  pocao_regeneracao: pPocao(RAMPA.rosa, RAMPA.rosa[3], false, 652),
  antidoto: pPocao(RAMPA.veneno, undefined, false, 653),
  antidoto_amora_branca: pPocao(RAMPA.neve, RAMPA.lunar[3], false, 654),
  pocao_visao_noturna: pPocao(RAMPA.azul, RAMPA.azul[3], false, 655),
  pocao_invisibilidade: pPocao(RAMPA.vidro, RAMPA.lunar[3], false, 656),
  pocao_forca: pPocao(RAMPA.laranja, RAMPA.fogo[3], false, 657),
  pocao_pele_pedra: pPocao(RAMPA.pedra, undefined, false, 658),
  pocao_purificadora: pPocao(RAMPA.turquesa, RAMPA.turquesa[3], false, 659),
  nectar_pescador: pPocao(RAMPA.agua, RAMPA.agua[3], true, 660),
  elixir_fragmento: pPocao(RAMPA.sombrio, RAMPA.roxo[3], true, 661),
  vitamina_construtor: pPocao(RAMPA.cenoura, undefined, true, 662),
  vinho_amora: pGarrafa(RAMPA.vinho, RAMPA.roxo, 663),
  vinho_amora_azul: pGarrafa(RAMPA.azul, RAMPA.lunar, 664),
  vinho_dourado: pGarrafa(RAMPA.ouro, RAMPA.areia, 665),
  vinho_sombrio: pGarrafa(RAMPA.sombrio, RAMPA.roxo, 666),
  vinho_lua: pGarrafa(RAMPA.lunar, RAMPA.prata, 667),
  hidromel: pGarrafa(RAMPA.mel, RAMPA.amarelo, 668),
  sidra_maca: pGarrafa(RAMPA.laranja, RAMPA.vermelho, 669),
  suco_coco_banana: pGarrafa(RAMPA.amarelo, RAMPA.branco, 670),
  refresco_cacto_hortela: pGarrafa(RAMPA.hortela, RAMPA.rosa, 671),
  perfume_deserto: pPocao(RAMPA.rosa, RAMPA.solar[3], true, 672),
  curativo_musgo: pCurativo(),
};

export const SPRITES_PIXEL_ART_32: Record<TipoItemId, SpritePixelArtDef> = {
  ...SPRITES_BASE_32,
  ...(construirVariantes32() as Partial<Record<TipoItemId, SpritePixelArtDef>>),
  ...(SPRITES_SHEETS2_32 as Partial<Record<TipoItemId, SpritePixelArtDef>>),
  ...(SPRITES_SHEETS_32 as Partial<Record<TipoItemId, SpritePixelArtDef>>),
  ...(SPRITES_REF_32 as Partial<Record<TipoItemId, SpritePixelArtDef>>),
};
