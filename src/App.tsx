import { memo, useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { AlertTriangle, Menu, RefreshCw, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import {
  alternarMudoAudio,
  inscreverConfigAudio,
  obterConfigAudio,
} from './audio/configAudio';
import { iniciarSfxGlobalUi, tocarSfxUi } from './audio/sistemaSfxUi';
import { sistemaTrilha } from './audio/sistemaTrilha';
import { sistemaSomMonstros } from './audio/sistemaSomMonstros';
import { BIOMAS, LISTA_BIOMAS } from './dados/biomas';
import { gerarIlhaCompleta } from './gen/geracao';
import { PREFIXO_BAU_CAVERNA, SPAWN_DIST_ENTRADA_CAVERNA } from './gen/mundo/cavernas';
import GeradorMundoWorker from './gen/worker.ts?worker';
import { calcularZonasChuva, escolherSpawnJogador } from './jogo/mundoAtivo';
import { obterDiaNoMundo } from './jogo/encontroInimigosLogica';
import {
  FILTRO_AMBIENTE_NEUTRO,
  calcularFiltroAmbiente,
  type EstadoFiltroAmbiente,
} from './render/filtroAmbienteLogica';
import {
  CATALOGO_ITENS,
  RECEITAS_FORNO_SIMPLES,
  RECEITA_TIJOLO_ARGILA,
  USOS_BASE_ENCANTO_ARMA,
  adicionarItemNaMochila,
  alternarArmaAB as alternarArmaABLogica,
  calcularAtributosJogador,
  calcularSlotsFerramentasMax,
  compactarPilhasEmSlots,
  consumirCordaGancho,
  consumirItemAtivo,
  consumirItemConstrucaoAtivo,
  bauEstaVazio,
  contarItemNaMochila,
  criarBauTesteInicial,
  normalizarSlotsBau,
  criarEstadoInventarioInicial,
  descartarSlotMochila,
  desequiparArmaAB,
  desequiparFeiticoBarra,
  desequiparSlot,
  desgastarArmaAtiva,
  ehArco,
  ehArmaDuasMaos,
  ehCajadoItem,
  ehEscudoFisico,
  encantarArmaAtivaDaMochila,
  equiparFeiticoNaBarra,
  equiparItemDaMochila,
  fabricarReceitaManual,
  obterArmaAtiva,
  obterQtdConstrucaoNoAtalho,
  normalizarArcoEscudo,
  removerItemDaMochila,
  selecionarSlotArma as selecionarSlotArmaLogica,
  transferirDaMochilaParaBau,
  transferirDoBauParaMochila,
  transferirTodosDoBauParaMochila,
  type EstadoInventario,
  type IndiceSlotArma,
  type ReceitaFabricacao,
  type SelecaoAtalhoEquipado,
  type SlotEquipamentoId,
  type SlotInventario,
  limparAtalhosConstrucaoSemEstoque,
  obterItemConstrucaoAtivo,
  equiparConstrucaoDaMochila,
  desequiparConstrucao,
  selecionarAtalhoConstrucao,
  proximoAtalhoConstrucao,
  ehEstacaoPosicionavel,
  ehItemPosicionavelConstrucao,
  type IndiceConstrucao,
  type TipoItemConstrucao,
  type TipoItemId,
  consumirCordaEquipadaAtiva,
} from './jogo/inventarioLogica';
import {
  alimentarAnimalNaGaiola,
  ehAnimalHostilDomavel,
  encontrarCarneDisponivelParaGaiola,
  obterPetDoAnimal,
  resolverDiasCarneParaDomar,
  type EstadoGaiolaDados,
} from './jogo/gaiolaLogica';
import {
  DIAS_MACA_PARA_DOMAR,
  RECARGA_MACA_CAVALO_PCT,
  alimentarCavaloComMaca,
  colocarSelaNoCavalo,
  encontrarMacaDisponivelParaCavalo,
  obterEnergiaCavalo,
  recarregarEnergiaCavaloComMaca,
  retirarSelaDoCavalo,
  type EstadoCavaloDados,
} from './jogo/cavaloDomacaoLogica';
import { CATALOGO_CRIATURAS } from './render/criaturas/catalogo';
import {
  classificarClimaBioma,
  DURACAO_VENENO_SEG,
  fonteAplicaVeneno,
  INTERVALO_REGEN_VITAL_SEG,
  obterEfeitosAdorno,
} from './jogo/adornosLogica';
import {
  DEFINICOES_FEITICOS,
  DURACOES_ALQUIMIA_SEG,
  ESTADO_MAGIA_INICIAL,
  avancarEstadoMagiaAtiva,
  calcularCustoEnergiaFeitico,
  calcularDanoBonusAlquimia,
  calcularProtecaoBonusAtiva,
  calcularRecargaFeitico,
  calcularReducaoDanoNoiteArmadura,
  haTimersMagiaAtivos,
  obterDanoMagicoCajado,
  obterEncantoArmaAtiva,
  type EstadoBuffsMagiaAlquimia,
} from './jogo/magiaLogica';
import {
  ESTADO_CULINARIA_INICIAL,
  aplicarBuffCulinario,
  avancarEstadoCulinaria,
  haTimersCulinariaAtivos,
  obterBonusDanoCulinaria,
  obterBonusEnergiaMaxCulinaria,
  obterBonusProtecaoCulinaria,
  obterMultiplicadorFomeCulinaria,
  obterMultiplicadorVelocidadeCulinaria,
  type EstadoBuffsCulinaria,
} from './jogo/culinariaNovaLogica';
import {
  aplicarDanoVida,
  criarEstadoVidaInicial,
  curarVidaEstado,
  INTERVALO_REGEN_VIDA_SEG,
  regenerarVidaSegundo,
  restaurarUmCoracao,
  TOTAL_CORACOES,
  VIDA_MAX_BASE,
  VIDA_POR_CORACAO,
  type EstadoVida,
} from './jogo/vidaLogica';
import { AR_MAX_SUBMERSO_SEG } from './jogo/mergulhoLogica';
import {
  gerarLootBauCaverna,
  gerarLootBauRuina,
  PREFIXO_BAU_RUINA,
} from './jogo/vilarejoRuinasLogica';
import { hashSeed } from './gen/ruido';
import { DURACAO_IMUNIDADE_ESQUIVA_SEG } from './render/combateLogica';
import {
  EngineIlha,
  type AlvoMiraFP,
  type EstadoAcampamentoSave,
  type EstadoVilaPrincipalSave,
} from './render/engine';
import type { EstadoConstrucaoSalva } from './render/construcao';
import { HORA_INICIAL_JOGO } from './render/ceuLogica';
import {
  ErroInicializacaoWebGL,
  type DiagnosticoFalhaWebGL,
} from './render/webglStatus';
import {
  ModoVisualizacao,
  PARAMETROS_PADRAO,
  type MensagemDoWorker,
  type ParametrosGeracao,
  type QualidadeGrafica,
  type ResultadoGeracaoWorker,
} from './tipos';
import { BarraAcoes } from './ui/BarraAcoes';
import { BarraEnergia } from './ui/BarraEnergia';
import { BarraProgresso } from './ui/BarraProgresso';
import { BarraVida } from './ui/BarraVida';
import {
  IndicadoresDanoHud,
  type IndicadorDanoInimigo,
  type IndicadorDanoJogador,
} from './ui/IndicadoresDanoHud';
import {
  MAX_INDICADORES_DANO_INIMIGO,
  MAX_INDICADORES_DANO_JOGADOR,
  formatarTextoDano,
} from './jogo/indicadoresDanoLogica';
import type { ResultadoAtaque } from './render/gerenciadorCriaturas';
import { MenuBau } from './ui/MenuBau';
import { MenuLojaVila } from './ui/MenuLojaVila';
import { comprarItemLoja, contarMoedas, ehNoiteVila, venderItemLoja } from './jogo/iaVilaLogica';
import {
  listarTiposEstacoesNaVila,
  montarCatalogoLojaCidade,
  montarCatalogoLojaVila,
  type EstacaoMundoPos,
} from './jogo/lojaVilaEconomia';
import { MenuForja, type EstadoForjaDados } from './ui/MenuForja';
import { MenuForno, type EstadoFornoDados, type ReceitaFornoSimplesId } from './ui/MenuForno';
import { MenuFogueira } from './ui/MenuFogueira';
import {
  RAIO_BAUS_PROXIMOS_TILES,
  consumirIngredientesComBaus,
  jogadorPossuiItemComBaus,
  podeFabricarReceitaComBaus,
  type BauProximoDados,
} from './jogo/bausProximosLogica';
import { MenuPausa } from './ui/MenuPausa';
import {
  CHANCE_DROP_SEMENTE,
  TEMPO_PRODUCAO_ESTACAO_MS,
  avancarFilaEstacao,
  coletarProntosEstacao,
  contarProntosEstacao,
  fabricarNaForja,
  iniciarFilaEstacao,
  type ReceitaForja,
  type TipoForja,
} from './jogo/recursosForjasLogica';
import {
  MENSAGEM_SONO_FRIO,
  assarNaFogueira,
  ativarBuffSopaRoxa,
  avancarBuffSopaRoxa,
  buffSopaRoxaAtivo,
  criarEstadoFogueiraInicial,
  desequiparConsumivel,
  equiparConsumivelDaMochila,
  formatarHorasFogueira,
  formatarTempoBuff,
  BUFF_SOPA_ROXA_INATIVO,
  BUFF_GELEIA_AMORA_INATIVO,
  ativarBuffGeleiaAmora,
  avancarBuffGeleiaAmora,
  buffGeleiaAmoraAtivo,
  type EstadoBuffGeleiaAmora,
  type EstadoBuffSopaRoxa,
  type EstadoFogueira,
  type ReceitaFogueira,
} from './jogo/culinariaLogica';
import {
  BUFF_MINHOCA_INATIVO,
  CHANCE_MINHOCA_AO_CAVAR,
  ativarBuffMinhoca,
  avancarBuffMinhoca,
  buffMinhocaAtivo,
  type EstadoBuffMinhoca,
} from './jogo/pescaLogica';
import {
  TOCHA_INATIVA,
  alternarTochaMaoEsquerda,
  avancarTocha,
  equiparTochaDaMochila,
  temPederneira,
  tochaIluminando,
  type EstadoTocha,
} from './jogo/tochaLogica';
import { IconeItem } from './ui/IconeItem';
import { MenuInventario } from './ui/MenuInventario';
import {
  aplicarSonoSobrevivencia,
  avancarSobrevivencia,
  calcularEnergiaMaximaSobrevivencia,
  energiaTravadaPorSobrevivencia,
  RAIO_REVELACAO_MAPA,
  revelarAreaExplorada,
  type MarcadorMapa,
} from './jogo/sobrevivenciaLogica';
import { MapaExpandido } from './ui/MapaExpandido';
import { DialogoMissaoEvento } from './ui/DialogoMissaoEvento';
import { DialogoAjudanteVila } from './ui/DialogoAjudanteVila';
import { DialogoAgricultor } from './ui/DialogoAgricultor';
import { DialogoNecromante } from './ui/DialogoNecromante';
import { DialogoAnjo } from './ui/DialogoAnjo';
import {
  aplicarBencaoAnjo,
  BENCAO_DANO_PCT,
  BENCAO_ENERGIA_VALOR,
  BENCAO_VIDA_VALOR,
  calcularBonusBencaosAnjo,
  criarEstadoBencaosAnjoInicial,
  criarEstadoEventosNoturnosInicial,
  deveCancelarSacrificioPendente,
  ehJanelaInicioSacrificio,
  ehNoiteEvento,
  escolherLocalSinalCeu,
  obterIndiceNoiteMundo,
  reclamarRecompensaSacrificio,
  sanitizarEstadoBencaosAnjo,
  sanitizarEstadoEventosNoturnos,
  sortearEventoNoite,
  type EstadoBencaosAnjo,
  type EstadoEventosNoturnos,
  type TipoBencaoAnjo,
} from './jogo/eventosNoturnosLogica';
import {
  AVISO_MERCADOR_AMALDICOADO,
  confiscarItensCompradosMercador,
  criarEstadoEventosDiurnosInicial,
  devePartirMercador,
  deveSpawnarCacadorAmaldicoado,
  deveTransformarLobisomem,
  ehJanelaAtaqueLobisomem,
  ehJanelaCacadorAmaldicoado,
  ehJanelaChegadaForasteiro,
  ehJanelaChegadaMercador,
  MAX_MORTES_LOBISOMEM_VILA,
  PISTAS_PARA_EXPULSAR,
  podeExpulsarForasteiro,
  reclamarRecompensaCacadorAmaldicoado,
  reclamarRecompensaExpulsaoLobisomem,
  reclamarRecompensaMorteLobisomem,
  registrarCompraMercadorAmaldicoado,
  registrarPistaLobisomem,
  sanitizarEstadoEventosDiurnos,
  sortearEventoDia,
  sortearOfertasMercadorAmaldicoado,
  verificarInterrupcaoSonoPorCacador,
  verificarInterrupcaoSonoPorLobisomem,
  type EstadoEventosDiurnos,
} from './jogo/eventosDiurnosLogica';
import {
  DIST_ORIGEM_ATAQUE_VILA,
  criarEstadoAtaqueVilaInicial,
  deveDispararAtaqueVila,
  gerarComposicaoAtaqueVila,
  obterPontoOrigemAtaqueVila,
  sanitizarEstadoAtaqueVila,
  sincronizarHoraAtaqueDia,
  type EstadoAtaqueVila,
} from './jogo/ataqueVilaLogica';
import { trocarOssosPorAjudanteEsqueleto } from './jogo/casaNecromanteLogica';
import {
  gerarOfertasLegumesLoja,
  registrarColheitaCelulaPlantacao,
  trocarCulturaProximoCiclo,
  venderSementeAgricultor,
  type EstadoEstoqueLojaLegumes,
} from './jogo/plantacaoVilaLogica';
import {
  aceitarMissaoEvento,
  atualizarPosicaoEscoltaMissao,
  criarEstadoMissoesInicial,
  desistirMissaoEvento,
  deveMostrarExclamacaoNpc,
  garantirAreaMissaoColeta,
  iniciarEscoltaMissao,
  pularTutorialMissaoEvento,
  registrarAbateCriaturaMissao,
  registrarBauRuinaMissao,
  registrarColetaItemPerdidoMissao,
  registrarCristalSombrioDestruidoMissao,
  registrarEntregaMensagemOutraVilaMissao,
  registrarEstacaoConstruidaMissao,
  registrarVendaLojaMissao,
  resgatarRecompensaMissaoEvento,
  sanitizarEstadoMissoesEvento,
  type EstadoMissoesEvento,
} from './jogo/missoesEventoLogica';
import {
  MAX_MISSOES_ATIVAS,
  buscarTrabalhoFazendeiroAtivo,
  concluirPlantacaoPorTrabalho,
  contarMissoesAtivasTotal,
  criarTrabalhoFazendeiro,
  limparTrabalhosPlantacoesInvalidas,
  montarListaMissoesAtivasHud,
  obterPlantacaoProntaParaTrabalho,
  registrarColheitaTrabalhoFazendeiro,
  sanitizarTrabalhosFazendeiro,
  type EstadoTrabalhoFazendeiro,
} from './jogo/trabalhoFazendeiroLogica';
import {
  DIAS_REPOSICAO_MORTE_ALDEAO,
  NOMES_TAREFA_AJUDANTE,
  avancarTempoVila,
  coletarEstoqueAjudante,
  concederXpVila,
  criarProgressoVilaInicial,
  definirTarefaAjudante,
  registrarMorteAldeaoVila,
  sanitizarEstadoProgressoVilas,
  seedMissaoParaVila,
  xpParaProximoNivelVila,
  xpRecompensaMissao,
  type EstadoProgressoVilas,
} from './jogo/vilaProgressoLogica';
import {
  calcularBonusHabilidades,
  calcularMultiplicadorCustoEnergiaClima,
  calcularXpMonstro,
  comprarHabilidade,
  concederPontoHeroiDaVila,
  concederXpHabilidades,
  criarEstadoHabilidadesInicial,
  sanitizarEstadoHabilidades,
  type EstadoHabilidades,
  type HabilidadeId,
} from './jogo/habilidadesLogica';
import { MenuHabilidades } from './ui/MenuHabilidades';
import { Minimapa, type HandleMinimapa, type MarcadoresMinimapa } from './ui/Minimapa';
import {
  BIOMA_INICIAL_LIBERADO,
  TOTAL_SLOTS_SAVE,
  adicionarBiomaExplorado,
  analisarBiomasDesbloqueadosDosSaves,
  calcularDeltaTempoJogadoSeg,
  coletarBiomasDeSave,
  ehBiomaDesbloqueado,
  migrarSaveLegadoParaSlot0,
  obterChaveSlot,
  preservarBiomasAntesDeSobrescrever,
  registrarBiomasDesbloqueados,
  type IndiceSlotSave,
} from './jogo/savesLogica';
import {
  BIOMAS_SELECIONAVEIS,
  OPCAO_BIOMA_PLANICIE,
  TelaInicial,
  type OpcaoBiomaInicial,
  type ResumoSlotSave,
  type TelaMenu,
} from './ui/TelaInicial';

const PREFIXOS_SEED = [
  'vale',
  'cordilheira',
  'horizonte',
  'lagoa',
  'canion',
  'serra',
  'neblina',
  'brisa',
  'recife',
  'floresta',
];

interface EstadoFornoSalvo extends EstadoFornoDados {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface SaveLimpo {
  parametros: ParametrosGeracao;
  biomaId: string;
  biomaNome: string;
  biomasExplorados?: string[];
  posX: number;
  posZ: number;
  posMundoX?: number;
  posMundoZ?: number;
  yaw?: number;
  horaDia: number;
  /** Horas de jogo decorridas desde o início do mundo (usado na taxa de inimigos após o Dia 1). */
  horasDecorridas?: number;
  /** Tempo real jogado neste save, em segundos (exibido em horas nos slots de save). */
  tempoJogadoSegundos?: number;
  energia: number;
  atualizadoEm: number;
  vida?: EstadoVida;
  inventario?: EstadoInventario;
  bau?: Array<SlotInventario | null>;
  bausExtras?: Record<string, Array<SlotInventario | null>>;
  tocha?: EstadoTocha;
  buffSopaRoxa?: EstadoBuffSopaRoxa;
  buffGeleiaAmora?: EstadoBuffGeleiaAmora;
  buffMinhoca?: EstadoBuffMinhoca;
  estoqueLojaLegumes?: EstadoEstoqueLojaLegumes;
  forjas?: EstadoForjaDados[];
  fornos?: EstadoFornoSalvo[];
  construcao?: EstadoConstrucaoSalva | null;
  nodosEsgotados?: string[];
  recursosChaoColetados?: string[];
  gramaColetada?: string[];
  esqueletosPerigoColetados?: string[];
  fome?: number;
  sono?: number;
  celulasExploradas?: string[];
  marcadoresMapa?: MarcadorMapa[];
  missoesEvento?: EstadoMissoesEvento | null;
  progressoVilas?: EstadoProgressoVilas | null;
  vilaPrincipal?: EstadoVilaPrincipalSave | null;
  acampamento?: EstadoAcampamentoSave | null;
  cavaloMontado?: EstadoCavaloDados | null;
  modoVoo?: boolean;
  habilidades?: EstadoHabilidades;
  bencaosAnjo?: EstadoBencaosAnjo;
  eventoNoturno?: EstadoEventosNoturnos;
  eventoDiurno?: EstadoEventosDiurnos;
  ataqueVila?: EstadoAtaqueVila;
  trabalhosFazendeiro?: EstadoTrabalhoFazendeiro[];
}

function ehItemIdValido(valor: unknown): valor is TipoItemId {
  return typeof valor === 'string' && valor in CATALOGO_ITENS;
}

function sanitizarSlotInventario(raw: unknown): SlotInventario | null {
  if (!raw || typeof raw !== 'object') return null;
  const slot = raw as Partial<SlotInventario>;
  if (!ehItemIdValido(slot.itemId)) return null;
  const qtd = typeof slot.quantidade === 'number' && Number.isFinite(slot.quantidade)
    ? Math.max(0, Math.floor(slot.quantidade))
    : 0;
  if (qtd <= 0) return null;
  const out: SlotInventario = { itemId: slot.itemId, quantidade: qtd };
  if (typeof slot.durabilidade === 'number' && Number.isFinite(slot.durabilidade)) {
    out.durabilidade = Math.max(0, slot.durabilidade);
  }
  return out;
}

function sanitizarInventarioSalvo(
  raw: unknown,
  fomeFallback: number,
  sonoFallback: number,
): EstadoInventario | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const base = criarEstadoInventarioInicial();
  const data = raw as Partial<EstadoInventario>;
  const mochila = Array.isArray(data.mochila)
    ? data.mochila.map(sanitizarSlotInventario)
    : base.mochila;

  const equipados: Record<SlotEquipamentoId, TipoItemId | null> = { ...base.equipados };
  if (data.equipados && typeof data.equipados === 'object') {
    for (const k of Object.keys(base.equipados) as SlotEquipamentoId[]) {
      const v = (data.equipados as Record<string, unknown>)[k];
      equipados[k] = ehItemIdValido(v) ? v : null;
    }
  }

  const durabilidadesEquip: Record<SlotEquipamentoId, number | null> = { ...base.durabilidadesEquip };
  if (data.durabilidadesEquip && typeof data.durabilidadesEquip === 'object') {
    for (const k of Object.keys(base.durabilidadesEquip) as SlotEquipamentoId[]) {
      const v = (data.durabilidadesEquip as Record<string, unknown>)[k];
      durabilidadesEquip[k] = typeof v === 'number' && Number.isFinite(v) ? Math.max(0, v) : null;
    }
  }

  // Migração legada: esqueleto_ajudante agora ocupa o slot dedicado de Pet
  if (equipados.adorno === 'esqueleto_ajudante' && !equipados.pet) {
    equipados.pet = 'esqueleto_ajudante';
    durabilidadesEquip.pet = durabilidadesEquip.adorno;
    equipados.adorno = null;
    durabilidadesEquip.adorno = null;
  }

  // Migração legada: cinto_equipamentos agora ocupa o slot de Adorno (não mais mão esquerda)
  if (equipados.escudo === 'cinto_equipamentos' && !equipados.adorno) {
    equipados.adorno = 'cinto_equipamentos';
    durabilidadesEquip.adorno = durabilidadesEquip.escudo;
    equipados.escudo = null;
    durabilidadesEquip.escudo = null;
  }

  const armasAB: Array<TipoItemId | null> = [0, 1, 2, 3].map((i) =>
    Array.isArray(data.armasAB) && ehItemIdValido(data.armasAB[i]) ? data.armasAB[i] : null,
  );
  const armasABDur: Array<number | null> = [0, 1, 2, 3].map((i) =>
    Array.isArray(data.armasABDur) && typeof data.armasABDur[i] === 'number' && Number.isFinite(data.armasABDur[i])
      ? Math.max(0, data.armasABDur[i])
      : null,
  );
  const maxSlotsArma = calcularSlotsFerramentasMax({ equipados });
  if (maxSlotsArma < 4) {
    for (let i = maxSlotsArma; i < 4; i++) {
      const extra = armasAB[i];
      if (extra) {
        const vazio = mochila.findIndex((s) => s === null);
        if (vazio >= 0) {
          mochila[vazio] = {
            itemId: extra,
            quantidade: 1,
            durabilidade: armasABDur[i] ?? CATALOGO_ITENS[extra].durabilidadeMax,
          };
        }
        armasAB[i] = null;
        armasABDur[i] = null;
      }
    }
  }
  const rawIdx = typeof data.armaAtivaIdx === 'number' ? Math.floor(data.armaAtivaIdx) : 0;
  const armaAtivaIdx: IndiceSlotArma =
    rawIdx >= 0 && rawIdx < maxSlotsArma ? (rawIdx as IndiceSlotArma) : 0;

  const consumiveisBarra = [0, 1, 2, 3].map((i) =>
    Array.isArray(data.consumiveisBarra) && ehItemIdValido(data.consumiveisBarra[i])
      ? data.consumiveisBarra[i]
      : null,
  ) as EstadoInventario['consumiveisBarra'];
  const temConsumiveisQtd = Array.isArray((data as { consumiveisBarraQtd?: unknown }).consumiveisBarraQtd);
  const consumiveisBarraQtd: [number, number, number, number] = [0, 1, 2, 3].map((i) => {
    const id = consumiveisBarra[i];
    if (!id) return 0;
    if (temConsumiveisQtd) {
      const rawQtd = (data as { consumiveisBarraQtd?: unknown[] }).consumiveisBarraQtd?.[i];
      return typeof rawQtd === 'number' && Number.isFinite(rawQtd) ? Math.max(0, Math.floor(rawQtd)) : 0;
    }
    // Migração de save antigo: move a 1ª pilha correspondente da mochila para o atalho
    const idxMochila = mochila.findIndex((s) => s !== null && s.itemId === id && s.quantidade > 0);
    if (idxMochila >= 0) {
      const qtdMovida = mochila[idxMochila]!.quantidade;
      mochila[idxMochila] = null;
      return qtdMovida;
    }
    return 0;
  }) as [number, number, number, number];
  for (let i = 0; i < 4; i++) {
    if (consumiveisBarra[i] && consumiveisBarraQtd[i]! <= 0) {
      consumiveisBarra[i] = null;
      consumiveisBarraQtd[i] = 0;
    }
  }
  const consumivelAtivoIdx =
    data.consumivelAtivoIdx === 1 || data.consumivelAtivoIdx === 2 || data.consumivelAtivoIdx === 3
      ? data.consumivelAtivoIdx
      : 0;

  const construcaoBarra = base.construcaoBarra.map((_, i) =>
    Array.isArray(data.construcaoBarra) &&
    ehItemIdValido(data.construcaoBarra[i]) &&
    ehItemPosicionavelConstrucao(data.construcaoBarra[i])
      ? (data.construcaoBarra[i] as TipoItemConstrucao)
      : null,
  ) as EstadoInventario['construcaoBarra'];
  const temConstrucaoQtd = Array.isArray((data as { construcaoBarraQtd?: unknown }).construcaoBarraQtd);
  const construcaoBarraQtd: [number, number, number, number, number] = [0, 1, 2, 3, 4].map((i) => {
    const id = construcaoBarra[i];
    if (!id) return 0;
    if (temConstrucaoQtd) {
      const rawQtd = (data as { construcaoBarraQtd?: unknown[] }).construcaoBarraQtd?.[i];
      return typeof rawQtd === 'number' && Number.isFinite(rawQtd) ? Math.max(0, Math.floor(rawQtd)) : 0;
    }
    // Migração de save antigo: move a 1ª pilha correspondente da mochila para o atalho
    const idxMochila = mochila.findIndex((s) => s !== null && s.itemId === id && s.quantidade > 0);
    if (idxMochila >= 0) {
      const qtdMovida = mochila[idxMochila]!.quantidade;
      mochila[idxMochila] = null;
      return qtdMovida;
    }
    return 0;
  }) as [number, number, number, number, number];
  for (let i = 0; i < 5; i++) {
    if (construcaoBarra[i] && construcaoBarraQtd[i]! <= 0) {
      construcaoBarra[i] = null;
      construcaoBarraQtd[i] = 0;
    }
  }
  const construcaoAtivaIdx =
    typeof data.construcaoAtivaIdx === 'number' &&
    data.construcaoAtivaIdx >= 0 &&
    data.construcaoAtivaIdx < construcaoBarra.length
      ? (Math.floor(data.construcaoAtivaIdx) as IndiceConstrucao)
      : 0;

  const feiticosBarra: [TipoItemId | null, TipoItemId | null, TipoItemId | null] = [0, 1, 2].map((i) =>
    Array.isArray(data.feiticosBarra) &&
    ehItemIdValido(data.feiticosBarra[i]) &&
    data.feiticosBarra[i]!.startsWith('feitico_')
      ? data.feiticosBarra[i]
      : null,
  ) as [TipoItemId | null, TipoItemId | null, TipoItemId | null];
  const feiticoAtivoIdx =
    data.feiticoAtivoIdx === 1 || data.feiticoAtivoIdx === 2 ? data.feiticoAtivoIdx : 0;
  const encantosArmas: Array<TipoItemId | null> = [0, 1, 2, 3].map((i) =>
    Array.isArray(data.encantosArmas) &&
    ehItemIdValido(data.encantosArmas[i]) &&
    data.encantosArmas[i]!.startsWith('encantamento_')
      ? data.encantosArmas[i]
      : null,
  );
  const encantosArmasUsos: Array<number | null> = [0, 1, 2, 3].map((i) => {
    if (!encantosArmas[i]) return null;
    if (
      Array.isArray(data.encantosArmasUsos) &&
      typeof data.encantosArmasUsos[i] === 'number' &&
      Number.isFinite(data.encantosArmasUsos[i]) &&
      data.encantosArmasUsos[i]! > 0
    ) {
      return Math.floor(data.encantosArmasUsos[i]!);
    }
    return USOS_BASE_ENCANTO_ARMA;
  });

  const fome = typeof data.fome === 'number' && Number.isFinite(data.fome)
    ? Math.max(0, Math.min(100, data.fome))
    : fomeFallback;
  const sono = typeof data.sono === 'number' && Number.isFinite(data.sono)
    ? Math.max(0, Math.min(100, data.sono))
    : sonoFallback;

  return normalizarArcoEscudo({
    mochila: compactarPilhasEmSlots(mochila),
    equipados,
    durabilidadesEquip,
    armasAB,
    armasABDur,
    armaAtivaIdx,
    consumiveisBarra,
    consumiveisBarraQtd,
    consumivelAtivoIdx,
    construcaoBarra,
    construcaoBarraQtd,
    construcaoAtivaIdx,
    feiticosBarra,
    feiticoAtivoIdx,
    encantosArmas,
    encantosArmasUsos,
    fome,
    sono,
  });
}

function sanitizarVidaSalva(raw: unknown): EstadoVida | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const data = raw as Partial<EstadoVida>;
  if (!Array.isArray(data.coracoes) || data.coracoes.length !== TOTAL_CORACOES) return undefined;
  if (!Array.isArray(data.explodido) || data.explodido.length !== TOTAL_CORACOES) return undefined;
  const base = criarEstadoVidaInicial();
  const coracoes = data.coracoes.map((v) =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.min(VIDA_POR_CORACAO, v))
      : VIDA_POR_CORACAO,
  ) as EstadoVida['coracoes'];
  const explodido = data.explodido.map((v) => Boolean(v)) as EstadoVida['explodido'];
  return {
    coracoes,
    explodido,
    morto: Boolean(data.morto),
    seqExplosao: typeof data.seqExplosao === 'number' && Number.isFinite(data.seqExplosao) ? data.seqExplosao : 0,
    explosoes: [],
    seqDano: typeof data.seqDano === 'number' && Number.isFinite(data.seqDano) ? data.seqDano : 0,
    ultimoDanoValor: 0,
    ultimoDanoFonte: '',
    segundosSemDano:
      typeof data.segundosSemDano === 'number' && Number.isFinite(data.segundosSemDano)
        ? Math.max(0, data.segundosSemDano)
        : base.segundosSemDano,
    acumuloRegenSeg:
      typeof data.acumuloRegenSeg === 'number' && Number.isFinite(data.acumuloRegenSeg)
        ? Math.max(0, data.acumuloRegenSeg)
        : 0,
  };
}

function proximoIdNumerico(prefixo: string, ids: string[]): number {
  let max = 0;
  const re = new RegExp(`^${prefixo}_(\\d+)$`);
  for (const id of ids) {
    const m = re.exec(id);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return max + 1;
}

function sortearSeed(prefixo?: string): string {
  const base = prefixo || PREFIXOS_SEED[Math.floor(Math.random() * PREFIXOS_SEED.length)];
  const n = Math.floor(100 + Math.random() * 899);
  return `${base}-${n}`;
}

function carregarSaveSlot(slotIdx: IndiceSlotSave): SaveLimpo | null {
  try {
    const raw = window.localStorage.getItem(obterChaveSlot(slotIdx));
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<SaveLimpo>;
    if (
      !data ||
      !data.parametros ||
      typeof data.parametros.seed !== 'string' ||
      typeof data.posX !== 'number' ||
      typeof data.posZ !== 'number'
    ) {
      return null;
    }
    const fome = typeof data.fome === 'number' && Number.isFinite(data.fome) ? data.fome : 100;
    const sono = typeof data.sono === 'number' && Number.isFinite(data.sono) ? data.sono : 100;
    const fornos = Array.isArray(data.fornos)
      ? data.fornos.filter(
          (fn): fn is EstadoFornoSalvo =>
            Boolean(fn) &&
            typeof fn.id === 'string' &&
            typeof fn.x === 'number' &&
            Number.isFinite(fn.x) &&
            typeof fn.y === 'number' &&
            Number.isFinite(fn.y) &&
            typeof fn.z === 'number' &&
            Number.isFinite(fn.z) &&
            typeof fn.yaw === 'number' &&
            Number.isFinite(fn.yaw) &&
            typeof fn.filaRestante === 'number' &&
            Number.isFinite(fn.filaRestante) &&
            typeof fn.progressoMs === 'number' &&
            Number.isFinite(fn.progressoMs) &&
            typeof fn.prontos === 'number' &&
            Number.isFinite(fn.prontos),
        )
      : [];
    const construcao: EstadoConstrucaoSalva | null =
      data.construcao &&
      typeof data.construcao === 'object' &&
      Array.isArray(data.construcao.paredes) &&
      Array.isArray(data.construcao.escadasParede)
        ? data.construcao
        : null;
    const tocha: EstadoTocha | undefined =
      data.tocha &&
      typeof data.tocha === 'object' &&
      typeof data.tocha.restanteSeg === 'number' &&
      Number.isFinite(data.tocha.restanteSeg)
        ? {
            equipada: Boolean(data.tocha.equipada),
            acesa: Boolean(data.tocha.acesa),
            restanteSeg: Math.max(0, data.tocha.restanteSeg),
          }
        : undefined;
    const buffSopaRoxa: EstadoBuffSopaRoxa | undefined =
      data.buffSopaRoxa &&
      typeof data.buffSopaRoxa === 'object' &&
      typeof data.buffSopaRoxa.restanteSeg === 'number' &&
      Number.isFinite(data.buffSopaRoxa.restanteSeg)
        ? { restanteSeg: Math.max(0, data.buffSopaRoxa.restanteSeg) }
        : undefined;
    const buffGeleiaAmora: EstadoBuffGeleiaAmora | undefined =
      data.buffGeleiaAmora &&
      typeof data.buffGeleiaAmora === 'object' &&
      typeof data.buffGeleiaAmora.restanteSeg === 'number' &&
      Number.isFinite(data.buffGeleiaAmora.restanteSeg)
        ? { restanteSeg: Math.max(0, data.buffGeleiaAmora.restanteSeg) }
        : undefined;
    const buffMinhoca: EstadoBuffMinhoca | undefined =
      data.buffMinhoca &&
      typeof data.buffMinhoca === 'object' &&
      typeof data.buffMinhoca.restanteSeg === 'number' &&
      Number.isFinite(data.buffMinhoca.restanteSeg)
        ? { restanteSeg: Math.max(0, data.buffMinhoca.restanteSeg) }
        : undefined;
    const estoqueLojaLegumes: EstadoEstoqueLojaLegumes | undefined =
      data.estoqueLojaLegumes &&
      typeof data.estoqueLojaLegumes === 'object' &&
      typeof data.estoqueLojaLegumes.dia === 'number' &&
      Number.isFinite(data.estoqueLojaLegumes.dia) &&
      data.estoqueLojaLegumes.comprados &&
      typeof data.estoqueLojaLegumes.comprados === 'object'
        ? {
            dia: Math.max(1, Math.floor(data.estoqueLojaLegumes.dia)),
            comprados: data.estoqueLojaLegumes.comprados,
          }
        : undefined;
    const biomaIdSalvo = typeof data.biomaId === 'string' ? data.biomaId : BIOMA_INICIAL_LIBERADO;
    return {
      parametros: { ...PARAMETROS_PADRAO, ...data.parametros },
      biomaId: biomaIdSalvo,
      biomaNome: typeof data.biomaNome === 'string' ? data.biomaNome : 'Mundo Salvo',
      biomasExplorados: adicionarBiomaExplorado(
        Array.isArray(data.biomasExplorados) ? data.biomasExplorados : [],
        biomaIdSalvo,
      ),
      posX: data.posX,
      posZ: data.posZ,
      yaw: typeof data.yaw === 'number' && Number.isFinite(data.yaw) ? data.yaw : undefined,
      horaDia: typeof data.horaDia === 'number' ? data.horaDia : HORA_INICIAL_JOGO,
      horasDecorridas:
        typeof data.horasDecorridas === 'number' && Number.isFinite(data.horasDecorridas) && data.horasDecorridas >= 0
          ? data.horasDecorridas
          : undefined,
      tempoJogadoSegundos:
        typeof data.tempoJogadoSegundos === 'number' &&
        Number.isFinite(data.tempoJogadoSegundos) &&
        data.tempoJogadoSegundos >= 0
          ? data.tempoJogadoSegundos
          : 0,
      energia: typeof data.energia === 'number' ? data.energia : 100,
      modoVoo: Boolean(data.modoVoo),
      atualizadoEm: typeof data.atualizadoEm === 'number' ? data.atualizadoEm : Date.now(),
      vida: sanitizarVidaSalva(data.vida),
      inventario: sanitizarInventarioSalvo(data.inventario, fome, sono),
      bau: Array.isArray(data.bau) ? compactarPilhasEmSlots(data.bau.map(sanitizarSlotInventario)) : undefined,
      tocha,
      buffSopaRoxa,
      buffGeleiaAmora,
      buffMinhoca,
      estoqueLojaLegumes,
      forjas: Array.isArray(data.forjas) ? data.forjas : [],
      fornos,
      construcao,
      nodosEsgotados: Array.isArray(data.nodosEsgotados) ? data.nodosEsgotados : [],
      recursosChaoColetados: Array.isArray(data.recursosChaoColetados) ? data.recursosChaoColetados : [],
      gramaColetada: Array.isArray(data.gramaColetada) ? data.gramaColetada : [],
      esqueletosPerigoColetados: Array.isArray(data.esqueletosPerigoColetados)
        ? data.esqueletosPerigoColetados.filter((v): v is string => typeof v === 'string')
        : [],
      fome,
      sono,
      celulasExploradas: Array.isArray(data.celulasExploradas) ? data.celulasExploradas : [],
      marcadoresMapa: Array.isArray(data.marcadoresMapa) ? data.marcadoresMapa : [],
      missoesEvento: sanitizarEstadoMissoesEvento(data.missoesEvento),
      habilidades: sanitizarEstadoHabilidades(data.habilidades),
      bausExtras:
        data.bausExtras && typeof data.bausExtras === 'object'
          ? Object.fromEntries(
              Object.entries(data.bausExtras)
                .filter(([, arr]) => Array.isArray(arr))
                .map(([k, arr]) => [
                  k,
                  normalizarSlotsBau(
                    compactarPilhasEmSlots((arr as unknown[]).map(sanitizarSlotInventario)),
                  ),
                ]),
            )
          : undefined,
      progressoVilas: sanitizarEstadoProgressoVilas(data.progressoVilas),
      trabalhosFazendeiro: sanitizarTrabalhosFazendeiro(data.trabalhosFazendeiro),
      vilaPrincipal:
        data.vilaPrincipal &&
        typeof data.vilaPrincipal === 'object' &&
        typeof data.vilaPrincipal.mundoX === 'number' &&
        Number.isFinite(data.vilaPrincipal.mundoX) &&
        typeof data.vilaPrincipal.mundoZ === 'number' &&
        Number.isFinite(data.vilaPrincipal.mundoZ) &&
        typeof data.vilaPrincipal.alturaBase === 'number' &&
        Number.isFinite(data.vilaPrincipal.alturaBase)
          ? {
              mundoX: data.vilaPrincipal.mundoX,
              mundoZ: data.vilaPrincipal.mundoZ,
              alturaBase: data.vilaPrincipal.alturaBase,
            }
          : null,
      acampamento:
        data.acampamento &&
        typeof data.acampamento === 'object' &&
        typeof data.acampamento.centroX === 'number' &&
        typeof data.acampamento.centroZ === 'number'
          ? {
              centroX: data.acampamento.centroX,
              centroZ: data.acampamento.centroZ,
              alturaBase:
                typeof data.acampamento.alturaBase === 'number' &&
                Number.isFinite(data.acampamento.alturaBase)
                  ? data.acampamento.alturaBase
                  : undefined,
              yaw: typeof data.acampamento.yaw === 'number' ? data.acampamento.yaw : 0,
              sacoInicialVisivel: data.acampamento.sacoInicialVisivel !== false,
              bauInicialVisivel: data.acampamento.bauInicialVisivel !== false,
              fogueiraAcesa: Boolean(data.acampamento.fogueiraAcesa),
              fogueiraHorasRestantes:
                typeof data.acampamento.fogueiraHorasRestantes === 'number'
                  ? data.acampamento.fogueiraHorasRestantes
                  : 0,
              sacosColocados: Array.isArray(data.acampamento.sacosColocados)
                ? data.acampamento.sacosColocados
                : [],
              fogueirasColocadas: Array.isArray(data.acampamento.fogueirasColocadas)
                ? data.acampamento.fogueirasColocadas
                : [],
              bausColocados: Array.isArray(data.acampamento.bausColocados)
                ? data.acampamento.bausColocados
                : [],
              tendasColocadas: Array.isArray(data.acampamento.tendasColocadas)
                ? data.acampamento.tendasColocadas
                : [],
              gaiolasColocadas: Array.isArray(data.acampamento.gaiolasColocadas)
                ? data.acampamento.gaiolasColocadas
                : [],
              cavalosPersistidos: Array.isArray(data.acampamento.cavalosPersistidos)
                ? data.acampamento.cavalosPersistidos
                : [],
            }
          : null,
      cavaloMontado:
        data.cavaloMontado &&
        typeof data.cavaloMontado === 'object' &&
        typeof data.cavaloMontado.id === 'string' &&
        Boolean(data.cavaloMontado.selado)
          ? data.cavaloMontado
          : null,
    };
  } catch {
    return null;
  }
}

function gravarSaveSlot(slotIdx: IndiceSlotSave, save: SaveLimpo): void {
  try {
    window.localStorage.setItem(obterChaveSlot(slotIdx), JSON.stringify(save));
  } catch {
    // ignora limite de storage
  }
}

function carregarTodosSlots(): Array<SaveLimpo | null> {
  const lista: Array<SaveLimpo | null> = [];
  for (let i = 0; i < TOTAL_SLOTS_SAVE; i++) {
    lista.push(carregarSaveSlot(i as IndiceSlotSave));
  }
  return lista;
}

const BadgeFpsIsolado = memo(function BadgeFpsIsolado({
  listenerRef,
}: {
  listenerRef: MutableRefObject<((fps: number, gpu: string) => void) | null>;
}) {
  const [info, setInfo] = useState<{ fps: number; gpu: string }>({ fps: 0, gpu: '' });

  useEffect(() => {
    listenerRef.current = (fps, gpu) => {
      setInfo((prev) => (prev.fps === fps && prev.gpu === gpu ? prev : { fps, gpu }));
    };
    return () => {
      listenerRef.current = null;
    };
  }, [listenerRef]);

  return (
    <div
      className="pointer-events-none fixed right-4 top-4 z-30 flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0e161e]/80 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-slate-100 shadow-lg backdrop-blur-sm"
      aria-label={`Taxa de quadros: ${info.fps} FPS`}
      title={info.gpu ? `GPU ativa: ${info.gpu}` : 'GPU ativa'}
    >
      <span className="text-[10px] font-bold tracking-wider text-slate-400">FPS</span>
      <span
        className={
          info.fps >= 50
            ? 'text-emerald-300'
            : info.fps >= 30
              ? 'text-amber-300'
              : 'text-red-300'
        }
      >
        {info.fps > 0 ? info.fps : '--'}
      </span>
      {info.gpu && (
        <span className="hidden max-w-[140px] truncate border-l border-white/15 pl-1.5 text-[10px] font-normal text-slate-300 sm:inline">
          {info.gpu}
        </span>
      )}
    </div>
  );
});

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EngineIlha | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const minimapRef = useRef<HandleMinimapa | null>(null);
  const reqIdRef = useRef(0);
  const carregarAposGeracaoRef = useRef<{
    tipo: 'novo' | 'save';
    params: ParametrosGeracao;
    slotIdx: IndiceSlotSave;
    bioma?: OpcaoBiomaInicial;
    save?: SaveLimpo;
    modoVoo?: boolean;
  } | null>(null);

  const [tela, setTela] = useState<TelaMenu | 'jogando'>('titulo');
  const [sessao3DAtiva, setSessao3DAtiva] = useState(false);
  const [mapa, setMapa] = useState<ResultadoGeracaoWorker | null>(null);
  const [gerando, setGerando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [etapa, setEtapa] = useState('Preparando terreno...');
  const [erro, setErro] = useState<string | null>(null);
  const [diagnosticoWebGL, setDiagnosticoWebGL] = useState<DiagnosticoFalhaWebGL | null>(null);
  const [tentativaEngine, setTentativaEngine] = useState(0);
  const [contextoPerdido, setContextoPerdido] = useState(false);

  const [qualidade, setQualidade] = useState<QualidadeGrafica>('media');
  const [raioRenderChunks, setRaioRenderChunks] = useState(PARAMETROS_PADRAO.raioRenderChunks ?? 10);
  const [raioPreModeloChunks, setRaioPreModeloChunks] = useState(PARAMETROS_PADRAO.raioPreModeloChunks ?? 6);
  const [hora, setHora] = useState(HORA_INICIAL_JOGO);
  const [cicloAutomatico, setCicloAutomatico] = useState(true);
  const [audioMudo, setAudioMudo] = useState(() => obterConfigAudio().mudo);
  const [energiaFP, setEnergiaFP] = useState(100);
  const [energiaCavaloFP, setEnergiaCavaloFP] = useState(100);
  const [modoVooAtivo, setModoVooAtivo] = useState(false);
  const [tensaoArco, setTensaoArco] = useState(0);
  const [esquivaAtivaSeg, setEsquivaAtivaSeg] = useState(0);
  const origemGanchoRef = useRef<{ tipo: 'barra'; slot: 0 | 1 | 2 | 3 } | { tipo: 'mochila' } | null>(null);
  const [vida, setVida] = useState<EstadoVida>(() => criarEstadoVidaInicial());
  const [inventario, setInventario] = useState<EstadoInventario>(() => criarEstadoInventarioInicial());
  const [bau, setBau] = useState<Array<SlotInventario | null>>(() => criarBauTesteInicial());
  const [bausExtras, setBausExtras] = useState<Record<string, Array<SlotInventario | null>>>({});
  const [bauAtivoId, setBauAtivoId] = useState<string>('inicial');
  const [bauAberto, setBauAberto] = useState(false);
  const [lojaVilaAberto, setLojaVilaAberto] = useState(false);
  const [lojaCidadeAtiva, setLojaCidadeAtiva] = useState<{ cidadeId: string; cidadeNome: string } | null>(null);
  const [dialogoMissaoAberto, setDialogoMissaoAberto] = useState(false);
  const [vilaDialogoId, setVilaDialogoId] = useState<string>('principal');
  const [ajudanteDialogo, setAjudanteDialogo] = useState<{ vilaId: string; ajudanteId: string } | null>(null);
  const [agricultorDialogoVilaId, setAgricultorDialogoVilaId] = useState<string | null>(null);
  const [dialogoNecromanteAberto, setDialogoNecromanteAberto] = useState(false);
  const [dialogoAnjoAberto, setDialogoAnjoAberto] = useState(false);
  const [bencaosAnjo, setBencaosAnjo] = useState<EstadoBencaosAnjo>(() => criarEstadoBencaosAnjoInicial());
  const [eventoNoturno, setEventoNoturno] = useState<EstadoEventosNoturnos>(() => criarEstadoEventosNoturnosInicial());
  const [eventoDiurno, setEventoDiurno] = useState<EstadoEventosDiurnos>(() => criarEstadoEventosDiurnosInicial());
  const [lojaMercadorAmaldicoadoAberta, setLojaMercadorAmaldicoadoAberta] = useState(false);
  const [dialogoForasteiroAberto, setDialogoForasteiroAberto] = useState(false);
  const [estoqueLojaLegumes, setEstoqueLojaLegumes] = useState<EstadoEstoqueLojaLegumes>({
    dia: 1,
    comprados: {},
  });
  const [missoesEvento, setMissoesEvento] = useState<EstadoMissoesEvento | null>(null);
  const [progressoVilas, setProgressoVilas] = useState<EstadoProgressoVilas>({});
  const [trabalhosFazendeiro, setTrabalhosFazendeiro] = useState<EstadoTrabalhoFazendeiro[]>([]);
  const [ataqueVilaHud, setAtaqueVilaHud] = useState<EstadoAtaqueVila>(() => criarEstadoAtaqueVilaInicial());
  const [inventarioAberto, setInventarioAberto] = useState(false);
  const [abaInventario, setAbaInventario] = useState<'equipamentos' | 'criar'>('equipamentos');
  const [atalhoInvSel, setAtalhoInvSel] = useState<SelecaoAtalhoEquipado | null>(null);
  const [bauProximoInvId, setBauProximoInvId] = useState<string | null>(null);
  useEffect(() => {
    if (!inventarioAberto) {
      setAtalhoInvSel(null);
      setBauProximoInvId(null);
    }
  }, [inventarioAberto]);
  const [menuPausaAberto, setMenuPausaAberto] = useState(false);
  const [buffSopaRoxa, setBuffSopaRoxa] = useState<EstadoBuffSopaRoxa>(BUFF_SOPA_ROXA_INATIVO);
  const buffSopaAtivo = buffSopaRoxaAtivo(buffSopaRoxa);
  const [buffGeleiaAmora, setBuffGeleiaAmora] = useState<EstadoBuffGeleiaAmora>(BUFF_GELEIA_AMORA_INATIVO);
  const buffGeleiaAtivo = buffGeleiaAmoraAtivo(buffGeleiaAmora);
  const [buffMinhoca, setBuffMinhoca] = useState<EstadoBuffMinhoca>(BUFF_MINHOCA_INATIVO);
  const buffMinhocaOn = buffMinhocaAtivo(buffMinhoca);
  const [venenoRestanteSeg, setVenenoRestanteSeg] = useState(0);
  const venenoRef = useRef(0);
  useEffect(() => { venenoRef.current = venenoRestanteSeg; }, [venenoRestanteSeg]);
  const [estadoPesca, setEstadoPesca] = useState<{
    ativo: boolean;
    chance: number;
    comMinhoca: boolean;
  } | null>(null);
  // Tocha Improvisada na mão esquerda (slot próprio, independente da arma da mão direita)
  const [tocha, setTocha] = useState<EstadoTocha>(TOCHA_INATIVA);
  const tochaRef = useRef<EstadoTocha>(tocha);
  tochaRef.current = tocha;
  const tochaAcesa = tochaIluminando(tocha);
  const escudoEquipado =
    inventario.equipados.escudo === 'escudo_madeira' ||
    inventario.equipados.escudo === 'escudo_cobre' ||
    inventario.equipados.escudo === 'escudo_ferro'
      ? inventario.equipados.escudo
      : null;
  useEffect(() => {
    engineRef.current?.definirTochaMaoEsquerda(tochaAcesa);
  }, [tochaAcesa, sessao3DAtiva]);
  useEffect(() => {
    engineRef.current?.definirEscudoMaoEsquerda(escudoEquipado);
  }, [escudoEquipado, sessao3DAtiva]);
  const adornoEquipado = inventario.equipados.adorno;
  const efeitosAdorno = useMemo(() => obterEfeitosAdorno(adornoEquipado), [adornoEquipado]);
  const petEquipado = inventario.equipados.pet;
  useEffect(() => {
    engineRef.current?.definirAdornoEquipado(adornoEquipado);
    if (efeitosAdorno.imunidadeVeneno && venenoRef.current > 0) {
      venenoRef.current = 0;
      setVenenoRestanteSeg(0);
    }
  }, [adornoEquipado, efeitosAdorno.imunidadeVeneno, sessao3DAtiva]);
  useEffect(() => {
    engineRef.current?.sincronizarPetEquipado(
      petEquipado && !vida.morto ? petEquipado : null,
    );
  }, [petEquipado, vida.morto, sessao3DAtiva, tela]);
  useEffect(() => {
    engineRef.current?.definirBuffSopaRoxa(buffSopaAtivo);
  }, [buffSopaAtivo, sessao3DAtiva]);
  useEffect(() => {
    engineRef.current?.definirBuffGeleiaAmora(buffGeleiaAtivo);
  }, [buffGeleiaAtivo, sessao3DAtiva]);
  useEffect(() => {
    engineRef.current?.definirBuffMinhoca(buffMinhocaOn);
  }, [buffMinhocaOn, sessao3DAtiva]);
  const [estadoMagia, setEstadoMagia] = useState<EstadoBuffsMagiaAlquimia>(ESTADO_MAGIA_INICIAL);
  const estadoMagiaRef = useRef<EstadoBuffsMagiaAlquimia>(estadoMagia);
  estadoMagiaRef.current = estadoMagia;
  const regenMagiaAccRef = useRef(0);
  const [estadoCulinaria, setEstadoCulinaria] = useState<EstadoBuffsCulinaria>(ESTADO_CULINARIA_INICIAL);
  const estadoCulinariaRef = useRef<EstadoBuffsCulinaria>(estadoCulinaria);
  estadoCulinariaRef.current = estadoCulinaria;
  const regenCulinariaAccRef = useRef(0);
  const encantoArmaAtiva = obterEncantoArmaAtiva(inventario);
  const ehNoiteAgora = hora < 6 || hora >= 18;
  const temBotasVento = inventario.equipados.botas === 'botas_vento';
  const temCapaLunar = inventario.equipados.armadura === 'capa_lunar';
  const temMantoNeve = inventario.equipados.armadura === 'manto_neve';
  const [habilidades, setHabilidades] = useState<EstadoHabilidades>(() =>
    criarEstadoHabilidadesInicial(),
  );
  const habilidadesRef = useRef<EstadoHabilidades>(habilidades);
  habilidadesRef.current = habilidades;
  const bonusHabilidades = useMemo(() => calcularBonusHabilidades(habilidades), [habilidades]);
  const bonusHabilidadesRef = useRef(bonusHabilidades);
  bonusHabilidadesRef.current = bonusHabilidades;
  const [habilidadesAberto, setHabilidadesAberto] = useState(false);
  const furiaAteMsRef = useRef(0);
  const sangueFrioAteMsRef = useRef(0);
  const inquebravelAteMsRef = useRef(0);
  const inquebravelCooldownAteMsRef = useRef(0);

  const handleComprarHabilidade = useCallback((id: HabilidadeId) => {
    const res = comprarHabilidade(habilidadesRef.current, id);
    if (!res.ok) {
      tocarSfxUi('denied');
      return { ok: false, motivo: res.motivo };
    }
    habilidadesRef.current = res.estado;
    setHabilidades(res.estado);
    tocarSfxUi('confirm');
    return { ok: true };
  }, []);

  useEffect(() => {
    engineRef.current?.definirBonusHabilidades(bonusHabilidades);
  }, [bonusHabilidades, sessao3DAtiva]);

  useEffect(() => {
    engineRef.current?.definirEfeitosMagiaAlquimia({
      encantoArmaAtiva,
      invisivel:
        estadoMagia.invisibilidadeSeg > 0 ||
        estadoCulinaria.furtividadeSeg > 0 ||
        (temCapaLunar && ehNoiteAgora),
      luzGuia:
        estadoMagia.luzGuiaSeg > 0 ||
        estadoCulinaria.luzPropriaSeg > 0 ||
        estadoCulinaria.visaoOcultaSeg > 0,
      modoBarco: estadoMagia.modoBarco,
      modoMontaria: estadoMagia.modoMontaria,
      bonusDanoForca:
        calcularDanoBonusAlquimia(estadoMagia) + obterBonusDanoCulinaria(estadoCulinaria),
      multDano: estadoCulinaria.danoDobroSeg > 0 ? 2 : 1,
      multVelocidadeCulinaria:
        obterMultiplicadorVelocidadeCulinaria(estadoCulinaria) *
        (temBotasVento ? 1.15 : 1),
      energiaInfinita: estadoCulinaria.energiaInfinitaSeg > 0 || modoVooAtivo,
      modoVoo: modoVooAtivo,
      descontoAtaque: estadoCulinaria.descontoAtaqueSeg > 0,
    });
  }, [
    encantoArmaAtiva,
    ehNoiteAgora,
    temBotasVento,
    temCapaLunar,
    estadoMagia.invisibilidadeSeg > 0,
    estadoMagia.luzGuiaSeg > 0,
    estadoMagia.modoBarco,
    estadoMagia.modoMontaria,
    estadoMagia.forcaSeg > 0,
    estadoCulinaria.furtividadeSeg > 0,
    estadoCulinaria.luzPropriaSeg > 0,
    estadoCulinaria.visaoOcultaSeg > 0,
    estadoCulinaria.danoBonusSeg > 0,
    estadoCulinaria.danoBonus,
    estadoCulinaria.danoDobroSeg > 0,
    estadoCulinaria.velExtraSeg > 0,
    estadoCulinaria.energiaInfinitaSeg > 0,
    estadoCulinaria.descontoAtaqueSeg > 0,
    modoVooAtivo,
    sessao3DAtiva,
  ]);
  const magiaTimerAtivo = haTimersMagiaAtivos(estadoMagia);
  const culinariaTimerAtivo = haTimersCulinariaAtivos(estadoCulinaria);
  const algumTimerEfeitoAtivo =
    tochaAcesa || buffSopaAtivo || buffGeleiaAtivo || buffMinhocaOn || magiaTimerAtivo || culinariaTimerAtivo;
  useEffect(() => {
    if (!algumTimerEfeitoAtivo || tela !== 'jogando') return;
    const id = window.setInterval(() => {
      if (mundoPausadoRef.current) return;
      if (tochaAcesa) {
        const r = avancarTocha(tochaRef.current, 0.5);
        tochaRef.current = r.estado;
        setTocha(r.estado);
        if (r.apagou) {
          setAvisoHud('A Tocha Improvisada queimou até o fim e se apagou.');
          if (timerAvisoRef.current !== null) window.clearTimeout(timerAvisoRef.current);
          timerAvisoRef.current = window.setTimeout(() => {
            setAvisoHud(null);
            timerAvisoRef.current = null;
          }, 2400);
        }
      }
      if (buffSopaAtivo) {
        setBuffSopaRoxa((b) => avancarBuffSopaRoxa(b, 0.5));
      }
      if (buffGeleiaAtivo) {
        setBuffGeleiaAmora((b) => avancarBuffGeleiaAmora(b, 0.5));
      }
      if (buffMinhocaOn) {
        setBuffMinhoca((b) => avancarBuffMinhoca(b, 0.5));
      }
      if (magiaTimerAtivo) {
        const atualM = estadoMagiaRef.current;
        if (atualM.regeneracaoSeg > 0) {
          regenMagiaAccRef.current += 0.5;
          if (regenMagiaAccRef.current >= 2) {
            regenMagiaAccRef.current = 0;
            setVida((atual) => (atual.morto ? atual : curarVidaEstado(atual, 1)));
          }
        } else {
          regenMagiaAccRef.current = 0;
        }
        setEstadoMagia((e) => avancarEstadoMagiaAtiva(e, 0.5));
      }
      if (culinariaTimerAtivo) {
        const atualC = estadoCulinariaRef.current;
        if (atualC.regenVidaSeg > 0) {
          regenCulinariaAccRef.current += 0.5;
          if (regenCulinariaAccRef.current >= 10) {
            regenCulinariaAccRef.current = 0;
            setVida((atual) => (atual.morto ? atual : curarVidaEstado(atual, 1)));
          }
        } else {
          regenCulinariaAccRef.current = 0;
        }
        const avC = avancarEstadoCulinaria(atualC, 0.5);
        estadoCulinariaRef.current = avC.estado;
        setEstadoCulinaria(avC.estado);
        if (avC.exaurirEnergia) {
          engineRef.current?.zerarEnergia();
          setAvisoHud('Elixir do Fragmento terminou: sua energia foi drenada!');
          if (timerAvisoRef.current !== null) window.clearTimeout(timerAvisoRef.current);
          timerAvisoRef.current = window.setTimeout(() => {
            setAvisoHud(null);
            timerAvisoRef.current = null;
          }, 2400);
        }
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [
    algumTimerEfeitoAtivo,
    tochaAcesa,
    buffSopaAtivo,
    buffGeleiaAtivo,
    buffMinhocaOn,
    magiaTimerAtivo,
    culinariaTimerAtivo,
    tela,
  ]);
  const [mapaExpandidoAberto, setMapaExpandidoAberto] = useState(false);
  const [celulasExploradas, setCelulasExploradas] = useState<Set<string>>(() => new Set());
  const [versaoEstradas, setVersaoEstradas] = useState(0);
  const [marcadoresMapa, setMarcadoresMapa] = useState<MarcadorMapa[]>([]);
  const [posJogadorMapa, setPosJogadorMapa] = useState<{ x: number; z: number; yaw: number }>({
    x: 0,
    z: 0,
    yaw: 0,
  });
  const [fornos, setFornos] = useState<Record<string, EstadoFornoDados>>({});
  const [fornoAbertoId, setFornoAbertoId] = useState<string | null>(null);
  const [forjas, setForjas] = useState<Record<string, EstadoForjaDados>>({});
  const [forjaAbertoId, setForjaAbertoId] = useState<string | null>(null);
  const [alvoMira, setAlvoMira] = useState<AlvoMiraFP>({ tipo: 'nenhum' });
  const [avisoHud, setAvisoHud] = useState<string | null>(null);
  const [modalDormirAberto, setModalDormirAberto] = useState(false);
  const [dormindoEmCasa, setDormindoEmCasa] = useState(false);
  const [dormindoNaTenda, setDormindoNaTenda] = useState(false);
  const [gaiolaAberta, setGaiolaAberta] = useState<EstadoGaiolaDados | null>(null);
  const [cavaloAberto, setCavaloAberto] = useState<EstadoCavaloDados | null>(null);
  const [cavaloMontado, setCavaloMontado] = useState<EstadoCavaloDados | null>(null);
  const [sacoDormirAtivoId, setSacoDormirAtivoId] = useState<string>('inicial');
  const [menuFogueiraAberto, setMenuFogueiraAberto] = useState(false);
  const [fogueiraAtivaId, setFogueiraAtivaId] = useState<string>('inicial');
  const [estadoFogueira, setEstadoFogueira] = useState<EstadoFogueira>(criarEstadoFogueiraInicial);
  const [versaoEstacoesVila, setVersaoEstacoesVila] = useState(0);
  const fogueirasAcesasMapRef = useRef<Map<string, boolean>>(new Map());
  const [dormindo, setDormindo] = useState(false);
  const [fadeSono, setFadeSono] = useState(0);
  const [mensagemSono, setMensagemSono] = useState<string | null>(null);
  const [modoConstrucao, setModoConstrucao] = useState(false);
  const [infoConstrucao, setInfoConstrucao] = useState<{
    ativo: boolean;
    modo: 'parede' | 'plano' | 'escada';
    ancorado: boolean;
    altura: number;
    comprimento: number;
    custo: number;
  }>({
    ativo: false,
    modo: 'parede',
    ancorado: false,
    altura: 1,
    comprimento: 0,
    custo: 0,
  });
  const [flashDano, setFlashDano] = useState(false);
  const [danosInimigos, setDanosInimigos] = useState<IndicadorDanoInimigo[]>([]);
  const [danosJogador, setDanosJogador] = useState<IndicadorDanoJogador[]>([]);
  const seqIndicadorDanoRef = useRef(1);
  const [mergulho, setMergulho] = useState<{ submerso: boolean; arSeg: number }>({
    submerso: false,
    arSeg: AR_MAX_SUBMERSO_SEG,
  });
  const fpsListenerRef = useRef<((fps: number, gpu: string) => void) | null>(null);
  const nomeGpuRef = useRef<string>('');
  const ultimaCelulaFogRef = useRef<string>('');
  const ultimaHoraUiRef = useRef<number>(HORA_INICIAL_JOGO);
  const timerFlashRef = useRef<number | null>(null);
  const timerAvisoRef = useRef<number | null>(null);
  const avisoUrgenteAteRef = useRef<number>(0);
  const rafSonoRef = useRef<number | null>(null);
  const contadorFornoRef = useRef(1);
  const contadorForjaRef = useRef(1);
  const [slotsSave, setSlotsSave] = useState<Array<SaveLimpo | null>>([null, null, null]);
  const [slotAtivo, setSlotAtivo] = useState<IndiceSlotSave>(0);
  const slotAtivoRef = useRef<IndiceSlotSave>(0);
  const [slotSelecionadoNovo, setSlotSelecionadoNovo] = useState<IndiceSlotSave>(0);
  const [modoVooPendente, setModoVooPendente] = useState(false);
  const [biomasDesbloqueados, setBiomasDesbloqueados] = useState<Set<string>>(
    () => new Set<string>([BIOMA_INICIAL_LIBERADO]),
  );
  const biomasDesbloqueadosRef = useRef<Set<string>>(new Set<string>([BIOMA_INICIAL_LIBERADO]));
  const biomasExploradosRef = useRef<string[]>([BIOMA_INICIAL_LIBERADO]);
  const [biomaAtual, setBiomaAtual] = useState<{ id: string; nome: string }>({
    id: OPCAO_BIOMA_PLANICIE.id,
    nome: OPCAO_BIOMA_PLANICIE.nome,
  });
  const [filtroAmbiente, setFiltroAmbiente] = useState<EstadoFiltroAmbiente>(FILTRO_AMBIENTE_NEUTRO);

  const bonusEnergiaCulinaria = obterBonusEnergiaMaxCulinaria(estadoCulinaria);
  const bonusBencaosAnjo = useMemo(() => calcularBonusBencaosAnjo(bencaosAnjo), [bencaosAnjo]);
  const atributos = useMemo(() => {
    const base = calcularAtributosJogador(inventario, vida);
    const extraEnergia = bonusEnergiaCulinaria + bonusBencaosAnjo.energiaBonusPermanente;
    if (extraEnergia <= 0) return base;
    return {
      ...base,
      estaminaMax: base.estaminaMax + extraEnergia,
    };
  }, [inventario, vida, bonusEnergiaCulinaria, bonusBencaosAnjo.energiaBonusPermanente]);

  const mostrarAvisoHud = useCallback(
    (msg: string, opcoes?: { urgente?: boolean; duracaoMs?: number }) => {
      const ehAlertaCheia = /mochila.*cheia|cheia.*mochila|mochila pesada/i.test(msg);
      const ehUrgente = Boolean(opcoes?.urgente || ehAlertaCheia);
      const agora = performance.now();
      if (!ehUrgente && agora < avisoUrgenteAteRef.current) {
        return;
      }
      const duracao = opcoes?.duracaoMs ?? (ehAlertaCheia ? 3200 : ehUrgente ? 5200 : 2400);
      if (ehUrgente) {
        avisoUrgenteAteRef.current = agora + duracao;
      }
      setAvisoHud(msg);
      if (timerAvisoRef.current !== null) {
        window.clearTimeout(timerAvisoRef.current);
      }
      timerAvisoRef.current = window.setTimeout(() => {
        setAvisoHud(null);
        timerAvisoRef.current = null;
        avisoUrgenteAteRef.current = 0;
      }, duracao);
    },
    [],
  );

  const registrarDanoInimigosHud = useCallback((resultados: ReadonlyArray<ResultadoAtaque>) => {
    const agora = performance.now();
    const eng = engineRef.current;
    const novos: IndicadorDanoInimigo[] = [];
    for (let i = 0; i < resultados.length; i++) {
      const r = resultados[i];
      const texto = formatarTextoDano(r.dano);
      if (!texto) continue;
      const wx = r.impactoX ?? r.x;
      const wy = r.impactoY ?? r.y + 0.85;
      const wz = r.impactoZ ?? r.z;
      const proj = eng?.projetarMundoParaTela(wx, wy, wz);
      const sxInicial = proj && proj.naFrente ? proj.sx : window.innerWidth * 0.5;
      const syInicial = proj && proj.naFrente ? proj.sy : window.innerHeight * 0.45;
      const id = seqIndicadorDanoRef.current++;
      const jitterX = ((id % 5) - 2) * 7;
      novos.push({
        id,
        texto,
        wx,
        wy,
        wz,
        sxInicial,
        syInicial,
        jitterX,
        criadoMs: agora,
      });
    }
    if (novos.length === 0) return;
    setDanosInimigos((prev) => [...prev, ...novos].slice(-MAX_INDICADORES_DANO_INIMIGO));
  }, []);

  const registrarDanoJogadorHud = useCallback((dano: number) => {
    const texto = formatarTextoDano(dano);
    if (!texto) return;
    const id = seqIndicadorDanoRef.current++;
    const jitterX = ((id % 3) - 1) * 8;
    const novo: IndicadorDanoJogador = {
      id,
      texto,
      jitterX,
      criadoMs: performance.now(),
    };
    setDanosJogador((prev) => [...prev, novo].slice(-MAX_INDICADORES_DANO_JOGADOR));
  }, []);

  const expirarDanosInimigos = useCallback((ids: number[]) => {
    if (ids.length === 0) return;
    const remover = new Set(ids);
    setDanosInimigos((prev) => prev.filter((item) => !remover.has(item.id)));
  }, []);

  const expirarDanosJogador = useCallback((ids: number[]) => {
    if (ids.length === 0) return;
    const remover = new Set(ids);
    setDanosJogador((prev) => prev.filter((item) => !remover.has(item.id)));
  }, []);

  const desmontarCavaloAtual = useCallback(
    (silencioso = false) => {
      const dados = cavaloMontadoRef.current;
      if (dados) {
        engineRef.current?.desmontarCavalo(dados);
      }
      cavaloMontadoRef.current = null;
      setCavaloMontado(null);
      setEstadoMagia((e) => (e.modoMontaria ? { ...e, modoMontaria: false } : e));
      if (!silencioso) {
        tocarSfxUi('click');
        mostrarAvisoHud('Você desmontou do cavalo.');
      }
    },
    [mostrarAvisoHud],
  );

  const ganharXpJogador = useCallback((xpBruto: number) => {
    const res = concederXpHabilidades(habilidadesRef.current, xpBruto);
    if (res.xpGanho <= 0) return;
    habilidadesRef.current = res.estado;
    setHabilidades(res.estado);
    if (res.subiuNivel) {
      tocarSfxUi('confirm');
      mostrarAvisoHud(
        `Nível ${res.estado.nivel}! +${res.niveisGanhos} ponto${res.niveisGanhos > 1 ? 's' : ''} de habilidade`,
      );
    }
  }, [mostrarAvisoHud]);

  useEffect(() => {
    const w = window as unknown as {
      __forcarSacrificio?: (vilaId?: string) => { ok: boolean; motivo?: string; vilaId?: string; direcaoTexto?: string; ritualX?: number; ritualZ?: number };
      __forcarMercadorAmaldicoado?: (
        vilaId?: string,
        opcoes?: { forcarCacador?: boolean },
      ) => { ok: boolean; motivo?: string; vilaId?: string; cacadorSpawnado?: boolean };
      __forcarLobisomemDisfarcado?: (
        vilaId?: string,
        opcoes?: { forcarTransformacao?: boolean },
      ) => { ok: boolean; motivo?: string; vilaId?: string; transformado?: boolean };
    };
    w.__forcarSacrificio = (vilaId?: string) => {
      const eng = engineRef.current;
      if (!eng) return { ok: false, motivo: 'Engine não inicializada.' };
      const vid = vilaId ?? eng.obterVilaIdOndeJogadorEsta();
      if (!vid) {
        return { ok: false, motivo: 'Entre em uma vila primeiro ou passe o vilaId (ex.: "principal").' };
      }
      const res = eng.iniciarSacrificioNaVila(vid);
      if (!res.ok) {
        return { ok: false, motivo: 'Não foi possível iniciar (já ativo, vila sem NPCs ou sem local livre a ~200 tiles).' };
      }
      const proxEv: EstadoEventosNoturnos = {
        ...criarEstadoEventosNoturnosInicial(),
        noiteSorteada: obterIndiceNoiteMundo(eng.obterHorasDecorridasMundo()),
        evento: 'sacrificio',
        sacrificioVilaId: res.vilaId ?? vid,
        sacrificioIniciado: true,
        sacrificioEncerrado: false,
        sacrificioRecompensaConcedida: false,
      };
      eventoNoturnoRef.current = proxEv;
      setEventoNoturno(proxEv);
      eng.definirEventoNoturno(proxEv);
      mostrarAvisoHud(
        `O Sacrifício começou! Os moradores marcham com tochas para ${res.direcaoTexto ?? 'longe'}!`,
      );
      return res;
    };
    w.__forcarMercadorAmaldicoado = (
      vilaId?: string,
      opcoes?: { forcarCacador?: boolean },
    ) => {
      const eng = engineRef.current;
      if (!eng) return { ok: false, motivo: 'Engine não inicializada.' };
      const diaAtual = Math.max(2, obterDiaNoMundo(eng.obterHorasDecorridasMundo()));
      if (opcoes?.forcarCacador) {
        const atual = eventoDiurnoRef.current;
        const okC = eng.spawnarCacadorAmaldicoadoProximo();
        if (!okC) return { ok: false, motivo: 'Falha ao spawnar Caçador Amaldiçoado.' };
        const proxEv: EstadoEventosDiurnos = {
          ...atual,
          diaSorteado: atual.diaSorteado || diaAtual,
          evento: 'mercador_amaldicoado',
          maldicaoAtiva: true,
          noiteMaldicao: obterIndiceNoiteMundo(eng.obterHorasDecorridasMundo()),
          cacadorSpawnado: true,
          cacadorEncerrado: false,
          cacadorRecompensaConcedida: false,
        };
        eventoDiurnoRef.current = proxEv;
        setEventoDiurno(proxEv);
        mostrarAvisoHud('O Caçador Amaldiçoado chegou para cobrar sua dívida!');
        return { ok: true, cacadorSpawnado: true };
      }
      const vid = vilaId ?? eng.obterVilaIdOndeJogadorEsta();
      if (!vid) {
        return { ok: false, motivo: 'Entre em uma vila primeiro ou passe o vilaId (ex.: "principal").' };
      }
      const res = eng.spawnarMercadorAmaldicoadoNaVila(vid);
      if (!res.ok) {
        return { ok: false, motivo: 'Não foi possível spawnar o mercador nessa vila.' };
      }
      const ofertas = sortearOfertasMercadorAmaldicoado();
      const proxEv: EstadoEventosDiurnos = {
        ...criarEstadoEventosDiurnosInicial(),
        diaSorteado: diaAtual,
        evento: 'mercador_amaldicoado',
        mercadorVilaId: res.vilaId ?? vid,
        mercadorAtivo: true,
        mercadorEncerrado: false,
        ofertas,
      };
      eventoDiurnoRef.current = proxEv;
      setEventoDiurno(proxEv);
      mostrarAvisoHud('Um Mercador Amaldiçoado chegou à vila com relíquias raras!');
      return { ok: true, vilaId: res.vilaId ?? vid };
    };
    w.__forcarLobisomemDisfarcado = (
      vilaId?: string,
      opcoes?: { forcarTransformacao?: boolean },
    ) => {
      const eng = engineRef.current;
      if (!eng) return { ok: false, motivo: 'Engine não inicializada.' };
      const diaAtual = Math.max(2, obterDiaNoMundo(eng.obterHorasDecorridasMundo()));
      const vid = vilaId ?? eng.obterVilaIdOndeJogadorEsta();
      if (!vid) {
        return { ok: false, motivo: 'Entre em uma vila primeiro ou passe o vilaId (ex.: "principal").' };
      }
      if (opcoes?.forcarTransformacao) {
        const okT = eng.transformarForasteiroEmLobisomem(vid, 0);
        if (!okT) return { ok: false, motivo: 'Falha ao transformar em lobisomem.' };
        setDialogoForasteiroAberto(false);
        const proxEv: EstadoEventosDiurnos = {
          ...criarEstadoEventosDiurnosInicial(),
          diaSorteado: diaAtual,
          evento: 'lobisomem_disfarcado',
          lobisomemVilaId: vid,
          forasteiroAtivo: false,
          investigacaoIniciada: true,
          lobisomemTransformado: true,
          noiteLobisomem: obterIndiceNoiteMundo(eng.obterHorasDecorridasMundo()),
          mortesMoradoresLobisomem: 0,
          lobisomemEncerrado: false,
          lobisomemRecompensaConcedida: false,
        };
        eventoDiurnoRef.current = proxEv;
        setEventoDiurno(proxEv);
        tocarSfxUi('denied');
        mostrarAvisoHud('O forasteiro se transformou em lobisomem e está atacando a vila!');
        return { ok: true, vilaId: vid, transformado: true };
      }
      const res = eng.iniciarLobisomemDisfarcadoNaVila(vid, []);
      if (!res.ok) {
        return { ok: false, motivo: 'Não foi possível iniciar o forasteiro nessa vila.' };
      }
      const proxEv: EstadoEventosDiurnos = {
        ...criarEstadoEventosDiurnosInicial(),
        diaSorteado: diaAtual,
        evento: 'lobisomem_disfarcado',
        lobisomemVilaId: res.vilaId ?? vid,
        forasteiroAtivo: true,
        investigacaoIniciada: false,
        pistasLobisomem: [],
        lobisomemTransformado: false,
        noiteLobisomem: obterIndiceNoiteMundo(eng.obterHorasDecorridasMundo()),
        mortesMoradoresLobisomem: 0,
        lobisomemEncerrado: false,
        lobisomemRecompensaConcedida: false,
      };
      eventoDiurnoRef.current = proxEv;
      setEventoDiurno(proxEv);
      mostrarAvisoHud('Um forasteiro suspeito chegou à vila pedindo abrigo...');
      return { ok: true, vilaId: res.vilaId ?? vid };
    };
    return () => {
      delete w.__forcarSacrificio;
      delete w.__forcarMercadorAmaldicoado;
      delete w.__forcarLobisomemDisfarcado;
    };
  }, [mostrarAvisoHud]);

  const handleDesistirMissao = useCallback(
    (vilaId: string) => {
      const vAlvo = progressoVilasRef.current[vilaId];
      const estadoAtual =
        vAlvo?.missao ?? (vilaId === 'principal' ? missoesEventoRef.current : null);
      if (!estadoAtual) return;
      const prox = desistirMissaoEvento(estadoAtual);
      if (prox === estadoAtual) return;
      if (vilaId === 'principal') {
        missoesEventoRef.current = prox;
        setMissoesEvento(prox);
      }
      if (vAlvo) {
        const proxMap = {
          ...progressoVilasRef.current,
          [vilaId]: { ...vAlvo, missao: prox },
        };
        progressoVilasRef.current = proxMap;
        setProgressoVilas(proxMap);
      }
      tocarSfxUi('cancel');
      setDialogoMissaoAberto(false);
      mostrarAvisoHud('Você desistiu da missão. Uma nova missão surgirá amanhã!');
    },
    [mostrarAvisoHud],
  );

  const ultimoParamsRef = useRef<ParametrosGeracao>({ ...PARAMETROS_PADRAO });
  const fallbackGeracaoRef = useRef<((params: ParametrosGeracao, idRequisicao: number) => void) | null>(null);
  const horaRef = useRef(hora);
  const energiaRef = useRef(energiaFP);
  const modoVooAtivoRef = useRef(modoVooAtivo);
  const biomaAtualRef = useRef(biomaAtual);
  const mapaRef = useRef<ResultadoGeracaoWorker | null>(null);
  const atributosRef = useRef(atributos);
  const inventarioRef = useRef(inventario);
  const bauRef = useRef(bau);
  const bausExtrasRef = useRef(bausExtras);
  const bauAtivoIdRef = useRef(bauAtivoId);
  const bauAbertoRef = useRef(bauAberto);
  const lojaVilaAbertoRef = useRef(lojaVilaAberto);
  const dialogoMissaoAbertoRef = useRef(dialogoMissaoAberto);
  const ajudanteDialogoRef = useRef(ajudanteDialogo);
  const dialogoNecromanteAbertoRef = useRef(dialogoNecromanteAberto);
  const dialogoAnjoAbertoRef = useRef(dialogoAnjoAberto);
  const bencaosAnjoRef = useRef<EstadoBencaosAnjo>(bencaosAnjo);
  const eventoNoturnoRef = useRef<EstadoEventosNoturnos>(eventoNoturno);
  const eventoDiurnoRef = useRef<EstadoEventosDiurnos>(eventoDiurno);
  const ataqueVilaRef = useRef<EstadoAtaqueVila>(criarEstadoAtaqueVilaInicial());
  const lojaMercadorAmaldicoadoAbertaRef = useRef(lojaMercadorAmaldicoadoAberta);
  const dialogoForasteiroAbertoRef = useRef(dialogoForasteiroAberto);
  const atualizarSinalCeuPosEstradasRef = useRef<boolean>(false);
  const furtosVilaRef = useRef<Record<string, number>>({});
  const missoesEventoRef = useRef<EstadoMissoesEvento | null>(missoesEvento);
  const progressoVilasRef = useRef<EstadoProgressoVilas>(progressoVilas);
  const trabalhosFazendeiroRef = useRef<EstadoTrabalhoFazendeiro[]>(trabalhosFazendeiro);
  const inventarioAbertoRef = useRef(inventarioAberto);
  const abaInventarioRef = useRef(abaInventario);
  const habilidadesAbertoRef = useRef(habilidadesAberto);
  const menuPausaAbertoRef = useRef(menuPausaAberto);
  const mundoPausadoRef = useRef(false);
  const tempoJogadoBaseSegRef = useRef<number>(0);
  const inicioSessaoAtivaMsRef = useRef<number | null>(null);
  const avancarTempoJogadoAtivo = useCallback((forcarPausa = false) => {
    const agora = Date.now();
    const abaVisivel = typeof document === 'undefined' || document.visibilityState === 'visible';
    const deveContar =
      !forcarPausa &&
      telaRef.current === 'jogando' &&
      !menuPausaAbertoRef.current &&
      abaVisivel;
    if (inicioSessaoAtivaMsRef.current !== null) {
      tempoJogadoBaseSegRef.current += calcularDeltaTempoJogadoSeg(
        inicioSessaoAtivaMsRef.current,
        agora,
      );
    }
    inicioSessaoAtivaMsRef.current = deveContar ? agora : null;
  }, []);
  const obterTempoJogadoSegundos = useCallback(() => {
    avancarTempoJogadoAtivo();
    return tempoJogadoBaseSegRef.current;
  }, [avancarTempoJogadoAtivo]);
  const fornosRef = useRef(fornos);
  const fornoAbertoIdRef = useRef(fornoAbertoId);
  const forjasRef = useRef(forjas);
  const forjaAbertoIdRef = useRef(forjaAbertoId);
  const modalDormirRef = useRef(modalDormirAberto);
  const dormindoEmCasaRef = useRef(dormindoEmCasa);
  const dormindoNaTendaRef = useRef(dormindoNaTenda);
  const gaiolaAbertaRef = useRef(gaiolaAberta);
  const cavaloAbertoRef = useRef(cavaloAberto);
  const cavaloMontadoRef = useRef(cavaloMontado);
  const menuFogueiraRef = useRef(menuFogueiraAberto);
  const fogueiraAtivaIdRef = useRef(fogueiraAtivaId);
  const sacoDormirAtivoIdRef = useRef(sacoDormirAtivoId);
  const mapaExpandidoRef = useRef(mapaExpandidoAberto);
  const celulasExploradasRef = useRef(celulasExploradas);
  const marcadoresMapaRef = useRef(marcadoresMapa);
  const dormindoRef = useRef(dormindo);
  const vidaRef = useRef(vida);
  const vidaMortaRef = useRef(vida.morto);
  const buffSopaRoxaRef = useRef(buffSopaRoxa);
  const buffGeleiaAmoraRef = useRef(buffGeleiaAmora);
  const buffMinhocaRef = useRef(buffMinhoca);
  const estoqueLojaLegumesRef = useRef(estoqueLojaLegumes);
  const modoConstrucaoRef = useRef(modoConstrucao);
  const infoConstrucaoRef = useRef(infoConstrucao);
  const telaRef = useRef(tela);
  const qualidadeRef = useRef(qualidade);
  const raioRenderChunksRef = useRef(raioRenderChunks);
  const raioPreModeloChunksRef = useRef(raioPreModeloChunks);
  const cicloAutomaticoRef = useRef(cicloAutomatico);
  const ambienteAudioRef = useRef<{ biomaId: string; ehAgua: boolean; intensidadeChuva: number }>({
    biomaId: OPCAO_BIOMA_PLANICIE.id,
    ehAgua: false,
    intensidadeChuva: 0,
  });
  const periodoChuvaRef = useRef(-1);
  const ultimoSyncCelulasRef = useRef(0);
  const celulasPendentesSyncRef = useRef(false);
  const savePartesRef = useRef<{
    jogador: string;
    mundo: string;
    exploracao: string;
    indice: number;
  }>({ jogador: '', mundo: '', exploracao: '', indice: 0 });

  useEffect(() => { horaRef.current = hora; }, [hora]);
  useEffect(() => { energiaRef.current = energiaFP; }, [energiaFP]);
  useEffect(() => { modoVooAtivoRef.current = modoVooAtivo; }, [modoVooAtivo]);
  useEffect(() => { biomaAtualRef.current = biomaAtual; }, [biomaAtual]);
  useEffect(() => { mapaRef.current = mapa; }, [mapa]);
  useEffect(() => { atributosRef.current = atributos; }, [atributos]);
  useEffect(() => {
    inventarioRef.current = inventario;
    const bonusEnergiaAdorno = obterEfeitosAdorno(inventario.equipados.adorno).energiaMaxBonus;
    const maxEfetiva =
      calcularEnergiaMaximaSobrevivencia({ fome: inventario.fome, sono: inventario.sono }) +
      bonusEnergiaAdorno +
      obterBonusEnergiaMaxCulinaria(estadoCulinaria) +
      calcularBonusBencaosAnjo(bencaosAnjo).energiaBonusPermanente;
    const travada =
      !modoVooAtivo &&
      energiaTravadaPorSobrevivencia({ fome: inventario.fome, sono: inventario.sono });
    engineRef.current?.definirEnergiaMax(maxEfetiva);
    engineRef.current?.definirEnergiaTravadaSobrevivencia(travada);
    if (modoVooAtivo) {
      setEnergiaFP(maxEfetiva);
    } else if (travada) {
      setEnergiaFP(0);
    } else {
      setEnergiaFP((atual) => Math.min(atual, maxEfetiva));
    }
  }, [inventario, estadoCulinaria.energiaMaxBonusSeg > 0, modoVooAtivo, bencaosAnjo.energia]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (modoVooAtivo || tela !== 'jogando') {
      engine.definirCustoEnergiaClimaMult(1);
      return;
    }
    const clima = classificarClimaBioma(biomaAtual.id, ehNoiteAgora);
    const pertoTenda = engine.estaPertoDeTenda();
    const mult = calcularMultiplicadorCustoEnergiaClima({
      clima,
      protegidoFrioItem:
        efeitosAdorno.protegeFrio ||
        temMantoNeve ||
        estadoCulinaria.protegeFrioSeg > 0 ||
        pertoTenda,
      protegidoCalorItem:
        efeitosAdorno.protegeCalor || estadoCulinaria.protegeCalorSeg > 0,
      frioReducaoPenalidade: bonusHabilidades.frioReducaoPenalidade,
      calorReducaoPenalidade: bonusHabilidades.calorReducaoPenalidade,
    });
    engine.definirCustoEnergiaClimaMult(mult);
  }, [
    tela,
    sessao3DAtiva,
    modoVooAtivo,
    biomaAtual.id,
    ehNoiteAgora,
    efeitosAdorno.protegeFrio,
    efeitosAdorno.protegeCalor,
    temMantoNeve,
    estadoCulinaria.protegeFrioSeg > 0,
    estadoCulinaria.protegeCalorSeg > 0,
    bonusHabilidades.frioReducaoPenalidade,
    bonusHabilidades.calorReducaoPenalidade,
  ]);
  useEffect(() => { bauRef.current = bau; }, [bau]);
  useEffect(() => { bausExtrasRef.current = bausExtras; }, [bausExtras]);
  useEffect(() => { bauAtivoIdRef.current = bauAtivoId; }, [bauAtivoId]);
  useEffect(() => { bauAbertoRef.current = bauAberto; }, [bauAberto]);
  useEffect(() => { lojaVilaAbertoRef.current = lojaVilaAberto; }, [lojaVilaAberto]);
  useEffect(() => { dialogoMissaoAbertoRef.current = dialogoMissaoAberto; }, [dialogoMissaoAberto]);
  useEffect(() => { ajudanteDialogoRef.current = ajudanteDialogo; }, [ajudanteDialogo]);
  useEffect(() => { dialogoNecromanteAbertoRef.current = dialogoNecromanteAberto; }, [dialogoNecromanteAberto]);
  useEffect(() => { dialogoAnjoAbertoRef.current = dialogoAnjoAberto; }, [dialogoAnjoAberto]);
  useEffect(() => { bencaosAnjoRef.current = bencaosAnjo; }, [bencaosAnjo]);
  useEffect(() => { eventoNoturnoRef.current = eventoNoturno; }, [eventoNoturno]);
  useEffect(() => { eventoDiurnoRef.current = eventoDiurno; }, [eventoDiurno]);
  useEffect(() => { lojaMercadorAmaldicoadoAbertaRef.current = lojaMercadorAmaldicoadoAberta; }, [lojaMercadorAmaldicoadoAberta]);
  useEffect(() => { dialogoForasteiroAbertoRef.current = dialogoForasteiroAberto; }, [dialogoForasteiroAberto]);
  useEffect(() => { missoesEventoRef.current = missoesEvento; }, [missoesEvento]);
  useEffect(() => { progressoVilasRef.current = progressoVilas; }, [progressoVilas]);

  // Sincroniza '!' amarelo de cada vila, área laranja, item perdido, segunda vila, escoltas, casas extras e ajudantes
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const escoltasAtivas: Array<{
      vilaId: string;
      missaoId: string;
      localEspecialId?: string;
      nome: string;
      estado: 'esperando' | 'seguindo';
      mundoX: number;
      mundoZ: number;
      vida: number;
      vidaMax: number;
      destinoX: number;
      destinoZ: number;
      destinoNome: string;
    }> = [];
    const escVistas = new Set<string>();
    let missaoEscoltaSeguindo: EstadoMissoesEvento | null = null;
    const registrarEscoltaSeAtiva = (vilaId: string, est: EstadoMissoesEvento | null | undefined) => {
      if (!est || est.status !== 'ativa' || !est.missao?.escolta) return;
      const esc = est.missao.escolta;
      if (esc.estado !== 'esperando' && esc.estado !== 'seguindo') return;
      if (escVistas.has(est.missao.id)) return;
      escVistas.add(est.missao.id);
      if (esc.estado === 'seguindo' && !missaoEscoltaSeguindo) {
        missaoEscoltaSeguindo = est;
      }
      escoltasAtivas.push({
        vilaId,
        missaoId: est.missao.id,
        localEspecialId: est.missao.localEspecialId,
        nome: esc.npcNome,
        estado: esc.estado,
        mundoX: esc.mundoX,
        mundoZ: esc.mundoZ,
        vida: esc.vida,
        vidaMax: esc.vidaMax,
        destinoX: esc.destinoX,
        destinoZ: esc.destinoZ,
        destinoNome: esc.destinoVilaNome,
      });
    };
    registrarEscoltaSeAtiva('principal', missoesEvento);
    for (const [vilaId, pv] of Object.entries(progressoVilas)) {
      registrarEscoltaSeAtiva(vilaId, pv.missao);
    }
    engine.sincronizarEscoltasAtivas(escoltasAtivas);

    const missaoParaSincronizar =
      missaoEscoltaSeguindo ??
      (missoesEvento?.status === 'ativa'
        ? missoesEvento
        : (Object.values(progressoVilas).find((pv) => pv.missao.status === 'ativa')?.missao ?? missoesEvento));
    if (missoesEvento) {
      engine.definirExclamacaoMissaoVila(
        'principal',
        deveMostrarExclamacaoNpc(
          missoesEvento,
          inventario,
          engine.obterEstacoesPresentesNaVila('principal'),
        ),
      );
    }
    if (missaoParaSincronizar) {
      engine.sincronizarAlvoMissaoEvento(
        missaoParaSincronizar.missao,
        missaoParaSincronizar.status,
        missaoParaSincronizar.outraVila ?? missoesEvento?.outraVila,
      );
    }
    for (const [vilaId, pv] of Object.entries(progressoVilas)) {
      engine.definirExclamacaoMissaoVila(
        vilaId,
        deveMostrarExclamacaoNpc(
          pv.missao,
          inventario,
          engine.obterEstacoesPresentesNaVila(vilaId),
        ),
      );
      engine.garantirCasasExtrasVila(vilaId, pv.casasExtras);
      if (pv.nivel >= 2) {
        engine.garantirSegundaHortaVila(vilaId);
      }
      engine.sincronizarPlantacoesVila(vilaId, pv.plantacoes);
      const prontaTrabalho = obterPlantacaoProntaParaTrabalho(
        pv.plantacoes,
        trabalhosFazendeiro,
        vilaId,
      );
      engine.definirPlantacaoProntaAgricultorVila(vilaId, prontaTrabalho?.id ?? null);
      engine.sincronizarNivelVila(
        vilaId,
        pv.nivel,
        pv.ajudantes,
        new Set(pv.mortosPendentesReposicao.map((m) => m.npcChave)),
        hora,
      );
    }
  }, [missoesEvento, progressoVilas, trabalhosFazendeiro, inventario, hora, fornos, forjas, versaoEstacoesVila]);
  useEffect(() => {
    trabalhosFazendeiroRef.current = trabalhosFazendeiro;
  }, [trabalhosFazendeiro]);
  useEffect(() => {
    const { trabalhos, removidos } = limparTrabalhosPlantacoesInvalidas(
      trabalhosFazendeiroRef.current,
      progressoVilas,
    );
    if (removidos.length > 0) {
      trabalhosFazendeiroRef.current = trabalhos;
      setTrabalhosFazendeiro(trabalhos);
    }
  }, [progressoVilas]);
  useEffect(() => { inventarioAbertoRef.current = inventarioAberto; }, [inventarioAberto]);
  useEffect(() => { abaInventarioRef.current = abaInventario; }, [abaInventario]);
  useEffect(() => { habilidadesAbertoRef.current = habilidadesAberto; }, [habilidadesAberto]);
  useEffect(() => { menuPausaAbertoRef.current = menuPausaAberto; }, [menuPausaAberto]);
  useEffect(() => { fornosRef.current = fornos; }, [fornos]);
  useEffect(() => { fornoAbertoIdRef.current = fornoAbertoId; }, [fornoAbertoId]);
  useEffect(() => { forjasRef.current = forjas; }, [forjas]);
  useEffect(() => { forjaAbertoIdRef.current = forjaAbertoId; }, [forjaAbertoId]);
  useEffect(() => { modalDormirRef.current = modalDormirAberto; }, [modalDormirAberto]);
  useEffect(() => { dormindoEmCasaRef.current = dormindoEmCasa; }, [dormindoEmCasa]);
  useEffect(() => { dormindoNaTendaRef.current = dormindoNaTenda; }, [dormindoNaTenda]);
  useEffect(() => { gaiolaAbertaRef.current = gaiolaAberta; }, [gaiolaAberta]);
  useEffect(() => { cavaloAbertoRef.current = cavaloAberto; }, [cavaloAberto]);
  useEffect(() => { cavaloMontadoRef.current = cavaloMontado; }, [cavaloMontado]);
  useEffect(() => { menuFogueiraRef.current = menuFogueiraAberto; }, [menuFogueiraAberto]);
  useEffect(() => { fogueiraAtivaIdRef.current = fogueiraAtivaId; }, [fogueiraAtivaId]);
  useEffect(() => { sacoDormirAtivoIdRef.current = sacoDormirAtivoId; }, [sacoDormirAtivoId]);
  useEffect(() => {
    mapaExpandidoRef.current = mapaExpandidoAberto;
    if (mapaExpandidoAberto) {
      const eng = engineRef.current;
      if (eng) {
        const yawAtual = eng.cameraFP.yaw;
        setPosJogadorMapa((prev) =>
          Math.abs(prev.yaw - yawAtual) < 0.005 ? prev : { ...prev, yaw: yawAtual },
        );
      }
      if (celulasPendentesSyncRef.current) {
        celulasPendentesSyncRef.current = false;
        ultimoSyncCelulasRef.current = performance.now();
        setCelulasExploradas(new Set(celulasExploradasRef.current));
      }
    }
  }, [mapaExpandidoAberto]);
  useEffect(() => { celulasExploradasRef.current = celulasExploradas; }, [celulasExploradas]);
  useEffect(() => { marcadoresMapaRef.current = marcadoresMapa; }, [marcadoresMapa]);
  useEffect(() => { dormindoRef.current = dormindo; }, [dormindo]);
  useEffect(() => { vidaRef.current = vida; }, [vida]);
  useEffect(() => { vidaMortaRef.current = vida.morto; }, [vida.morto]);
  useEffect(() => { buffSopaRoxaRef.current = buffSopaRoxa; }, [buffSopaRoxa]);
  useEffect(() => { buffGeleiaAmoraRef.current = buffGeleiaAmora; }, [buffGeleiaAmora]);
  useEffect(() => { buffMinhocaRef.current = buffMinhoca; }, [buffMinhoca]);
  useEffect(() => { estoqueLojaLegumesRef.current = estoqueLojaLegumes; }, [estoqueLojaLegumes]);
  useEffect(() => { modoConstrucaoRef.current = modoConstrucao; }, [modoConstrucao]);
  useEffect(() => { infoConstrucaoRef.current = infoConstrucao; }, [infoConstrucao]);
  useEffect(() => { qualidadeRef.current = qualidade; }, [qualidade]);
  useEffect(() => { raioRenderChunksRef.current = raioRenderChunks; }, [raioRenderChunks]);
  useEffect(() => { raioPreModeloChunksRef.current = raioPreModeloChunks; }, [raioPreModeloChunks]);
  useEffect(() => { cicloAutomaticoRef.current = cicloAutomatico; }, [cicloAutomatico]);
  useEffect(() => {
    telaRef.current = tela;
    sistemaTrilha.atualizarContexto({
      emJogo: tela === 'jogando',
      biomaId: ambienteAudioRef.current.biomaId,
      hora: horaRef.current,
      intensidadeChuva: ambienteAudioRef.current.intensidadeChuva,
      ehAgua: ambienteAudioRef.current.ehAgua,
    });
    sistemaSomMonstros.atualizarAmeaca({
      emJogo: tela === 'jogando',
      jogadorMorto: vidaMortaRef.current,
      pausado: tela !== 'jogando',
      distMonstroMaisProximo: Infinity,
      temMonstroPerseguindo: false,
      combateRecenteAtivo: false,
    });
  }, [tela]);

  // Inicializa trilha sonora por bioma, trilhas de combate/monstros, SFX globais de botão e sincronia do estado mudo
  useEffect(() => {
    sistemaTrilha.iniciar();
    sistemaSomMonstros.iniciar();
    const pararSfx = iniciarSfxGlobalUi();
    const unsubAudio = inscreverConfigAudio((cfg) => setAudioMudo(cfg.mudo));
    return () => {
      unsubAudio();
      pararSfx();
      sistemaSomMonstros.dispose();
      sistemaTrilha.dispose();
    };
  }, []);

  // Sincroniza zonas de chuva quando o período de 12h avança no mapa ativo
  useEffect(() => {
    if (tela !== 'jogando' || !mapa || !engineRef.current) return;
    const periodo = Math.floor(Math.max(0, hora) / 12);
    if (periodo === periodoChuvaRef.current) return;
    periodoChuvaRef.current = periodo;
    engineRef.current.definirZonasChuva(calcularZonasChuva(mapa, hora));
  }, [tela, mapa, hora]);

  // Migra save legado (se houver), carrega os 3 slots e analisa biomas desbloqueados
  useEffect(() => {
    migrarSaveLegadoParaSlot0();
    const carregados = carregarTodosSlots();
    setSlotsSave(carregados);
    const desbloqueados = analisarBiomasDesbloqueadosDosSaves(carregados);
    biomasDesbloqueadosRef.current = desbloqueados;
    setBiomasDesbloqueados(new Set(desbloqueados));
  }, []);

  const solicitarGeracao = useCallback((params: ParametrosGeracao) => {
    ultimoParamsRef.current = params;
    reqIdRef.current += 1;
    const idRequisicao = reqIdRef.current;
    setGerando(true);
    setProgresso(0.05);
    setEtapa('Gerando bioma e relevo...');
    setErro(null);
    const worker = workerRef.current;
    if (worker) {
      try {
        worker.postMessage({ tipo: 'gerar', idRequisicao, parametros: params });
        return;
      } catch {
        workerRef.current = null;
      }
    }
    fallbackGeracaoRef.current?.(params, idRequisicao);
  }, []);

  // Inicializa engine Three.js + Web Worker sob demanda (apenas ao criar ou carregar mundo)
  useEffect(() => {
    if (!sessao3DAtiva) return;
    const mount = mountRef.current;
    if (!mount) return;

    let timerFallback: number | null = null;
    let timerAberturaJogo: number | null = null;
    let worker: Worker | null = null;
    try {
      worker = new GeradorMundoWorker();
    } catch {
      worker = null;
    }
    workerRef.current = worker;

    setErro(null);
    setDiagnosticoWebGL(null);
    setContextoPerdido(false);

    let engine: EngineIlha;
    try {
      engine = new EngineIlha(mount, {
        onHoverTile: () => {},
        onCliqueTile: () => {},
        onTelemetria: (fps) => {
          fpsListenerRef.current?.(fps, nomeGpuRef.current);
        },
        onCantosMinimap: (cantos) => {
          minimapRef.current?.atualizarCantos(cantos);
        },
        onViewportMinimap: (vp) => {
          minimapRef.current?.atualizarViewportMundo(vp);
          const limiteMovMapa = mapaExpandidoRef.current ? 0.25 : 1.5;
          setPosJogadorMapa((prev) => {
            const nextYaw = vp.yaw ?? prev.yaw;
            const moveu =
              Math.abs(prev.x - vp.mundoX) >= limiteMovMapa ||
              Math.abs(prev.z - vp.mundoZ) >= limiteMovMapa;
            const girou = mapaExpandidoRef.current && Math.abs(prev.yaw - nextYaw) >= 0.03;
            if (!moveu && !girou) {
              return prev;
            }
            return { x: vp.mundoX, z: vp.mundoZ, yaw: nextYaw };
          });
          if (telaRef.current === 'jogando') {
            const celFog = `${Math.floor(vp.mundoX / 4)},${Math.floor(vp.mundoZ / 4)}`;
            if (celFog !== ultimaCelulaFogRef.current) {
              ultimaCelulaFogRef.current = celFog;
              const raioRevelar = Math.round(RAIO_REVELACAO_MAPA * bonusHabilidadesRef.current.cartografoMult);
              const mudou = revelarAreaExplorada(celulasExploradasRef.current, vp.mundoX, vp.mundoZ, raioRevelar);
              if (mudou) {
                const agoraMs = performance.now();
                if (mapaExpandidoRef.current || agoraMs - ultimoSyncCelulasRef.current >= 3000) {
                  celulasPendentesSyncRef.current = false;
                  ultimoSyncCelulasRef.current = agoraMs;
                  setCelulasExploradas(new Set(celulasExploradasRef.current));
                } else {
                  celulasPendentesSyncRef.current = true;
                }
              }
            }
          }
        },
        onEstradasProntas: () => {
          setVersaoEstradas((v) => v + 1);
          const eng = engineRef.current;
          if (atualizarSinalCeuPosEstradasRef.current && eng) {
            atualizarSinalCeuPosEstradasRef.current = false;
            const evAtual = eventoNoturnoRef.current;
            if (evAtual.evento === 'sinal_ceu' && !evAtual.anjoReclamado) {
              const posJog = eng.obterPosicaoJogadorMundo();
              const local = escolherLocalSinalCeu(
                posJog.mundoX,
                posJog.mundoZ,
                (x, z) => eng.obterLocalSeguroSinalCeu(x, z),
              );
              const proxEv: EstadoEventosNoturnos = {
                ...evAtual,
                estrelaMundoX: local.mundoX,
                estrelaMundoZ: local.mundoZ,
                direcaoTexto: local.direcaoTexto,
              };
              eventoNoturnoRef.current = proxEv;
              setEventoNoturno(proxEv);
              eng.definirEventoNoturno(proxEv);
              if (telaRef.current === 'jogando') {
                mostrarAvisoHud(
                  `Um Sinal no Céu brilha a ${local.direcaoTexto}! Siga a estrela antes do amanhecer.`,
                );
              }
            }
          }
        },
        onContextoPerdido: (perdido) => setContextoPerdido(perdido),
        onHoraAuto: (h) => {
          const horaAnterior = horaRef.current;
          horaRef.current = h;
          if (Math.abs(h - ultimaHoraUiRef.current) >= 1 / 60 || Math.abs(h - ultimaHoraUiRef.current) > 12) {
            ultimaHoraUiRef.current = h;
            setHora(h);
          }
          if (
            telaRef.current === 'jogando' &&
            !dormindoRef.current &&
            !vidaMortaRef.current &&
            !mundoPausadoRef.current
          ) {
            avancarTempoJogadoAtivo();
            let deltaHoras = h - horaAnterior;
            if (deltaHoras < -12) deltaHoras += 24;
            if (deltaHoras > 0 && deltaHoras < 2) {
              const cruzouAmanhecer = horaAnterior < 6 && h >= 6;
              setInventario((prev) => {
                const bh = bonusHabilidadesRef.current;
                const multFome = obterMultiplicadorFomeCulinaria(estadoCulinariaRef.current) * bh.fomeSonoQuedaMult;
                const proxFome = avancarSobrevivencia(
                  { fome: prev.fome, sono: prev.sono },
                  deltaHoras * multFome,
                );
                const proxSono = avancarSobrevivencia(
                  { fome: prev.fome, sono: prev.sono },
                  deltaHoras * bh.fomeSonoQuedaMult,
                );
                const emMovimento = engineRef.current?.estaJogadorEmMovimento() ?? false;
                const pisoEq = bh.equilibrio && emMovimento ? bh.equilibrioMinPct : 0;
                const fomeFinal = pisoEq > 0 ? Math.max(pisoEq, proxFome.fome) : proxFome.fome;
                const sonoFinal = pisoEq > 0 ? Math.max(pisoEq, proxSono.sono) : proxSono.sono;
                let proxInv =
                  fomeFinal === prev.fome && sonoFinal === prev.sono
                    ? prev
                    : { ...prev, fome: fomeFinal, sono: sonoFinal };
                if (cruzouAmanhecer) {
                  // Produção diária fixa (REGRAS_OTIMIZACAO.md): Colmeia -> 1 mel; Galinheiro -> 1 ovo.
                  const estacoesColocadas = Object.values(forjasRef.current);
                  const temColmeia =
                    contarItemNaMochila(proxInv, 'colmeia') > 0 ||
                    obterQtdConstrucaoNoAtalho(proxInv, 'colmeia') > 0 ||
                    estacoesColocadas.some((f) => f.tipo === 'colmeia');
                  if (temColmeia) {
                    const addMel = adicionarItemNaMochila(proxInv, 'mel_silvestre', 1);
                    if (addMel.adicionados > 0) proxInv = addMel.inv;
                  }
                  const temGalinheiro =
                    contarItemNaMochila(proxInv, 'galinheiro') > 0 ||
                    obterQtdConstrucaoNoAtalho(proxInv, 'galinheiro') > 0 ||
                    estacoesColocadas.some((f) => f.tipo === 'galinheiro');
                  if (temGalinheiro) {
                    const addOvo = adicionarItemNaMochila(proxInv, 'ovo', 1);
                    if (addOvo.adicionados > 0) proxInv = addOvo.inv;
                  }
                }
                return proxInv;
              });
              const mAtual = mapaRef.current;
              const vPos = engineRef.current?.obterPosicaoVilaMundo();
              const pvAtual = progressoVilasRef.current;
              if (mAtual && vPos && Object.keys(pvAtual).length > 0) {
                let mudouAlguma = false;
                const proxVilas: EstadoProgressoVilas = { ...pvAtual };
                for (const [vid, v] of Object.entries(pvAtual)) {
                  const cx =
                    vid === 'outra'
                      ? (pvAtual.principal?.missao.outraVila?.mundoX ?? vPos.mundoX)
                      : vPos.mundoX;
                  const cz =
                    vid === 'outra'
                      ? (pvAtual.principal?.missao.outraVila?.mundoZ ?? vPos.mundoZ)
                      : vPos.mundoZ;
                  const av = avancarTempoVila(
                    v,
                    horaAnterior,
                    deltaHoras,
                    mAtual.parametros.seed,
                    cx,
                    cz,
                    mAtual.parametros,
                    engineRef.current?.obterBiomaVila(vid) ?? v.biomaId,
                    engineRef.current?.temFornoNaVila(vid) ?? false,
                    bonusHabilidadesRef.current.plantacaoVilaMult,
                    engineRef.current?.obterContextoLocaisMissoes(
                      cx,
                      cz,
                      contarItemNaMochila(inventarioRef.current, 'picareta_ferro') > 0 ||
                        Object.keys(forjasRef.current).length > 0,
                    ),
                  );
                  if (av.vila !== v) {
                    proxVilas[vid] = av.vila;
                    mudouAlguma = true;
                    if (vid === 'principal') {
                      missoesEventoRef.current = av.vila.missao;
                      setMissoesEvento(av.vila.missao);
                      if (av.novoDia && av.vila.missao.status === 'disponivel' && av.vila.missao.missao) {
                        mostrarAvisoHud('Dia ' + av.vila.missao.diaAtual + ': nova Missão de Evento disponível na vila!');
                      }
                    }
                    if (av.substitutosChegados.length > 0) {
                      mostrarAvisoHud(
                        `${av.vila.nomeVila}: ${av.substitutosChegados.join(', ')} chegou como substituto!`,
                      );
                    }
                  }
                }
                if (mudouAlguma) {
                  progressoVilasRef.current = proxVilas;
                  setProgressoVilas(proxVilas);
                }
              }
            }
            const engEvento = engineRef.current;
            if (engEvento) {
              const evAtual = eventoNoturnoRef.current;
              if (ehNoiteEvento(h)) {
                const indiceNoite = obterIndiceNoiteMundo(engEvento.obterHorasDecorridasMundo());
                if (evAtual.noiteSorteada !== indiceNoite) {
                  const sorteado = sortearEventoNoite();
                  let proxEv: EstadoEventosNoturnos = {
                    ...criarEstadoEventosNoturnosInicial(),
                    noiteSorteada: indiceNoite,
                    evento: sorteado,
                  };
                  if (sorteado === 'sinal_ceu') {
                    const posJog = engEvento.obterPosicaoJogadorMundo();
                    const local = escolherLocalSinalCeu(
                      posJog.mundoX,
                      posJog.mundoZ,
                      (x, z) => engEvento.obterLocalSeguroSinalCeu(x, z),
                    );
                    proxEv = {
                      ...proxEv,
                      estrelaMundoX: local.mundoX,
                      estrelaMundoZ: local.mundoZ,
                      direcaoTexto: local.direcaoTexto,
                    };
                    mostrarAvisoHud(
                      `Um Sinal no Céu brilha a ${local.direcaoTexto}! Siga a estrela antes do amanhecer.`,
                    );
                  } else if (sorteado === 'lua_sangrenta') {
                    mostrarAvisoHud(
                      'Uma Lua Sangrenta ergueu-se no céu! Os guardas se recolheram e diabretes surgirão após as 21h.',
                    );
                  }
                  eventoNoturnoRef.current = proxEv;
                  setEventoNoturno(proxEv);
                  engEvento.definirEventoNoturno(proxEv);
                } else if (
                  evAtual.evento === 'sacrificio' &&
                  !evAtual.sacrificioIniciado &&
                  !evAtual.sacrificioEncerrado
                ) {
                  if (ehJanelaInicioSacrificio(h)) {
                    const vilaIdJog = engEvento.obterVilaIdOndeJogadorEsta();
                    if (vilaIdJog) {
                      const resSac = engEvento.iniciarSacrificioNaVila(vilaIdJog);
                      if (resSac.ok) {
                        const proxEv: EstadoEventosNoturnos = {
                          ...evAtual,
                          sacrificioVilaId: resSac.vilaId ?? vilaIdJog,
                          sacrificioIniciado: true,
                        };
                        eventoNoturnoRef.current = proxEv;
                        setEventoNoturno(proxEv);
                        engEvento.definirEventoNoturno(proxEv);
                        mostrarAvisoHud(
                          `O Sacrifício começou! Os moradores ergueram tochas e marcham para ${resSac.direcaoTexto ?? 'longe'}!`,
                        );
                      }
                    }
                  } else if (deveCancelarSacrificioPendente(h)) {
                    const proxEv: EstadoEventosNoturnos = {
                      ...evAtual,
                      evento: 'nenhum',
                      sacrificioEncerrado: true,
                    };
                    eventoNoturnoRef.current = proxEv;
                    setEventoNoturno(proxEv);
                    engEvento.definirEventoNoturno(proxEv);
                  } else {
                    engEvento.definirEventoNoturno(evAtual);
                  }
                } else {
                  engEvento.definirEventoNoturno(evAtual);
                }
              } else if (evAtual.evento !== 'nenhum') {
                if (evAtual.evento === 'sacrificio') {
                  engEvento.encerrarSacrificio('amanhecer');
                }
                const proxEv: EstadoEventosNoturnos = {
                  ...evAtual,
                  evento: 'nenhum',
                  anjoReclamado: false,
                  sacrificioEncerrado: evAtual.evento === 'sacrificio' ? true : evAtual.sacrificioEncerrado,
                };
                eventoNoturnoRef.current = proxEv;
                setEventoNoturno(proxEv);
                setDialogoAnjoAberto(false);
                engEvento.definirEventoNoturno(proxEv);
              }

              // Eventos diurnos (O Mercador Amaldiçoado)
              const diaAtualDia = obterDiaNoMundo(engEvento.obterHorasDecorridasMundo());
              const diaCalendarioDia = h < 6 ? diaAtualDia + 1 : diaAtualDia;
              let evDia = eventoDiurnoRef.current;

              // Ataque inimigo diário à vila (1×/dia em qualquer hora [0,24), marchando sempre da mesma direção a 200 tiles)
              const seedAtaque = mapaRef.current?.parametros.seed;
              if (seedAtaque) {
                const vilaAlvo = engEvento.obterVilaAlvoAtaque('principal');
                if (vilaAlvo) {
                  let atqAtual = sincronizarHoraAtaqueDia(
                    ataqueVilaRef.current,
                    seedAtaque,
                    vilaAlvo.vilaId,
                    diaAtualDia,
                  );
                  const pontoOrigem = obterPontoOrigemAtaqueVila(
                    seedAtaque,
                    vilaAlvo.vilaId,
                    vilaAlvo.mundoX,
                    vilaAlvo.mundoZ,
                  );
                  if (
                    atqAtual.origemX !== pontoOrigem.origemX ||
                    atqAtual.origemZ !== pontoOrigem.origemZ ||
                    atqAtual.direcaoTexto !== pontoOrigem.direcaoTexto
                  ) {
                    atqAtual = {
                      ...atqAtual,
                      origemX: pontoOrigem.origemX,
                      origemZ: pontoOrigem.origemZ,
                      anguloRad: pontoOrigem.anguloRad,
                      direcaoTexto: pontoOrigem.direcaoTexto,
                    };
                  }
                  if (deveDispararAtaqueVila(atqAtual, diaAtualDia, h)) {
                    const composicao = gerarComposicaoAtaqueVila(
                      diaAtualDia,
                      vilaAlvo.biomaId,
                      seedAtaque,
                    );
                    const criados = engEvento.iniciarAtaqueVila({
                      vilaId: vilaAlvo.vilaId,
                      origemMundoX: pontoOrigem.origemX,
                      origemMundoZ: pontoOrigem.origemZ,
                      inimigos: composicao,
                    });
                    if (criados > 0) {
                      atqAtual = {
                        ...atqAtual,
                        ultimoDiaAtaque: diaAtualDia,
                        ataqueAtivo: true,
                        totalInimigos: criados,
                        derrotados: 0,
                      };
                      setAtaqueVilaHud(atqAtual);
                      mostrarAvisoHud(
                        `Alerta: Ataque inimigo! ${criados} inimigos marchando do ${pontoOrigem.direcaoTexto} (${DIST_ORIGEM_ATAQUE_VILA} tiles) rumo à vila.`,
                      );
                    }
                  }
                  ataqueVilaRef.current = atqAtual;
                }
              }

              // Sorteio diário (Dia >= 2, máx. 1 evento por dia, 10% por evento)
              if (evDia.diaSorteado !== diaAtualDia && h >= 6 && h < 18) {
                const sorteadoDia = sortearEventoDia(diaAtualDia);
                // Preserva maldição da noite anterior ou lobisomem ativo antes do amanhecer
                const preservarCacador = evDia.maldicaoAtiva && !evDia.cacadorEncerrado;
                const preservarLobisomem =
                  evDia.lobisomemTransformado && !evDia.lobisomemEncerrado;
                evDia = {
                  ...criarEstadoEventosDiurnosInicial(),
                  diaSorteado: diaAtualDia,
                  evento: sorteadoDia,
                  ...(preservarCacador
                    ? {
                        itensComprados: evDia.itensComprados,
                        maldicaoAtiva: evDia.maldicaoAtiva,
                        noiteMaldicao: evDia.noiteMaldicao,
                        cacadorSpawnado: evDia.cacadorSpawnado,
                        cacadorEncerrado: evDia.cacadorEncerrado,
                        cacadorRecompensaConcedida: evDia.cacadorRecompensaConcedida,
                      }
                    : {}),
                  ...(preservarLobisomem
                    ? {
                        lobisomemVilaId: evDia.lobisomemVilaId,
                        forasteiroAtivo: evDia.forasteiroAtivo,
                        investigacaoIniciada: evDia.investigacaoIniciada,
                        pistasLobisomem: evDia.pistasLobisomem,
                        lobisomemTransformado: evDia.lobisomemTransformado,
                        noiteLobisomem: evDia.noiteLobisomem,
                        mortesMoradoresLobisomem: evDia.mortesMoradoresLobisomem,
                        lobisomemEncerrado: evDia.lobisomemEncerrado,
                        lobisomemRecompensaConcedida: evDia.lobisomemRecompensaConcedida,
                      }
                    : {}),
                };
                eventoDiurnoRef.current = evDia;
                setEventoDiurno(evDia);
              }

              // Chegada do Mercador Amaldiçoado na vila (08:00..11:59)
              if (
                evDia.evento === 'mercador_amaldicoado' &&
                !evDia.mercadorAtivo &&
                !evDia.mercadorEncerrado
              ) {
                if (ehJanelaChegadaMercador(h)) {
                  const vilaIdJog = engEvento.obterVilaIdOndeJogadorEsta();
                  if (vilaIdJog) {
                    const resMerc = engEvento.spawnarMercadorAmaldicoadoNaVila(vilaIdJog);
                    if (resMerc.ok) {
                      const ofertas = sortearOfertasMercadorAmaldicoado();
                      evDia = {
                        ...evDia,
                        mercadorVilaId: resMerc.vilaId ?? vilaIdJog,
                        mercadorAtivo: true,
                        ofertas,
                      };
                      eventoDiurnoRef.current = evDia;
                      setEventoDiurno(evDia);
                      mostrarAvisoHud('Um Mercador Amaldiçoado chegou à vila! Ele ficará até as 17:00.');
                    }
                  }
                } else if (h >= 12 || h < 8) {
                  evDia = { ...evDia, mercadorEncerrado: true };
                  eventoDiurnoRef.current = evDia;
                  setEventoDiurno(evDia);
                }
              }

              // Partida do Mercador Amaldiçoado (17:00)
              if (evDia.mercadorAtivo && !evDia.mercadorEncerrado && devePartirMercador(h)) {
                engEvento.removerMercadorAmaldicoado();
                setLojaMercadorAmaldicoadoAberta(false);
                evDia = { ...evDia, mercadorAtivo: false, mercadorEncerrado: true };
                eventoDiurnoRef.current = evDia;
                setEventoDiurno(evDia);
                if (!evDia.maldicaoAtiva) {
                  mostrarAvisoHud('O Mercador Amaldiçoado foi embora.');
                } else {
                  mostrarAvisoHud('O Mercador Amaldiçoado partiu... alguém virá cobrar à noite.');
                }
              }

              // Spawn do único Caçador Amaldiçoado às 21:00 da mesma noite
              if (deveSpawnarCacadorAmaldicoado(evDia, diaCalendarioDia, h)) {
                const okC = engEvento.spawnarCacadorAmaldicoadoProximo();
                if (okC) {
                  evDia = { ...evDia, cacadorSpawnado: true };
                  eventoDiurnoRef.current = evDia;
                  setEventoDiurno(evDia);
                  tocarSfxUi('denied');
                  mostrarAvisoHud('O Caçador Amaldiçoado surgiu para cobrar os itens do mercador!');
                }
              }

              // Amanhecer (06:00): se o caçador sobreviveu, confisca itens comprados restantes e desaparece
              if (
                evDia.maldicaoAtiva &&
                evDia.cacadorSpawnado &&
                !evDia.cacadorEncerrado &&
                !ehJanelaCacadorAmaldicoado(h)
              ) {
                engEvento.removerCacadorAmaldicoado();
                const conf = confiscarItensCompradosMercador(
                  inventarioRef.current,
                  evDia.itensComprados,
                );
                if (conf.confiscados.length > 0) {
                  inventarioRef.current = conf.inv;
                  setInventario(conf.inv);
                }
                evDia = { ...evDia, maldicaoAtiva: false, cacadorEncerrado: true };
                eventoDiurnoRef.current = evDia;
                setEventoDiurno(evDia);
                tocarSfxUi('denied');
                mostrarAvisoHud(
                  conf.confiscados.length > 0
                    ? `Amanheceu! O Caçador Amaldiçoado levou ${conf.confiscados.length} ${conf.confiscados.length === 1 ? 'item comprado' : 'itens comprados'} e desapareceu.`
                    : 'Amanheceu! O Caçador Amaldiçoado desapareceu.',
                );
              }

              // === O Lobisomem Disfarçado ===
              // Chegada do forasteiro (08:00..10:59) dentro da vila onde o jogador está
              if (
                evDia.evento === 'lobisomem_disfarcado' &&
                !evDia.forasteiroAtivo &&
                !evDia.lobisomemTransformado &&
                !evDia.lobisomemEncerrado
              ) {
                if (ehJanelaChegadaForasteiro(h)) {
                  const vilaIdJog = engEvento.obterVilaIdOndeJogadorEsta();
                  if (vilaIdJog) {
                    const resFor = engEvento.iniciarLobisomemDisfarcadoNaVila(
                      vilaIdJog,
                      evDia.pistasLobisomem,
                    );
                    if (resFor.ok) {
                      evDia = {
                        ...evDia,
                        lobisomemVilaId: resFor.vilaId ?? vilaIdJog,
                        forasteiroAtivo: true,
                        noiteLobisomem: obterIndiceNoiteMundo(engEvento.obterHorasDecorridasMundo()),
                      };
                      eventoDiurnoRef.current = evDia;
                      setEventoDiurno(evDia);
                      mostrarAvisoHud(
                        'Um forasteiro de roupas rasgadas chegou à vila pedindo abrigo...',
                      );
                    }
                  }
                } else if (h >= 11 || h < 8) {
                  evDia = { ...evDia, lobisomemEncerrado: true };
                  eventoDiurnoRef.current = evDia;
                  setEventoDiurno(evDia);
                }
              }

              // Reidratação visual após carregar um save com o forasteiro ativo
              if (
                evDia.forasteiroAtivo &&
                !evDia.lobisomemTransformado &&
                !evDia.lobisomemEncerrado &&
                evDia.lobisomemVilaId &&
                h >= 8 &&
                h < 18.5 &&
                !engEvento.temForasteiroLobisomemAtivo()
              ) {
                engEvento.iniciarLobisomemDisfarcadoNaVila(
                  evDia.lobisomemVilaId,
                  evDia.pistasLobisomem,
                );
              }

              // Transformação às 18:30 se o forasteiro continuar na vila
              if (deveTransformarLobisomem(evDia, diaCalendarioDia, h)) {
                const okT = engEvento.transformarForasteiroEmLobisomem(
                  evDia.lobisomemVilaId ?? 'principal',
                  evDia.mortesMoradoresLobisomem,
                );
                if (okT) {
                  setDialogoForasteiroAberto(false);
                  evDia = {
                    ...evDia,
                    forasteiroAtivo: false,
                    lobisomemTransformado: true,
                  };
                  eventoDiurnoRef.current = evDia;
                  setEventoDiurno(evDia);
                  tocarSfxUi('denied');
                  mostrarAvisoHud(
                    'O forasteiro se transformou em lobisomem! Proteja a vila antes que ele mate mais moradores!',
                  );
                }
              }

              // Reidratação visual após carregar um save com o lobisomem transformado
              if (
                evDia.lobisomemTransformado &&
                !evDia.lobisomemEncerrado &&
                evDia.lobisomemVilaId &&
                ehJanelaAtaqueLobisomem(h) &&
                !engEvento.temLobisomemEventoAtivo()
              ) {
                engEvento.transformarForasteiroEmLobisomem(
                  evDia.lobisomemVilaId,
                  evDia.mortesMoradoresLobisomem,
                );
              }

              // Amanhecer (06:00): se o lobisomem sobreviveu, foge sem recompensa e devolve rotina
              if (
                evDia.lobisomemTransformado &&
                !evDia.lobisomemEncerrado &&
                !ehJanelaAtaqueLobisomem(h)
              ) {
                engEvento.encerrarLobisomemDisfarcado();
                setDialogoForasteiroAberto(false);
                evDia = {
                  ...evDia,
                  forasteiroAtivo: false,
                  lobisomemTransformado: false,
                  lobisomemEncerrado: true,
                };
                eventoDiurnoRef.current = evDia;
                setEventoDiurno(evDia);
                mostrarAvisoHud('O sol nasceu e o lobisomem fugiu da vila sem deixar rastros.');
              }
            }
          }
          sistemaTrilha.atualizarContexto({
            emJogo: telaRef.current === 'jogando',
            biomaId: ambienteAudioRef.current.biomaId,
            hora: h,
            intensidadeChuva: ambienteAudioRef.current.intensidadeChuva,
            ehAgua: ambienteAudioRef.current.ehAgua,
          });
        },
        onDanoJogador: (dano, fonte) => {
          const agoraDano = performance.now();
          const bh = bonusHabilidadesRef.current;
          if (bh.inquebravel && agoraDano < inquebravelAteMsRef.current) {
            return;
          }
          if (!vidaMortaRef.current) {
            sistemaSomMonstros.tocarSomDanoJogador();
          }
          const escudoArcanoMult = estadoMagiaRef.current.escudoArcanoSeg > 0 ? bh.escudoArcanoMult : 1;
          const protecaoBase =
            atributosRef.current.protecao +
            calcularProtecaoBonusAtiva(estadoMagiaRef.current, null) * escudoArcanoMult +
            obterBonusProtecaoCulinaria(estadoCulinariaRef.current);
          const escudoFisicoAtivo =
            Boolean(inventarioRef.current.equipados.escudo) &&
            ehEscudoFisico(inventarioRef.current.equipados.escudo);
          const protecao =
            escudoFisicoAtivo && bh.escudoReducaoExtraPct > 0
              ? protecaoBase * (1 + bh.escudoReducaoExtraPct / 100)
              : protecaoBase;
          let danoMitigado = (dano * 25) / (25 + Math.max(0, protecao));
          danoMitigado = danoMitigado * bh.danoRecebidoMult;
          const ehNoite = horaRef.current < 6 || horaRef.current >= 18;
          if (ehNoite) {
            const redNoite = calcularReducaoDanoNoiteArmadura(inventarioRef.current.equipados);
            if (redNoite > 0) {
              danoMitigado = danoMitigado * (1 - redNoite);
            }
          }
          setVida((atual) => {
            if (atual.morto) return atual;
            let resVida = aplicarDanoVida(atual, danoMitigado, fonte);
            const totalAntes = atual.coracoes.reduce((acc, v) => acc + v, 0);
            const totalDepois = resVida.coracoes.reduce((acc, v) => acc + v, 0);
            if (
              bh.inquebravel &&
              resVida.morto &&
              totalAntes > 1 &&
              agoraDano >= inquebravelCooldownAteMsRef.current
            ) {
              inquebravelAteMsRef.current = agoraDano + bh.inquebravelDuracaoSeg * 1000;
              inquebravelCooldownAteMsRef.current = agoraDano + 60000;
              resVida = {
                ...atual,
                coracoes: [1, 0, 0, 0],
                explodido: [false, true, true, true],
                morto: false,
              };
              mostrarAvisoHud(`Inquebrável! Invulnerável por ${bh.inquebravelDuracaoSeg}s!`);
            } else if (
              bh.sangueFrioBonusPct > 0 &&
              totalDepois > 0 &&
              totalDepois <
                Math.ceil(
                  Math.max(
                    10,
                    VIDA_MAX_BASE +
                      obterEfeitosAdorno(inventarioRef.current.equipados.adorno).vidaMaxBonus +
                      calcularBonusBencaosAnjo(bencaosAnjoRef.current).vidaBonusPermanente,
                  ) * 0.3,
                ) &&
              agoraDano >= sangueFrioAteMsRef.current
            ) {
              sangueFrioAteMsRef.current = agoraDano + bh.sangueFrioDuracaoSeg * 1000;
              engineRef.current?.ativarSangueFrioCombate(
                bh.sangueFrioDuracaoSeg,
                bh.sangueFrioBonusPct,
              );
              mostrarAvisoHud(`Sangue Frio: +${bh.sangueFrioBonusPct}% de dano!`);
            }
            return resVida;
          });
          if (
            fonteAplicaVeneno(fonte) &&
            !obterEfeitosAdorno(inventarioRef.current.equipados.adorno).imunidadeVeneno
          ) {
            venenoRef.current = DURACAO_VENENO_SEG;
            setVenenoRestanteSeg(DURACAO_VENENO_SEG);
          }
          if (!vidaMortaRef.current && danoMitigado > 0 && fonte !== 'Afogamento') {
            registrarDanoJogadorHud(danoMitigado);
          }
          setFlashDano(true);
          if (timerFlashRef.current !== null) {
            window.clearTimeout(timerFlashRef.current);
          }
          timerFlashRef.current = window.setTimeout(() => {
            setFlashDano(false);
            timerFlashRef.current = null;
          }, 300);
        },
        onQuedaComDano: (alturaTiles, dano, zeraEnergia) => {
          if (vidaMortaRef.current) return;
          tocarSfxUi('drop');
          const tilesTxt = Math.round(alturaTiles);
          if (dano > 0) {
            const protecao = atributosRef.current.protecao;
            const danoFinal = Math.max(1, dano - Math.floor(protecao * 0.25));
            setVida((atual) => (atual.morto ? atual : aplicarDanoVida(atual, danoFinal, 'Queda')));
            setFlashDano(true);
            if (timerFlashRef.current !== null) window.clearTimeout(timerFlashRef.current);
            timerFlashRef.current = window.setTimeout(() => {
              setFlashDano(false);
              timerFlashRef.current = null;
            }, 300);
            mostrarAvisoHud(`Queda de ${tilesTxt} tiles! -${danoFinal} vida${zeraEnergia ? ' e energia zerada' : ''}`);
          } else if (zeraEnergia) {
            mostrarAvisoHud(`Aterrissagem pesada (${tilesTxt} tiles)! Energia zerada`);
          }
        },
        onEsquivaEstadoChange: (restanteSeg) => {
          setEsquivaAtivaSeg(restanteSeg);
        },
        onMergulhoChange: (submerso, arSeg) => {
          setMergulho((prev) =>
            prev.submerso === submerso && Math.round(prev.arSeg * 10) === Math.round(arSeg * 10)
              ? prev
              : { submerso, arSeg },
          );
        },
        onGanchoConcluido: () => {
          const orig = origemGanchoRef.current;
          origemGanchoRef.current = null;
          const res = consumirCordaGancho(
            inventarioRef.current,
            orig?.tipo === 'barra' ? orig.slot : undefined,
          );
          if (res.consumiu) {
            inventarioRef.current = res.inv;
            setInventario(res.inv);
          }
          mostrarAvisoHud('Chegou ao topo! Corda com gancho consumida.');
        },
        onInteragirSacoDormir: (sacoId) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            menuFogueiraRef.current ||
            gaiolaAbertaRef.current !== null ||
            cavaloAbertoRef.current !== null ||
            vidaMortaRef.current
          ) {
            return;
          }
          dormindoEmCasaRef.current = false;
          setDormindoEmCasa(false);
          dormindoNaTendaRef.current = false;
          setDormindoNaTenda(false);
          setSacoDormirAtivoId(sacoId);
          setModalDormirAberto(true);
        },
        onInteragirCasaDormir: (casaId) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            menuFogueiraRef.current ||
            gaiolaAbertaRef.current !== null ||
            cavaloAbertoRef.current !== null ||
            vidaMortaRef.current
          ) {
            return;
          }
          dormindoEmCasaRef.current = true;
          setDormindoEmCasa(true);
          dormindoNaTendaRef.current = false;
          setDormindoNaTenda(false);
          setSacoDormirAtivoId(casaId);
          setModalDormirAberto(true);
        },
        onInteragirTendaDormir: (tendaId) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            menuFogueiraRef.current ||
            gaiolaAbertaRef.current !== null ||
            cavaloAbertoRef.current !== null ||
            vidaMortaRef.current
          ) {
            return;
          }
          dormindoEmCasaRef.current = false;
          setDormindoEmCasa(false);
          dormindoNaTendaRef.current = true;
          setDormindoNaTenda(true);
          setSacoDormirAtivoId(tendaId);
          setModalDormirAberto(true);
        },
        onInteragirGaiola: (estado) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            menuFogueiraRef.current ||
            cavaloAbertoRef.current !== null ||
            vidaMortaRef.current
          ) {
            return;
          }
          tocarSfxUi('menu_open');
          setGaiolaAberta({ ...estado });
        },
        onInteragirCavalo: (estado) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            menuFogueiraRef.current ||
            gaiolaAbertaRef.current !== null ||
            vidaMortaRef.current
          ) {
            return;
          }
          tocarSfxUi('menu_open');
          setCavaloAberto({ ...estado });
        },
        onGaiolaCapturou: (estado) => {
          const nomeAnimal = estado.animalTipo
            ? (CATALOGO_CRIATURAS[estado.animalTipo]?.nome ?? estado.animalTipo)
            : 'animal';
          mostrarAvisoHud(`Um(a) ${nomeAnimal} foi capturado(a) na gaiola!`);
          setGaiolaAberta((atual) => (atual && atual.id === estado.id ? { ...estado } : atual));
        },
        onConsumirCordaEquipada: () => {
          const res = consumirCordaEquipadaAtiva(inventarioRef.current);
          if (!res.consumiu) return false;
          inventarioRef.current = res.inv;
          setInventario(res.inv);
          mostrarAvisoHud('Animal amarrado! Corda usada.');
          return true;
        },
        onDevolverCordaDesamarrada: () => {
          const add = adicionarItemNaMochila(inventarioRef.current, 'corda', 1);
          if (add.adicionados <= 0) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Animal solto, mas a mochila está cheia para guardar a corda!');
            return false;
          }
          inventarioRef.current = add.inv;
          setInventario(add.inv);
          tocarSfxUi('gather');
          mostrarAvisoHud('Animal desamarrado! +1 Corda');
          return true;
        },
        onInteragirFogueira: (fogueiraId, estado) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          fogueiraAtivaIdRef.current = fogueiraId;
          setFogueiraAtivaId(fogueiraId);
          setEstadoFogueira(estado);
          setMenuFogueiraAberto(true);
        },
        onEstadoFogueiraChange: (fogueiraId, estado) => {
          if (fogueiraId === fogueiraAtivaIdRef.current) {
            setEstadoFogueira(estado);
          }
          const ant = fogueirasAcesasMapRef.current.get(fogueiraId);
          if (ant !== estado.acesa) {
            fogueirasAcesasMapRef.current.set(fogueiraId, estado.acesa);
            setVersaoEstacoesVila((v) => v + 1);
          }
        },
        onTosquiarOvelha: (qtdLa) => {
          const add = adicionarItemNaMochila(inventarioRef.current, 'la', qtdLa);
          if (add.adicionados <= 0) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Mochila cheia para guardar a lã!');
            return false;
          }
          inventarioRef.current = add.inv;
          setInventario(add.inv);
          tocarSfxUi('gather');
          mostrarAvisoHud(`+${add.adicionados} ${CATALOGO_ITENS.la.nome}`);
          return true;
        },
        onInteragirLojaVila: () => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            menuFogueiraRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          if (engineRef.current?.estaVilaEmSacrificio('principal')) {
            mostrarAvisoHud('Os moradores estão em transe durante O Sacrifício!');
            tocarSfxUi('denied');
            return;
          }
          if (ehNoiteVila(horaRef.current)) {
            mostrarAvisoHud('A Loja está fechada à noite — o vendedor está dormindo!');
            tocarSfxUi('denied');
            return;
          }
          tocarSfxUi('menu_open');
          setLojaCidadeAtiva(null);
          setLojaVilaAberto(true);
        },
        onInteragirLojaCidade: (cidadeId, cidadeNome) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            menuFogueiraRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          tocarSfxUi('menu_open');
          setLojaCidadeAtiva({ cidadeId, cidadeNome });
          setLojaVilaAberto(true);
        },
        onInteragirNpcMissaoEvento: (vilaId) => {
          if (engineRef.current?.estaVilaEmSacrificio(vilaId)) {
            mostrarAvisoHud('Os moradores estão em transe durante O Sacrifício!');
            tocarSfxUi('denied');
            return;
          }
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            lojaVilaAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          if (ehNoiteVila(horaRef.current)) {
            mostrarAvisoHud('O aldeão está descansando — volte falar com ele de dia!');
            tocarSfxUi('denied');
            return;
          }
          const idAlvo = vilaId || 'principal';
          const pvMap = progressoVilasRef.current;
          // Se alguma vila tem uma missão ativa de mensagem destinada a esta vila existente, entrega imediatamente
          for (const [origemId, progOrigem] of Object.entries(pvMap)) {
            const mOrig = progOrigem.missao;
            if (
              mOrig.status === 'ativa' &&
              mOrig.missao?.tipo === 'mensagem_outra_vila' &&
              ((mOrig.missao.destinoVilaId && mOrig.missao.destinoVilaId === idAlvo) ||
                (!mOrig.missao.destinoVilaId && idAlvo !== origemId))
            ) {
              const prox = registrarEntregaMensagemOutraVilaMissao(mOrig);
              const proxMap = {
                ...pvMap,
                [origemId]: { ...progOrigem, missao: prox },
              };
              progressoVilasRef.current = proxMap;
              setProgressoVilas(proxMap);
              if (origemId === 'principal') {
                missoesEventoRef.current = prox;
                setMissoesEvento(prox);
              }
              tocarSfxUi('confirm');
              mostrarAvisoHud(`Mensagem entregue em ${progOrigem.missao.missao?.nomeOutraVila ?? 'outra vila'}! Volte para receber suas moedas e XP.`);
              return;
            }
          }
          if (!pvMap[idAlvo]) {
            const mAtual = mapaRef.current;
            const infoMapa = engineRef.current?.obterTodasVilasMapa().find((v) => v.vilaId === idAlvo);
            const outraInfo = missoesEventoRef.current?.outraVila;
            if (mAtual && (infoMapa || outraInfo)) {
              const novaVila = criarProgressoVilaInicial(
                idAlvo,
                infoMapa?.nome || outraInfo?.nome || 'Vila Vizinha',
                mAtual.parametros.seed,
                infoMapa?.mundoX ?? outraInfo?.mundoX ?? 0,
                infoMapa?.mundoZ ?? outraInfo?.mundoZ ?? 0,
                mAtual.parametros,
              );
              const proxMap = { ...pvMap, [idAlvo]: novaVila };
              progressoVilasRef.current = proxMap;
              setProgressoVilas(proxMap);
            }
          }
          setAjudanteDialogo(null);
          setVilaDialogoId(idAlvo);
          tocarSfxUi('menu_open');
          setDialogoMissaoAberto(true);
        },
        onIniciarEscoltaMissao: ({ vilaId, missaoId }) => {
          const pvMap = progressoVilasRef.current;
          const alvoVilaId =
            Object.entries(pvMap).find(([, pv]) => pv.missao.missao?.id === missaoId)?.[0] ??
            (vilaId || 'principal');
          let escoltaIniciada: { npcNome: string; destinoVilaNome: string } | null = null;
          if (
            alvoVilaId === 'principal' &&
            missoesEventoRef.current?.missao?.id === missaoId &&
            missoesEventoRef.current.missao.escolta
          ) {
            const prox = iniciarEscoltaMissao(missoesEventoRef.current);
            if (prox !== missoesEventoRef.current && prox.missao?.escolta) {
              escoltaIniciada = prox.missao.escolta;
              missoesEventoRef.current = prox;
              setMissoesEvento(prox);
            }
          }
          const progV = pvMap[alvoVilaId];
          if (progV && progV.missao.missao?.id === missaoId && progV.missao.missao.escolta) {
            const prox = iniciarEscoltaMissao(progV.missao);
            if (prox !== progV.missao && prox.missao?.escolta) {
              escoltaIniciada = prox.missao.escolta;
              const proxMap = { ...pvMap, [alvoVilaId]: { ...progV, missao: prox } };
              progressoVilasRef.current = proxMap;
              setProgressoVilas((prev) => ({
                ...prev,
                [alvoVilaId]: { ...(prev[alvoVilaId] ?? progV), missao: prox },
              }));
              if (alvoVilaId === 'principal') {
                missoesEventoRef.current = prox;
                setMissoesEvento(prox);
              }
            }
          }
          if (escoltaIniciada) {
            tocarSfxUi('confirm');
            mostrarAvisoHud(
              `${escoltaIniciada.npcNome} está seguindo você! Escolte até ${escoltaIniciada.destinoVilaNome}.`,
              { urgente: true, duracaoMs: 4000 },
            );
          }
        },
        onAtualizarEscoltaMissao: ({ vilaId, missaoId, mundoX, mundoZ, vida: vidaNpc }) => {
          const pvMap = progressoVilasRef.current;
          const alvoVilaId =
            Object.entries(pvMap).find(([, pv]) => pv.missao.missao?.id === missaoId)?.[0] ??
            (vilaId || 'principal');
          const precisaCommitEstado = (ant: EstadoMissoesEvento, prox: EstadoMissoesEvento): boolean => {
            if (ant === prox) return false;
            if (ant.status !== prox.status) return true;
            const eAnt = ant.missao?.escolta;
            const eProx = prox.missao?.escolta;
            if (!eAnt || !eProx) return true;
            if (eAnt.estado !== eProx.estado) return true;
            if (Math.round(eAnt.vida) !== Math.round(eProx.vida)) return true;
            return Math.hypot(eProx.mundoX - eAnt.mundoX, eProx.mundoZ - eAnt.mundoZ) >= 2.0;
          };

          let notifStatus: { tipo: 'entregue' | 'caido'; nome: string; destino: string } | null = null;

          if (
            alvoVilaId === 'principal' &&
            missoesEventoRef.current?.missao?.id === missaoId &&
            missoesEventoRef.current.missao.escolta
          ) {
            const ant = missoesEventoRef.current;
            const prox = atualizarPosicaoEscoltaMissao(ant, mundoX, mundoZ, vidaNpc);
            if (precisaCommitEstado(ant, prox)) {
              missoesEventoRef.current = prox;
              setMissoesEvento(prox);
              if (prox.status === 'pronta_entrega' && ant.status !== 'pronta_entrega' && prox.missao?.escolta) {
                notifStatus = {
                  tipo: 'entregue',
                  nome: prox.missao.escolta.npcNome,
                  destino: prox.missao.escolta.destinoVilaNome,
                };
              } else if (prox.status === 'falhou_dia' && ant.status !== 'falhou_dia' && prox.missao?.escolta) {
                notifStatus = {
                  tipo: 'caido',
                  nome: prox.missao.escolta.npcNome,
                  destino: prox.missao.escolta.destinoVilaNome,
                };
              }
            }
          }

          const progV = pvMap[alvoVilaId];
          if (progV && progV.missao.missao?.id === missaoId && progV.missao.missao.escolta) {
            const ant = progV.missao;
            const prox = atualizarPosicaoEscoltaMissao(ant, mundoX, mundoZ, vidaNpc);
            if (precisaCommitEstado(ant, prox)) {
              const proxMap = { ...pvMap, [alvoVilaId]: { ...progV, missao: prox } };
              progressoVilasRef.current = proxMap;
              setProgressoVilas((prev) => ({
                ...prev,
                [alvoVilaId]: { ...(prev[alvoVilaId] ?? progV), missao: prox },
              }));
              if (alvoVilaId === 'principal') {
                missoesEventoRef.current = prox;
                setMissoesEvento(prox);
              }
              if (prox.status === 'pronta_entrega' && ant.status !== 'pronta_entrega' && prox.missao?.escolta) {
                notifStatus = {
                  tipo: 'entregue',
                  nome: prox.missao.escolta.npcNome,
                  destino: prox.missao.escolta.destinoVilaNome,
                };
              } else if (prox.status === 'falhou_dia' && ant.status !== 'falhou_dia' && prox.missao?.escolta) {
                notifStatus = {
                  tipo: 'caido',
                  nome: prox.missao.escolta.npcNome,
                  destino: prox.missao.escolta.destinoVilaNome,
                };
              }
            }
          }

          if (notifStatus?.tipo === 'entregue') {
            tocarSfxUi('confirm');
            mostrarAvisoHud(
              `${notifStatus.nome} chegou em segurança em ${notifStatus.destino}! Volte ao aldeão da vila para receber sua recompensa.`,
              { urgente: true, duracaoMs: 5000 },
            );
          } else if (notifStatus?.tipo === 'caido') {
            tocarSfxUi('denied');
            mostrarAvisoHud(
              `${notifStatus.nome} caiu em combate! A missão de escolta falhou.`,
              { urgente: true, duracaoMs: 6000 },
            );
          }
        },
        onInteragirNpcOutraVila: () => {
          if (engineRef.current?.estaVilaEmSacrificio('outra')) {
            mostrarAvisoHud('Os moradores estão em transe durante O Sacrifício!');
            tocarSfxUi('denied');
            return;
          }
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            lojaVilaAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          const atualM = missoesEventoRef.current;
          if (atualM && atualM.status === 'ativa' && atualM.missao?.tipo === 'mensagem_outra_vila') {
            const prox = registrarEntregaMensagemOutraVilaMissao(atualM);
            missoesEventoRef.current = prox;
            setMissoesEvento(prox);
            const pvMap = progressoVilasRef.current;
            if (pvMap.principal) {
              const proxMap = {
                ...pvMap,
                principal: { ...pvMap.principal, missao: prox },
              };
              progressoVilasRef.current = proxMap;
              setProgressoVilas(proxMap);
            }
            tocarSfxUi('confirm');
            mostrarAvisoHud('Mensagem entregue! Volte ao aldeão da sua vila para receber as moedas.');
            return;
          }
          // Abre o esquema de missões independente da própria Vila Vizinha
          const pvMap = progressoVilasRef.current;
          if (!pvMap.outra) {
            const mAtual = mapaRef.current;
            const outraInfo = missoesEventoRef.current?.outraVila;
            if (mAtual && outraInfo) {
              const novaVila = criarProgressoVilaInicial(
                'outra',
                outraInfo.nome || 'Vila Vizinha',
                mAtual.parametros.seed,
                outraInfo.mundoX,
                outraInfo.mundoZ,
                mAtual.parametros,
              );
              const proxMap = { ...pvMap, outra: novaVila };
              progressoVilasRef.current = proxMap;
              setProgressoVilas(proxMap);
            }
          }
          setAjudanteDialogo(null);
          setVilaDialogoId('outra');
          tocarSfxUi('menu_open');
          setDialogoMissaoAberto(true);
        },
        onInteragirNpcAjudante: (vilaId, ajudanteId) => {
          if (engineRef.current?.estaVilaEmSacrificio(vilaId)) {
            mostrarAvisoHud('Os moradores estão em transe durante O Sacrifício!');
            tocarSfxUi('denied');
            return;
          }
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            lojaVilaAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          if (ehNoiteVila(horaRef.current)) {
            mostrarAvisoHud('O ajudante está dormindo — volte de manhã!');
            tocarSfxUi('denied');
            return;
          }
          setDialogoMissaoAberto(false);
          setAgricultorDialogoVilaId(null);
          setAjudanteDialogo({ vilaId, ajudanteId });
          tocarSfxUi('menu_open');
        },
        onInteragirNpcAgricultor: (vilaId) => {
          if (engineRef.current?.estaVilaEmSacrificio(vilaId)) {
            mostrarAvisoHud('Os moradores estão em transe durante O Sacrifício!');
            tocarSfxUi('denied');
            return;
          }
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            lojaVilaAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          if (ehNoiteVila(horaRef.current)) {
            mostrarAvisoHud('O agricultor está dormindo — volte pela manhã!');
            tocarSfxUi('denied');
            return;
          }
          setDialogoMissaoAberto(false);
          setAjudanteDialogo(null);
          setDialogoNecromanteAberto(false);
          setDialogoAnjoAberto(false);
          setAgricultorDialogoVilaId(vilaId);
          tocarSfxUi('menu_open');
        },
        onInteragirNpcNecromante: () => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            lojaVilaAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          setDialogoMissaoAberto(false);
          setAjudanteDialogo(null);
          setAgricultorDialogoVilaId(null);
          setDialogoAnjoAberto(false);
          setDialogoNecromanteAberto(true);
          tocarSfxUi('menu_open');
        },
        onInteragirAnjo: () => {
          const ev = eventoNoturnoRef.current;
          if (
            ev.evento !== 'sinal_ceu' ||
            ev.anjoReclamado ||
            !ehNoiteEvento(horaRef.current) ||
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            lojaVilaAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          setDialogoMissaoAberto(false);
          setAjudanteDialogo(null);
          setAgricultorDialogoVilaId(null);
          setDialogoNecromanteAberto(false);
          setDialogoAnjoAberto(true);
          tocarSfxUi('menu_open');
        },
        onNecromanteHostil: () => {
          setDialogoNecromanteAberto(false);
          mostrarAvisoHud('O necromante ficou hostil e invocou 9 esqueletos!');
          tocarSfxUi('denied');
        },
        onColherCulturaVila: (vilaId, plantacaoId, celulaIdx, cultura) => {
          const nomeItem = CATALOGO_ITENS[cultura].nome;
          const trabAtivo = buscarTrabalhoFazendeiroAtivo(
            trabalhosFazendeiroRef.current,
            vilaId,
            plantacaoId,
          );
          if (trabAtivo) {
            const pvMap = progressoVilasRef.current;
            const v = pvMap[vilaId];
            if (!v) return false;
            const proxPlant = registrarColheitaCelulaPlantacao(
              v.plantacoes,
              plantacaoId,
              celulaIdx,
            );
            const plantAtualizada = proxPlant.find((p) => p.id === plantacaoId);
            const resTrab = registrarColheitaTrabalhoFazendeiro(
              trabalhosFazendeiroRef.current,
              vilaId,
              plantacaoId,
              plantAtualizada?.celulasColhidas.length ?? 0,
            );
            trabalhosFazendeiroRef.current = resTrab.trabalhos;
            setTrabalhosFazendeiro(resTrab.trabalhos);

            if (resTrab.concluido && resTrab.trabalhoConcluido) {
              const tConc = resTrab.trabalhoConcluido;
              const plantReset = concluirPlantacaoPorTrabalho(proxPlant, plantacaoId);
              const proxMap: EstadoProgressoVilas = {
                ...pvMap,
                [vilaId]: { ...v, plantacoes: plantReset },
              };
              progressoVilasRef.current = proxMap;
              setProgressoVilas(proxMap);
              engineRef.current?.sincronizarPlantacoesVila(vilaId, plantReset);

              let invTmp = inventarioRef.current;
              const addMoedas = adicionarItemNaMochila(invTmp, 'moeda', tConc.recompensaMoedas);
              invTmp = addMoedas.inv;
              const addItem = adicionarItemNaMochila(invTmp, cultura, tConc.recompensaQtdItem);
              invTmp = addItem.inv;
              inventarioRef.current = invTmp;
              setInventario(invTmp);
              const semEspaco =
                addMoedas.adicionados < tConc.recompensaMoedas ||
                addItem.adicionados < tConc.recompensaQtdItem;
              mostrarAvisoHud(
                `Trabalho concluído! Recebeu ${addItem.adicionados}× ${nomeItem} e ${addMoedas.adicionados} moedas.${
                  semEspaco ? ' (parte não coube na mochila)' : ''
                }`,
              );
              tocarSfxUi('confirm');
              return true;
            }

            const proxMap: EstadoProgressoVilas = {
              ...pvMap,
              [vilaId]: { ...v, plantacoes: proxPlant },
            };
            progressoVilasRef.current = proxMap;
            setProgressoVilas(proxMap);
            engineRef.current?.sincronizarPlantacoesVila(vilaId, proxPlant);
            const prog = resTrab.trabalhoAtualizado?.progresso ?? trabAtivo.progresso + 1;
            mostrarAvisoHud(`Colheita (Fazendeiro): ${prog}/${trabAtivo.alvo} ${nomeItem}`);
            tocarSfxUi('confirm');
            return true;
          }

          const invAtual = inventarioRef.current;
          const multColheita = bonusHabilidadesRef.current.plantacaoVilaMult;
          const qtdColheita =
            multColheita > 1 && Math.random() < multColheita - 1 ? 2 : 1;
          let add = adicionarItemNaMochila(invAtual, cultura, qtdColheita);
          if (add.adicionados <= 0 && qtdColheita > 1) {
            add = adicionarItemNaMochila(invAtual, cultura, 1);
          }
          if (add.adicionados <= 0) {
            mostrarAvisoHud('Mochila cheia ou carga máxima atingida!');
            tocarSfxUi('denied');
            return false;
          }
          setInventario(add.inv);
          inventarioRef.current = add.inv;
          const pvMap = progressoVilasRef.current;
          const v = pvMap[vilaId];
          if (v) {
            const proxPlant = registrarColheitaCelulaPlantacao(v.plantacoes, plantacaoId, celulaIdx);
            const proxMap: EstadoProgressoVilas = {
              ...pvMap,
              [vilaId]: { ...v, plantacoes: proxPlant },
            };
            progressoVilasRef.current = proxMap;
            setProgressoVilas(proxMap);
            engineRef.current?.sincronizarPlantacoesVila(vilaId, proxPlant);
          }
          const furtos = (furtosVilaRef.current[vilaId] ?? 0) + 1;
          furtosVilaRef.current[vilaId] = furtos;
          const reacao = engineRef.current?.registrarFurtoVegetalVila(vilaId, furtos);
          if (reacao?.modoCombate) {
            mostrarAvisoHud(`Você roubou ${nomeItem}! Agricultores e o guarda estão te atacando!`);
            tocarSfxUi('denied');
          } else if (reacao?.viu) {
            mostrarAvisoHud(`Flagrado! Um aldeão ficou bravo ao ver você pegar ${nomeItem}! (${furtos}/3)`);
            tocarSfxUi('denied');
          } else {
            mostrarAvisoHud(`Colhido: 1× ${nomeItem}`);
            tocarSfxUi('confirm');
          }
          return true;
        },
        onColherCulturaSelvagem: (cultura) => {
          const invAtual = inventarioRef.current;
          const add = adicionarItemNaMochila(invAtual, cultura, 1);
          if (add.adicionados <= 0) {
            mostrarAvisoHud('Mochila cheia ou carga máxima atingida!');
            tocarSfxUi('denied');
            return false;
          }
          setInventario(add.inv);
          inventarioRef.current = add.inv;
          mostrarAvisoHud(`Colhido na natureza: 1× ${CATALOGO_ITENS[cultura].nome}`);
          tocarSfxUi('confirm');
          return true;
        },
        onFimCombateVila: () => {
          furtosVilaRef.current = {};
          mostrarAvisoHud('A vila se acalmou.');
        },
        onAldeaoMortoVila: ({ vilaId, npcChave, nomeNpc }) => {
          const pvMap = progressoVilasRef.current;
          let v = pvMap[vilaId];
          if (!v && vilaId === 'outra') {
            const mAtual = mapaRef.current;
            const outraInfo = missoesEventoRef.current?.outraVila;
            if (mAtual && outraInfo) {
              v = criarProgressoVilaInicial(
                'outra',
                outraInfo.nome || 'Vila Vizinha',
                mAtual.parametros.seed,
                outraInfo.mundoX,
                outraInfo.mundoZ,
                mAtual.parametros,
              );
            }
          }
          if (!v) return;
          const res = registrarMorteAldeaoVila(v, npcChave, nomeNpc);
          if (!res.registrado) return;
          const proxMap: EstadoProgressoVilas = { ...pvMap, [vilaId]: res.vila };
          progressoVilasRef.current = proxMap;
          setProgressoVilas(proxMap);
          tocarSfxUi('denied');
          const msgXp = res.xpPerdido > 0 ? ` ${v.nomeVila} perdeu ${res.xpPerdido} XP e` : '';
          mostrarAvisoHud(
            `${nomeNpc} morreu!${msgXp} reaparecerá em ${v.nomeVila} em ${DIAS_REPOSICAO_MORTE_ALDEAO} dias.`,
          );
        },
        onSacrificioVitoria: (vilaId) => {
          const rec = reclamarRecompensaSacrificio(eventoNoturnoRef.current);
          eventoNoturnoRef.current = rec.estado;
          setEventoNoturno(rec.estado);
          engineRef.current?.definirEventoNoturno(rec.estado);
          if (!rec.concedida) return;

          const pvMap = progressoVilasRef.current;
          const v = pvMap[vilaId];
          if (v) {
            const xpV = concederXpVila(v, rec.xpVila);
            const proxMap: EstadoProgressoVilas = { ...pvMap, [vilaId]: xpV.vila };
            progressoVilasRef.current = proxMap;
            setProgressoVilas(proxMap);
          }
          ganharXpJogador(rec.xpJogador);
          tocarSfxUi('confirm');
          mostrarAvisoHud(
            `Você derrotou a Bruxa de Branco e salvou a vila! +${rec.xpVila} XP para a vila e +${rec.xpJogador} XP para você.`,
          );
        },
        onSacrificioFim: ({ motivo }) => {
          const proxEv: EstadoEventosNoturnos = {
            ...eventoNoturnoRef.current,
            sacrificioEncerrado: true,
          };
          eventoNoturnoRef.current = proxEv;
          setEventoNoturno(proxEv);
          engineRef.current?.definirEventoNoturno(proxEv);
          mostrarAvisoHud(
            motivo === 'mortes'
              ? 'O Sacrifício terminou sem sobreviventes...'
              : 'O sol nasceu e O Sacrifício foi encerrado sem recompensa.',
          );
        },
        onInteragirMercadorAmaldicoado: () => {
          const evDia = eventoDiurnoRef.current;
          if (!evDia.mercadorAtivo || evDia.mercadorEncerrado) return;
          setLojaMercadorAmaldicoadoAberta(true);
          tocarSfxUi('menu_open');
        },
        onCacadorAmaldicoadoDerrotado: () => {
          const rec = reclamarRecompensaCacadorAmaldicoado(eventoDiurnoRef.current);
          eventoDiurnoRef.current = rec.estado;
          setEventoDiurno(rec.estado);
          if (!rec.concedida) return;
          ganharXpJogador(rec.xpJogador);
          tocarSfxUi('confirm');
          mostrarAvisoHud(
            `Você derrotou o Caçador Amaldiçoado! Os itens são seus e você ganhou +${rec.xpJogador} XP.`,
          );
        },
        onInteragirForasteiroLobisomem: () => {
          const evDia = eventoDiurnoRef.current;
          if (!evDia.forasteiroAtivo || evDia.lobisomemTransformado || evDia.lobisomemEncerrado) return;
          setDialogoForasteiroAberto(true);
          tocarSfxUi('menu_open');
        },
        onDescobrirPistaLobisomem: (pista) => {
          const evDia = eventoDiurnoRef.current;
          if (!evDia.forasteiroAtivo || evDia.lobisomemTransformado || evDia.lobisomemEncerrado) return;
          const reg = registrarPistaLobisomem(evDia, pista);
          eventoDiurnoRef.current = reg.estado;
          setEventoDiurno(reg.estado);
          if (pista === 'garras' || pista === 'pelos') {
            engineRef.current?.removerPistaLobisomem(pista);
          }
          if (!reg.nova) return;
          tocarSfxUi('confirm');
          const msgPista =
            pista === 'garras'
              ? 'Você encontrou marcas de garras profundas na parede de uma casa!'
              : pista === 'pelos'
                ? 'Você encontrou pelos escuros de lobo espalhados pelo chão!'
                : 'Morador: "Ouvi uivos arrepiantes perto do forasteiro noite passada..."';
          const suf = reg.liberouExpulsao
            ? ' Você já tem pistas suficientes para expulsar o forasteiro!'
            : ` (${reg.total}/${PISTAS_PARA_EXPULSAR} pistas para expulsar)`;
          mostrarAvisoHud(`${msgPista}${suf}`);
        },
        onLobisomemEventoDerrotado: () => {
          engineRef.current?.encerrarLobisomemDisfarcado();
          const rec = reclamarRecompensaMorteLobisomem(eventoDiurnoRef.current);
          eventoDiurnoRef.current = rec.estado;
          setEventoDiurno(rec.estado);
          if (!rec.concedida) return;
          const vid = rec.estado.lobisomemVilaId ?? 'principal';
          const pvMap = progressoVilasRef.current;
          const v = pvMap[vid];
          if (v) {
            const xpV = concederXpVila(v, rec.xpVila);
            const proxMap: EstadoProgressoVilas = { ...pvMap, [vid]: xpV.vila };
            progressoVilasRef.current = proxMap;
            setProgressoVilas(proxMap);
          }
          ganharXpJogador(rec.xpJogador);
          tocarSfxUi('confirm');
          mostrarAvisoHud(
            `Você derrotou o Lobisomem Disfarçado! +${rec.xpJogador} XP para você e +${rec.xpVila} XP para a vila.`,
          );
        },
        onInimigoAtaqueVilaDerrotado: () => {
          const atq = ataqueVilaRef.current;
          if (!atq.ataqueAtivo) return;
          const derrotados = atq.derrotados + 1;
          const restantes = engineRef.current?.contarInimigosAtaqueVila(atq.vilaId) ?? 0;
          const encerrou = derrotados >= atq.totalInimigos || restantes <= 0;
          const proxAtq: EstadoAtaqueVila = {
            ...atq,
            derrotados,
            ataqueAtivo: !encerrou,
          };
          ataqueVilaRef.current = proxAtq;
          setAtaqueVilaHud(proxAtq);
          if (encerrou) {
            mostrarAvisoHud('A vila repeliu o ataque inimigo!');
          }
        },
        onAldeaoMortoLobisomem: () => {
          const evDia = eventoDiurnoRef.current;
          if (!evDia.lobisomemTransformado || evDia.lobisomemEncerrado) return;
          const proxEv: EstadoEventosDiurnos = {
            ...evDia,
            mortesMoradoresLobisomem: Math.min(
              MAX_MORTES_LOBISOMEM_VILA,
              evDia.mortesMoradoresLobisomem + 1,
            ),
          };
          eventoDiurnoRef.current = proxEv;
          setEventoDiurno(proxEv);
        },
        onColetarItemPerdidoMissao: () => {
          const pvAtual = progressoVilasRef.current;
          let coletouNome: string | null = null;
          if (Object.keys(pvAtual).length > 0) {
            const proxMap: EstadoProgressoVilas = { ...pvAtual };
            let mudouV = false;
            for (const [vid, v] of Object.entries(pvAtual)) {
              if (v.missao.status === 'ativa' && v.missao.missao?.tipo === 'item_perdido') {
                coletouNome = v.missao.missao.nomeItemPerdido ?? 'Item Perdido';
                const proxM = registrarColetaItemPerdidoMissao(v.missao);
                proxMap[vid] = { ...v, missao: proxM };
                mudouV = true;
                if (vid === 'principal') {
                  missoesEventoRef.current = proxM;
                  setMissoesEvento(proxM);
                }
              }
            }
            if (mudouV) {
              progressoVilasRef.current = proxMap;
              setProgressoVilas(proxMap);
            }
          } else {
            const atualM = missoesEventoRef.current;
            if (atualM && atualM.status === 'ativa' && atualM.missao?.tipo === 'item_perdido') {
              coletouNome = atualM.missao.nomeItemPerdido ?? 'Item Perdido';
              const prox = registrarColetaItemPerdidoMissao(atualM);
              missoesEventoRef.current = prox;
              setMissoesEvento(prox);
            }
          }
          if (coletouNome) {
            tocarSfxUi('confirm');
            mostrarAvisoHud(coletouNome + ' recuperado! Volte ao aldeão da vila para devolver.');
          }
        },
        onInteragirBau: (bauId) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            modalDormirRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            vidaMortaRef.current
          ) {
            return;
          }
          if (bauId.startsWith(PREFIXO_BAU_RUINA) && !bausExtrasRef.current[bauId]) {
            const tier = engineRef.current?.obterTierBauRuina(bauId) ?? 1;
            const lootSeed = hashSeed(`${ultimoParamsRef.current?.seed ?? ''}:${bauId}`) & 0x7fffffff;
            const loot = normalizarSlotsBau(gerarLootBauRuina(tier, lootSeed));
            const proxExtras = { ...bausExtrasRef.current, [bauId]: loot };
            bausExtrasRef.current = proxExtras;
            setBausExtras(proxExtras);
            // Atualiza missão "Herança nas ruínas" ao abrir o baú da ruína
            const pvMapR = progressoVilasRef.current;
            let mudouR = false;
            const proxMapR = { ...pvMapR };
            for (const [vid, v] of Object.entries(pvMapR)) {
              if (v.missao.status !== 'ativa') continue;
              const proxM = registrarBauRuinaMissao(v.missao, bauId);
              if (proxM !== v.missao) {
                proxMapR[vid] = { ...v, missao: proxM };
                mudouR = true;
                if (vid === 'principal') {
                  missoesEventoRef.current = proxM;
                  setMissoesEvento(proxM);
                }
                mostrarAvisoHud('Relíquia das Ruínas encontrada! Volte ao aldeão da vila.');
              }
            }
            if (mudouR) {
              progressoVilasRef.current = proxMapR;
              setProgressoVilas(proxMapR);
            }
          } else if (bauId.startsWith(PREFIXO_BAU_CAVERNA) && !bausExtrasRef.current[bauId]) {
            const infoCav = engineRef.current?.obterInfoBauCaverna(bauId);
            const prof = infoCav?.profundidade ?? 1;
            const lootSeed = hashSeed(`${ultimoParamsRef.current?.seed ?? ''}:${bauId}`) & 0x7fffffff;
            const loot = normalizarSlotsBau(gerarLootBauCaverna(prof, lootSeed));
            const proxExtras = { ...bausExtrasRef.current, [bauId]: loot };
            bausExtrasRef.current = proxExtras;
            setBausExtras(proxExtras);
          }
          bauAtivoIdRef.current = bauId;
          setBauAtivoId(bauId);
          setBauAberto(true);
        },
        onInteragirForja: (forjaId) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          if (!forjasRef.current[forjaId]) return;
          setForjaAbertoId(forjaId);
        },
        onCristalSombrioDestruido: (cristalId) => {
          const pvMapC = progressoVilasRef.current;
          let mudouC = false;
          const proxMapC = { ...pvMapC };
          for (const [vid, v] of Object.entries(pvMapC)) {
            if (v.missao.status !== 'ativa') continue;
            const proxM = registrarCristalSombrioDestruidoMissao(v.missao, cristalId);
            if (proxM !== v.missao) {
              proxMapC[vid] = { ...v, missao: proxM };
              mudouC = true;
              if (vid === 'principal') {
                missoesEventoRef.current = proxM;
                setMissoesEvento(proxM);
              }
              mostrarAvisoHud('Cristal Sombrio destruído! Volte ao aldeão para receber sua recompensa.');
            }
          }
          if (mudouC) {
            progressoVilasRef.current = proxMapC;
            setProgressoVilas(proxMapC);
          }
        },
        onLerPlacaPerigo: (placa) => {
          tocarSfxUi('click');
          mostrarAvisoHud(placa.mensagem);
        },
        onColetarEsqueletoPerigo: (placa) => {
          const { itemId, quantidade } = placa.loot;
          const res = adicionarItemNaMochila(inventarioRef.current, itemId, quantidade);
          if (res.adicionados < quantidade) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Mochila cheia! O item continua no esqueleto.');
            return false;
          }
          inventarioRef.current = res.inv;
          setInventario(res.inv);
          const nomeItem = CATALOGO_ITENS[itemId]?.nome ?? itemId;
          tocarSfxUi('gather');
          mostrarAvisoHud(
            quantidade > 1 ? `Encontrou ${quantidade}× ${nomeItem}!` : `Encontrou ${nomeItem}!`,
          );
          return true;
        },
        onVerificarEspacoNodo: (drops) => {
          if (drops.length === 0) return true;
          const inv = inventarioRef.current;
          for (const d of drops) {
            if (adicionarItemNaMochila(inv, d.itemId, 1).adicionados > 0) {
              return true;
            }
          }
          tocarSfxUi('denied');
          mostrarAvisoHud('Mochila cheia');
          return false;
        },
        onColetarDropsNodo: (drops) => {
          let inv = inventarioRef.current;
          const partes: string[] = [];
          for (const d of drops) {
            const add = adicionarItemNaMochila(inv, d.itemId, d.quantidade);
            if (add.adicionados > 0) {
              inv = add.inv;
              partes.push(`+${add.adicionados} ${CATALOGO_ITENS[d.itemId].nome}`);
            }
          }
          if (partes.length > 0) {
            tocarSfxUi('gather');
            inventarioRef.current = inv;
            setInventario(inv);
            mostrarAvisoHud(partes.join(' · '));
          } else {
            tocarSfxUi('denied');
            mostrarAvisoHud('Mochila cheia');
          }
        },
        onAvisoColeta: (mensagem) => {
          tocarSfxUi('denied');
          mostrarAvisoHud(mensagem);
        },
        onInteragirForno: (fornoId) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          if (!fornosRef.current[fornoId]) return;
          setFornoAbertoId(fornoId);
        },
        onColetarTerra: (_gx, _gz, tipoColeta = 'terra_seca') => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return;
          }
          const itemId = tipoColeta === 'areia' ? 'areia' : 'terra_seca';
          const rotulo = tipoColeta === 'areia' ? 'Areia' : 'Argila';
          const add = adicionarItemNaMochila(inventarioRef.current, itemId, 1);
          if (add.adicionados <= 0) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Mochila cheia');
            return;
          }
          tocarSfxUi('gather');
          let invAtual = add.inv;
          let ganhouMinhoca = false;
          if (itemId === 'terra_seca' && Math.random() < CHANCE_MINHOCA_AO_CAVAR) {
            const addM = adicionarItemNaMochila(invAtual, 'minhoca', 1);
            if (addM.adicionados > 0) {
              invAtual = addM.inv;
              ganhouMinhoca = true;
            }
          }
          inventarioRef.current = invAtual;
          setInventario(invAtual);
          mostrarAvisoHud(ganhouMinhoca ? `+1 un. ${rotulo} · +1 Minhoca!` : `+1 un. ${rotulo}`);
        },
        onColetarGrama: () => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return false;
          }
          let inv = inventarioRef.current;
          const coletados: string[] = [];

          const addFibra = adicionarItemNaMochila(inv, 'fibra_grama', 1);
          if (addFibra.adicionados > 0) {
            inv = addFibra.inv;
            coletados.push('+1 un. Fibra de grama');
          }
          if (Math.random() < CHANCE_DROP_SEMENTE) {
            const addSem = adicionarItemNaMochila(inv, 'semente', 1);
            if (addSem.adicionados > 0) {
              inv = addSem.inv;
              coletados.push('+Sementes');
            }
          }


          if (coletados.length === 0) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Mochila cheia');
            return false;
          }
          tocarSfxUi('gather');
          inventarioRef.current = inv;
          setInventario(inv);
          mostrarAvisoHud(coletados.join(' · '));
          return true;
        },
        onColetarRecursoChao: (subtipo) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return false;
          }
          const add = adicionarItemNaMochila(inventarioRef.current, subtipo, 1);
          if (add.adicionados <= 0) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Mochila cheia');
            return false;
          }
          tocarSfxUi('gather');
          inventarioRef.current = add.inv;
          setInventario(add.inv);
          mostrarAvisoHud(
            subtipo === 'pedra' ? '+1 un. Pedra' : '+1 un. Madeira',
          );
          return true;
        },
        onColetarDrop: (itemId, quantidade) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return false;
          }
          const def = CATALOGO_ITENS[itemId];
          const add = adicionarItemNaMochila(inventarioRef.current, itemId, quantidade);
          if (add.adicionados < quantidade) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Mochila cheia');
            return false;
          }
          tocarSfxUi('gather');
          inventarioRef.current = add.inv;
          setInventario(add.inv);
          mostrarAvisoHud(`+${quantidade} ${def.nome}`);
          return true;
        },
        onColetarPeixeMorto: (quantidade) => {
          if (
            dormindoRef.current ||
            inventarioAbertoRef.current ||
            bauAbertoRef.current ||
            fornoAbertoIdRef.current !== null ||
            forjaAbertoIdRef.current !== null ||
            modalDormirRef.current ||
            vidaMortaRef.current
          ) {
            return false;
          }
          const def = CATALOGO_ITENS.peixe_cru;
          const add = adicionarItemNaMochila(inventarioRef.current, 'peixe_cru', quantidade);
          if (add.adicionados < quantidade) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Mochila cheia');
            return false;
          }
          tocarSfxUi('gather');
          inventarioRef.current = add.inv;
          setInventario(add.inv);
          mostrarAvisoHud(`+${quantidade} ${def.nome}`);
          return true;
        },
        onPeixePescado: (quantidade) => {
          const def = CATALOGO_ITENS.peixe_cru;
          const add = adicionarItemNaMochila(inventarioRef.current, 'peixe_cru', quantidade);
          if (add.adicionados < quantidade) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Fisgou um peixe, mas a mochila está cheia!');
            return false;
          }
          inventarioRef.current = add.inv;
          setInventario(add.inv);
          mostrarAvisoHud(`Pescou ${quantidade}× ${def.nome}!`);
          return true;
        },
        onEstadoPescaChange: (estado) => {
          setEstadoPesca(estado);
        },
        onAcertoCriatura: (resultados) => {
          if (resultados.length === 0) return;
          registrarDanoInimigosHud(resultados);
          if (estadoMagiaRef.current.invisibilidadeSeg > 0) {
            setEstadoMagia((e) => ({ ...e, invisibilidadeSeg: 0 }));
            mostrarAvisoHud('Invisibilidade cancelada ao atacar!');
          }
          const encAtivo = obterEncantoArmaAtiva(inventarioRef.current);
          const abates = resultados.filter((r) => r.morreu);
          if (encAtivo === 'encantamento_sombrio') {
            setVida((atual) => (atual.morto ? atual : aplicarDanoVida(atual, 2, 'Encanto Sombrio')));
          }
          if (encAtivo === 'encantamento_vital' && abates.length > 0) {
            const curaVital = 4 * abates.length;
            setVida((atual) => (atual.morto ? atual : curarVidaEstado(atual, curaVital)));
          }
          const provocouFazendeiro = resultados.some((r) => r.reacaoFazendeiro);
          const abate = abates[0];
          if (provocouFazendeiro) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Você bateu na vaca do fazendeiro! Ele está vindo te bater!');
          }
          if (abate) {
            if (!provocouFazendeiro) {
              mostrarAvisoHud(`${abate.nome} derrotado!`);
            }
            let xpTotalAbates = 0;
            for (let k = 0; k < abates.length; k++) {
              xpTotalAbates += calcularXpMonstro(abates[k].tipo);
            }
            if (xpTotalAbates > 0) {
              ganharXpJogador(xpTotalAbates);
            }
            if (bonusHabilidadesRef.current.furiaBonusPct > 0) {
              furiaAteMsRef.current =
                performance.now() + bonusHabilidadesRef.current.furiaDuracaoSeg * 1000;
              engineRef.current?.ativarFuriaCombate(
                bonusHabilidadesRef.current.furiaDuracaoSeg,
                bonusHabilidadesRef.current.furiaBonusPct,
              );
            }
            const pvMap = progressoVilasRef.current;
            const eng = engineRef.current;
            if (eng && Object.keys(pvMap).length > 0) {
              let mudouV = false;
              const proxMap: EstadoProgressoVilas = { ...pvMap };
              for (const [vid, v] of Object.entries(pvMap)) {
                if (v.missao.status !== 'ativa') continue;
                let proxM = v.missao;
                for (let k = 0; k < abates.length; k++) {
                  const ab = abates[k];
                  const posM = eng.cenaParaMundo(ab.x, ab.z);
                  proxM = registrarAbateCriaturaMissao(
                    proxM,
                    ab.tipo,
                    posM.mundoX,
                    posM.mundoZ,
                    Boolean(ab.ehCriaturaMissao),
                    ab.missaoId,
                  );
                }
                if (proxM !== v.missao) {
                  proxMap[vid] = { ...v, missao: proxM };
                  mudouV = true;
                  if (vid === 'principal') {
                    missoesEventoRef.current = proxM;
                    setMissoesEvento(proxM);
                  }
                  if (proxM.status === 'pronta_entrega') {
                    mostrarAvisoHud(`Missão concluída (${v.nomeVila})! Volte ao aldeão para receber moedas e XP.`);
                  }
                }
              }
              if (mudouV) {
                progressoVilasRef.current = proxMap;
                setProgressoVilas(proxMap);
              }
            }
          } else if (!provocouFazendeiro) {
            const primeiro = resultados[0];
            tocarSfxUi('pebble');
            mostrarAvisoHud(`-${primeiro.dano} (${primeiro.nome})`);
          }
        },
        onAlvoMiraChange: (alvo) => {
          setAlvoMira(alvo);
        },
        onVerificarDisponivelConstrucao: (tipo, qtdBlocos) => {
          if (modoVooAtivoRef.current) return true;
          // Nenhum bloco é infinito: todo item de construção consome do atalho equipado.
          return obterQtdConstrucaoNoAtalho(inventarioRef.current, tipo) >= qtdBlocos;
        },
        onConfirmarConstrucao: (tipo, qtdBlocos) => {
          if (modoVooAtivoRef.current) {
            tocarSfxUi('craft');
            mostrarAvisoHud(`${CATALOGO_ITENS[tipo].nome} (grátis - modo voo)`);
            return true;
          }
          const disponivel = obterQtdConstrucaoNoAtalho(inventarioRef.current, tipo);
          const res = consumirItemConstrucaoAtivo(inventarioRef.current, tipo, qtdBlocos);
          if (!res.ok) {
            tocarSfxUi('denied');
            mostrarAvisoHud(
              `${CATALOGO_ITENS[tipo].nome}: precisa de ${qtdBlocos}, você tem ${disponivel}`,
            );
            return false;
          }
          tocarSfxUi('craft');
          const limpo = limparAtalhosConstrucaoSemEstoque(res.inv);
          inventarioRef.current = limpo;
          setInventario(limpo);
          mostrarAvisoHud(`-${qtdBlocos} ${CATALOGO_ITENS[tipo].nome}`);
          sincronizarItemModoConstrucao(limpo);
          return true;
        },
        onColocarEstacaoConstrucao: (tipo, pos) => {
          const engine = engineRef.current;
          if (!engine) return false;
          const gratisModoVoo = modoVooAtivoRef.current;
          if (!gratisModoVoo && obterQtdConstrucaoNoAtalho(inventarioRef.current, tipo) < 1) {
            tocarSfxUi('denied');
            mostrarAvisoHud(`Você não tem ${CATALOGO_ITENS[tipo].nome} equipado no atalho de construção`);
            return false;
          }
          let id: string;
          if (tipo === 'saco_dormir') {
            id = `saco_${Date.now()}_${contadorForjaRef.current}`;
            contadorForjaRef.current += 1;
            engine.colocarEstacaoEm(tipo, id, pos.x, pos.y, pos.z, pos.yaw);
          } else if (tipo === 'fogueira') {
            id = `fogueira_${Date.now()}_${contadorForjaRef.current}`;
            contadorForjaRef.current += 1;
            engine.colocarEstacaoEm(tipo, id, pos.x, pos.y, pos.z, pos.yaw);
          } else if (tipo === 'bau_madeira') {
            id = `bau_${Date.now()}_${contadorForjaRef.current}`;
            contadorForjaRef.current += 1;
            engine.colocarEstacaoEm(tipo, id, pos.x, pos.y, pos.z, pos.yaw);
            const novoExtra = { ...bausExtrasRef.current, [id]: criarBauTesteInicial() };
            bausExtrasRef.current = novoExtra;
            setBausExtras(novoExtra);
          } else if (tipo === 'casa_pequena_madeira') {
            id = `casa_${Date.now()}_${contadorForjaRef.current}`;
            contadorForjaRef.current += 1;
            engine.colocarEstacaoEm(tipo, id, pos.x, pos.y, pos.z, pos.yaw);
          } else if (tipo === 'tenda_grande') {
            id = `tenda_${Date.now()}_${contadorForjaRef.current}`;
            contadorForjaRef.current += 1;
            engine.colocarEstacaoEm(tipo, id, pos.x, pos.y, pos.z, pos.yaw);
          } else if (tipo === 'gaiola_grande') {
            id = `gaiola_${Date.now()}_${contadorForjaRef.current}`;
            contadorForjaRef.current += 1;
            engine.colocarEstacaoEm(tipo, id, pos.x, pos.y, pos.z, pos.yaw);
          } else if (tipo === 'forno_tijolos') {
            id = `forno_${contadorFornoRef.current}`;
            contadorFornoRef.current += 1;
            engine.colocarEstacaoEm(tipo, id, pos.x, pos.y, pos.z, pos.yaw);
            const proximoFornos = {
              ...fornosRef.current,
              [id]: { id, filaRestante: 0, progressoMs: 0, prontos: 0 },
            };
            fornosRef.current = proximoFornos;
            setFornos(proximoFornos);
          } else {
            id = `forja_${contadorForjaRef.current}`;
            contadorForjaRef.current += 1;
            engine.colocarEstacaoEm(tipo, id, pos.x, pos.y, pos.z, pos.yaw);
            const novaForja: EstadoForjaDados = { id, tipo, x: pos.x, y: pos.y, z: pos.z, yaw: pos.yaw };
            setForjas((prev) => {
              const next = { ...prev, [id]: novaForja };
              forjasRef.current = next;
              return next;
            });
          }
          if (!gratisModoVoo) {
            const rem = consumirItemConstrucaoAtivo(inventarioRef.current, tipo, 1);
            const limpo = limparAtalhosConstrucaoSemEstoque(rem.ok ? rem.inv : inventarioRef.current);
            inventarioRef.current = limpo;
            setInventario(limpo);
            sincronizarItemModoConstrucao(limpo);
          }
          tocarSfxUi('craft');
          mostrarAvisoHud(
            tipo === 'saco_dormir'
              ? 'Saco de dormir posicionado!'
              : tipo === 'fogueira'
                ? 'Fogueira posicionada! Acenda com pederneira.'
                : tipo === 'bau_madeira'
                  ? 'Baú posicionado!'
                  : tipo === 'casa_pequena_madeira'
                    ? 'Casa pequena de madeira posicionada! Interaja com a porta para dormir.'
                    : tipo === 'tenda_grande'
                      ? 'Tenda Grande posicionada! Mantém você aquecido sem fogueira.'
                      : tipo === 'gaiola_grande'
                        ? 'Gaiola Grande armada (cruz 3×3)! Afaste-se até 30 tiles sem olhar para capturar.'
                        : `${CATALOGO_ITENS[tipo].nome} posicionada! (${gratisModoVoo ? 'grátis - modo voo' : '-1'})`,
          );
          if (
            tipo === 'saco_dormir' ||
            tipo === 'fogueira' ||
            tipo === 'bau_madeira' ||
            tipo === 'casa_pequena_madeira' ||
            tipo === 'tenda_grande' ||
            tipo === 'gaiola_grande'
          ) {
            setVersaoEstacoesVila((v) => v + 1);
          } else {
            const pvMap = progressoVilasRef.current;
            const vPos = engine.obterPosicaoVilaMundo();
            const mapaVilas = new Map(
              engine.obterTodasVilasMapa().map((info) => [info.vilaId, info]),
            );
            if ((vPos || mapaVilas.size > 0) && Object.keys(pvMap).length > 0) {
              const posMundo = engine.cenaParaMundo(pos.x, pos.z);
              let mudouV = false;
              const proxMap: EstadoProgressoVilas = { ...pvMap };
              for (const [vid, v] of Object.entries(pvMap)) {
                if (v.missao.status !== 'ativa') continue;
                const infoV = mapaVilas.get(vid);
                const cx =
                  infoV?.mundoX ??
                  (vid === 'outra'
                    ? (pvMap.principal?.missao.outraVila?.mundoX ?? vPos?.mundoX ?? 0)
                    : (vPos?.mundoX ?? 0));
                const cz =
                  infoV?.mundoZ ??
                  (vid === 'outra'
                    ? (pvMap.principal?.missao.outraVila?.mundoZ ?? vPos?.mundoZ ?? 0)
                    : (vPos?.mundoZ ?? 0));
                const proxM = registrarEstacaoConstruidaMissao(
                  v.missao,
                  tipo,
                  posMundo.mundoX,
                  posMundo.mundoZ,
                  cx,
                  cz,
                );
                if (proxM !== v.missao) {
                  proxMap[vid] = { ...v, missao: proxM };
                  mudouV = true;
                  if (vid === 'principal') {
                    missoesEventoRef.current = proxM;
                    setMissoesEvento(proxM);
                  }
                  if (proxM.status === 'pronta_entrega') {
                    mostrarAvisoHud(`Estação construída para ${v.nomeVila}! Volte ao aldeão para receber moedas e XP.`);
                  }
                }
              }
              if (mudouV) {
                progressoVilasRef.current = proxMap;
                setProgressoVilas(proxMap);
              }
            }
          }
          return true;
        },
        onAtaqueArma: () => {
          setInventario((prev) => desgastarArmaAtiva(prev, 1));
        },
        onVerificarFlecha: () => contarItemNaMochila(inventarioRef.current, 'flecha') > 0,
        onConsumirFlecha: () => {
          const rem = removerItemDaMochila(inventarioRef.current, 'flecha', 1);
          if (!rem.ok) return false;
          inventarioRef.current = rem.inv;
          setInventario(rem.inv);
          return true;
        },
        onTensaoArcoChange: (t) => setTensaoArco(t),
        onBotaoDireito: () => {
          if (dormindoRef.current || vidaMortaRef.current) return;
          if (forjaAbertoIdRef.current !== null) {
            setForjaAbertoId(null);
            return;
          }
          if (fornoAbertoIdRef.current !== null) {
            setFornoAbertoId(null);
            return;
          }
          if (bauAbertoRef.current) {
            setBauAberto(false);
            return;
          }
          if (menuFogueiraRef.current) {
            setMenuFogueiraAberto(false);
            return;
          }
          if (modalDormirRef.current) {
            setModalDormirAberto(false);
            return;
          }
          if (gaiolaAbertaRef.current !== null) {
            setGaiolaAberta(null);
            return;
          }
          if (cavaloAbertoRef.current !== null) {
            setCavaloAberto(null);
            return;
          }
          if (habilidadesAbertoRef.current) {
            setHabilidadesAberto(false);
            return;
          }
          if (modoConstrucaoRef.current && infoConstrucaoRef.current.ancorado) {
            engineRef.current?.cancelarSelecaoConstrucao();
            return;
          }
          setAbaInventario('equipamentos');
          setInventarioAberto((aberto) => !aberto);
        },
        onEstadoConstrucao: (info) => {
          setInfoConstrucao(info);
          setModoConstrucao(info.ativo);
        },
        onAmbienteAudio: (info) => {
          ambienteAudioRef.current = info;
          if (telaRef.current === 'jogando' && info.biomaId) {
            if (info.biomaId !== biomaAtualRef.current.id) {
              const nomeBioma = BIOMAS[info.biomaId]?.nome;
              if (nomeBioma) {
                const proxBioma = { id: info.biomaId, nome: nomeBioma };
                biomaAtualRef.current = proxBioma;
                setBiomaAtual(proxBioma);
              }
            }
            if (!biomasExploradosRef.current.includes(info.biomaId)) {
              biomasExploradosRef.current = adicionarBiomaExplorado(
                biomasExploradosRef.current,
                info.biomaId,
              );
            }
            if (!biomasDesbloqueadosRef.current.has(info.biomaId)) {
              const atualizados = registrarBiomasDesbloqueados([info.biomaId]);
              biomasDesbloqueadosRef.current = atualizados;
              setBiomasDesbloqueados(new Set(atualizados));
            }
          }
          sistemaTrilha.atualizarContexto({
            emJogo: telaRef.current === 'jogando',
            biomaId: info.biomaId,
            hora: horaRef.current,
            intensidadeChuva: info.intensidadeChuva,
            ehAgua: info.ehAgua,
          });
          const proxFiltro = calcularFiltroAmbiente({
            biomaId: info.biomaId,
            tileId: info.tileId,
            intensidadeChuva: info.intensidadeChuvaVisual ?? info.intensidadeChuva,
          });
          setFiltroAmbiente((prev) =>
            Math.abs(prev.opacidade - proxFiltro.opacidade) < 0.005 && prev.corRgb === proxFiltro.corRgb
              ? prev
              : proxFiltro,
          );
        },
        onDisparoFlecha: () => {
          sistemaSomMonstros.tocarSomTiroFlecha();
        },
        onSomCriatura: (ev) => {
          sistemaSomMonstros.notificarEventoSomCriatura(ev);
        },
        onAmeacaAudio: (info) => {
          sistemaSomMonstros.definirReferenciaCamera(
            info.camX,
            info.camZ,
            info.rightX,
            info.rightZ,
          );
          sistemaSomMonstros.atualizarAmeaca({
            emJogo: telaRef.current === 'jogando',
            jogadorMorto: vidaMortaRef.current,
            pausado: info.pausado,
            distMonstroMaisProximo: info.distMonstroMaisProximo,
            temMonstroPerseguindo: info.temMonstroPerseguindo,
            combateRecenteAtivo: info.combateRecenteAtivo,
          });
        },
        onAtingirLimiteMundo: () => mostrarAvisoHud('Você chegou ao limite do oceano (500 tiles da costa)'),
      });
    } catch (err) {
      worker?.terminate();
      workerRef.current = null;
      setGerando(false);
      if (err instanceof ErroInicializacaoWebGL) {
        setDiagnosticoWebGL(err.diagnostico);
        setErro(err.diagnostico.titulo);
      } else {
        console.error('[EngineIlha init]', err);
        setErro(
          err instanceof Error
            ? `Falha ao iniciar o motor 3D: ${err.message}`
            : 'Falha inesperada ao iniciar o motor 3D.',
        );
      }
      return;
    }
    engineRef.current = engine;
    nomeGpuRef.current = engine.obterNomeGpu();
    engine.definirModo(ModoVisualizacao.TilesFinais);
    engine.definirMargemEsquerda(0);
    engine.definirQualidade(qualidadeRef.current);
    engine.definirCicloAutomatico(cicloAutomaticoRef.current);
    engine.definirParametrosStreaming(
      raioRenderChunksRef.current,
      PARAMETROS_PADRAO.uploadsPorFrame ?? 2,
      raioPreModeloChunksRef.current,
    );
    engine.definirArmaEquipada(obterArmaAtiva(inventarioRef.current).itemId);
    engine.definirEnergiaMax(atributosRef.current.estaminaMax);
    engine.definirMultDanoBencao(calcularBonusBencaosAnjo(bencaosAnjoRef.current).multDanoPermanente);
    engine.definirEventoNoturno(eventoNoturnoRef.current);
    engine.definirJogadorMorto(vidaMortaRef.current);
    engine.definirBauAberto(bauAbertoRef.current);
    const travadoInicial =
      inventarioAbertoRef.current ||
      habilidadesAbertoRef.current ||
      menuPausaAbertoRef.current ||
      bauAbertoRef.current ||
      fornoAbertoIdRef.current !== null ||
      forjaAbertoIdRef.current !== null ||
      modalDormirRef.current ||
      gaiolaAbertaRef.current !== null ||
      cavaloAbertoRef.current !== null ||
      dormindoRef.current ||
      vidaMortaRef.current;
    const pausadoInicial =
      inventarioAbertoRef.current ||
      habilidadesAbertoRef.current ||
      menuPausaAbertoRef.current ||
      bauAbertoRef.current ||
      modalDormirRef.current ||
      gaiolaAbertaRef.current !== null ||
      cavaloAbertoRef.current !== null ||
      mapaExpandidoRef.current ||
      dormindoRef.current ||
      vidaMortaRef.current;
    mundoPausadoRef.current = pausadoInicial;
    engine.definirBloqueadoInput(travadoInicial);
    engine.definirMundoPausado(pausadoInicial);

    engine.definirCallbacksPrimeiraPessoa({
      onTentarCruzarTile: () => true,
      onObterInfoTerreno: () => ({
        naAgua: false,
        naPonte: false,
        naJangada: false,
        lentoFloresta: false,
        lentoSubida: false,
      }),
      onPointerLockChange: () => {},
      onEnergiaChange: (energia) => setEnergiaFP(energia),
      onEnergiaCavaloChange: (energia) => {
        setEnergiaCavaloFP(energia);
        if (cavaloMontadoRef.current) {
          cavaloMontadoRef.current = { ...cavaloMontadoRef.current, energia };
        }
      },
    });

    const agendarAberturaJogo = (idReqInicio: number) => {
      if (timerAberturaJogo !== null) {
        window.clearTimeout(timerAberturaJogo);
      }
      setGerando(true);
      setProgresso(1);
      setEtapa('Carregando cenário...');
      timerAberturaJogo = window.setTimeout(() => {
        timerAberturaJogo = null;
        if (idReqInicio !== reqIdRef.current) return;
        setGerando(false);
        setTela('jogando');
        const evAbertura = eventoNoturnoRef.current;
        if (evAbertura.evento === 'sinal_ceu' && !evAbertura.anjoReclamado && evAbertura.direcaoTexto) {
          mostrarAvisoHud(
            `Um Sinal no Céu brilha a ${evAbertura.direcaoTexto}! Siga a estrela antes do amanhecer.`,
          );
        }
        window.requestAnimationFrame(() => engine.solicitarPointerLock());
      }, 2000);
    };

    const aplicarResultado = (res: ResultadoGeracaoWorker) => {
      const idReqInicio = reqIdRef.current;
      const pendente = carregarAposGeracaoRef.current;
      carregarAposGeracaoRef.current = null;
      const origX = res.origemX ?? 0;
      const origZ = res.origemZ ?? 0;
      if (pendente) {
        engine.definirModoJogo(true);
      }
      setMapa(res);
      mapaRef.current = res;
      engine.carregarMapa(res, true);
      engine.definirModo(ModoVisualizacao.TilesFinais);
      periodoChuvaRef.current = -1;
      engine.definirZonasChuva([]);
      setProgresso(1);
      setErro(null);

      if (!pendente) {
        setGerando(false);
        return;
      }

      if (pendente.tipo === 'save' && pendente.save) {
        const s = pendente.save;
        slotAtivoRef.current = pendente.slotIdx;
        setSlotAtivo(pendente.slotIdx);
        const exploradosLoad = adicionarBiomaExplorado(s.biomasExplorados, s.biomaId);
        biomasExploradosRef.current = exploradosLoad;
        const desbloqueadosLoad = registrarBiomasDesbloqueados(exploradosLoad);
        biomasDesbloqueadosRef.current = desbloqueadosLoad;
        setBiomasDesbloqueados(new Set(desbloqueadosLoad));
        const infoBioma = { id: s.biomaId, nome: s.biomaNome };
        biomaAtualRef.current = infoBioma;
        setBiomaAtual(infoBioma);
        setHora(s.horaDia);
        horaRef.current = s.horaDia;
        engine.definirHora(s.horaDia);
        // Saves antigos não guardam o tempo decorrido: estima pelas horas desde o início (05:00).
        engine.definirHorasDecorridasMundo(
          s.horasDecorridas ?? Math.max(0, s.horaDia - HORA_INICIAL_JOGO),
        );
        tempoJogadoBaseSegRef.current =
          typeof s.tempoJogadoSegundos === 'number' && Number.isFinite(s.tempoJogadoSegundos) && s.tempoJogadoSegundos >= 0
            ? s.tempoJogadoSegundos
            : 0;
        inicioSessaoAtivaMsRef.current = null;
        const mvSave = Boolean(s.modoVoo);
        modoVooAtivoRef.current = mvSave;
        setModoVooAtivo(mvSave);
        const energiaSave = mvSave ? 100 : s.energia;
        energiaRef.current = energiaSave;
        setEnergiaFP(energiaSave);

        const vidaRestaurada = s.vida ?? criarEstadoVidaInicial();
        vidaRef.current = vidaRestaurada;
        setVida(vidaRestaurada);

        const invRestaurado = s.inventario
          ? normalizarArcoEscudo(s.inventario)
          : {
              ...criarEstadoInventarioInicial(),
              fome: typeof s.fome === 'number' ? s.fome : 100,
              sono: typeof s.sono === 'number' ? s.sono : 100,
            };
        inventarioRef.current = invRestaurado;
        setInventario(invRestaurado);
        engine.definirArmaEquipada(obterArmaAtiva(invRestaurado).itemId);

        const bauRestaurado = Array.isArray(s.bau)
          ? normalizarSlotsBau(s.bau)
          : criarBauTesteInicial();
        bauRef.current = bauRestaurado;
        setBau(bauRestaurado);
        const extrasRestaurados: Record<string, Array<SlotInventario | null>> =
          s.bausExtras && typeof s.bausExtras === 'object'
            ? Object.fromEntries(
                Object.entries(s.bausExtras).map(([k, v]) => [
                  k,
                  Array.isArray(v) ? normalizarSlotsBau(v) : criarBauTesteInicial(),
                ]),
              )
            : {};
        bausExtrasRef.current = extrasRestaurados;
        setBausExtras(extrasRestaurados);
        bauAtivoIdRef.current = 'inicial';
        setBauAtivoId('inicial');

        const tochaRestaurada = s.tocha ?? TOCHA_INATIVA;
        tochaRef.current = tochaRestaurada;
        setTocha(tochaRestaurada);
        engine.definirTochaMaoEsquerda(tochaIluminando(tochaRestaurada));

        const sopaRestaurada = s.buffSopaRoxa ?? BUFF_SOPA_ROXA_INATIVO;
        buffSopaRoxaRef.current = sopaRestaurada;
        setBuffSopaRoxa(sopaRestaurada);
        engine.definirBuffSopaRoxa(buffSopaRoxaAtivo(sopaRestaurada));

        const geleiaRestaurada = s.buffGeleiaAmora ?? BUFF_GELEIA_AMORA_INATIVO;
        buffGeleiaAmoraRef.current = geleiaRestaurada;
        setBuffGeleiaAmora(geleiaRestaurada);
        engine.definirBuffGeleiaAmora(buffGeleiaAmoraAtivo(geleiaRestaurada));

        const minhocaRestaurada = s.buffMinhoca ?? BUFF_MINHOCA_INATIVO;
        buffMinhocaRef.current = minhocaRestaurada;
        setBuffMinhoca(minhocaRestaurada);
        engine.definirBuffMinhoca(buffMinhocaAtivo(minhocaRestaurada));

        const estoqueRestaurado = s.estoqueLojaLegumes ?? { dia: 1, comprados: {} };
        estoqueLojaLegumesRef.current = estoqueRestaurado;
        setEstoqueLojaLegumes(estoqueRestaurado);

        const mapaFornos: Record<string, EstadoFornoDados> = {};
        if (Array.isArray(s.fornos)) {
          for (const fn of s.fornos) {
            mapaFornos[fn.id] = {
              id: fn.id,
              filaRestante: fn.filaRestante,
              progressoMs: fn.progressoMs,
              prontos: fn.prontos,
              receitaId: fn.receitaId,
              prontosPorTipo: fn.prontosPorTipo,
            };
            engine.restaurarForno(fn.id, fn.x, fn.y, fn.z, fn.yaw, fn.filaRestante > 0);
          }
          contadorFornoRef.current = proximoIdNumerico('forno', Object.keys(mapaFornos));
        } else {
          contadorFornoRef.current = 1;
        }
        setFornos(mapaFornos);
        fornosRef.current = mapaFornos;
        setFornoAbertoId(null);

        const mapaForjas: Record<string, EstadoForjaDados> = {};
        if (Array.isArray(s.forjas)) {
          for (const fj of s.forjas) {
            mapaForjas[fj.id] = fj;
            engine.restaurarForja(fj.id, fj.tipo, fj.x, fj.y, fj.z, fj.yaw);
          }
          contadorForjaRef.current = proximoIdNumerico('forja', Object.keys(mapaForjas));
        } else {
          contadorForjaRef.current = 1;
        }
        setForjas(mapaForjas);
        forjasRef.current = mapaForjas;
        setForjaAbertoId(null);

        engine.importarConstrucaoSalva(s.construcao);
        engine.importarEstadoColeta({
          nodosEsgotados: s.nodosEsgotados,
          recursosChaoColetados: s.recursosChaoColetados,
          gramaColetada: s.gramaColetada,
          esqueletosPerigoColetados: s.esqueletosPerigoColetados,
        });
        setAlvoMira({ tipo: 'nenhum' });
        setBauAberto(false);
        setInventarioAberto(false);
        setHabilidadesAberto(false);
        const habLoad = s.habilidades ?? criarEstadoHabilidadesInicial();
        habilidadesRef.current = habLoad;
        setHabilidades(habLoad);
        const bencaosLoad = sanitizarEstadoBencaosAnjo(s.bencaosAnjo);
        bencaosAnjoRef.current = bencaosLoad;
        setBencaosAnjo(bencaosLoad);
        engine.definirMultDanoBencao(calcularBonusBencaosAnjo(bencaosLoad).multDanoPermanente);
        const evNoturnoLoad = sanitizarEstadoEventosNoturnos(s.eventoNoturno);
        eventoNoturnoRef.current = evNoturnoLoad;
        setEventoNoturno(evNoturnoLoad);
        engine.definirEventoNoturno(evNoturnoLoad);
        const evDiurnoLoad = sanitizarEstadoEventosDiurnos(s.eventoDiurno);
        eventoDiurnoRef.current = evDiurnoLoad;
        setEventoDiurno(evDiurnoLoad);
        const atqVilaLoad = sanitizarEstadoAtaqueVila(s.ataqueVila);
        ataqueVilaRef.current = atqVilaLoad;
        setAtaqueVilaHud(atqVilaLoad);
        setLojaMercadorAmaldicoadoAberta(false);
        setDialogoForasteiroAberto(false);
        atualizarSinalCeuPosEstradasRef.current = false;
        engine.definirTesteFrentePlacaAtivo(false);
        setModalDormirAberto(false);
        setDormindoNaTenda(false);
        setGaiolaAberta(null);
        setCavaloAberto(null);
        const cavMontadoLoad = s.cavaloMontado && s.cavaloMontado.selado ? s.cavaloMontado : null;
        cavaloMontadoRef.current = cavMontadoLoad;
        setCavaloMontado(cavMontadoLoad);
        setEnergiaCavaloFP(obterEnergiaCavalo(cavMontadoLoad));
        setEstadoMagia((e) => ({
          ...e,
          modoMontaria: Boolean(cavMontadoLoad),
          modoBarco: cavMontadoLoad ? false : e.modoBarco,
        }));
        setMenuFogueiraAberto(false);
        setDormindo(false);
        setFadeSono(0);
        setMensagemSono(null);
        setModoConstrucao(false);
        engine.definirModoConstrucao(false);
        engine.definirEstadoSonoAnim(0);

        const posMundoSaveX = s.posMundoX ?? (s.posX + origX + 0.5);
        const posMundoSaveZ = s.posMundoZ ?? (s.posZ + origZ + 0.5);
        const celulasSave = new Set<string>(s.celulasExploradas ?? []);
        revelarAreaExplorada(celulasSave, posMundoSaveX, posMundoSaveZ);
        celulasExploradasRef.current = celulasSave;
        setCelulasExploradas(new Set(celulasSave));
        setPosJogadorMapa({ x: posMundoSaveX, z: posMundoSaveZ, yaw: s.yaw ?? 0 });
        const marcadoresRestaurados = s.marcadoresMapa ?? [];
        marcadoresMapaRef.current = marcadoresRestaurados;
        setMarcadoresMapa(marcadoresRestaurados);
        setMapaExpandidoAberto(false);
        savePartesRef.current = { indice: 0, jogador: '', mundo: '', exploracao: '' };
        const biomaSave = BIOMAS_SELECIONAVEIS.find((b) => b.id === s.biomaId);
        const fallbackMundo = escolherSpawnJogador(res, biomaSave?.indice);
        engine.prepararAcampamentoDoSave(s.acampamento, {
          gx: fallbackMundo.spawn.x,
          gz: fallbackMundo.spawn.y,
        });
        engine.prepararVilaPrincipalDoSave(s.vilaPrincipal);
        engine.definirModoJogo(true);
        engine.sincronizarPosicaoMundo(posMundoSaveX, posMundoSaveZ, s.yaw);
        engine.restaurarCavaloMontadoFP(cavMontadoLoad);
        setEstadoFogueira(engine.obterEstadoFogueira());
        fogueirasAcesasMapRef.current.clear();
        setVersaoEstacoesVila((v) => v + 1);
        {
          const vPos = engine.obterPosicaoVilaMundo() ?? {
            mundoX: posMundoSaveX,
            mundoZ: posMundoSaveZ,
          };
          const estM =
            s.missoesEvento ??
            criarEstadoMissoesInicial(
              res.parametros.seed,
              vPos.mundoX,
              vPos.mundoZ,
              res.parametros,
              1,
              true,
            );
          const vilasSalvas = s.progressoVilas;
          const mapVilas: EstadoProgressoVilas = vilasSalvas
            ? { ...vilasSalvas }
            : {
                principal: criarProgressoVilaInicial(
                  'principal',
                  'Vila Principal',
                  res.parametros.seed,
                  vPos.mundoX,
                  vPos.mundoZ,
                  res.parametros,
                  estM,
                ),
              };
          if (!mapVilas.principal) {
            mapVilas.principal = criarProgressoVilaInicial(
              'principal',
              'Vila Principal',
              res.parametros.seed,
              vPos.mundoX,
              vPos.mundoZ,
              res.parametros,
              estM,
            );
          }
          const vilasMapaLoad = engine.obterTodasVilasMapa();
          for (const [vid, pv] of Object.entries(mapVilas)) {
            const m = pv.missao.missao;
            if (
              m &&
              (m.tipo === 'trazer_carne' || m.tipo === 'vender_loja' || m.tipo === 'coletar_argila_rio') &&
              !m.areaMapa
            ) {
              const infoV = vilasMapaLoad.find((vm) => vm.vilaId === vid);
              const reparada = garantirAreaMissaoColeta(
                m,
                res.parametros.seed,
                infoV?.mundoX ?? vPos.mundoX,
                infoV?.mundoZ ?? vPos.mundoZ,
                res.parametros,
              );
              mapVilas[vid] = { ...pv, missao: { ...pv.missao, missao: reparada } };
            }
          }
          progressoVilasRef.current = mapVilas;
          setProgressoVilas(mapVilas);
          missoesEventoRef.current = mapVilas.principal.missao;
          setMissoesEvento(mapVilas.principal.missao);
          const trabLoad = limparTrabalhosPlantacoesInvalidas(
            sanitizarTrabalhosFazendeiro(s.trabalhosFazendeiro),
            mapVilas,
          ).trabalhos;
          trabalhosFazendeiroRef.current = trabLoad;
          setTrabalhosFazendeiro(trabLoad);
          setDialogoMissaoAberto(false);
          setAjudanteDialogo(null);
          setAgricultorDialogoVilaId(null);
          setDialogoNecromanteAberto(false);
          setDialogoAnjoAberto(false);
        }
        agendarAberturaJogo(idReqInicio);
      } else if (pendente.tipo === 'novo') {
        const bioma = pendente.bioma;
        const mundo = escolherSpawnJogador(
          res,
          pendente.params.iniciarPertoCidadeCosteira ? undefined : bioma?.indice,
        );
        const cavSpawn = pendente.params.iniciarNaEntradaCaverna
          ? engine.obterPlanoCavernas()?.cavernaPrincipal ?? null
          : null;
        let spawnTileX = mundo.spawn.x;
        let spawnTileZ = mundo.spawn.y;
        let yawSpawnInicial: number | undefined;
        let campBaseGx = mundo.spawn.x;
        let campBaseGz = mundo.spawn.y;
        if (cavSpawn) {
          const sxCav = cavSpawn.entradaGx - cavSpawn.dirX * SPAWN_DIST_ENTRADA_CAVERNA - origX;
          const szCav = cavSpawn.entradaGz - cavSpawn.dirZ * SPAWN_DIST_ENTRADA_CAVERNA - origZ;
          if (sxCav >= 8 && sxCav < res.tamanho - 8 && szCav >= 8 && szCav < res.tamanho - 8) {
            spawnTileX = sxCav;
            spawnTileZ = szCav;
            yawSpawnInicial = Math.atan2(-cavSpawn.dirX, -cavSpawn.dirZ);
            // Mantém o acampamento inicial bem afastado/lateral à entrada e ao jogador
            campBaseGx = Math.max(
              14,
              Math.min(res.tamanho - 15, Math.round(sxCav - cavSpawn.dirX * 12 + cavSpawn.perpX * 16)),
            );
            campBaseGz = Math.max(
              14,
              Math.min(res.tamanho - 15, Math.round(szCav - cavSpawn.dirZ * 12 + cavSpawn.perpZ * 16)),
            );
          }
        }
        const sxClamped = Math.max(0, Math.min(res.tamanho - 1, spawnTileX));
        const szClamped = Math.max(0, Math.min(res.tamanho - 1, spawnTileZ));
        const biomaSpawn = LISTA_BIOMAS[res.bioma[szClamped * res.tamanho + sxClamped]];
        const infoBioma = pendente.params.iniciarPertoCidadeCosteira
          ? { id: biomaSpawn?.id ?? 'planicie', nome: biomaSpawn?.nome ?? 'Costa' }
          : bioma
            ? { id: bioma.id, nome: bioma.nome }
            : { id: biomaSpawn?.id ?? 'floresta_temperada', nome: biomaSpawn?.nome ?? 'Novo Mundo' };
        biomaAtualRef.current = infoBioma;
        setBiomaAtual(infoBioma);
        setHora(HORA_INICIAL_JOGO);
        horaRef.current = HORA_INICIAL_JOGO;
        engine.definirHora(HORA_INICIAL_JOGO);
        engine.definirHorasDecorridasMundo(0);
        const mvNovo = Boolean(pendente.modoVoo);
        modoVooAtivoRef.current = mvNovo;
        setModoVooAtivo(mvNovo);
        energiaRef.current = 100;
        setEnergiaFP(100);

        const vidaNova = criarEstadoVidaInicial();
        vidaRef.current = vidaNova;
        setVida(vidaNova);

        const invNovo: EstadoInventario = {
          ...criarEstadoInventarioInicial(),
          fome: 100,
          sono: 100,
        };
        inventarioRef.current = invNovo;
        setInventario(invNovo);
        engine.definirArmaEquipada(obterArmaAtiva(invNovo).itemId);

        const bauNovo = criarBauTesteInicial();
        bauRef.current = bauNovo;
        setBau(bauNovo);
        bausExtrasRef.current = {};
        setBausExtras({});
        bauAtivoIdRef.current = 'inicial';
        setBauAtivoId('inicial');

        tochaRef.current = TOCHA_INATIVA;
        setTocha(TOCHA_INATIVA);
        engine.definirTochaMaoEsquerda(false);

        buffSopaRoxaRef.current = BUFF_SOPA_ROXA_INATIVO;
        setBuffSopaRoxa(BUFF_SOPA_ROXA_INATIVO);
        engine.definirBuffSopaRoxa(false);

        buffGeleiaAmoraRef.current = BUFF_GELEIA_AMORA_INATIVO;
        setBuffGeleiaAmora(BUFF_GELEIA_AMORA_INATIVO);
        engine.definirBuffGeleiaAmora(false);

        buffMinhocaRef.current = BUFF_MINHOCA_INATIVO;
        setBuffMinhoca(BUFF_MINHOCA_INATIVO);
        engine.definirBuffMinhoca(false);

        const estoqueNovo: EstadoEstoqueLojaLegumes = { dia: 1, comprados: {} };
        estoqueLojaLegumesRef.current = estoqueNovo;
        setEstoqueLojaLegumes(estoqueNovo);

        contadorFornoRef.current = 1;
        contadorForjaRef.current = 1;
        setFornos({});
        fornosRef.current = {};
        setFornoAbertoId(null);
        setForjas({});
        forjasRef.current = {};
        setForjaAbertoId(null);
        setAlvoMira({ tipo: 'nenhum' });
        setBauAberto(false);
        setInventarioAberto(false);
        setHabilidadesAberto(false);
        const habNova = criarEstadoHabilidadesInicial();
        habilidadesRef.current = habNova;
        setHabilidades(habNova);
        setDialogoNecromanteAberto(false);
        setDialogoAnjoAberto(false);
        const bencaosNovas = criarEstadoBencaosAnjoInicial();
        bencaosAnjoRef.current = bencaosNovas;
        setBencaosAnjo(bencaosNovas);
        engine.definirMultDanoBencao(1);
        engine.definirTesteFrentePlacaAtivo(false);
        setModalDormirAberto(false);
        setDormindoNaTenda(false);
        setGaiolaAberta(null);
        setCavaloAberto(null);
        cavaloMontadoRef.current = null;
        setCavaloMontado(null);
        setEstadoMagia((e) => ({ ...e, modoMontaria: false, modoBarco: false }));
        setMenuFogueiraAberto(false);
        setEstadoFogueira(criarEstadoFogueiraInicial());
        setDormindo(false);
        setFadeSono(0);
        setModoConstrucao(false);
        engine.definirModoConstrucao(false);
        engine.definirEstadoSonoAnim(0);

        const spawnMundoX = spawnTileX + origX + 0.5;
        const spawnMundoZ = spawnTileZ + origZ + 0.5;
        const celulasNovas = new Set<string>();
        revelarAreaExplorada(celulasNovas, spawnMundoX, spawnMundoZ);
        celulasExploradasRef.current = celulasNovas;
        setCelulasExploradas(new Set(celulasNovas));
        setPosJogadorMapa({
          x: spawnMundoX,
          z: spawnMundoZ,
          yaw: yawSpawnInicial ?? engine.cameraFP.yaw,
        });
        marcadoresMapaRef.current = [];
        setMarcadoresMapa([]);
        setMapaExpandidoAberto(false);
        savePartesRef.current = { indice: 0, jogador: '', mundo: '', exploracao: '' };
        engine.prepararAcampamentoDoSave(null, {
          gx: campBaseGx,
          gz: campBaseGz,
        });
        engine.prepararVilaPrincipalDoSave(null);
        engine.definirModoJogo(true);
        engine.sincronizarPosicaoPrimeiraPessoa(spawnTileX, spawnTileZ, yawSpawnInicial);
        const posVila = engine.posicionarJogadorNaPracaVilaPrincipal();
        const spawnFinalX = posVila ? posVila.gx : spawnTileX;
        const spawnFinalZ = posVila ? posVila.gz : spawnTileZ;
        const yawFinal = posVila ? posVila.yaw : (yawSpawnInicial ?? engine.cameraFP.yaw);
        const posMundoFinalX = spawnFinalX + origX + 0.5;
        const posMundoFinalZ = spawnFinalZ + origZ + 0.5;
        revelarAreaExplorada(celulasNovas, posMundoFinalX, posMundoFinalZ);
        celulasExploradasRef.current = celulasNovas;
        setCelulasExploradas(new Set(celulasNovas));
        setPosJogadorMapa({
          x: posMundoFinalX,
          z: posMundoFinalZ,
          yaw: yawFinal,
        });
        const evNoturnoNovo = criarEstadoEventosNoturnosInicial();
        eventoNoturnoRef.current = evNoturnoNovo;
        setEventoNoturno(evNoturnoNovo);
        engine.definirEventoNoturno(evNoturnoNovo);
        const evDiurnoNovo = criarEstadoEventosDiurnosInicial();
        eventoDiurnoRef.current = evDiurnoNovo;
        setEventoDiurno(evDiurnoNovo);
        const atqVilaNovo = criarEstadoAtaqueVilaInicial();
        ataqueVilaRef.current = atqVilaNovo;
        setAtaqueVilaHud(atqVilaNovo);
        setLojaMercadorAmaldicoadoAberta(false);
        setDialogoForasteiroAberto(false);
        atualizarSinalCeuPosEstradasRef.current = false;
        const exploradosNovo = adicionarBiomaExplorado(
          [infoBioma.id],
          biomaSpawn?.id,
        );
        biomasExploradosRef.current = exploradosNovo;
        const desbloqueadosNovo = registrarBiomasDesbloqueados(exploradosNovo);
        biomasDesbloqueadosRef.current = desbloqueadosNovo;
        setBiomasDesbloqueados(new Set(desbloqueadosNovo));
        {
          const vPos = engine.obterPosicaoVilaMundo() ?? {
            mundoX: posMundoFinalX,
            mundoZ: posMundoFinalZ,
          };
          const estM = criarEstadoMissoesInicial(
            res.parametros.seed,
            vPos.mundoX,
            vPos.mundoZ,
            res.parametros,
            1,
            true,
          );
          const vPrincipal = criarProgressoVilaInicial(
            'principal',
            'Vila Principal',
            res.parametros.seed,
            vPos.mundoX,
            vPos.mundoZ,
            res.parametros,
            estM,
          );
          const mapVilas: EstadoProgressoVilas = { principal: vPrincipal };
          progressoVilasRef.current = mapVilas;
          setProgressoVilas(mapVilas);
          missoesEventoRef.current = estM;
          setMissoesEvento(estM);
          trabalhosFazendeiroRef.current = [];
          setTrabalhosFazendeiro([]);
          setDialogoMissaoAberto(false);
          setAjudanteDialogo(null);
          setAgricultorDialogoVilaId(null);
        }
        agendarAberturaJogo(idReqInicio);

        tempoJogadoBaseSegRef.current = 0;
        inicioSessaoAtivaMsRef.current = null;
        slotAtivoRef.current = pendente.slotIdx;
        setSlotAtivo(pendente.slotIdx);
        const novoSave: SaveLimpo = {
          parametros: res.parametros,
          biomaId: infoBioma.id,
          biomaNome: infoBioma.nome,
          biomasExplorados: exploradosNovo,
          posX: spawnFinalX,
          posZ: spawnFinalZ,
          yaw: yawFinal,
          horaDia: HORA_INICIAL_JOGO,
          horasDecorridas: 0,
          tempoJogadoSegundos: 0,
          energia: 100,
          atualizadoEm: Date.now(),
          vida: vidaNova,
          inventario: invNovo,
          bau: bauNovo,
          tocha: TOCHA_INATIVA,
          buffSopaRoxa: BUFF_SOPA_ROXA_INATIVO,
          buffGeleiaAmora: BUFF_GELEIA_AMORA_INATIVO,
          buffMinhoca: BUFF_MINHOCA_INATIVO,
          estoqueLojaLegumes: estoqueNovo,
          forjas: [],
          fornos: [],
          construcao: engine.exportarConstrucaoSalva(),
          fome: 100,
          sono: 100,
          celulasExploradas: Array.from(celulasNovas),
          marcadoresMapa: [],
          missoesEvento: missoesEventoRef.current,
          progressoVilas: progressoVilasRef.current,
          vilaPrincipal: engine.exportarVilaPrincipal(),
          acampamento: engine.exportarEstadoAcampamento(),
          cavaloMontado: null,
          modoVoo: mvNovo,
          bencaosAnjo: bencaosNovas,
          eventoNoturno: evNoturnoNovo,
          eventoDiurno: evDiurnoNovo,
          ataqueVila: atqVilaNovo,
          trabalhosFazendeiro: [],
        };
        gravarSaveSlot(pendente.slotIdx, novoSave);
        setSlotsSave((prev) => {
          const prox = [...prev];
          prox[pendente.slotIdx] = novoSave;
          return prox;
        });
      }
    };

    const executarFallback = (params: ParametrosGeracao, idRequisicao: number) => {
      if (timerFallback !== null) {
        window.clearTimeout(timerFallback);
      }
      timerFallback = window.setTimeout(() => {
        timerFallback = null;
        if (idRequisicao !== reqIdRef.current || !engineRef.current) return;
        try {
          const res = gerarIlhaCompleta(params, (fracao, etapaAtual) => {
            if (idRequisicao === reqIdRef.current) {
              setProgresso(fracao);
              setEtapa(etapaAtual);
            }
          });
          if (idRequisicao === reqIdRef.current) {
            aplicarResultado(res);
          }
        } catch (err) {
          if (idRequisicao === reqIdRef.current) {
            setGerando(false);
            setErro(err instanceof Error ? err.message : 'Falha ao gerar o mundo.');
          }
        }
      }, 0);
    };
    fallbackGeracaoRef.current = executarFallback;

    if (worker) {
      worker.onmessage = (ev: MessageEvent<MensagemDoWorker>) => {
        const msg = ev.data;
        if (msg.idRequisicao !== reqIdRef.current) return;
        if (msg.tipo === 'progresso') {
          setProgresso(msg.fracao);
          setEtapa(msg.etapa);
        } else if (msg.tipo === 'erro') {
          setGerando(false);
          setErro(msg.mensagem);
        } else if (msg.tipo === 'concluido') {
          aplicarResultado(msg.resultado);
        }
      };

      worker.onerror = (e) => {
        e.preventDefault();
        if (!workerRef.current || workerRef.current !== worker) return;
        try {
          worker.terminate();
        } catch {
          // ignora erro ao encerrar worker
        }
        workerRef.current = null;
        executarFallback(ultimoParamsRef.current, reqIdRef.current);
      };
    }

    // Dispara imediatamente a geração solicitada ao clicar em um bioma ou carregar save
    const pendenteInicial = carregarAposGeracaoRef.current;
    if (pendenteInicial) {
      solicitarGeracao(pendenteInicial.params);
    }

    return () => {
      reqIdRef.current += 1;
      if (timerFallback !== null) {
        window.clearTimeout(timerFallback);
        timerFallback = null;
      }
      if (timerAberturaJogo !== null) {
        window.clearTimeout(timerAberturaJogo);
        timerAberturaJogo = null;
      }
      if (timerFlashRef.current !== null) {
        window.clearTimeout(timerFlashRef.current);
        timerFlashRef.current = null;
      }
      if (timerAvisoRef.current !== null) {
        window.clearTimeout(timerAvisoRef.current);
        timerAvisoRef.current = null;
      }
      if (rafSonoRef.current !== null) {
        window.cancelAnimationFrame(rafSonoRef.current);
        rafSonoRef.current = null;
      }
      fallbackGeracaoRef.current = null;
      workerRef.current?.terminate();
      workerRef.current = null;
      engine.dispose();
      engineRef.current = null;
    };
  }, [sessao3DAtiva, tentativaEngine, mostrarAvisoHud, solicitarGeracao]);

  // Regenera +1 pixel a cada 4 s em corações vivos danificados (1..9), após 6 s sem levar dano
  useEffect(() => {
    if (tela !== 'jogando' || vida.morto) return;
    const id = window.setInterval(() => {
      if (mundoPausadoRef.current) return;
      const ef = obterEfeitosAdorno(inventarioRef.current.equipados.adorno);
      const intervalo = ef.regenVidaLenta ? INTERVALO_REGEN_VITAL_SEG : INTERVALO_REGEN_VIDA_SEG;
      // Veneno leve: 1 px a cada 2s quando desprotegido (encantamento Venenoso bloqueia tudo)
      if (venenoRef.current > 0) {
        if (ef.imunidadeVeneno) {
          venenoRef.current = 0;
          setVenenoRestanteSeg(0);
        } else {
          const prox = Math.max(0, venenoRef.current - 1);
          const aplicarTick = prox % 2 === 0;
          venenoRef.current = prox;
          setVenenoRestanteSeg(prox);
          if (aplicarTick) {
            setVida((atual) => (atual.morto ? atual : aplicarDanoVida(atual, 1, 'Veneno')));
            return;
          }
        }
      }
      // Clima por bioma: frio (protegido por Ígneo, Manto da Neve, Tenda, Buff ou Sangue Ártico) ou calor (protegido por Gélido, Buff ou Filho do Sol)
      const ehNoite = horaRef.current < 6 || horaRef.current >= 18;
      const clima = classificarClimaBioma(biomaAtualRef.current.id, ehNoite);
      const mantoNeve = inventarioRef.current.equipados.armadura === 'manto_neve';
      const protFrioCul = estadoCulinariaRef.current.protegeFrioSeg > 0;
      const protCalorCul = estadoCulinariaRef.current.protegeCalorSeg > 0;
      const pertoTenda = engineRef.current?.estaPertoDeTenda() ?? false;
      const multClimaEnergia = modoVooAtivoRef.current
        ? 1
        : calcularMultiplicadorCustoEnergiaClima({
            clima,
            protegidoFrioItem: ef.protegeFrio || mantoNeve || protFrioCul || pertoTenda,
            protegidoCalorItem: ef.protegeCalor || protCalorCul,
            frioReducaoPenalidade: bonusHabilidadesRef.current.frioReducaoPenalidade,
            calorReducaoPenalidade: bonusHabilidadesRef.current.calorReducaoPenalidade,
          });
      engineRef.current?.definirCustoEnergiaClimaMult(multClimaEnergia);
      if (multClimaEnergia > 1) {
        const fatorDreno = (multClimaEnergia - 1) / 0.5;
        engineRef.current?.adicionarEnergia(-1.2 * fatorDreno);
      }
      setVida((atual) =>
        regenerarVidaSegundo(
          atual,
          intervalo,
          ef.vidaMaxBonus + calcularBonusBencaosAnjo(bencaosAnjoRef.current).vidaBonusPermanente,
        ),
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [tela, vida.morto]);

  // Avança a queima dos fornos ativos e filas das bancadas/forjas (2s/produção)
  useEffect(() => {
    if (tela !== 'jogando') return;
    let ultimo = performance.now();
    const id = window.setInterval(() => {
      const agora = performance.now();
      if (mundoPausadoRef.current) {
        ultimo = agora;
        return;
      }
      const dt = Math.min(500, Math.max(0, agora - ultimo));
      ultimo = agora;

      const atual = fornosRef.current;
      const ids = Object.keys(atual);
      let mudou = false;
      const proximo: Record<string, EstadoFornoDados> = { ...atual };

      const dtEstacoes = dt * bonusHabilidadesRef.current.construcaoVelMult;

      for (let i = 0; i < ids.length; i++) {
        const fid = ids[i];
        const f = atual[fid];
        if (f.filaRestante <= 0) continue;

        mudou = true;
        let progressoMs = f.progressoMs + dtEstacoes;
        let filaRestante = f.filaRestante;
        let prontos = f.prontos;
        const rId: ReceitaFornoSimplesId = f.receitaId ?? 'tijolo_argila';
        const prontosPorTipo: Partial<Record<ReceitaFornoSimplesId, number>> = {
          ...(f.prontosPorTipo ?? (f.prontos > 0 ? { tijolo_argila: f.prontos } : {})),
        };

        while (progressoMs >= TEMPO_PRODUCAO_ESTACAO_MS && filaRestante > 0) {
          progressoMs -= TEMPO_PRODUCAO_ESTACAO_MS;
          filaRestante -= 1;
          prontos += 1;
          prontosPorTipo[rId] = (prontosPorTipo[rId] ?? 0) + 1;
        }
        if (filaRestante <= 0) {
          progressoMs = 0;
          engineRef.current?.definirFornoAtivo(fid, false);
        }
        proximo[fid] = { ...f, filaRestante, progressoMs, prontos, receitaId: rId, prontosPorTipo };
      }

      if (mudou) {
        fornosRef.current = proximo;
        setFornos(proximo);
      }

      const atualForjas = forjasRef.current;
      const forjaIds = Object.keys(atualForjas);
      let mudouForjas = false;
      const proxForjas: Record<string, EstadoForjaDados> = { ...atualForjas };

      for (let i = 0; i < forjaIds.length; i++) {
        const fjid = forjaIds[i];
        const fj = atualForjas[fjid];
        if ((fj.filaRestante ?? 0) <= 0) continue;
        const av = avancarFilaEstacao(
          {
            ...fj,
            filaRestante: fj.filaRestante ?? 0,
            progressoMs: fj.progressoMs ?? 0,
          },
          dtEstacoes,
        );
        if (av.mudou) {
          mudouForjas = true;
          proxForjas[fjid] = av.estacao;
        }
      }

      if (mudouForjas) {
        forjasRef.current = proxForjas;
        setForjas(proxForjas);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [tela]);

  // Informa o motor quando o jogador morre ou renasce e trava input durante modais/sono
  useEffect(() => {
    engineRef.current?.definirJogadorMorto(vida.morto);
  }, [vida.morto]);

  useEffect(() => {
    if (vida.morto && cavaloMontadoRef.current) {
      desmontarCavaloAtual(true);
    }
    if (vida.morto) {
      setLojaMercadorAmaldicoadoAberta(false);
      setDialogoForasteiroAberto(false);
      const evDia = eventoDiurnoRef.current;
      if (evDia.maldicaoAtiva && evDia.cacadorSpawnado && !evDia.cacadorEncerrado) {
        engineRef.current?.removerCacadorAmaldicoado();
        const conf = confiscarItensCompradosMercador(
          inventarioRef.current,
          evDia.itensComprados,
        );
        if (conf.confiscados.length > 0) {
          inventarioRef.current = conf.inv;
          setInventario(conf.inv);
        }
        const proxEv: EstadoEventosDiurnos = {
          ...evDia,
          maldicaoAtiva: false,
          cacadorEncerrado: true,
        };
        eventoDiurnoRef.current = proxEv;
        setEventoDiurno(proxEv);
        mostrarAvisoHud(
          conf.confiscados.length > 0
            ? `O Caçador Amaldiçoado cobrou a dívida e levou ${conf.confiscados.length} ${conf.confiscados.length === 1 ? 'item comprado' : 'itens comprados'}.`
            : 'O Caçador Amaldiçoado desapareceu após sua morte.',
        );
      }
    }
  }, [vida.morto, desmontarCavaloAtual, mostrarAvisoHud]);

  useEffect(() => {
    const travado =
      inventarioAberto ||
      habilidadesAberto ||
      menuPausaAberto ||
      bauAberto ||
      lojaVilaAberto ||
      lojaMercadorAmaldicoadoAberta ||
      dialogoForasteiroAberto ||
      dialogoMissaoAberto ||
      ajudanteDialogo !== null ||
      agricultorDialogoVilaId !== null ||
      dialogoNecromanteAberto ||
      dialogoAnjoAberto ||
      fornoAbertoId !== null ||
      forjaAbertoId !== null ||
      modalDormirAberto ||
      gaiolaAberta !== null ||
      cavaloAberto !== null ||
      menuFogueiraAberto ||
      mapaExpandidoAberto ||
      dormindo ||
      gerando ||
      vida.morto;
    const mundoPausado =
      inventarioAberto ||
      habilidadesAberto ||
      menuPausaAberto ||
      bauAberto ||
      lojaVilaAberto ||
      lojaMercadorAmaldicoadoAberta ||
      dialogoForasteiroAberto ||
      dialogoMissaoAberto ||
      ajudanteDialogo !== null ||
      agricultorDialogoVilaId !== null ||
      dialogoNecromanteAberto ||
      dialogoAnjoAberto ||
      modalDormirAberto ||
      gaiolaAberta !== null ||
      cavaloAberto !== null ||
      mapaExpandidoAberto ||
      dormindo ||
      gerando ||
      vida.morto;
    mundoPausadoRef.current = mundoPausado;
    engineRef.current?.definirBloqueadoInput(travado);
    engineRef.current?.definirMundoPausado(mundoPausado);
    if (travado) {
      engineRef.current?.sairPointerLock();
    }
  }, [
    inventarioAberto,
    habilidadesAberto,
    menuPausaAberto,
    bauAberto,
    lojaVilaAberto,
    lojaMercadorAmaldicoadoAberta,
    dialogoForasteiroAberto,
    dialogoMissaoAberto,
    ajudanteDialogo,
    agricultorDialogoVilaId,
    dialogoNecromanteAberto,
    dialogoAnjoAberto,
    fornoAbertoId,
    forjaAbertoId,
    modalDormirAberto,
    gaiolaAberta,
    cavaloAberto,
    menuFogueiraAberto,
    mapaExpandidoAberto,
    dormindo,
    gerando,
    vida.morto,
  ]);

  useEffect(() => {
    if (bauAberto) {
      engineRef.current?.definirBauAberto(true, bauAtivoId);
    } else if (inventarioAberto && bauProximoInvId) {
      engineRef.current?.definirBauAberto(true, bauProximoInvId);
    } else {
      engineRef.current?.definirBauAberto(false, bauAtivoId);
    }
  }, [bauAberto, bauAtivoId, inventarioAberto, bauProximoInvId]);

  const armaAtivaId = useMemo(() => obterArmaAtiva(inventario).itemId, [inventario]);
  const arcoAtivo = ehArmaDuasMaos(armaAtivaId);
  useEffect(() => {
    engineRef.current?.definirArmaEquipada(armaAtivaId);
  }, [armaAtivaId]);
  useEffect(() => {
    if (!arcoAtivo) return;
    if (tochaRef.current.equipada && tochaRef.current.acesa) {
      const apagada = { ...tochaRef.current, acesa: false };
      tochaRef.current = apagada;
      setTocha(apagada);
    }
  }, [arcoAtivo]);

  useEffect(() => {
    engineRef.current?.definirEnergiaMax(atributos.estaminaMax);
  }, [atributos.estaminaMax]);

  // Sincroniza opções gráficas, céu e streaming no engine
  useEffect(() => { engineRef.current?.definirQualidade(qualidade); }, [qualidade]);
  useEffect(() => { engineRef.current?.definirCicloAutomatico(cicloAutomatico); }, [cicloAutomatico]);
  useEffect(() => {
    engineRef.current?.definirParametrosStreaming(
      raioRenderChunks,
      PARAMETROS_PADRAO.uploadsPorFrame ?? 2,
      raioPreModeloChunks,
    );
  }, [raioRenderChunks, raioPreModeloChunks]);

  const curarVidaJogador = useCallback((quantidade: number) => {
    if (quantidade <= 0) return;
    setVida((atual) => (atual.morto ? atual : curarVidaEstado(atual, quantidade)));
  }, []);

  const consumirPorId = useCallback((
    itemId: TipoItemId | null,
    opcoes?: { preferirSlotMochila?: number; preferirSlotBarra?: 0 | 1 | 2 | 3 },
  ) => {
    if (!itemId) return;
    const bhCons = bonusHabilidadesRef.current;
    const res = consumirItemAtivo(inventarioRef.current, itemId, {
      ...opcoes,
      multFome: bhCons.comidaRestauraMult,
    });
    if (!res.consumiu || !res.def) return;
    inventarioRef.current = res.inv;
    setInventario(res.inv);
    if (res.def.energiaRestaura) {
      engineRef.current?.adicionarEnergia(Math.round(res.def.energiaRestaura * bhCons.comidaRestauraMult));
    }
    if (bhCons.banquete && res.def.fomeAlivio) {
      const alivioSono = Math.max(
        4,
        Math.round(res.def.fomeAlivio * 0.45 * bhCons.banqueteSonoMult),
      );
      setInventario((prev) => ({ ...prev, sono: Math.min(100, prev.sono + alivioSono) }));
    }
    if (itemId === 'sopa_cogumelo_roxa') {
      setBuffSopaRoxa(ativarBuffSopaRoxa());
      engineRef.current?.definirBuffSopaRoxa(true);
      mostrarAvisoHud('Sopa de Cogumelo Roxa: -50% de energia em trabalhos de madeira e pedra por 5:00');
    }
    if (itemId === 'geleia_amora') {
      setBuffGeleiaAmora(ativarBuffGeleiaAmora());
      engineRef.current?.definirBuffGeleiaAmora(true);
      mostrarAvisoHud('Geleia de amora: energia regenera 2× mais rápido por 1:00');
    }
    if (itemId === 'minhoca') {
      setBuffMinhoca(ativarBuffMinhoca());
      engineRef.current?.definirBuffMinhoca(true);
      mostrarAvisoHud('Minhoca: pesca começa em 20% por 1:00');
    }
    if (itemId === 'pocao_regeneracao') {
      setEstadoMagia((e) => ({ ...e, regeneracaoSeg: DURACOES_ALQUIMIA_SEG.regeneracao }));
      mostrarAvisoHud('Poção de Regeneração: regenerando vida por 1:00.');
    } else if (itemId === 'antidoto') {
      venenoRef.current = 0;
      setVenenoRestanteSeg(0);
      mostrarAvisoHud('Antídoto consumido: veneno curado!');
    } else if (itemId === 'pocao_visao_noturna') {
      setEstadoMagia((e) => ({ ...e, visaoNoturnaSeg: DURACOES_ALQUIMIA_SEG.visaoNoturna }));
      mostrarAvisoHud('Visão Noturna ativa por 5:00.');
    } else if (itemId === 'pocao_invisibilidade') {
      setEstadoMagia((e) => ({ ...e, invisibilidadeSeg: DURACOES_ALQUIMIA_SEG.invisibilidade }));
      mostrarAvisoHud('Invisibilidade ativa por 1:00 (atacar cancela).');
    } else if (itemId === 'pocao_forca') {
      setEstadoMagia((e) => ({ ...e, forcaSeg: DURACOES_ALQUIMIA_SEG.forca }));
      mostrarAvisoHud('Poção de Força: +8 de dano por 5:00.');
    } else if (itemId === 'pocao_pele_pedra') {
      setEstadoMagia((e) => ({ ...e, pelePedraSeg: DURACOES_ALQUIMIA_SEG.pelePedra }));
      mostrarAvisoHud('Poção de Pele de Pedra: +12 de proteção por 5:00.');
    } else if (itemId === 'pocao_purificadora') {
      const qtd = engineRef.current?.purificarCriaturasProximas(28) ?? 0;
      mostrarAvisoHud(
        qtd > 0
          ? `Poção Purificadora: ${qtd} criatura(s) corrompida(s) purificada(s) (+20 vida)!`
          : 'Poção Purificadora lançada (+20 vida; nenhuma criatura corrompida próxima).',
      );
    } else if (itemId === 'bomba_fogo') {
      const r = engineRef.current?.executarEfeitoAreaMagico(5.5, 28, {
        queimaSeg: 4,
        corParticula: 0xf97316,
      });
      mostrarAvisoHud(
        r && r.acertou > 0
          ? `Bomba de Fogo atingiu ${r.acertou} inimigo(s)!`
          : 'Bomba de Fogo explodiu!',
      );
    }
    const rCul = aplicarBuffCulinario(estadoCulinariaRef.current, itemId);
    if (rCul.estado !== estadoCulinariaRef.current) {
      estadoCulinariaRef.current = rCul.estado;
      setEstadoCulinaria(rCul.estado);
    }
    if (rCul.ativarGeleiaEnergiaSeg) {
      setBuffGeleiaAmora((prev) => ({
        restanteSeg: Math.max(prev.restanteSeg, rCul.ativarGeleiaEnergiaSeg!),
      }));
      engineRef.current?.definirBuffGeleiaAmora(true);
    }
    if (rCul.ativarSopaTrabalhoSeg) {
      setBuffSopaRoxa((prev) => ({
        restanteSeg: Math.max(prev.restanteSeg, rCul.ativarSopaTrabalhoSeg!),
      }));
      engineRef.current?.definirBuffSopaRoxa(true);
    }
    if (rCul.ativarMinhocaPescaSeg) {
      setBuffMinhoca((prev) => ({
        restanteSeg: Math.max(prev.restanteSeg, rCul.ativarMinhocaPescaSeg!),
      }));
      engineRef.current?.definirBuffMinhoca(true);
    }
    if (rCul.purificarCorrupcao) {
      engineRef.current?.purificarCriaturasProximas(18);
      venenoRef.current = 0;
      setVenenoRestanteSeg(0);
    }
    if (rCul.danoDireto && rCul.danoDireto > 0) {
      const dmg = rCul.danoDireto;
      setVida((atual) => (atual.morto ? atual : aplicarDanoVida(atual, dmg, 'fome')));
      setFlashDano(true);
      if (timerFlashRef.current !== null) window.clearTimeout(timerFlashRef.current);
      timerFlashRef.current = window.setTimeout(() => {
        setFlashDano(false);
        timerFlashRef.current = null;
      }, 220);
    }
    if (rCul.aviso) {
      mostrarAvisoHud(rCul.aviso);
    }
    if (itemId === 'mapa_tesouro') {
      const bonusMoedas = adicionarItemNaMochila(res.inv, 'moeda', 35);
      inventarioRef.current = bonusMoedas.inv;
      setInventario(bonusMoedas.inv);
      mostrarAvisoHud('Mapa do Tesouro decifrado: você encontrou +35 moedas!');
    } else if (itemId === 'bola_cristal') {
      mostrarAvisoHud('Bola de Cristal ativada: siga a energia sombria no mapa até o Cristal!');
    } else if (itemId === 'obelisco_retorno') {
      const vPos = engineRef.current?.obterPosicaoVilaMundo();
      curarVidaJogador(15);
      engineRef.current?.adicionarEnergia(100);
      mostrarAvisoHud(
        vPos
          ? `Obelisco ativado! Direção da vila: (${Math.round(vPos.mundoX)}, ${Math.round(vPos.mundoZ)}).`
          : 'Obelisco de Retorno ativado: vida e energia restauradas!',
      );
    }
    const cura = res.def.vidaRestaura ?? 0;
    if (cura > 0) {
      curarVidaJogador(cura);
    }
  }, [curarVidaJogador, mostrarAvisoHud]);

  const lancarFeitico = useCallback((idx: 0 | 1 | 2) => {
    const inv = inventarioRef.current;
    const armaId = obterArmaAtiva(inv).itemId;
    if (!ehCajadoItem(armaId)) {
      tocarSfxUi('denied');
      mostrarAvisoHud('Equipe um cajado para lançar feitiços.');
      return;
    }
    const feiticoId = inv.feiticosBarra?.[idx] ?? null;
    if (!feiticoId) {
      tocarSfxUi('denied');
      mostrarAvisoHud(`Slot de feitiço ${idx + 1} vazio. Equipe um feitiço no inventário.`);
      return;
    }
    const defF = DEFINICOES_FEITICOS[feiticoId];
    if (!defF) return;
    const rem = estadoMagiaRef.current.recargasFeiticos[feiticoId] ?? 0;
    if (rem > 0.05) {
      tocarSfxUi('denied');
      mostrarAvisoHud(`${defF.nome} em recarga (${Math.ceil(rem)}s).`);
      return;
    }
    const encAtivo = obterEncantoArmaAtiva(inv);
    const bh = bonusHabilidadesRef.current;
    const ehFogoGelo = feiticoId === 'feitico_bola_fogo' || feiticoId === 'feitico_lanca_gelo';
    const custoBase = calcularCustoEnergiaFeitico(feiticoId, inv.equipados.adorno, encAtivo);
    const custo = Math.max(
      1,
      Math.round(custoBase * bh.custoTodosFeiticosMult * (ehFogoGelo ? bh.custoFogoGeloMult : 1)),
    );
    const eng = engineRef.current;
    if (!eng || !eng.consumirEnergiaFeitico(custo)) {
      tocarSfxUi('denied');
      mostrarAvisoHud(`Energia insuficiente para ${defF.nome} (${custo}).`);
      return;
    }
    if (estadoMagiaRef.current.invisibilidadeSeg > 0 && defF.danoBase > 0) {
      setEstadoMagia((e) => ({ ...e, invisibilidadeSeg: 0 }));
    }
    const ehNoiteFeitico = horaRef.current < 6 || horaRef.current >= 18;
    const temAltarLunar = contarItemNaMochila(inv, 'altar_lunar') > 0;
    const multRecPasso = feiticoId === 'feitico_passo_sombrio' ? bh.passoSombrioCooldownMult : 1;
    const recarga =
      calcularRecargaFeitico(feiticoId, encAtivo) *
      (temAltarLunar && ehNoiteFeitico ? 0.5 : 1) *
      bh.recargaFeiticosMult *
      multRecPasso;
    const danoMagico = obterDanoMagicoCajado(armaId);
    setInventario((prev) => ({ ...prev, feiticoAtivoIdx: idx }));
    setEstadoMagia((e) => ({
      ...e,
      recargasFeiticos: { ...e.recargasFeiticos, [feiticoId]: recarga },
    }));
    tocarSfxUi('equip');

    if (feiticoId === 'feitico_bola_fogo') {
      const r = eng.executarEfeitoAreaMagico(
        (defF.alcanceRaio ?? 4.5) * bh.raioFogoGeloMult,
        defF.danoBase + danoMagico,
        {
          queimaSeg: 3,
          corParticula: 0xf97316,
        },
      );
      mostrarAvisoHud(`Bola de Fogo! (${r.acertou} atingido(s))`);
    } else if (feiticoId === 'feitico_lanca_gelo') {
      const r = eng.executarEfeitoAreaMagico(
        (defF.alcanceRaio ?? 5) * bh.raioFogoGeloMult,
        defF.danoBase + danoMagico,
        {
          lentoSeg: defF.duracaoSeg ?? 4,
          corParticula: 0x38bdf8,
        },
      );
      mostrarAvisoHud(`Lança de Gelo! (${r.acertou} atingido(s))`);
    } else if (feiticoId === 'feitico_cura') {
      const cura = Math.round(20 * bh.curaFeiticoMult);
      curarVidaJogador(cura);
      mostrarAvisoHud(`Cura arcana: +${cura} de vida!`);
    } else if (feiticoId === 'feitico_luz_guia') {
      setEstadoMagia((e) => ({ ...e, luzGuiaSeg: defF.duracaoSeg ?? 45 }));
      mostrarAvisoHud('Luz Guia ativa por 45s (ilumina e revela rastros).');
    } else if (feiticoId === 'feitico_raizes') {
      const durRaizes = Math.round((defF.duracaoSeg ?? 3) * bh.raizesDuracaoMult * 10) / 10;
      const r = eng.executarEfeitoAreaMagico(defF.alcanceRaio ?? 6, 0, {
        presoSeg: durRaizes,
        corParticula: 0x22c55e,
      });
      mostrarAvisoHud(`Raízes prenderam ${r.acertou} inimigo(s) por ${durRaizes}s!`);
    } else if (feiticoId === 'feitico_passo_sombrio') {
      eng.executarPassoSombrio(7);
      mostrarAvisoHud('Passo Sombrio!');
    } else if (feiticoId === 'feitico_escudo_arcano') {
      setEstadoMagia((e) => ({ ...e, escudoArcanoSeg: defF.duracaoSeg ?? 8 }));
      mostrarAvisoHud('Escudo Arcano ativado!');
    } else if (feiticoId === 'feitico_erguer_pedra') {
      const resAdd = adicionarItemNaMochila(inventarioRef.current, 'bloco_pedra', 1);
      inventarioRef.current = resAdd.inv;
      setInventario(resAdd.inv);
      mostrarAvisoHud('Erguer Pedra: +1 Tijolo de pedra adicionado à mochila.');
    }
  }, [curarVidaJogador, mostrarAvisoHud]);

  const usarExploracao = useCallback((itemId: TipoItemId) => {
    const eng = engineRef.current;
    const multExp = bonusHabilidadesRef.current.exploradorMult;
    if (itemId === 'bussola') {
      const candidatos: Array<{ nome: string; mundoX: number; mundoZ: number }> = marcadoresMapa.map(
        (m) => ({ nome: m.nome, mundoX: m.mundoX, mundoZ: m.mundoZ }),
      );
      if (eng) {
        const alcPoi = Math.round(450 * multExp);
        for (const v of eng.obterTodasVilasMapa()) {
          candidatos.push({ nome: v.nome, mundoX: v.mundoX, mundoZ: v.mundoZ });
        }
        for (const c of eng.obterTodasCidadesMapa()) {
          candidatos.push({ nome: c.nome, mundoX: c.mundoX, mundoZ: c.mundoZ });
        }
        for (const ab of eng.obterTodosAcampamentosBandidosMapa()) {
          candidatos.push({ nome: 'Acampamento de Bandidos', mundoX: ab.mundoX, mundoZ: ab.mundoZ });
        }
        const ruina = eng.obterVilarejoRuinasMapa();
        if (ruina) {
          candidatos.push({ nome: 'Vilarejo em Ruínas', mundoX: ruina.mundoX, mundoZ: ruina.mundoZ });
        }
        candidatos.sort(
          (a, b) =>
            Math.hypot(a.mundoX - posJogadorMapa.x, a.mundoZ - posJogadorMapa.z) -
            Math.hypot(b.mundoX - posJogadorMapa.x, b.mundoZ - posJogadorMapa.z),
        );
        const filtrado = candidatos.find((c) => {
          const d = Math.hypot(c.mundoX - posJogadorMapa.x, c.mundoZ - posJogadorMapa.z);
          return d >= 8 && d <= alcPoi;
        });
        const ref = filtrado ?? marcadoresMapa[0] ?? null;
        const tx = ref ? ref.mundoX : 0;
        const tz = ref ? ref.mundoZ : 0;
        const dx = tx - posJogadorMapa.x;
        const dz = tz - posJogadorMapa.z;
        const dist = Math.round(Math.hypot(dx, dz));
        const ang = Math.atan2(dx, -dz) * (180 / Math.PI);
        const dirs = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
        const dir = dirs[((Math.round(ang / 45) % 8) + 8) % 8];
        mostrarAvisoHud(`Bússola: ${ref ? ref.nome : 'Origem'} a ${dist} tiles (${dir}).`);
      } else {
        const ref = marcadoresMapa[0];
        const tx = ref ? ref.mundoX : 0;
        const tz = ref ? ref.mundoZ : 0;
        const dx = tx - posJogadorMapa.x;
        const dz = tz - posJogadorMapa.z;
        const dist = Math.round(Math.hypot(dx, dz));
        const ang = Math.atan2(dx, -dz) * (180 / Math.PI);
        const dirs = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
        const dir = dirs[((Math.round(ang / 45) % 8) + 8) % 8];
        mostrarAvisoHud(`Bússola: ${ref ? ref.nome : 'Origem'} a ${dist} tiles (${dir}).`);
      }
    } else if (itemId === 'luneta') {
      if (!eng) return;
      const distLuneta = Math.round(42 * multExp);
      const raioLuneta = Math.round(34 * multExp);
      const alvo = eng.obterAlvoLuneta(distLuneta);
      const mudou = revelarAreaExplorada(celulasExploradasRef.current, alvo.mundoX, alvo.mundoZ, raioLuneta);
      if (mudou) setCelulasExploradas(new Set(celulasExploradasRef.current));
      mostrarAvisoHud('Luneta: horizonte observado e área revelada no mapa!');
    } else if (itemId === 'corda_gancho') {
      if (!eng) return;
      if (eng.cameraFP.estaEmGancho()) {
        mostrarAvisoHud('Suba até o topo com W antes de lançar outro gancho.');
        return;
      }
      if (!eng.executarCordaGancho()) {
        tocarSfxUi('denied');
        mostrarAvisoHud('Mire em um tile ou parede a até 10 tiles para travar o gancho.');
        return;
      }
      origemGanchoRef.current = { tipo: 'mochila' };
      setInventarioAberto(false);
      mostrarAvisoHud('Gancho travado! Segure W para subir pela corda.');
    } else if (itemId === 'barco') {
      if (cavaloMontadoRef.current || estadoMagiaRef.current.modoMontaria) {
        desmontarCavaloAtual(true);
      }
      setEstadoMagia((e) => {
        const prox = !e.modoBarco;
        mostrarAvisoHud(prox ? 'Barco pronto: navegação mais rápida!' : 'Barco guardado.');
        return { ...e, modoBarco: prox, modoMontaria: false };
      });
    } else if (itemId === 'sela') {
      if (estadoMagiaRef.current.modoMontaria) {
        desmontarCavaloAtual();
      } else {
        tocarSfxUi('denied');
        mostrarAvisoHud(
          'Amarre um cavalo com corda, alimente-o com maçãs por 3 dias e clique nele para colocar a sela.',
        );
      }
    }
  }, [desmontarCavaloAtual, marcadoresMapa, posJogadorMapa.x, posJogadorMapa.z, mostrarAvisoHud]);

  const alternarArmaAB = useCallback(() => {
    setInventario((prev) => alternarArmaABLogica(prev));
  }, []);

  const selecionarArmaSlot = useCallback((idx: IndiceSlotArma) => {
    setInventario((prev) => selecionarSlotArmaLogica(prev, idx));
  }, []);

  const selecionarConsumivel = useCallback((idx: 0 | 1 | 2 | 3) => {
    setInventario((prev) => ({
      ...prev,
      consumivelAtivoIdx: idx,
    }));
  }, []);

  /** Envia ao motor 3D o item atualmente selecionado nos atalhos de construção (ou null se vazio). */
  const sincronizarItemModoConstrucao = useCallback((inv: EstadoInventario) => {
    if (!modoConstrucaoRef.current) return;
    engineRef.current?.definirTipoConstrucao(obterItemConstrucaoAtivo(inv));
  }, []);

  const selecionarConstrucao = useCallback((idx: IndiceConstrucao, _tipo: TipoItemId) => {
    const inv = selecionarAtalhoConstrucao(inventarioRef.current, idx);
    inventarioRef.current = inv;
    setInventario(inv);
    setModoConstrucao(true);
    engineRef.current?.definirModoConstrucao(true, obterItemConstrucaoAtivo(inv));
  }, []);

  const alternarModoConstrucao = useCallback(() => {
    const proximo = !modoConstrucaoRef.current;
    const inv = limparAtalhosConstrucaoSemEstoque(inventarioRef.current);
    inventarioRef.current = inv;
    setInventario(inv);
    setModoConstrucao(proximo);
    engineRef.current?.definirModoConstrucao(proximo, obterItemConstrucaoAtivo(inv));
  }, []);

  const handleCriarItem = useCallback((receita: ReceitaFabricacao): { ok: boolean; erro?: string } => {
    const res = fabricarReceitaManual(inventarioRef.current, receita, {
      custoZero: modoVooAtivoRef.current,
    });
    if (!res.ok) {
      tocarSfxUi('denied');
      return { ok: false, erro: res.erro };
    }
    tocarSfxUi('craft');
    inventarioRef.current = res.inv;
    setInventario(res.inv);
    return { ok: true };
  }, []);

  /** "Equipar na construção": o item vai para um atalho de construção e é posicionado pelo modo construção (C). */
  const handleEquiparConstrucaoSlot = useCallback((slotIdx: number) => {
    const res = equiparConstrucaoDaMochila(inventarioRef.current, slotIdx);
    if (!res.ok) {
      tocarSfxUi('denied');
      mostrarAvisoHud(res.erro ?? 'Não foi possível equipar na construção');
      return;
    }
    tocarSfxUi('equip');
    inventarioRef.current = res.inv;
    setInventario(res.inv);
    const id = res.slot !== undefined ? res.inv.construcaoBarra[res.slot] : null;
    const nome = id ? CATALOGO_ITENS[id].nome : 'Item';
    mostrarAvisoHud(
      res.jaEquipado
        ? `${nome} já está no atalho de construção. Aperte C para posicionar.`
        : `${nome} equipado no atalho de construção ${(res.slot ?? 0) + 1}. Aperte C para posicionar.`,
    );
  }, [mostrarAvisoHud]);

  const handleDesequiparConstrucao = useCallback((idx: IndiceConstrucao) => {
    const atual = inventarioRef.current;
    const proximo = desequiparConstrucao(atual, idx);
    if (proximo === atual) {
      if (atual.construcaoBarra[idx]) {
        tocarSfxUi('denied');
        mostrarAvisoHud('Mochila cheia para desequipar este item de construção.');
      }
      return;
    }
    tocarSfxUi('equip');
    inventarioRef.current = proximo;
    setInventario(proximo);
    sincronizarItemModoConstrucao(proximo);
  }, [mostrarAvisoHud, sincronizarItemModoConstrucao]);

  const handleDesequiparConsumivel = useCallback((idx: 0 | 1 | 2 | 3) => {
    const atual = inventarioRef.current;
    const proximo = desequiparConsumivel(atual, idx);
    if (proximo === atual) {
      if (atual.consumiveisBarra[idx]) {
        tocarSfxUi('denied');
        mostrarAvisoHud('Mochila cheia para desequipar este consumível.');
      }
      return;
    }
    tocarSfxUi('equip');
    inventarioRef.current = proximo;
    setInventario(proximo);
  }, [mostrarAvisoHud]);

  const handleDesequiparArmaAB = useCallback((idx: IndiceSlotArma) => {
    const atual = inventarioRef.current;
    const proximo = desequiparArmaAB(atual, idx);
    if (proximo === atual) {
      if (atual.armasAB[idx]) {
        tocarSfxUi('denied');
        mostrarAvisoHud('Mochila cheia para desequipar esta arma/ferramenta.');
      }
      return;
    }
    tocarSfxUi('equip');
    inventarioRef.current = proximo;
    setInventario(proximo);
  }, [mostrarAvisoHud]);

  const handleDesequiparFeitico = useCallback((idx: 0 | 1 | 2) => {
    const atual = inventarioRef.current;
    const proximo = desequiparFeiticoBarra(atual, idx);
    if (proximo === atual) {
      if (atual.feiticosBarra?.[idx]) {
        tocarSfxUi('denied');
        mostrarAvisoHud('Mochila cheia para desequipar este feitiço.');
      }
      return;
    }
    tocarSfxUi('equip');
    inventarioRef.current = proximo;
    setInventario(proximo);
  }, [mostrarAvisoHud]);

  const obterBausProximosEm = useCallback((
    refX: number,
    refZ: number,
    usarRefs = true,
  ): BauProximoDados[] => {
    const engine = engineRef.current;
    if (!engine) return [];
    const encontrados = engine.listarBausNoRaio(refX, refZ, RAIO_BAUS_PROXIMOS_TILES);
    if (encontrados.length === 0) return [];
    const bauInicialSlots = usarRefs ? bauRef.current : bau;
    const extrasMap = usarRefs ? bausExtrasRef.current : bausExtras;
    const resultado: BauProximoDados[] = [];
    let numColocado = 0;

    for (let i = 0; i < encontrados.length; i++) {
      const b = encontrados[i];
      if (b.fonte === 'inicial') {
        resultado.push({
          id: 'inicial',
          rotulo: 'Baú inicial',
          titulo: 'Baú de equipamentos',
          slots: bauInicialSlots,
          x: b.x,
          z: b.z,
          dist: b.dist,
          podeRecolher: true,
        });
      } else if (b.fonte === 'colocado') {
        numColocado += 1;
        resultado.push({
          id: b.id,
          rotulo: `Baú ${numColocado}`,
          titulo: `Baú ${numColocado}`,
          slots: extrasMap[b.id] ?? criarBauTesteInicial(),
          x: b.x,
          z: b.z,
          dist: b.dist,
          podeRecolher: true,
        });
      } else {
        const slotsExistentes = extrasMap[b.id];
        if (!slotsExistentes) continue;
        resultado.push({
          id: b.id,
          rotulo: b.fonte === 'ruina' ? 'Baú Ruínas' : 'Baú Caverna',
          titulo: b.fonte === 'ruina' ? 'Baú das Ruínas' : 'Baú da Caverna',
          slots: slotsExistentes,
          x: b.x,
          z: b.z,
          dist: b.dist,
          podeRecolher: false,
        });
      }
    }
    return resultado;
  }, [bau, bausExtras]);

  const aplicarBausAtualizados = useCallback((
    bausAtualizados?: Record<string, Array<SlotInventario | null>>,
  ) => {
    if (!bausAtualizados) return;
    const chaves = Object.keys(bausAtualizados);
    if (chaves.length === 0) return;
    let mudouExtras = false;
    const proxExtras = { ...bausExtrasRef.current };
    for (let i = 0; i < chaves.length; i++) {
      const id = chaves[i];
      const slots = bausAtualizados[id];
      if (!slots) continue;
      if (id === 'inicial') {
        bauRef.current = slots;
        setBau(slots);
      } else {
        proxExtras[id] = slots;
        mudouExtras = true;
      }
    }
    if (mudouExtras) {
      bausExtrasRef.current = proxExtras;
      setBausExtras(proxExtras);
    }
  }, []);

  const handlePegarDoBauProximo = useCallback((bauId: string, bauIdx: number) => {
    const atualBau =
      bauId === 'inicial'
        ? bauRef.current
        : (bausExtrasRef.current[bauId] ?? criarBauTesteInicial());
    const res = transferirDoBauParaMochila(inventarioRef.current, atualBau, bauIdx);
    if (res.transferiu) {
      inventarioRef.current = res.inv;
      setInventario(res.inv);
      aplicarBausAtualizados({ [bauId]: res.bau });
      tocarSfxUi('gather');
    } else {
      tocarSfxUi('denied');
    }
  }, [aplicarBausAtualizados]);

  const handlePegarTodosBauProximo = useCallback((bauId: string) => {
    const atualBau =
      bauId === 'inicial'
        ? bauRef.current
        : (bausExtrasRef.current[bauId] ?? criarBauTesteInicial());
    const res = transferirTodosDoBauParaMochila(inventarioRef.current, atualBau);
    if (res.qtd > 0) {
      inventarioRef.current = res.inv;
      setInventario(res.inv);
      aplicarBausAtualizados({ [bauId]: res.bau });
      tocarSfxUi('gather');
    } else {
      tocarSfxUi('denied');
    }
  }, [aplicarBausAtualizados]);

  const handleGuardarNoBauProximo = useCallback((bauId: string, mochilaIdx: number) => {
    const atualBau =
      bauId === 'inicial'
        ? bauRef.current
        : (bausExtrasRef.current[bauId] ?? criarBauTesteInicial());
    const res = transferirDaMochilaParaBau(inventarioRef.current, atualBau, mochilaIdx);
    if (res.transferiu) {
      inventarioRef.current = res.inv;
      setInventario(res.inv);
      aplicarBausAtualizados({ [bauId]: res.bau });
      tocarSfxUi('equip');
    } else {
      tocarSfxUi('denied');
    }
  }, [aplicarBausAtualizados]);

  const handleForjarItem = useCallback((receita: ReceitaForja): { ok: boolean; erro?: string } => {
    const atualEstacao = forjaAbertoIdRef.current ? forjasRef.current[forjaAbertoIdRef.current] : null;
    const posEstacao = atualEstacao
      ? { x: atualEstacao.x, z: atualEstacao.z }
      : engineRef.current?.obterPosicaoJogadorCena();
    const bausProximos = posEstacao
      ? obterBausProximosEm(posEstacao.x, posEstacao.z, true)
      : [];
    const res = fabricarNaForja(inventarioRef.current, receita, {
      custoZero: modoVooAtivoRef.current,
      forjaQualidadeChance: bonusHabilidadesRef.current.forjaQualidadeChance,
      bausProximos,
    });
    if (!res.ok) {
      tocarSfxUi('denied');
      return { ok: false, erro: res.erro };
    }
    tocarSfxUi('craft');
    inventarioRef.current = res.inv;
    setInventario(res.inv);
    aplicarBausAtualizados(res.bausAtualizados);
    if (res.qualidadeMelhorada) {
      mostrarAvisoHud(`${CATALOGO_ITENS[receita.resultadoId].nome} forjado com qualidade superior (+25% durabilidade)!`);
    }
    return { ok: true };
  }, [aplicarBausAtualizados, mostrarAvisoHud, obterBausProximosEm]);

  const handleIniciarEstacao = useCallback((
    forjaId: string,
    receita: ReceitaForja,
    quantidade: number,
  ): { ok: boolean; erro?: string } => {
    const atualEstacao = forjasRef.current[forjaId];
    if (!atualEstacao) {
      return { ok: false, erro: 'Bancada ou forno não encontrado.' };
    }
    const bausProximos = obterBausProximosEm(atualEstacao.x, atualEstacao.z, true);
    const res = iniciarFilaEstacao(
      inventarioRef.current,
      {
        ...atualEstacao,
        filaRestante: atualEstacao.filaRestante ?? 0,
        progressoMs: atualEstacao.progressoMs ?? 0,
      },
      receita,
      quantidade,
      { custoZero: modoVooAtivoRef.current, bausProximos },
    );
    if (!res.ok) {
      tocarSfxUi('denied');
      return { ok: false, erro: res.erro };
    }
    tocarSfxUi('craft');
    inventarioRef.current = res.inv;
    setInventario(res.inv);
    aplicarBausAtualizados(res.bausAtualizados);
    const proxForjas: Record<string, EstadoForjaDados> = {
      ...forjasRef.current,
      [forjaId]: res.estacao,
    };
    forjasRef.current = proxForjas;
    setForjas(proxForjas);
    return { ok: true };
  }, [aplicarBausAtualizados, obterBausProximosEm]);

  const handleColetarProntosEstacao = useCallback((
    forjaId: string,
  ): { ok: boolean; erro?: string; coletado?: number } => {
    const atualEstacao = forjasRef.current[forjaId];
    if (!atualEstacao) {
      return { ok: false, erro: 'Bancada não encontrada.' };
    }
    const totalAntes = contarProntosEstacao(atualEstacao.prontosPorItem);
    if (totalAntes <= 0) {
      tocarSfxUi('denied');
      return { ok: false, erro: 'Nenhum item pronto para pegar.' };
    }
    const res = coletarProntosEstacao(
      inventarioRef.current,
      {
        ...atualEstacao,
        filaRestante: atualEstacao.filaRestante ?? 0,
        progressoMs: atualEstacao.progressoMs ?? 0,
      },
      { forjaQualidadeChance: bonusHabilidadesRef.current.forjaQualidadeChance },
    );
    if (res.coletadoTotal <= 0) {
      tocarSfxUi('denied');
      mostrarAvisoHud('Mochila cheia');
      return { ok: false, erro: 'Mochila cheia' };
    }
    tocarSfxUi('gather');
    inventarioRef.current = res.inv;
    setInventario(res.inv);
    const proxForjas: Record<string, EstadoForjaDados> = {
      ...forjasRef.current,
      [forjaId]: res.estacao,
    };
    forjasRef.current = proxForjas;
    setForjas(proxForjas);
    mostrarAvisoHud(
      `+${res.coletadoTotal} ${res.ultimoItemNome}${res.coletadoTotal > 1 ? 's' : ''} coletado${res.coletadoTotal > 1 ? 's' : ''}${
        res.itensQualidadeMelhorada > 0 ? ' (qualidade superior!)' : ''
      }!`,
    );
    return { ok: true, coletado: res.coletadoTotal };
  }, [mostrarAvisoHud]);

  const handleIniciarFabricacaoForno = useCallback((
    fornoId: string,
    quantidade: number,
    receitaId: ReceitaFornoSimplesId = 'tijolo_argila',
  ) => {
    const atualForno = fornosRef.current[fornoId];
    if (!atualForno || quantidade <= 0) return;
    const receita =
      RECEITAS_FORNO_SIMPLES.find((r) => r.id === receitaId) ?? RECEITA_TIJOLO_ARGILA;
    if (
      atualForno.filaRestante > 0 &&
      (atualForno.receitaId ?? 'tijolo_argila') !== (receita.id as ReceitaFornoSimplesId)
    ) {
      mostrarAvisoHud('Aguarde o forno terminar a fila atual');
      return;
    }

    const posForno =
      engineRef.current?.obterPosicaoForno(fornoId) ??
      engineRef.current?.obterPosicaoJogadorCena();
    const bausProximos = posForno
      ? obterBausProximosEm(posForno.x, posForno.z, true)
      : [];
    const custoZero = modoVooAtivoRef.current;
    const podeStatus = podeFabricarReceitaComBaus(inventarioRef.current, receita, quantidade, {
      custoZero,
      bausProximos,
    });
    if (!podeStatus.pode) {
      mostrarAvisoHud(podeStatus.motivo ?? 'Recursos insuficientes para fabricar');
      return;
    }

    if (!custoZero) {
      const consumo = consumirIngredientesComBaus(
        inventarioRef.current,
        bausProximos,
        receita.ingredientes.map((ing) => ({
          itemId: ing.itemId,
          quantidade: ing.quantidade * quantidade,
        })),
      );
      if (!consumo.ok) {
        mostrarAvisoHud(
          consumo.faltandoItemId
            ? `Falta ${CATALOGO_ITENS[consumo.faltandoItemId].nome}`
            : 'Recursos insuficientes para fabricar',
        );
        return;
      }

      inventarioRef.current = consumo.inv;
      setInventario(consumo.inv);
      aplicarBausAtualizados(consumo.bausAtualizados);
    }

    const proximoFornos: Record<string, EstadoFornoDados> = {
      ...fornosRef.current,
      [fornoId]: {
        ...atualForno,
        receitaId: receita.id as ReceitaFornoSimplesId,
        filaRestante: atualForno.filaRestante + quantidade,
      },
    };
    fornosRef.current = proximoFornos;
    setFornos(proximoFornos);
    engineRef.current?.definirFornoAtivo(fornoId, true);
  }, [aplicarBausAtualizados, mostrarAvisoHud, obterBausProximosEm]);

  const handleColetarProntosForno = useCallback((fornoId: string) => {
    const atualForno = fornosRef.current[fornoId];
    if (!atualForno || atualForno.prontos <= 0) return;

    const mapa: Partial<Record<ReceitaFornoSimplesId, number>> = {
      ...(atualForno.prontosPorTipo ??
        (atualForno.prontos > 0 ? { [atualForno.receitaId ?? 'tijolo_argila']: atualForno.prontos } : {})),
    };
    let invAtual = inventarioRef.current;
    let totalColetado = 0;
    let ultimoNome = 'tijolo';

    for (const tipo of ['tijolo_argila', 'tijolo_barro', 'bloco_pedra'] as const) {
      const qtdTipo = mapa[tipo] ?? 0;
      if (qtdTipo <= 0) continue;
      const add = adicionarItemNaMochila(invAtual, tipo, qtdTipo);
      if (add.adicionados <= 0) continue;
      invAtual = add.inv;
      totalColetado += add.adicionados;
      ultimoNome = CATALOGO_ITENS[tipo].nome.toLowerCase();
      mapa[tipo] = qtdTipo - add.adicionados;
    }

    if (totalColetado <= 0) {
      mostrarAvisoHud('Mochila cheia');
      return;
    }

    const restanteTotal =
      (mapa.tijolo_argila ?? 0) + (mapa.tijolo_barro ?? 0) + (mapa.bloco_pedra ?? 0);

    inventarioRef.current = invAtual;
    setInventario(invAtual);

    const proximoFornos: Record<string, EstadoFornoDados> = {
      ...fornosRef.current,
      [fornoId]: {
        ...atualForno,
        prontos: restanteTotal,
        prontosPorTipo: mapa,
      },
    };
    fornosRef.current = proximoFornos;
    setFornos(proximoFornos);
    mostrarAvisoHud(
      totalColetado > 1 ? `+${totalColetado} tijolos coletados` : `+1 ${ultimoNome}`,
    );
  }, [mostrarAvisoHud]);

  // Atalhos de teclado: Q (inventário), F (criação), H (habilidades), M (mapa), L (tocha), 1 (A/B), 2 (consumíveis), E (usar), C (construção), 3 (trocar bloco), T (altura), V (forma), Esc
  useEffect(() => {
    if (tela !== 'jogando') return;

    const onKeyDown = (ev: KeyboardEvent) => {
      const alvo = ev.target as HTMLElement | null;
      if (alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA')) return;
      if (ev.repeat || dormindoRef.current || vidaMortaRef.current || menuPausaAbertoRef.current) return;

      if (ev.code === 'KeyM') {
        ev.preventDefault();
        setModalDormirAberto(false);
        setGaiolaAberta(null);
        setCavaloAberto(null);
        setMenuFogueiraAberto(false);
        setBauAberto(false);
        setFornoAbertoId(null);
        setForjaAbertoId(null);
        setInventarioAberto(false);
        setHabilidadesAberto(false);
        setMapaExpandidoAberto((aberto) => !aberto);
        return;
      }

      if (ev.code === 'KeyQ') {
        ev.preventDefault();
        setModalDormirAberto(false);
        setGaiolaAberta(null);
        setCavaloAberto(null);
        setMenuFogueiraAberto(false);
        setBauAberto(false);
        setFornoAbertoId(null);
        setForjaAbertoId(null);
        setMapaExpandidoAberto(false);
        setHabilidadesAberto(false);
        if (!inventarioAbertoRef.current) {
          setAbaInventario('equipamentos');
          setInventarioAberto(true);
        } else if (abaInventarioRef.current === 'criar') {
          setAbaInventario('equipamentos');
        } else {
          setInventarioAberto(false);
        }
        return;
      }

      if (ev.code === 'KeyF') {
        ev.preventDefault();
        setModalDormirAberto(false);
        setGaiolaAberta(null);
        setCavaloAberto(null);
        setMenuFogueiraAberto(false);
        setBauAberto(false);
        setFornoAbertoId(null);
        setForjaAbertoId(null);
        setMapaExpandidoAberto(false);
        setHabilidadesAberto(false);
        if (!inventarioAbertoRef.current) {
          setAbaInventario('criar');
          setInventarioAberto(true);
        } else if (abaInventarioRef.current === 'equipamentos') {
          setAbaInventario('criar');
        } else {
          setInventarioAberto(false);
        }
        return;
      }

      if (ev.code === 'KeyH') {
        ev.preventDefault();
        setModalDormirAberto(false);
        setGaiolaAberta(null);
        setCavaloAberto(null);
        setMenuFogueiraAberto(false);
        setBauAberto(false);
        setFornoAbertoId(null);
        setForjaAbertoId(null);
        setMapaExpandidoAberto(false);
        setInventarioAberto(false);
        setHabilidadesAberto((aberto) => !aberto);
        return;
      }

      if (ev.code === 'KeyR') {
        if (
          (estadoMagiaRef.current.modoMontaria || cavaloMontadoRef.current !== null) &&
          !inventarioAbertoRef.current &&
          !bauAbertoRef.current &&
          !menuPausaAbertoRef.current &&
          !mapaExpandidoRef.current &&
          !habilidadesAbertoRef.current &&
          cavaloAbertoRef.current === null &&
          gaiolaAbertaRef.current === null &&
          modalDormirRef.current === false &&
          fornoAbertoIdRef.current === null &&
          forjaAbertoIdRef.current === null &&
          !menuFogueiraRef.current
        ) {
          ev.preventDefault();
          desmontarCavaloAtual();
          return;
        }
      }

      if (ev.code === 'Escape') {
        if (mapaExpandidoRef.current) {
          ev.preventDefault();
          setMapaExpandidoAberto(false);
        } else if (habilidadesAbertoRef.current) {
          ev.preventDefault();
          setHabilidadesAberto(false);
        } else if (forjaAbertoIdRef.current !== null) {
          ev.preventDefault();
          setForjaAbertoId(null);
        } else if (fornoAbertoIdRef.current !== null) {
          ev.preventDefault();
          setFornoAbertoId(null);
        } else if (bauAbertoRef.current) {
          ev.preventDefault();
          setBauAberto(false);
        } else if (inventarioAbertoRef.current) {
          ev.preventDefault();
          setInventarioAberto(false);
        } else if (menuFogueiraRef.current) {
          ev.preventDefault();
          setMenuFogueiraAberto(false);
        } else if (dialogoNecromanteAbertoRef.current) {
          ev.preventDefault();
          setDialogoNecromanteAberto(false);
        } else if (dialogoAnjoAbertoRef.current) {
          ev.preventDefault();
          setDialogoAnjoAberto(false);
        } else if (modalDormirRef.current) {
          ev.preventDefault();
          setModalDormirAberto(false);
        } else if (gaiolaAbertaRef.current !== null) {
          ev.preventDefault();
          setGaiolaAberta(null);
        } else if (cavaloAbertoRef.current !== null) {
          ev.preventDefault();
          setCavaloAberto(null);
        } else if (modoConstrucaoRef.current) {
          ev.preventDefault();
          if (infoConstrucaoRef.current.ancorado) {
            engineRef.current?.cancelarSelecaoConstrucao();
          } else {
            setModoConstrucao(false);
            engineRef.current?.definirModoConstrucao(false);
          }
        }
        return;
      }

      if (
        inventarioAbertoRef.current ||
        habilidadesAbertoRef.current ||
        bauAbertoRef.current ||
        dialogoNecromanteAbertoRef.current ||
        dialogoAnjoAbertoRef.current ||
        fornoAbertoIdRef.current !== null ||
        forjaAbertoIdRef.current !== null ||
        modalDormirRef.current ||
        gaiolaAbertaRef.current !== null ||
        menuFogueiraRef.current ||
        mapaExpandidoRef.current
      ) {
        return;
      }

      const idxNumero = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(ev.code);
      if (modoConstrucaoRef.current && idxNumero >= 0 && ev.code !== 'Digit3') {
        // No modo construção, 1–5 escolhem o atalho de construção correspondente.
        ev.preventDefault();
        const inv = selecionarAtalhoConstrucao(inventarioRef.current, idxNumero as IndiceConstrucao);
        inventarioRef.current = inv;
        setInventario(inv);
        engineRef.current?.definirTipoConstrucao(obterItemConstrucaoAtivo(inv));
      } else if (ev.code === 'Digit1') {
        ev.preventDefault();
        alternarArmaAB();
      } else if (ev.code === 'Digit2') {
        ev.preventDefault();
        if (ehCajadoItem(obterArmaAtiva(inventarioRef.current).itemId)) {
          lancarFeitico(0);
        } else {
          setInventario((prev) => ({
            ...prev,
            consumivelAtivoIdx: ((prev.consumivelAtivoIdx + 1) % 4) as 0 | 1 | 2 | 3,
          }));
        }
      } else if (ev.code === 'Digit4' && !modoConstrucaoRef.current) {
        if (ehCajadoItem(obterArmaAtiva(inventarioRef.current).itemId)) {
          ev.preventDefault();
          lancarFeitico(2);
        }
      } else if (ev.code === 'KeyE') {
        ev.preventDefault();
        const inv = inventarioRef.current;
        if (ehCajadoItem(obterArmaAtiva(inv).itemId)) {
          lancarFeitico((inv.feiticoAtivoIdx ?? 0) as 0 | 1 | 2);
        } else {
          const itemBarra = inv.consumiveisBarra[inv.consumivelAtivoIdx];
          if (itemBarra === 'corda_gancho') {
            const eng = engineRef.current;
            if (!eng) return;
            if (eng.cameraFP.estaEmGancho()) {
              mostrarAvisoHud('Suba até o topo com W antes de lançar outro gancho.');
            } else if (eng.executarCordaGancho()) {
              origemGanchoRef.current = { tipo: 'barra', slot: inv.consumivelAtivoIdx };
              mostrarAvisoHud('Gancho travado! Segure W para subir pela corda.');
            } else {
              tocarSfxUi('denied');
              mostrarAvisoHud('Mire em um tile ou parede a até 10 tiles para travar o gancho.');
            }
          } else {
            consumirPorId(itemBarra, {
              preferirSlotBarra: inv.consumivelAtivoIdx,
            });
          }
        }
      } else if (ev.code === 'KeyL') {
        ev.preventDefault();
        if (ehArmaDuasMaos(obterArmaAtiva(inventarioRef.current).itemId)) {
          tocarSfxUi('denied');
          mostrarAvisoHud('A mão esquerda fica bloqueada com arco ou cajado equipado.');
          return;
        }
        const atual = tochaRef.current;
        if (atual.equipada) {
          if (!atual.acesa && !temPederneira(inventarioRef.current)) {
            tocarSfxUi('denied');
            mostrarAvisoHud('Você precisa de uma Pederneira na mochila para acender a tocha.');
            return;
          }
          const prox = alternarTochaMaoEsquerda(atual);
          tochaRef.current = prox;
          setTocha(prox);
          mostrarAvisoHud(prox.acesa ? 'Tocha acesa na mão esquerda.' : 'Tocha apagada (o tempo restante foi guardado).');
        } else {
          const r = equiparTochaDaMochila(atual, inventarioRef.current);
          if (!r.ok) {
            tocarSfxUi('denied');
            mostrarAvisoHud(r.mensagem);
            return;
          }
          inventarioRef.current = r.inv;
          setInventario(r.inv);
          tochaRef.current = r.estado;
          setTocha(r.estado);
          mostrarAvisoHud(r.mensagem);
        }
      } else if (ev.code === 'KeyC') {
        ev.preventDefault();
        alternarModoConstrucao();
      } else if (ev.code === 'Digit3') {
        if (!modoConstrucaoRef.current) {
          if (ehCajadoItem(obterArmaAtiva(inventarioRef.current).itemId)) {
            ev.preventDefault();
            lancarFeitico(1);
          }
          return;
        }
        ev.preventDefault();
        const prox = proximoAtalhoConstrucao(inventarioRef.current);
        inventarioRef.current = prox;
        setInventario(prox);
        engineRef.current?.definirTipoConstrucao(obterItemConstrucaoAtivo(prox));
      } else if (ev.code === 'KeyT') {
        if (!modoConstrucaoRef.current) return;
        const inv = inventarioRef.current;
        const ativoC = obterItemConstrucaoAtivo(inv);
        if (!ativoC || ativoC === 'escada_madeira_amarrada' || ehEstacaoPosicionavel(ativoC)) return;
        ev.preventDefault();
        engineRef.current?.elevarAlturaConstrucao();
      } else if (ev.code === 'KeyV') {
        if (!modoConstrucaoRef.current) return;
        const inv = inventarioRef.current;
        const ativoC = obterItemConstrucaoAtivo(inv);
        if (!ativoC || ativoC === 'escada_madeira_amarrada' || ehEstacaoPosicionavel(ativoC)) return;
        ev.preventDefault();
        const novoModo = engineRef.current?.alternarModoConstrucao();
        if (novoModo) {
          const nome =
            novoModo === 'plano'
              ? 'Plano (ponte, até 12 tiles · coluna a cada 5)'
              : novoModo === 'escada'
                ? 'Escada (coluna a cada 5 tiles)'
                : 'Parede';
          mostrarAvisoHud(`Modo construção: ${nome}`);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tela, alternarArmaAB, alternarModoConstrucao, consumirPorId, lancarFeitico, mostrarAvisoHud]);

  const confirmarDormir = useCallback(() => {
    if (dormindoRef.current) return;
    setModalDormirAberto(false);
    setDormindo(true);
    setModoConstrucao(false);
    engineRef.current?.definirModoConstrucao(false);

    if (rafSonoRef.current !== null) {
      window.cancelAnimationFrame(rafSonoRef.current);
      rafSonoRef.current = null;
    }

    const horaInicioSono = horaRef.current;
    const ehNoite = horaInicioSono < 6 || horaInicioSono >= 18;
    const novaHoraAlvo = ehNoite ? 6.0 : 19.0;
    const diaInicioSono = obterDiaNoMundo(engineRef.current?.obterHorasDecorridasMundo() ?? 0);
    const diaCalendarioSono = horaInicioSono < 6 ? diaInicioSono + 1 : diaInicioSono;
    const interrupcaoCacador = verificarInterrupcaoSonoPorCacador(
      eventoDiurnoRef.current,
      diaCalendarioSono,
      horaInicioSono,
      novaHoraAlvo,
    );
    if (interrupcaoCacador.interromper && interrupcaoCacador.cacadorJaAtivo) {
      setDormindo(false);
      tocarSfxUi('denied');
      mostrarAvisoHud('Você não consegue dormir enquanto o Caçador Amaldiçoado te persegue!');
      return;
    }
    const interrupcaoLobisomem = verificarInterrupcaoSonoPorLobisomem(
      eventoDiurnoRef.current,
      diaCalendarioSono,
      horaInicioSono,
      novaHoraAlvo,
    );
    if (interrupcaoLobisomem.interromper && interrupcaoLobisomem.ataqueJaAtivo) {
      setDormindo(false);
      tocarSfxUi('denied');
      mostrarAvisoHud('Você não consegue dormir enquanto o lobisomem ataca a vila!');
      return;
    }
    const interrupcaoMaisCedo =
      interrupcaoCacador.interromper && interrupcaoLobisomem.interromper
        ? interrupcaoLobisomem.horasDormidas <= interrupcaoCacador.horasDormidas
          ? 'lobisomem'
          : 'cacador'
        : interrupcaoLobisomem.interromper
          ? 'lobisomem'
          : interrupcaoCacador.interromper
            ? 'cacador'
            : null;
    const novaHora =
      interrupcaoMaisCedo === 'lobisomem'
        ? interrupcaoLobisomem.horaDespertar
        : interrupcaoMaisCedo === 'cacador'
          ? interrupcaoCacador.horaDespertar
          : novaHoraAlvo;
    const horasDormidas =
      interrupcaoMaisCedo === 'lobisomem'
        ? interrupcaoLobisomem.horasDormidas
        : interrupcaoMaisCedo === 'cacador'
          ? interrupcaoCacador.horasDormidas
          : ((novaHora - horaInicioSono) % 24 + 24) % 24 || 8;
    const temFogueiraAcesa =
      dormindoEmCasaRef.current ||
      dormindoNaTendaRef.current ||
      (engineRef.current?.temFogueiraAcesaParaSono(sacoDormirAtivoIdRef.current) ?? false);
    setMensagemSono(temFogueiraAcesa ? null : MENSAGEM_SONO_FRIO);
    const pausaEscuroMs = temFogueiraAcesa ? 0 : 1400;
    const fimEscuroMs = 700 + pausaEscuroMs;
    const fimTotalMs = fimEscuroMs + 800;
    const tInicio = performance.now();
    let trocouHorario = false;

    const passo = (agora: number) => {
      const decorrido = agora - tInicio;
      if (decorrido < 700) {
        const t = decorrido / 700;
        const ease = t * t * (3 - 2 * t);
        setFadeSono(ease);
        engineRef.current?.definirEstadoSonoAnim(ease);
        rafSonoRef.current = window.requestAnimationFrame(passo);
        return;
      }

      if (!trocouHorario) {
        trocouHorario = true;
        setFadeSono(1);
        engineRef.current?.definirEstadoSonoAnim(1);
        horaRef.current = novaHora;
        setHora(novaHora);
        engineRef.current?.definirHora(novaHora);
        engineRef.current?.adicionarHorasDecorridasMundo(horasDormidas);
        engineRef.current?.limparDropsAoDormir();
        if (temFogueiraAcesa) {
          setVida((atual) => restaurarUmCoracao(atual));
        }
        setInventario((prev) => {
          const posSono = aplicarSonoSobrevivencia(
            { fome: prev.fome, sono: prev.sono },
            horasDormidas,
          );
          return { ...prev, fome: posSono.fome, sono: posSono.sono };
        });
        {
          const mAtual = mapaRef.current;
          const vPos = engineRef.current?.obterPosicaoVilaMundo();
          const pvAtual = progressoVilasRef.current;
          if (mAtual && vPos && Object.keys(pvAtual).length > 0) {
            let mudouAlguma = false;
            const proxVilas: EstadoProgressoVilas = { ...pvAtual };
            for (const [vid, v] of Object.entries(pvAtual)) {
              const cx =
                vid === 'outra'
                  ? (pvAtual.principal?.missao.outraVila?.mundoX ?? vPos.mundoX)
                  : vPos.mundoX;
              const cz =
                vid === 'outra'
                  ? (pvAtual.principal?.missao.outraVila?.mundoZ ?? vPos.mundoZ)
                  : vPos.mundoZ;
              const av = avancarTempoVila(
                v,
                horaInicioSono,
                horasDormidas,
                mAtual.parametros.seed,
                cx,
                cz,
                mAtual.parametros,
                engineRef.current?.obterBiomaVila(vid) ?? v.biomaId,
                engineRef.current?.temFornoNaVila(vid) ?? false,
                bonusHabilidadesRef.current.plantacaoVilaMult,
                engineRef.current?.obterContextoLocaisMissoes(
                  cx,
                  cz,
                  contarItemNaMochila(inventarioRef.current, 'picareta_ferro') > 0 ||
                    Object.keys(forjasRef.current).length > 0,
                ),
              );
              if (av.vila !== v) {
                proxVilas[vid] = av.vila;
                mudouAlguma = true;
                if (vid === 'principal') {
                  missoesEventoRef.current = av.vila.missao;
                  setMissoesEvento(av.vila.missao);
                  if (av.novoDia && av.vila.missao.status === 'disponivel' && av.vila.missao.missao) {
                    mostrarAvisoHud('Dia ' + av.vila.missao.diaAtual + ': nova Missão de Evento disponível na vila!');
                  }
                }
                if (av.substitutosChegados.length > 0) {
                  mostrarAvisoHud(
                    `${av.vila.nomeVila}: ${av.substitutosChegados.join(', ')} chegou como substituto!`,
                  );
                }
              }
            }
            if (mudouAlguma) {
              progressoVilasRef.current = proxVilas;
              setProgressoVilas(proxVilas);
            }
          }
        }
      }

      if (decorrido < fimEscuroMs) {
        setFadeSono(1);
        engineRef.current?.definirEstadoSonoAnim(1);
        rafSonoRef.current = window.requestAnimationFrame(passo);
        return;
      }

      if (decorrido < fimTotalMs) {
        const t = (decorrido - fimEscuroMs) / 800;
        const ease = 1 - t * t * (3 - 2 * t);
        setFadeSono(ease);
        engineRef.current?.definirEstadoSonoAnim(ease);
        rafSonoRef.current = window.requestAnimationFrame(passo);
        return;
      }

      setFadeSono(0);
      setMensagemSono(null);
      engineRef.current?.definirEstadoSonoAnim(0);
      setDormindo(false);
      rafSonoRef.current = null;
      if (interrupcaoMaisCedo === 'cacador') {
        const eng = engineRef.current;
        const evDia = eventoDiurnoRef.current;
        if (eng && evDia.maldicaoAtiva && !evDia.cacadorSpawnado && !evDia.cacadorEncerrado) {
          if (eng.spawnarCacadorAmaldicoadoProximo()) {
            const proxEv: EstadoEventosDiurnos = { ...evDia, cacadorSpawnado: true };
            eventoDiurnoRef.current = proxEv;
            setEventoDiurno(proxEv);
          }
        }
        tocarSfxUi('denied');
        mostrarAvisoHud('Você acordou sobressaltado às 21:00! O Caçador Amaldiçoado chegou!');
      } else if (interrupcaoMaisCedo === 'lobisomem') {
        const eng = engineRef.current;
        const evDia = eventoDiurnoRef.current;
        if (eng && evDia.forasteiroAtivo && !evDia.lobisomemTransformado && !evDia.lobisomemEncerrado) {
          const okT = eng.transformarForasteiroEmLobisomem(
            evDia.lobisomemVilaId ?? 'principal',
            evDia.mortesMoradoresLobisomem,
          );
          if (okT) {
            const proxEv: EstadoEventosDiurnos = {
              ...evDia,
              forasteiroAtivo: false,
              lobisomemTransformado: true,
            };
            eventoDiurnoRef.current = proxEv;
            setEventoDiurno(proxEv);
          }
        }
        tocarSfxUi('denied');
        mostrarAvisoHud('Você acordou com uivos às 18:30! O forasteiro virou lobisomem e ataca a vila!');
      }
    };

    rafSonoRef.current = window.requestAnimationFrame(passo);
  }, [mostrarAvisoHud]);

  const iniciarNovoMundo = useCallback((
    bioma: OpcaoBiomaInicial,
    modoVoo: boolean,
    slotIdx: IndiceSlotSave,
  ) => {
    if (!ehBiomaDesbloqueado(biomasDesbloqueadosRef.current, bioma.id)) {
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    // Antes de sobrescrever um slot ocupado, preserva todos os biomas explorados do save antigo
    const saveAntigo = carregarSaveSlot(slotIdx);
    const desbloqueadosAtualizados = preservarBiomasAntesDeSobrescrever(saveAntigo);
    biomasDesbloqueadosRef.current = desbloqueadosAtualizados;
    setBiomasDesbloqueados(new Set(desbloqueadosAtualizados));

    slotAtivoRef.current = slotIdx;
    setSlotAtivo(slotIdx);
    const params: ParametrosGeracao = {
      ...PARAMETROS_PADRAO,
      seed: sortearSeed(bioma.id.slice(0, 8)),
      biomaInicial: bioma.indice,
      temperaturaGlobal: 0,
      umidadeGlobal: 0,
      iniciarPertoCidadeCosteira: false,
      iniciarNaEntradaCaverna: false,
      raioRenderChunks,
      raioPreModeloChunks,
    };
    carregarAposGeracaoRef.current = { tipo: 'novo', params, slotIdx, bioma, modoVoo };
    ultimoParamsRef.current = params;
    setGerando(true);
    setProgresso(0.05);
    setEtapa('Preparando motor 3D...');
    setErro(null);
    setDiagnosticoWebGL(null);
    setContextoPerdido(false);
    if (engineRef.current) {
      solicitarGeracao(params);
    } else {
      setSessao3DAtiva(true);
    }
  }, [raioRenderChunks, raioPreModeloChunks, solicitarGeracao]);

  const handleSelecionarSlotNovo = useCallback((slotIdx: IndiceSlotSave, modoVoo: boolean) => {
    setSlotSelecionadoNovo(slotIdx);
    setModoVooPendente(modoVoo);
    setTela('novo_jogo');
  }, []);

  const handleEscolherBioma = useCallback((
    bioma: OpcaoBiomaInicial,
    slotIdx: IndiceSlotSave,
    modoVoo: boolean,
  ) => {
    iniciarNovoMundo(bioma, modoVoo, slotIdx);
  }, [iniciarNovoMundo]);

  const handleCarregarSlot = useCallback((slotIdx: IndiceSlotSave) => {
    const salvo = carregarSaveSlot(slotIdx);
    if (!salvo) return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    slotAtivoRef.current = slotIdx;
    setSlotAtivo(slotIdx);
    setSlotsSave((prev) => {
      const prox = [...prev];
      prox[slotIdx] = salvo;
      return prox;
    });
    const desbloqueadosAtual = registrarBiomasDesbloqueados(coletarBiomasDeSave(salvo));
    biomasDesbloqueadosRef.current = desbloqueadosAtual;
    setBiomasDesbloqueados(new Set(desbloqueadosAtual));
    const params: ParametrosGeracao = {
      ...PARAMETROS_PADRAO,
      ...salvo.parametros,
      raioRenderChunks,
      raioPreModeloChunks,
    };
    carregarAposGeracaoRef.current = { tipo: 'save', params, slotIdx, save: salvo };
    ultimoParamsRef.current = params;
    setGerando(true);
    setProgresso(0.05);
    setEtapa('Preparando motor 3D...');
    setErro(null);
    setDiagnosticoWebGL(null);
    setContextoPerdido(false);
    if (engineRef.current) {
      solicitarGeracao(params);
    } else {
      setSessao3DAtiva(true);
    }
  }, [raioRenderChunks, raioPreModeloChunks, solicitarGeracao]);

  const salvarJogoAgora = useCallback((
    forcar = false,
    fatia?: 'jogador' | 'mundo' | 'exploracao',
  ): SaveLimpo | null => {
    const engine = engineRef.current;
    const mapaAtual = mapaRef.current;
    if (!engine || !mapaAtual) return null;
    if (!forcar && telaRef.current !== 'jogando') return null;

    const cache = savePartesRef.current;
    const parcial =
      !forcar &&
      fatia !== undefined &&
      cache.jogador.length > 0 &&
      cache.mundo.length > 0 &&
      cache.exploracao.length > 0;

    const montarFatiaJogador = () => {
      const [gx, gz] = engine.cameraFP.obterTileAtual();
      const posM = engine.obterPosicaoJogadorMundo();
      return {
        parametros: mapaAtual.parametros,
        biomaId: biomaAtualRef.current.id,
        biomaNome: biomaAtualRef.current.nome,
        posX: gx,
        posZ: gz,
        posMundoX: posM.mundoX,
        posMundoZ: posM.mundoZ,
        yaw: engine.cameraFP.yaw,
        horaDia: horaRef.current,
        horasDecorridas: engine.obterHorasDecorridasMundo(),
        tempoJogadoSegundos: Math.floor(obterTempoJogadoSegundos()),
        energia: energiaRef.current,
        vida: vidaRef.current,
        inventario: inventarioRef.current,
        bau: bauRef.current,
        bausExtras: bausExtrasRef.current,
        tocha: tochaRef.current,
        buffSopaRoxa: buffSopaRoxaRef.current,
        buffGeleiaAmora: buffGeleiaAmoraRef.current,
        buffMinhoca: buffMinhocaRef.current,
        fome: inventarioRef.current.fome,
        sono: inventarioRef.current.sono,
        cavaloMontado: cavaloMontadoRef.current,
        modoVoo: modoVooAtivoRef.current,
        habilidades: habilidadesRef.current,
        bencaosAnjo: bencaosAnjoRef.current,
        eventoNoturno: eventoNoturnoRef.current,
        eventoDiurno: eventoDiurnoRef.current,
        ataqueVila: ataqueVilaRef.current,
      };
    };

    const montarFatiaMundo = () => {
      const posicoesFornos = new Map(
        engine.listarFornosPosicoes().map((p) => [p.id, p]),
      );
      const fornosSalvos: EstadoFornoSalvo[] = [];
      for (const fn of Object.values(fornosRef.current)) {
        const pos = posicoesFornos.get(fn.id);
        if (!pos) continue;
        fornosSalvos.push({
          ...fn,
          x: pos.x,
          y: pos.y,
          z: pos.z,
          yaw: pos.yaw,
        });
      }
      return {
        estoqueLojaLegumes: estoqueLojaLegumesRef.current,
        forjas: Object.values(forjasRef.current),
        fornos: fornosSalvos,
        construcao: engine.exportarConstrucaoSalva(),
        missoesEvento: missoesEventoRef.current,
        progressoVilas: progressoVilasRef.current,
        trabalhosFazendeiro: trabalhosFazendeiroRef.current,
        vilaPrincipal: engine.exportarVilaPrincipal() ?? null,
        acampamento: engine.exportarEstadoAcampamento() ?? null,
      };
    };

    const montarFatiaExploracao = () => ({
      biomasExplorados: biomasExploradosRef.current,
      celulasExploradas: Array.from(celulasExploradasRef.current),
      marcadoresMapa: marcadoresMapaRef.current,
      ...engine.exportarEstadoColeta(),
    });

    const chaveSlot = obterChaveSlot(slotAtivoRef.current);

    if (parcial && fatia) {
      let novoFragmento = '';
      if (fatia === 'jogador') {
        novoFragmento = JSON.stringify(montarFatiaJogador()).slice(1, -1);
      } else if (fatia === 'mundo') {
        novoFragmento = JSON.stringify(montarFatiaMundo()).slice(1, -1);
      } else {
        novoFragmento = JSON.stringify(montarFatiaExploracao()).slice(1, -1);
      }
      if (cache[fatia] === novoFragmento) return null;
      cache[fatia] = novoFragmento;
      try {
        window.localStorage.setItem(
          chaveSlot,
          `{${cache.jogador},${cache.mundo},${cache.exploracao},"atualizadoEm":${Date.now()}}`,
        );
      } catch {
        // ignora limite de storage
      }
      return null;
    }

    const dadosJogador = montarFatiaJogador();
    const dadosMundo = montarFatiaMundo();
    const dadosExploracao = montarFatiaExploracao();
    const atualizadoEm = Date.now();
    cache.jogador = JSON.stringify(dadosJogador).slice(1, -1);
    cache.mundo = JSON.stringify(dadosMundo).slice(1, -1);
    cache.exploracao = JSON.stringify(dadosExploracao).slice(1, -1);
    const save: SaveLimpo = {
      ...dadosJogador,
      ...dadosMundo,
      ...dadosExploracao,
      atualizadoEm,
    };
    try {
      window.localStorage.setItem(
        chaveSlot,
        `{${cache.jogador},${cache.mundo},${cache.exploracao},"atualizadoEm":${atualizadoEm}}`,
      );
    } catch {
      gravarSaveSlot(slotAtivoRef.current, save);
    }
    return save;
  }, [obterTempoJogadoSegundos]);

  // Cronômetro de tempo real jogado no save (sem timers extras: pulso via onHoraAuto + pausa em segundo plano)
  useEffect(() => {
    const ativo =
      tela === 'jogando' &&
      !gerando &&
      !menuPausaAberto &&
      (typeof document === 'undefined' || document.visibilityState === 'visible');
    if (ativo) {
      if (inicioSessaoAtivaMsRef.current === null) {
        inicioSessaoAtivaMsRef.current = Date.now();
      }
    } else {
      avancarTempoJogadoAtivo(true);
    }
    return () => {
      avancarTempoJogadoAtivo(true);
    };
  }, [tela, gerando, menuPausaAberto, avancarTempoJogadoAtivo]);

  // Salvamento automático escalonado em 3 partes leves (salva só o que mudou) + completo ao sair/ocultar
  useEffect(() => {
    if (tela !== 'jogando' || gerando) return;
    const ordemFatias: Array<'jogador' | 'mundo' | 'exploracao'> = [
      'jogador',
      'mundo',
      'exploracao',
    ];
    const timerId = window.setInterval(() => {
      const idx = savePartesRef.current.indice % ordemFatias.length;
      savePartesRef.current.indice = (idx + 1) % ordemFatias.length;
      const fatia = ordemFatias[idx];
      const executar = () => salvarJogoAgora(false, fatia);
      if ('requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number })
          .requestIdleCallback(executar, { timeout: 2000 });
      } else {
        executar();
      }
    }, 15000);
    const onBeforeUnload = () => {
      avancarTempoJogadoAtivo(true);
      salvarJogoAgora(true);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        avancarTempoJogadoAtivo(true);
        salvarJogoAgora(true);
      } else {
        inicioSessaoAtivaMsRef.current =
          telaRef.current === 'jogando' && !menuPausaAbertoRef.current ? Date.now() : null;
      }
    };
    const onPageHide = () => {
      avancarTempoJogadoAtivo(true);
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(timerId);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [tela, gerando, salvarJogoAgora, avancarTempoJogadoAtivo]);

  const handleVoltarMenu = useCallback(() => {
    const engine = engineRef.current;
    const slotAtual = slotAtivoRef.current;
    const salvo = salvarJogoAgora(true);
    const carregados = carregarTodosSlots();
    if (salvo) carregados[slotAtual] = salvo;
    setSlotsSave(carregados);
    const desbloqueados = analisarBiomasDesbloqueadosDosSaves(carregados);
    biomasDesbloqueadosRef.current = desbloqueados;
    setBiomasDesbloqueados(new Set(desbloqueados));

    reqIdRef.current += 1;
    carregarAposGeracaoRef.current = null;
    fallbackGeracaoRef.current = null;

    if (rafSonoRef.current !== null) {
      window.cancelAnimationFrame(rafSonoRef.current);
      rafSonoRef.current = null;
    }

    workerRef.current?.terminate();
    workerRef.current = null;

    if (engine) {
      engine.sairPointerLock();
      engine.definirModoConstrucao(false);
      engine.definirModoJogo(false);
      engine.dispose();
      engineRef.current = null;
    }

    mapaRef.current = null;
    setMapa(null);
    periodoChuvaRef.current = -1;
    setGerando(false);
    setProgresso(0);
    setErro(null);
    setDiagnosticoWebGL(null);
    setContextoPerdido(false);
    setAlvoMira({ tipo: 'nenhum' });
    setBauAberto(false);
    setFornoAbertoId(null);
    setInventarioAberto(false);
    setMenuPausaAberto(false);
    setMapaExpandidoAberto(false);
    celulasExploradasRef.current = new Set();
    setCelulasExploradas(new Set());
    setModalDormirAberto(false);
    setDormindoNaTenda(false);
    setGaiolaAberta(null);
    setCavaloAberto(null);
    cavaloMontadoRef.current = null;
    setCavaloMontado(null);
    setMenuFogueiraAberto(false);
    setDormindo(false);
    setFadeSono(0);
    setMensagemSono(null);
    setModoConstrucao(false);
    setEsquivaAtivaSeg(0);
    setDanosInimigos([]);
    setDanosJogador([]);
    setMergulho({ submerso: false, arSeg: AR_MAX_SUBMERSO_SEG });
    origemGanchoRef.current = null;
    tempoJogadoBaseSegRef.current = 0;
    inicioSessaoAtivaMsRef.current = null;
    trabalhosFazendeiroRef.current = [];
    setTrabalhosFazendeiro([]);
    setAgricultorDialogoVilaId(null);
    const atqReset = criarEstadoAtaqueVilaInicial();
    ataqueVilaRef.current = atqReset;
    setAtaqueVilaHud(atqReset);
    setSessao3DAtiva(false);
    setTela('menu');
  }, [salvarJogoAgora]);

  const handleRenascer = useCallback(() => {
    setVida(criarEstadoVidaInicial());
    setInventario((prev) => ({ ...prev, fome: 100, sono: 100 }));
    setEnergiaFP(100);
    setEsquivaAtivaSeg(0);
    setDanosInimigos([]);
    setDanosJogador([]);
    setMergulho({ submerso: false, arSeg: AR_MAX_SUBMERSO_SEG });
    origemGanchoRef.current = null;
    setMapaExpandidoAberto(false);
    setFlashDano(false);
    setBauAberto(false);
    setFornoAbertoId(null);
    setInventarioAberto(false);
    setMenuPausaAberto(false);
    setModalDormirAberto(false);
    setDormindoNaTenda(false);
    setGaiolaAberta(null);
    setCavaloAberto(null);
    setMenuFogueiraAberto(false);
    setDormindo(false);
    setFadeSono(0);
    setMensagemSono(null);
    setModoConstrucao(false);
    engineRef.current?.definirModoConstrucao(false);
    engineRef.current?.definirEstadoSonoAnim(0);
    furtosVilaRef.current = {};
    engineRef.current?.encerrarCombateVila();
    engineRef.current?.renascerJogador();
  }, []);

  const resolverChunkMinimap = useCallback(
    (cx: number, cz: number, outRgba: Uint8ClampedArray) => {
      if (!engineRef.current) return { ok: false, provisorio: true };
      return engineRef.current.preencherChunkMinimapRgba(cx, cz, outRgba);
    },
    [],
  );

  const refinarChunkMinimap = useCallback((cx: number, cz: number) => {
    if (!engineRef.current) return false;
    return engineRef.current.refinarChunkMinimapSobDemanda(cx, cz);
  }, []);

  const obterOverviewMundoMapa = useCallback(() => {
    if (!engineRef.current) return null;
    return engineRef.current.obterOverviewMundoMapa();
  }, []);

  const marcadoresMinimapa = useMemo<MarcadoresMinimapa>(() => ({
    modoJogo: true,
    spawn: null,
    jogador: null,
  }), []);

  const resumosSlots = useMemo<Array<ResumoSlotSave | null>>(() => {
    return slotsSave.map((save, idx) => {
      if (!save) return null;
      const horasTotais =
        typeof save.horasDecorridas === 'number'
          ? save.horasDecorridas
          : Math.max(0, save.horaDia - HORA_INICIAL_JOGO);
      return {
        slot: idx as IndiceSlotSave,
        biomaId: save.biomaId,
        biomaNome: save.biomaNome,
        seed: save.parametros.seed,
        dia: Math.max(1, Math.floor(horasTotais / 24) + 1),
        tempoJogadoSegundos:
          typeof save.tempoJogadoSegundos === 'number' && Number.isFinite(save.tempoJogadoSegundos)
            ? save.tempoJogadoSegundos
            : 0,
        biomasExploradosCount: coletarBiomasDeSave(save).length,
        atualizadoEm: save.atualizadoEm,
        modoVoo: Boolean(save.modoVoo),
      };
    });
  }, [slotsSave]);

  const handleCarregarOutroSlot = useCallback((slotIdx: IndiceSlotSave) => {
    if (telaRef.current === 'jogando') {
      const salvoAtual = salvarJogoAgora(true);
      if (salvoAtual) {
        const atualizados = registrarBiomasDesbloqueados(coletarBiomasDeSave(salvoAtual));
        biomasDesbloqueadosRef.current = atualizados;
        setBiomasDesbloqueados(new Set(atualizados));
      }
    }
    handleCarregarSlot(slotIdx);
  }, [salvarJogoAgora, handleCarregarSlot]);

  return (
    <div
      data-tela={tela}
      data-hora={hora.toFixed(2)}
      className="relative h-full w-full overflow-hidden bg-[#0a1118] text-slate-100 select-none"
    >
      {/* Canvas Three.js montado sob demanda e visível apenas quando o mundo estiver pronto */}
      {sessao3DAtiva && (
        <div
          ref={mountRef}
          className={`absolute inset-0 h-full w-full ${
            tela === 'jogando' ? 'visible' : 'invisible pointer-events-none'
          }`}
        />
      )}

      {/* Tela inicial, menu central, 3 slots de save e seleção de todos os 25 biomas */}
      {tela !== 'jogando' && !diagnosticoWebGL && (
        <TelaInicial
          tela={tela}
          onMudarTela={setTela}
          slots={resumosSlots}
          biomasDesbloqueados={biomasDesbloqueados}
          slotSelecionadoNovo={slotSelecionadoNovo}
          modoVooPendente={modoVooPendente}
          onSelecionarSlotNovo={handleSelecionarSlotNovo}
          onEscolherBioma={handleEscolherBioma}
          onCarregarSlot={handleCarregarSlot}
          carregandoMundo={gerando}
          qualidade={qualidade}
          onMudarQualidade={setQualidade}
          raioRenderChunks={raioRenderChunks}
          onMudarRaioRender={setRaioRenderChunks}
          raioPreModeloChunks={raioPreModeloChunks}
          onMudarRaioPreModelo={setRaioPreModeloChunks}
          hora={hora}
          onMudarHora={(h) => {
            setCicloAutomatico(false);
            horaRef.current = h;
            engineRef.current?.definirHora(h);
            setHora(h);
          }}
          cicloAutomatico={cicloAutomatico}
          onAlternarCiclo={() => setCicloAutomatico((v) => !v)}
        />
      )}

      {/* Card de recuperação quando WebGL2 não pode ser iniciado */}
      {diagnosticoWebGL && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a1118]/95 px-4">
          <div className="w-full max-w-md rounded-xl border border-red-400/30 bg-[#141f2a] p-6 text-slate-100 shadow-2xl">
            <h2 className="text-base font-semibold text-red-100">{diagnosticoWebGL.titulo}</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {diagnosticoWebGL.mensagem}
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-300">
              {diagnosticoWebGL.dicas.map((dica) => (
                <li key={dica}>{dica}</li>
              ))}
            </ul>
            {diagnosticoWebGL.detalhe && (
              <p className="mt-3 break-words rounded border border-white/10 bg-black/25 px-2.5 py-2 font-mono text-[10px] leading-snug text-slate-400">
                {diagnosticoWebGL.detalhe}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => setTentativaEngine((n) => n + 1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-500/20 px-3.5 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/30"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Tentar novamente
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/20"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Recarregar página
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Banners de erro geral ou perda de contexto WebGL */}
      {((erro && !diagnosticoWebGL) || contextoPerdido) && (
        <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-lg border border-red-400/35 bg-[#1a0f12] px-4 py-2.5 text-xs text-red-100 shadow-2xl">
            <span>{contextoPerdido ? 'Contexto WebGL perdido. Tentando restaurar...' : erro}</span>
            {!contextoPerdido && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="shrink-0 rounded border border-red-300/40 bg-red-500/20 px-2.5 py-1 text-[11px] font-semibold text-red-50 transition hover:bg-red-500/35"
              >
                Recarregar
              </button>
            )}
          </div>
        </div>
      )}

      {/* Barra de progresso ao gerar/carregar o mundo */}
      <BarraProgresso visivel={gerando} fracao={progresso} etapa={etapa} />

      {/* MODO DE JOGO EM PRIMEIRA PESSOA: apenas movimento, correr, pulo e energia */}
      {tela === 'jogando' && (
        <>
          <div
            data-filtro-ambiente="ativo"
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[5] transition-colors duration-1000 ease-out"
            style={{
              backgroundColor: `rgba(${filtroAmbiente.corRgb}, ${
                estadoMagia.visaoNoturnaSeg > 0 || estadoCulinaria.visaoNoturnaSeg > 0
                  ? Math.min(filtroAmbiente.opacidade, 0.08)
                  : filtroAmbiente.opacidade
              })`,
            }}
          />
          <div className="fixed left-4 top-4 z-30 flex items-center gap-2">
            <button
              type="button"
              data-sfx="menu_open"
              onClick={() => {
                engineRef.current?.sairPointerLock();
                setMenuPausaAberto(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#141c26]/85 px-3 py-1.5 text-xs font-semibold text-slate-100 shadow-lg transition hover:border-[#f4c668]/70 hover:bg-[#1e2938]"
            >
              <Menu className="h-3.5 w-3.5 text-[#f4c668]" />
              Menu
            </button>
            <button
              type="button"
              data-sfx="latch"
              onClick={() => alternarMudoAudio()}
              aria-label={audioMudo ? 'Ativar áudio' : 'Silenciar áudio'}
              title={audioMudo ? 'Ativar áudio' : 'Silenciar áudio'}
              className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-[#141c26]/85 p-1.5 text-slate-100 shadow-lg transition hover:border-[#f4c668]/70 hover:bg-[#1e2938]"
            >
              {audioMudo ? (
                <VolumeX className="h-3.5 w-3.5 text-red-300" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#f4c668]" />
              )}
            </button>
          </div>

          <BadgeFpsIsolado listenerRef={fpsListenerRef} />

          <MenuPausa
            aberto={menuPausaAberto}
            slots={resumosSlots}
            slotAtivo={slotAtivo}
            onFechar={() => setMenuPausaAberto(false)}
            onCarregarSlot={handleCarregarOutroSlot}
            onMenuPrincipal={handleVoltarMenu}
            qualidade={qualidade}
            onMudarQualidade={setQualidade}
            raioRenderChunks={raioRenderChunks}
            onMudarRaioRender={setRaioRenderChunks}
            raioPreModeloChunks={raioPreModeloChunks}
            onMudarRaioPreModelo={setRaioPreModeloChunks}
            hora={hora}
            onMudarHora={(h) => {
              setCicloAutomatico(false);
              horaRef.current = h;
              engineRef.current?.definirHora(h);
              setHora(h);
            }}
            cicloAutomatico={cicloAutomatico}
            onAlternarCiclo={() => setCicloAutomatico((v) => !v)}
          />

          <div
            className="pointer-events-none fixed left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2"
            aria-hidden="true"
          >
            <div
              className="rounded-full bg-white/90 shadow-[0_0_4px_rgba(0,0,0,0.85)] transition-all duration-75"
              style={{
                width: tensaoArco > 0 ? `${Math.max(4, 10 - tensaoArco * 5)}px` : '6px',
                height: tensaoArco > 0 ? `${Math.max(4, 10 - tensaoArco * 5)}px` : '6px',
              }}
            />
            {tensaoArco > 0.01 && (
              <div className="relative mt-3 h-1.5 w-14 overflow-hidden rounded-full border border-white/30 bg-slate-950/80 shadow">
                <div
                  className={
                    'h-full transition-[width,background-color] duration-75 ' +
                    (tensaoArco >= 0.5 ? 'bg-amber-400' : 'bg-stone-300/75')
                  }
                  style={{ width: `${Math.round(tensaoArco * 100)}%` }}
                />
                <div className="absolute inset-y-0 left-1/2 w-px bg-white/75" />
              </div>
            )}
          </div>

          {tocha.equipada && (
            <div
              className={
                'fixed left-4 z-30 flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-semibold shadow-lg ' +
                (buffSopaAtivo ? 'top-[7.25rem] ' : 'top-20 ') +
                (tochaAcesa
                  ? 'border-orange-300/50 bg-[#2a1608]/88 text-orange-100'
                  : 'border-stone-400/40 bg-stone-900/85 text-stone-300')
              }
              title="Tocha Improvisada na mão esquerda (Tecla L apaga/acende)"
            >
              <IconeItem itemId="tocha_improvisada" className="h-6 w-6" />
              <span>Tocha</span>
              <span className="tabular-nums">{formatarTempoBuff(tocha.restanteSeg)}</span>
              {arcoAtivo ? (
                <span className="text-[10px] font-normal">(bloqueada)</span>
              ) : !tochaAcesa ? (
                <span className="text-[10px] font-normal">(apagada)</span>
              ) : null}
            </div>
          )}

          {(() => {
            const listaMissoesHud = montarListaMissoesAtivasHud({
              progressoVilas,
              missoesEventoFallback: missoesEvento,
              trabalhosFazendeiro,
              inventario,
              obterEstacoesVila: (id) => engineRef.current?.obterEstacoesPresentesNaVila(id),
            });
            const temBuffAtivo =
              buffSopaAtivo ||
              buffGeleiaAtivo ||
              buffMinhocaOn ||
              estadoMagia.regeneracaoSeg > 0 ||
              estadoMagia.visaoNoturnaSeg > 0 ||
              estadoMagia.invisibilidadeSeg > 0 ||
              estadoMagia.forcaSeg > 0 ||
              estadoMagia.pelePedraSeg > 0 ||
              estadoMagia.escudoArcanoSeg > 0 ||
              estadoMagia.luzGuiaSeg > 0 ||
              estadoMagia.modoBarco ||
              estadoMagia.modoMontaria ||
              culinariaTimerAtivo ||
              (venenoRestanteSeg > 0 && !efeitosAdorno.imunidadeVeneno);
            if (listaMissoesHud.length === 0 && !temBuffAtivo) return null;
            return (
              <div className="pointer-events-none fixed left-4 top-16 z-30 flex flex-col gap-1.5">
                {listaMissoesHud.length > 0 && (
                  <div className="flex w-64 max-w-[44vw] flex-col gap-1.5">
                    {listaMissoesHud.map((item) => {
                      const cls =
                        item.categoria === 'fazendeiro'
                          ? 'border-lime-400/45 bg-[#0f1f14]/90 text-lime-100'
                          : item.pronta
                            ? 'border-emerald-400/60 bg-[#0d1f18]/90 text-emerald-100'
                            : 'border-amber-300/40 bg-[#0c1520]/88 text-amber-100';
                      const labelCls =
                        item.categoria === 'fazendeiro'
                          ? 'text-lime-300'
                          : item.pronta
                            ? 'text-emerald-300'
                            : 'text-amber-300';
                      return (
                        <div
                          key={item.id}
                          className={`rounded-xl border px-3 py-1.5 shadow-lg backdrop-blur-sm ${cls}`}
                        >
                          <div className={`truncate text-[10px] font-bold uppercase tracking-wide ${labelCls}`}>
                            {item.etiqueta}
                          </div>
                          <div className="truncate text-xs font-semibold">{item.titulo}</div>
                          <div className="truncate text-[11px] opacity-85 tabular-nums">
                            {item.progressoTexto}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              {buffSopaAtivo && (
                <div
                  className="flex items-center gap-1.5 rounded-lg border border-purple-300/45 bg-[#1a1026]/88 px-2 py-1 text-xs font-semibold text-purple-100 shadow-lg"
                  title="Sopa de Cogumelo Roxa: -50% de energia em trabalhos de madeira e pedra"
                >
                  <IconeItem itemId="sopa_cogumelo_roxa" className="h-6 w-6" />
                  <span className="tabular-nums">{formatarTempoBuff(buffSopaRoxa.restanteSeg)}</span>
                </div>
              )}
              {buffGeleiaAtivo && (
                <div
                  className="flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-[#2a0f18]/88 px-2 py-1 text-xs font-semibold text-rose-100 shadow-lg"
                  title="Geleia de amora: energia regenera 2× mais rápido"
                >
                  <IconeItem itemId="geleia_amora" className="h-6 w-6" />
                  <span className="tabular-nums">2× · {formatarTempoBuff(buffGeleiaAmora.restanteSeg)}</span>
                </div>
              )}
              {buffMinhocaOn && (
                <div
                  className="flex items-center gap-1.5 rounded-lg border border-rose-300/45 bg-[#241317]/88 px-2 py-1 text-xs font-semibold text-rose-100 shadow-lg"
                  title="Minhoca: chance inicial de pesca em 20%"
                >
                  <IconeItem itemId="minhoca" className="h-6 w-6" />
                  <span className="tabular-nums">20% · {formatarTempoBuff(buffMinhoca.restanteSeg)}</span>
                </div>
              )}
              {venenoRestanteSeg > 0 && !efeitosAdorno.imunidadeVeneno && (
                <div
                  className="flex items-center gap-1.5 rounded-lg border border-lime-400/55 bg-[#18260e]/90 px-2 py-1 text-xs font-semibold text-lime-200 shadow-lg"
                  title="Envenenado: equipe o encantamento Venenoso para imunidade"
                >
                  <span>Veneno · {venenoRestanteSeg}s</span>
                </div>
              )}
              {estadoMagia.regeneracaoSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-400/50 bg-[#0e2618]/88 px-2 py-1 text-xs font-semibold text-emerald-100 shadow-lg">
                  <span className="tabular-nums">Regen · {formatarTempoBuff(estadoMagia.regeneracaoSeg)}</span>
                </div>
              )}
              {estadoMagia.visaoNoturnaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-indigo-400/50 bg-[#14172b]/88 px-2 py-1 text-xs font-semibold text-indigo-100 shadow-lg">
                  <span className="tabular-nums">Visão Not. · {formatarTempoBuff(estadoMagia.visaoNoturnaSeg)}</span>
                </div>
              )}
              {estadoMagia.invisibilidadeSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-300/50 bg-[#1c222b]/88 px-2 py-1 text-xs font-semibold text-slate-100 shadow-lg">
                  <span className="tabular-nums">Invisível · {formatarTempoBuff(estadoMagia.invisibilidadeSeg)}</span>
                </div>
              )}
              {estadoMagia.forcaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-red-400/50 bg-[#2b1212]/88 px-2 py-1 text-xs font-semibold text-red-100 shadow-lg">
                  <span className="tabular-nums">Força +8 · {formatarTempoBuff(estadoMagia.forcaSeg)}</span>
                </div>
              )}
              {estadoMagia.pelePedraSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-amber-300/50 bg-[#241e12]/88 px-2 py-1 text-xs font-semibold text-amber-100 shadow-lg">
                  <span className="tabular-nums">Pele de Pedra +12 · {formatarTempoBuff(estadoMagia.pelePedraSeg)}</span>
                </div>
              )}
              {estadoMagia.escudoArcanoSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-violet-300/55 bg-[#1e1233]/88 px-2 py-1 text-xs font-semibold text-violet-100 shadow-lg">
                  <span className="tabular-nums">Escudo +12 · {formatarTempoBuff(estadoMagia.escudoArcanoSeg)}</span>
                </div>
              )}
              {estadoMagia.luzGuiaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-yellow-300/50 bg-[#26220e]/88 px-2 py-1 text-xs font-semibold text-yellow-100 shadow-lg">
                  <span className="tabular-nums">Luz Guia · {formatarTempoBuff(estadoMagia.luzGuiaSeg)}</span>
                </div>
              )}
              {estadoMagia.modoBarco && (
                <div className="flex items-center gap-1.5 rounded-lg border border-cyan-300/50 bg-[#0e2026]/88 px-2 py-1 text-xs font-semibold text-cyan-100 shadow-lg">
                  <span>Barco</span>
                </div>
              )}
              {estadoMagia.modoMontaria && (
                <button
                  type="button"
                  onClick={() => desmontarCavaloAtual()}
                  title="Clique ou pressione R para desmontar do cavalo"
                  className="pointer-events-auto flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/55 bg-[#241c10]/90 px-2.5 py-1 text-xs font-semibold text-amber-100 shadow-lg transition hover:bg-[#342815]"
                >
                  <span>Montaria · Desmontar [R]</span>
                </button>
              )}
              {estadoCulinaria.fomeLentaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-amber-300/45 bg-[#241b0f]/88 px-2 py-1 text-xs font-semibold text-amber-100 shadow-lg">
                  <span className="tabular-nums">Fome -30% · {formatarTempoBuff(estadoCulinaria.fomeLentaSeg)}</span>
                </div>
              )}
              {estadoCulinaria.regenVidaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-emerald-400/45 bg-[#0f2418]/88 px-2 py-1 text-xs font-semibold text-emerald-100 shadow-lg">
                  <span className="tabular-nums">Caldo Regen · {formatarTempoBuff(estadoCulinaria.regenVidaSeg)}</span>
                </div>
              )}
              {estadoCulinaria.protegeFrioSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-sky-300/45 bg-[#102030]/88 px-2 py-1 text-xs font-semibold text-sky-100 shadow-lg">
                  <span className="tabular-nums">Anti-Frio · {formatarTempoBuff(estadoCulinaria.protegeFrioSeg)}</span>
                </div>
              )}
              {estadoCulinaria.protegeCalorSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-teal-300/45 bg-[#0e2624]/88 px-2 py-1 text-xs font-semibold text-teal-100 shadow-lg">
                  <span className="tabular-nums">Anti-Calor · {formatarTempoBuff(estadoCulinaria.protegeCalorSeg)}</span>
                </div>
              )}
              {estadoCulinaria.danoBonusSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-orange-400/45 bg-[#2b1710]/88 px-2 py-1 text-xs font-semibold text-orange-100 shadow-lg">
                  <span className="tabular-nums">Dano +{estadoCulinaria.danoBonus} · {formatarTempoBuff(estadoCulinaria.danoBonusSeg)}</span>
                </div>
              )}
              {estadoCulinaria.danoDobroSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-fuchsia-400/55 bg-[#28102b]/88 px-2 py-1 text-xs font-semibold text-fuchsia-100 shadow-lg">
                  <span className="tabular-nums">2× Dano · {formatarTempoBuff(estadoCulinaria.danoDobroSeg)}</span>
                </div>
              )}
              {estadoCulinaria.protecaoBonusSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-stone-300/45 bg-[#1e1d1a]/88 px-2 py-1 text-xs font-semibold text-stone-100 shadow-lg">
                  <span className="tabular-nums">Prot. +{estadoCulinaria.protecaoBonus} · {formatarTempoBuff(estadoCulinaria.protecaoBonusSeg)}</span>
                </div>
              )}
              {estadoCulinaria.velExtraSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-lime-300/45 bg-[#182610]/88 px-2 py-1 text-xs font-semibold text-lime-100 shadow-lg">
                  <span className="tabular-nums">Vel. +15% · {formatarTempoBuff(estadoCulinaria.velExtraSeg)}</span>
                </div>
              )}
              {estadoCulinaria.descontoAtaqueSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-cyan-300/45 bg-[#10242a]/88 px-2 py-1 text-xs font-semibold text-cyan-100 shadow-lg">
                  <span className="tabular-nums">Atq -30% · {formatarTempoBuff(estadoCulinaria.descontoAtaqueSeg)}</span>
                </div>
              )}
              {estadoCulinaria.energiaInfinitaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-yellow-300/60 bg-[#2b240c]/88 px-2 py-1 text-xs font-semibold text-yellow-100 shadow-lg">
                  <span className="tabular-nums">Energia Inf. · {formatarTempoBuff(estadoCulinaria.energiaInfinitaSeg)}</span>
                </div>
              )}
              {estadoCulinaria.energiaMaxBonusSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-pink-300/45 bg-[#291420]/88 px-2 py-1 text-xs font-semibold text-pink-100 shadow-lg">
                  <span className="tabular-nums">Energia +10 · {formatarTempoBuff(estadoCulinaria.energiaMaxBonusSeg)}</span>
                </div>
              )}
              {estadoCulinaria.luzPropriaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-yellow-200/45 bg-[#262310]/88 px-2 py-1 text-xs font-semibold text-yellow-100 shadow-lg">
                  <span className="tabular-nums">Luz · {formatarTempoBuff(estadoCulinaria.luzPropriaSeg)}</span>
                </div>
              )}
              {estadoCulinaria.visaoOcultaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-violet-300/45 bg-[#1b142b]/88 px-2 py-1 text-xs font-semibold text-violet-100 shadow-lg">
                  <span className="tabular-nums">Visão Lua · {formatarTempoBuff(estadoCulinaria.visaoOcultaSeg)}</span>
                </div>
              )}
              {estadoCulinaria.furtividadeSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-300/45 bg-[#181d26]/88 px-2 py-1 text-xs font-semibold text-slate-100 shadow-lg">
                  <span className="tabular-nums">Furtivo · {formatarTempoBuff(estadoCulinaria.furtividadeSeg)}</span>
                </div>
              )}
              {estadoCulinaria.visaoNoturnaSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-indigo-300/45 bg-[#14172b]/88 px-2 py-1 text-xs font-semibold text-indigo-100 shadow-lg">
                  <span className="tabular-nums">Vinho Lua · {formatarTempoBuff(estadoCulinaria.visaoNoturnaSeg)}</span>
                </div>
              )}
              {estadoCulinaria.minerioExtraSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/45 bg-[#261c10]/88 px-2 py-1 text-xs font-semibold text-amber-100 shadow-lg">
                  <span className="tabular-nums">Minério +20% · {formatarTempoBuff(estadoCulinaria.minerioExtraSeg)}</span>
                </div>
              )}
              {estadoCulinaria.descontoDurabSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-stone-200/45 bg-[#201f1b]/88 px-2 py-1 text-xs font-semibold text-stone-100 shadow-lg">
                  <span className="tabular-nums">Durab. -25% · {formatarTempoBuff(estadoCulinaria.descontoDurabSeg)}</span>
                </div>
              )}
              {estadoCulinaria.sorteRaroSeg > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg border border-yellow-400/50 bg-[#29210c]/88 px-2 py-1 text-xs font-semibold text-yellow-100 shadow-lg">
                  <span className="tabular-nums">Sorte +20% · {formatarTempoBuff(estadoCulinaria.sorteRaroSeg)}</span>
                </div>
              )}
              </div>
            );
          })()}

          {esquivaAtivaSeg > 0 && (
            <div
              className="pointer-events-none fixed bottom-[132px] left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-1"
              aria-label="Esquiva ativa"
            >
              <span className="rounded bg-[#0d141c]/85 px-2 py-0.5 text-[11px] font-bold tracking-wide text-cyan-200 shadow-md">
                Esquiva ativa
              </span>
              <div className="h-2 w-36 overflow-hidden rounded-full border border-cyan-300/60 bg-[#0d141c]/88 shadow-md">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-sky-300"
                  style={{
                    width: `${Math.min(100, Math.max(0, (esquivaAtivaSeg / DURACAO_IMUNIDADE_ESQUIVA_SEG) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {(mergulho.submerso || mergulho.arSeg < AR_MAX_SUBMERSO_SEG) &&
            !vida.morto &&
            !dormindo && (
              <div
                className="pointer-events-none fixed bottom-[216px] left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5"
                aria-label="Bolinhas de ar restantes"
              >
                {Array.from({ length: AR_MAX_SUBMERSO_SEG }, (_, idx) => {
                  const preenchido = mergulho.arSeg > idx;
                  const critico = mergulho.arSeg <= 3;
                  return (
                    <span
                      key={idx}
                      className={`h-3 w-3 rounded-full border transition-all duration-150 ${
                        preenchido
                          ? critico
                            ? 'animate-pulse border-red-100/90 bg-red-400/95 shadow-[0_0_8px_rgba(248,113,113,0.85)]'
                            : 'border-cyan-50/90 bg-sky-400/90 shadow-[0_0_8px_rgba(56,189,248,0.8)]'
                          : 'border-sky-200/35 bg-sky-950/45'
                      }`}
                    />
                  );
                })}
              </div>
            )}

          {!vida.morto && !dormindo && (
            <IndicadoresDanoHud
              danosInimigos={danosInimigos}
              danosJogador={danosJogador}
              projetarMundoParaTela={(x, y, z) =>
                engineRef.current?.projetarMundoParaTela(x, y, z) ?? null
              }
              onExpirarInimigos={expirarDanosInimigos}
              onExpirarJogador={expirarDanosJogador}
            />
          )}

          <BarraVida
            estado={vida}
            vidaMaxBonus={efeitosAdorno.vidaMaxBonus + bonusBencaosAnjo.vidaBonusPermanente}
          />
          <BarraEnergia
            energia={energiaFP}
            maxEnergia={atributos.estaminaMax}
            fome={inventario.fome}
            sono={inventario.sono}
            montadoCavalo={estadoMagia.modoMontaria || cavaloMontado !== null}
            energiaCavalo={energiaCavaloFP}
          />
          <BarraAcoes
            inventario={inventario}
            inventarioAberto={inventarioAberto}
            modoConstrucao={modoConstrucao}
            infoConstrucao={infoConstrucao}
            onAlternarArma={alternarArmaAB}
            onSelecionarArma={selecionarArmaSlot}
            onSelecionarConsumivel={selecionarConsumivel}
            onSelecionarConstrucao={selecionarConstrucao}
            onDesequiparArmaAB={handleDesequiparArmaAB}
            onDesequiparConsumivel={handleDesequiparConsumivel}
            onDesequiparConstrucao={handleDesequiparConstrucao}
            onDesequiparFeitico={handleDesequiparFeitico}
            recargasFeiticos={estadoMagia.recargasFeiticos}
            onUsarFeitico={lancarFeitico}
            atalhoSel={atalhoInvSel}
            onSelecionarAtalho={setAtalhoInvSel}
            habilidadesAberto={habilidadesAberto}
            pontosHabilidades={habilidades.pontos}
            onAbrirInventario={() => {
              setModalDormirAberto(false);
              setGaiolaAberta(null);
              setMenuFogueiraAberto(false);
              setBauAberto(false);
              setFornoAbertoId(null);
              setForjaAbertoId(null);
              setMapaExpandidoAberto(false);
              setHabilidadesAberto(false);
              setAbaInventario('equipamentos');
              setInventarioAberto((aberto) => !aberto);
            }}
            onAbrirHabilidades={() => {
              setModalDormirAberto(false);
              setGaiolaAberta(null);
              setMenuFogueiraAberto(false);
              setBauAberto(false);
              setFornoAbertoId(null);
              setForjaAbertoId(null);
              setMapaExpandidoAberto(false);
              setInventarioAberto(false);
              setHabilidadesAberto((aberto) => !aberto);
            }}
          />

          {modoConstrucao && !vida.morto && !dormindo && (
            <div
              aria-live="polite"
              className="pointer-events-none fixed bottom-[94px] left-[calc(50%+104px)] right-4 z-30 flex justify-center sm:right-[204px]"
            >
              <span className="modo-construcao-piscando rounded-md border border-[#f4c668]/55 bg-[#0e161e]/90 px-3 py-1 text-center text-xs font-bold tracking-wide text-[#f4c668] shadow-lg">
                modo construção ativo
              </span>
            </div>
          )}

          {!inventarioAberto &&
            !bauAberto &&
            fornoAbertoId === null &&
            !modalDormirAberto &&
            !menuFogueiraAberto &&
            !dormindo &&
            !vida.morto &&
            !modoConstrucao &&
            alvoMira.tipo !== 'nenhum' &&
            !(alvoMira.tipo === 'agua_pesca' && alvoMira.pescando) && (
              <div className="pointer-events-none fixed bottom-[196px] left-1/2 z-30 -translate-x-1/2 rounded-lg border border-amber-300/35 bg-[#0e161e]/85 px-3 py-1.5 text-center text-xs font-medium text-amber-100 shadow-lg">
                {alvoMira.tipo === 'terra' &&
                  (alvoMira.tipoColeta === 'areia'
                    ? 'Clique esquerdo: Coletar areia'
                    : 'Clique esquerdo: Coletar argila')}
                {alvoMira.tipo === 'grama' && 'Clique esquerdo: Coletar grama'}
                {alvoMira.tipo === 'recurso_chao' &&
                  (alvoMira.subtipo === 'pedra'
                    ? 'Clique esquerdo: Coletar pedra'
                    : 'Clique esquerdo: Coletar madeira')}
                {alvoMira.tipo === 'drop' &&
                  `Clique esquerdo: Coletar ${CATALOGO_ITENS[alvoMira.itemId].nome}${
                    alvoMira.quantidade > 1 ? ` (×${alvoMira.quantidade})` : ''
                  }`}
                {alvoMira.tipo === 'forno' &&
                  `Clique esquerdo: Abrir forno${
                    (fornos[alvoMira.fornoId]?.prontos ?? 0) > 0
                      ? ` (${fornos[alvoMira.fornoId]!.prontos} pronto${fornos[alvoMira.fornoId]!.prontos > 1 ? 's' : ''})`
                      : ''
                  }`}
                {alvoMira.tipo === 'forja' && (() => {
                  const nomeEst = CATALOGO_ITENS[alvoMira.forjaTipo]?.nome ?? 'Estação';
                  const prontosEst = contarProntosEstacao(forjas[alvoMira.forjaId]?.prontosPorItem);
                  return `Clique esquerdo: Abrir ${nomeEst}${
                    prontosEst > 0 ? ` (${prontosEst} pronto${prontosEst > 1 ? 's' : ''})` : ''
                  }`;
                })()}
                {alvoMira.tipo === 'nodo_coleta' &&
                  `${alvoMira.nome} (${alvoMira.vida}/${alvoMira.vidaMax}) · ${alvoMira.dica}`}
                {alvoMira.tipo === 'bau' && 'Clique esquerdo: Abrir baú'}
                {alvoMira.tipo === 'saco_dormir' && 'Clique esquerdo: Dormir ou guardar na bolsa'}
                {alvoMira.tipo === 'casa_dormir' && 'Clique esquerdo: Dormir na casa'}
                {alvoMira.tipo === 'tenda_dormir' && 'Clique esquerdo: Dormir na tenda (aquecida) ou guardar'}
                {alvoMira.tipo === 'gaiola_grande' &&
                  (alvoMira.estado.estado === 'aberta'
                    ? 'Clique esquerdo: Gaiola Grande aberta (armada)'
                    : alvoMira.estado.animalTipo
                      ? `Clique esquerdo: Gaiola com ${CATALOGO_CRIATURAS[alvoMira.estado.animalTipo]?.nome ?? alvoMira.estado.animalTipo}`
                      : 'Clique esquerdo: Abrir menu da Gaiola Grande')}
                {alvoMira.tipo === 'animal_laco' &&
                  (alvoMira.lacado
                    ? `Clique esquerdo: Soltar ${alvoMira.nome}`
                    : `Clique esquerdo: Laçar ${alvoMira.nome} com corda`)}
                {alvoMira.tipo === 'prender_corda' &&
                  `Clique esquerdo: Amarrar ${alvoMira.animalNome} ${
                    alvoMira.destino === 'cerca'
                      ? 'na cerca'
                      : alvoMira.destino === 'construcao'
                        ? 'na construção'
                        : alvoMira.destino === 'rocha'
                          ? 'na rocha'
                          : alvoMira.destino === 'objeto'
                            ? 'no apoio'
                            : 'na árvore'
                  }`}
                {alvoMira.tipo === 'animal_amarrado' &&
                  `Clique esquerdo: Desamarrar ${alvoMira.nome} (recuperar corda)`}
                {alvoMira.tipo === 'cavalo_interagir' &&
                  (!alvoMira.domado
                    ? `Clique esquerdo: Cuidar do Cavalo (${alvoMira.diasAlimentado}/${alvoMira.diasNecessarios} maçãs)`
                    : !alvoMira.selado
                      ? 'Clique esquerdo: Cavalo domado! Colocar Sela'
                      : 'Clique esquerdo: Montar no Cavalo / Gerenciar')}
                {alvoMira.tipo === 'fogueira' &&
                  (alvoMira.acesa
                    ? `Clique esquerdo: Fogueira (${formatarHorasFogueira(alvoMira.horasRestantes)})`
                    : 'Clique esquerdo: Fogueira apagada (acender / preparar)')}
                {alvoMira.tipo === 'ovelha_la' &&
                  (alvoMira.comTesoura
                    ? 'Clique esquerdo: Tosquiar lã da ovelha'
                    : 'Ovelha com lã · Equipe a Tesoura de Lã para tosquiar')}
                {alvoMira.tipo === 'ovelha_tosquiada' && 'Ovelha sem lã (crescendo...)'}
                {alvoMira.tipo === 'loja_vila' && 'Clique esquerdo: Abrir Loja da Vila'}
                {alvoMira.tipo === 'vendedor_cidade' && `Clique esquerdo: Loja de ${alvoMira.cidadeNome}`}
                {alvoMira.tipo === 'npc_missao_evento' && 'Clique esquerdo: Falar com Aldeão (Missão da Vila)'}
                {alvoMira.tipo === 'npc_escolta_missao' &&
                  (alvoMira.estado === 'esperando'
                    ? `Clique esquerdo: Resgatar ${alvoMira.nome}`
                    : `${alvoMira.nome} (${alvoMira.vida}/${alvoMira.vidaMax} HP) · Escolte até ${alvoMira.destinoNome}`)}
                {alvoMira.tipo === 'npc_outra_vila' && 'Clique esquerdo: Falar com Aldeão da Vila Vizinha'}
                {alvoMira.tipo === 'npc_ajudante' && 'Clique esquerdo: Falar com Ajudante da Vila'}
                {alvoMira.tipo === 'npc_agricultor' && 'Clique esquerdo: Falar com Agricultor (trocar plantação)'}
                {alvoMira.tipo === 'mercador_amaldicoado' && 'Clique esquerdo: Negociar com Mercador Amaldiçoado'}
                {alvoMira.tipo === 'forasteiro_lobisomem' && 'Clique esquerdo: Falar com Forasteiro'}
                {alvoMira.tipo === 'npc_pista_lobisomem' && 'Clique esquerdo: Ouvir morador assustado'}
                {alvoMira.tipo === 'pista_lobisomem' &&
                  (alvoMira.pista === 'garras'
                    ? 'Clique esquerdo: Examinar marcas de garras'
                    : 'Clique esquerdo: Examinar pelos de lobo')}
                {alvoMira.tipo === 'npc_necromante' && 'Clique esquerdo: Falar com Necromante'}
                {alvoMira.tipo === 'cultura_vila' && `Clique esquerdo: Colher ${CATALOGO_ITENS[alvoMira.cultura].nome} (horta da vila)`}
                {alvoMira.tipo === 'cultura_selvagem' && `Clique esquerdo: Colher ${CATALOGO_ITENS[alvoMira.cultura].nome} selvagem`}
                {alvoMira.tipo === 'item_perdido_missao' && `Clique esquerdo: Recuperar ${alvoMira.nome}`}
                {alvoMira.tipo === 'peixe_morto' &&
                  `Clique esquerdo: Coletar Peixe cru${
                    alvoMira.quantidadePeixe > 1 ? ` (×${alvoMira.quantidadePeixe})` : ''
                  }`}
                {alvoMira.tipo === 'monstro_hp' && (() => {
                  const pct = Math.max(
                    0,
                    Math.min(100, (alvoMira.vidaAprox / Math.max(1, alvoMira.vidaMax)) * 100),
                  );
                  const corBarra =
                    pct > 60 ? 'bg-emerald-500' : pct > 30 ? 'bg-amber-500' : 'bg-red-500';
                  return (
                    <span className="inline-flex items-center gap-2">
                      <span>{alvoMira.nome}</span>
                      <span className="inline-block h-2 w-20 overflow-hidden rounded-full bg-slate-800/90">
                        <span
                          className={`block h-full transition-all duration-100 ${corBarra}`}
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="tabular-nums text-[11px] text-slate-200">
                        {alvoMira.vidaAprox}/{alvoMira.vidaMax}
                      </span>
                    </span>
                  );
                })()}
                {alvoMira.tipo === 'agua_pesca' &&
                  (alvoMira.pescando
                    ? `Pescando... ${alvoMira.chance ?? 1}% · Mova-se para cancelar`
                    : alvoMira.temPeixe
                      ? 'Clique esquerdo: Lançar vara de pesca'
                      : 'Sem peixe nadando neste tile')}
              </div>
            )}

          {estadoPesca?.ativo && !vida.morto && !dormindo && (
            <div className="pointer-events-none fixed bottom-[152px] left-1/2 z-30 -translate-x-1/2 rounded-lg border border-sky-300/45 bg-[#0b1824]/90 px-3.5 py-1.5 text-center text-xs font-semibold text-sky-100 shadow-lg">
              Pescando... <span className="tabular-nums">{estadoPesca.chance}%</span>
              {estadoPesca.comMinhoca ? ' (isca)' : ''} · Mova-se para cancelar
            </div>
          )}

          {avisoHud && (() => {
            const ehAlertaCheia = /mochila.*cheia|cheia.*mochila|mochila pesada/i.test(avisoHud);
            const ehFalhaMissao = /caiu em combate|missão.*falhou/i.test(avisoHud);
            if (ehAlertaCheia) {
              return (
                <div
                  role="alert"
                  className="pointer-events-none fixed left-1/2 top-1/4 z-[70] flex max-w-[min(92vw,680px)] -translate-x-1/2 items-center gap-3.5 rounded-2xl border-2 border-rose-400/90 bg-[#1f0a0e]/95 px-6 py-4 text-center shadow-[0_0_40px_rgba(244,63,94,0.45)] backdrop-blur-md"
                >
                  <AlertTriangle className="h-9 w-9 shrink-0 text-rose-300" />
                  <span className="font-display text-xl font-extrabold uppercase tracking-wide text-rose-100 sm:text-3xl">
                    {avisoHud}
                  </span>
                </div>
              );
            }
            if (ehFalhaMissao) {
              return (
                <div
                  role="alert"
                  className="pointer-events-none fixed left-1/2 top-20 z-[70] flex max-w-[min(92vw,560px)] -translate-x-1/2 items-center gap-2.5 rounded-xl border-2 border-rose-400/85 bg-[#220b10]/95 px-5 py-2.5 text-sm font-bold text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.4)] backdrop-blur-sm"
                >
                  <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
                  <span>{avisoHud}</span>
                </div>
              );
            }
            return (
              <div className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-lg border border-[#f4c668]/45 bg-[#0e161e]/95 px-3.5 py-1.5 text-xs font-semibold text-[#f4c668] shadow-xl">
                {avisoHud}
              </div>
            );
          })()}

          {dialogoMissaoAberto && !vida.morto && !dormindo && (() => {
            const vAtiva = progressoVilas[vilaDialogoId];
            const estadoMissaoDialogo = vAtiva?.missao ?? (vilaDialogoId === 'principal' ? missoesEvento : null);
            if (!estadoMissaoDialogo) return null;
            const nivelV = vAtiva?.nivel ?? 1;
            const xpV = vAtiva?.xp ?? 0;
            const nomeV = vAtiva?.nomeVila ?? (vilaDialogoId === 'outra' ? 'Vila Vizinha' : 'Vila Principal');
            const estacoesDialogo = engineRef.current?.obterEstacoesPresentesNaVila(vilaDialogoId);
            return (
              <DialogoMissaoEvento
                aberto={dialogoMissaoAberto}
                estado={estadoMissaoDialogo}
                inventario={inventario}
                estacoesPresentes={estacoesDialogo}
                nomeVila={nomeV}
                nivelVila={nivelV}
                xpVila={xpV}
                xpProximoNivel={xpParaProximoNivelVila(nivelV)}
                onFechar={() => setDialogoMissaoAberto(false)}
                onAceitar={() => {
                  const totalAtivas = contarMissoesAtivasTotal({
                    progressoVilas: progressoVilasRef.current,
                    missoesEventoFallback: missoesEventoRef.current,
                    trabalhosFazendeiro: trabalhosFazendeiroRef.current,
                    inventario: inventarioRef.current,
                    obterEstacoesVila: (id) => engineRef.current?.obterEstacoesPresentesNaVila(id),
                  });
                  if (totalAtivas >= MAX_MISSOES_ATIVAS) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud(
                      `Você já atingiu o limite de ${MAX_MISSOES_ATIVAS} missões ativas simultâneas!`,
                    );
                    return;
                  }
                  const resAceite = aceitarMissaoEvento(estadoMissaoDialogo, inventarioRef.current);
                  const { apoioEntregue, invAtualizado, ...prox } = resAceite;
                  if (invAtualizado) {
                    inventarioRef.current = invAtualizado;
                    setInventario(invAtualizado);
                  }
                  if (vilaDialogoId === 'principal') {
                    missoesEventoRef.current = prox;
                    setMissoesEvento(prox);
                  }
                  if (vAtiva) {
                    const proxMap = {
                      ...progressoVilasRef.current,
                      [vilaDialogoId]: { ...vAtiva, missao: prox },
                    };
                    progressoVilasRef.current = proxMap;
                    setProgressoVilas(proxMap);
                  }
                  tocarSfxUi('confirm');
                  setDialogoMissaoAberto(false);
                  if (prox.missao) {
                    mostrarAvisoHud(
                      'Missão aceita (' +
                        nomeV +
                        '): ' +
                        prox.missao.titulo +
                        (apoioEntregue && apoioEntregue.length > 0
                          ? ' · Apoio de material entregue!'
                          : ''),
                    );
                  }
                }}
                onPularTutorial={() => {
                  const infoVilaD = engineRef.current
                    ?.obterTodasVilasMapa()
                    .find((v) => v.vilaId === vilaDialogoId);
                  const vPos = infoVilaD
                    ? { mundoX: infoVilaD.mundoX, mundoZ: infoVilaD.mundoZ }
                    : (engineRef.current?.obterPosicaoVilaMundo() ?? { mundoX: 0, mundoZ: 0 });
                  const seedM = seedMissaoParaVila(
                    ultimoParamsRef.current?.seed ?? 'mundo',
                    vilaDialogoId,
                  );
                  const prox = pularTutorialMissaoEvento(
                    estadoMissaoDialogo,
                    seedM,
                    vPos.mundoX,
                    vPos.mundoZ,
                    ultimoParamsRef.current ?? undefined,
                    engineRef.current?.obterContextoLocaisMissoes(
                      vPos.mundoX,
                      vPos.mundoZ,
                      contarItemNaMochila(inventarioRef.current, 'picareta_ferro') > 0 ||
                        Object.keys(forjasRef.current).length > 0,
                    ),
                    vAtiva?.nivel,
                  );
                  if (vilaDialogoId === 'principal') {
                    missoesEventoRef.current = prox;
                    setMissoesEvento(prox);
                  }
                  if (vAtiva) {
                    const proxMap = {
                      ...progressoVilasRef.current,
                      [vilaDialogoId]: { ...vAtiva, missao: prox },
                    };
                    progressoVilasRef.current = proxMap;
                    setProgressoVilas(proxMap);
                  }
                  tocarSfxUi('confirm');
                  mostrarAvisoHud('Etapa pulada! Próxima missão pronta.');
                }}
                onResgatar={() => {
                  const nivelMissao = estadoMissaoDialogo.missao?.nivel ?? 1;
                  const infoVilaD = engineRef.current
                    ?.obterTodasVilasMapa()
                    .find((v) => v.vilaId === vilaDialogoId);
                  const vPos = infoVilaD
                    ? { mundoX: infoVilaD.mundoX, mundoZ: infoVilaD.mundoZ }
                    : (engineRef.current?.obterPosicaoVilaMundo() ?? { mundoX: 0, mundoZ: 0 });
                  const seedVila = seedMissaoParaVila(
                    ultimoParamsRef.current?.seed ?? 'mundo',
                    vilaDialogoId,
                  );
                  const contextoLocais = engineRef.current?.obterContextoLocaisMissoes(
                    vPos.mundoX,
                    vPos.mundoZ,
                    contarItemNaMochila(inventarioRef.current, 'picareta_ferro') > 0 ||
                      Object.keys(forjasRef.current).length > 0,
                  );
                  const xpPrevisto = estadoMissaoDialogo.missao?.xpRecompensa ?? xpRecompensaMissao(nivelMissao);
                  const nivelVilaPrevisto = vAtiva
                    ? concederXpVila(vAtiva, xpPrevisto).vila.nivel
                    : undefined;
                  const res = resgatarRecompensaMissaoEvento(
                    estadoMissaoDialogo,
                    inventarioRef.current,
                    estacoesDialogo,
                    {
                      seed: seedVila,
                      vilaMundoX: vPos.mundoX,
                      vilaMundoZ: vPos.mundoZ,
                      parametros: ultimoParamsRef.current ?? undefined,
                      contextoLocais,
                      nivelVila: nivelVilaPrevisto,
                    },
                  );
                  if (!res.ok) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud(res.motivo ?? 'Não foi possível entregar a missão.');
                    return;
                  }
                  inventarioRef.current = res.inv;
                  setInventario(res.inv);
                  if (vilaDialogoId === 'principal') {
                    missoesEventoRef.current = res.estado;
                    setMissoesEvento(res.estado);
                  }
                  const tipoMissaoEntregue = estadoMissaoDialogo.missao?.tipo;
                  const moedasBaseMissao = estadoMissaoDialogo.missao?.recompensaMoedas ?? 0;
                  const xpGanho = estadoMissaoDialogo.missao?.xpRecompensa ?? xpRecompensaMissao(nivelMissao);
                  const bhM = bonusHabilidadesRef.current;
                  const ehMissaoCombate =
                    tipoMissaoEntregue === 'eliminar_goblins' ||
                    tipoMissaoEntregue === 'eliminar_lobos' ||
                    tipoMissaoEntregue === 'eliminar_monstros_fortes' ||
                    tipoMissaoEntregue === 'rastros_trilha' ||
                    tipoMissaoEntregue === 'ninho_monstros' ||
                    tipoMissaoEntregue === 'caverna_que_respira' ||
                    tipoMissaoEntregue === 'chefe_expedicao' ||
                    tipoMissaoEntregue === 'trazer_carne';
                  const xpJogadorMissao = Math.round(
                    (nivelMissao >= 3 ? 160 : nivelMissao >= 2 ? 95 : 45) *
                      (ehMissaoCombate ? bhM.liderVilaXpMult : 1) *
                      bhM.heroiVilaXpMult,
                  );
                  ganharXpJogador(xpJogadorMissao);
                  if (tipoMissaoEntregue === 'mensagem_outra_vila' && bhM.mensageiroMoedasMult > 1) {
                    const moedasBonus = Math.max(1, Math.round(moedasBaseMissao * (bhM.mensageiroMoedasMult - 1)));
                    const addM = adicionarItemNaMochila(inventarioRef.current, 'moeda', moedasBonus);
                    inventarioRef.current = addM.inv;
                    setInventario(addM.inv);
                  }
                  const diaHeroi = Math.max(1, Math.floor((engineRef.current?.obterHorasDecorridasMundo() ?? 0) / 24) + 1);
                  const resHeroi = concederPontoHeroiDaVila(habilidadesRef.current, diaHeroi);
                  if (resHeroi.concedeu) {
                    habilidadesRef.current = resHeroi.estado;
                    setHabilidades(resHeroi.estado);
                  }
                  let msgExtra = ` +${xpGanho} XP em ${nomeV} · +${xpJogadorMissao} XP.` +
                    (resHeroi.concedeu ? ' +1 ponto de habilidade (Herói da Vila)!' : '');
                  if (vAtiva) {
                    const xpRes = concederXpVila({ ...vAtiva, missao: res.estado }, xpGanho);
                    const proxMap = {
                      ...progressoVilasRef.current,
                      [vilaDialogoId]: xpRes.vila,
                    };
                    progressoVilasRef.current = proxMap;
                    setProgressoVilas(proxMap);
                    if (xpRes.subiuNivel) {
                      for (let i = 0; i < xpRes.niveisGanhos; i++) {
                        engineRef.current?.construirCasaExtraVila(vilaDialogoId);
                      }
                      if (xpRes.vila.nivel >= 2) {
                        engineRef.current?.garantirSegundaHortaVila(vilaDialogoId);
                      }
                      engineRef.current?.sincronizarNivelVila(
                        vilaDialogoId,
                        xpRes.vila.nivel,
                        xpRes.vila.ajudantes,
                        new Set(xpRes.vila.mortosPendentesReposicao.map((m) => m.npcChave)),
                        horaRef.current,
                      );
                      const extras: string[] = ['Nova casinha construída'];
                      if (vAtiva.nivel < 2 && xpRes.vila.nivel >= 2) {
                        extras.push('+1 fazenda');
                      }
                      if (vAtiva.nivel < 3 && xpRes.vila.nivel >= 3) {
                        extras.push('+1 guarda de dia');
                      }
                      if (vAtiva.nivel < 5 && xpRes.vila.nivel >= 5) {
                        extras.push('+3 soldados (2 de dia, 3 de noite)');
                      }
                      if (vAtiva.nivel < 7 && xpRes.vila.nivel >= 7 && !(engineRef.current?.temFornoNaVila(vilaDialogoId) ?? false)) {
                        extras.push('construa um forno na vila para o Construtor de Tijolos trabalhar');
                      }
                      if (vAtiva.nivel < 8 && xpRes.vila.nivel >= 8) {
                        extras.push('muralha de pedra com portão');
                      }
                      if (xpRes.novosAjudantes.length > 0) {
                        extras.push(
                          xpRes.novosAjudantes.length > 1
                            ? `${xpRes.novosAjudantes.length} novos ajudantes na vila`
                            : `${xpRes.novosAjudantes[0].nome} chegou na vila`,
                        );
                      }
                      msgExtra = ` ${nomeV} subiu para o Nível ${xpRes.vila.nivel}! ${extras.join(', ')}!`;
                    }
                  }
                  tocarSfxUi('confirm');
                  setDialogoMissaoAberto(false);
                  mostrarAvisoHud(
                    '+' +
                      res.moedasPagas +
                      ' Moedas!' +
                      msgExtra +
                      (res.estado.missao ? ' Nova missão disponível!' : ''),
                  );
                }}
                onDesistir={() => handleDesistirMissao(vilaDialogoId)}
                onAbrirMapa={() => setMapaExpandidoAberto(true)}
              />
            );
          })()}

          {ajudanteDialogo && !vida.morto && !dormindo && (() => {
            const vAjud = progressoVilas[ajudanteDialogo.vilaId];
            const aj = vAjud?.ajudantes.find((a) => a.id === ajudanteDialogo.ajudanteId);
            if (!vAjud || !aj) return null;
            return (
              <DialogoAjudanteVila
                aberto={true}
                ajudante={aj}
                nomeVila={vAjud.nomeVila}
                nivelVila={vAjud.nivel}
                biomaId={engineRef.current?.obterBiomaVila(vAjud.vilaId) ?? vAjud.biomaId}
                hora={hora}
                temFornoNaVila={engineRef.current?.temFornoNaVila(vAjud.vilaId) ?? false}
                onFechar={() => setAjudanteDialogo(null)}
                onEscolherTarefa={(tarefa) => {
                  const res = definirTarefaAjudante(vAjud, aj.id, tarefa);
                  if (!res.ok) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud(res.motivo ?? 'Opção bloqueada.');
                    return;
                  }
                  const proxMap = {
                    ...progressoVilasRef.current,
                    [vAjud.vilaId]: res.vila,
                  };
                  progressoVilasRef.current = proxMap;
                  setProgressoVilas(proxMap);
                  engineRef.current?.sincronizarNivelVila(
                    vAjud.vilaId,
                    res.vila.nivel,
                    res.vila.ajudantes,
                    new Set(res.vila.mortosPendentesReposicao.map((m) => m.npcChave)),
                    horaRef.current,
                  );
                  tocarSfxUi('confirm');
                  mostrarAvisoHud(`${aj.nome} vai coletar ${NOMES_TAREFA_AJUDANTE[tarefa]} toda tarde!`);
                }}
                onColetar={() => {
                  const res = coletarEstoqueAjudante(vAjud, aj.id, inventarioRef.current);
                  if (res.coletados.length === 0) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud(
                      res.restanteSemEspaco > 0
                        ? 'Sem espaço livre na mochila!'
                        : 'Nada para coletar agora.',
                    );
                    return;
                  }
                  inventarioRef.current = res.inv;
                  setInventario(res.inv);
                  const proxMap = {
                    ...progressoVilasRef.current,
                    [vAjud.vilaId]: res.vila,
                  };
                  progressoVilasRef.current = proxMap;
                  setProgressoVilas(proxMap);
                  tocarSfxUi('confirm');
                  const resumo = res.coletados
                    .map((c) => `${c.quantidade}× ${CATALOGO_ITENS[c.itemId].nome}`)
                    .join(', ');
                  mostrarAvisoHud(
                    `Coletado: ${resumo}${res.restanteSemEspaco > 0 ? ' (parte ficou guardada)' : ''}`,
                  );
                }}
              />
            );
          })()}

          {agricultorDialogoVilaId && !vida.morto && !dormindo && (() => {
            const vAgric = progressoVilas[agricultorDialogoVilaId];
            if (!vAgric) return null;
            const missoesAtivasAgora = contarMissoesAtivasTotal({
              progressoVilas,
              missoesEventoFallback: missoesEvento,
              trabalhosFazendeiro,
              inventario,
              obterEstacoesVila: (id) => engineRef.current?.obterEstacoesPresentesNaVila(id),
            });
            return (
              <DialogoAgricultor
                nomeVila={vAgric.nomeVila}
                plantacoes={vAgric.plantacoes}
                inventario={inventario}
                trabalhosAtivos={trabalhosFazendeiro.filter(
                  (t) => t.vilaId === agricultorDialogoVilaId,
                )}
                missoesAtivasCount={missoesAtivasAgora}
                maxMissoesAtivas={MAX_MISSOES_ATIVAS}
                onAceitarTrabalho={(plantacaoId) => {
                  const totalAgora = contarMissoesAtivasTotal({
                    progressoVilas: progressoVilasRef.current,
                    missoesEventoFallback: missoesEventoRef.current,
                    trabalhosFazendeiro: trabalhosFazendeiroRef.current,
                    inventario: inventarioRef.current,
                    obterEstacoesVila: (id) => engineRef.current?.obterEstacoesPresentesNaVila(id),
                  });
                  if (totalAgora >= MAX_MISSOES_ATIVAS) {
                    tocarSfxUi('denied');
                    return {
                      sucesso: false,
                      mensagem: `Limite de ${MAX_MISSOES_ATIVAS} missões ativas atingido.`,
                    };
                  }
                  const plantAlvo = vAgric.plantacoes.find((p) => p.id === plantacaoId);
                  if (!plantAlvo) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Horta não encontrada.' };
                  }
                  if (
                    buscarTrabalhoFazendeiroAtivo(
                      trabalhosFazendeiroRef.current,
                      agricultorDialogoVilaId,
                      plantacaoId,
                    )
                  ) {
                    return {
                      sucesso: false,
                      mensagem: 'Você já está trabalhando nesta horta.',
                    };
                  }
                  const novoTrab = criarTrabalhoFazendeiro(
                    agricultorDialogoVilaId,
                    vAgric.nomeVila,
                    plantAlvo,
                  );
                  if (!novoTrab) {
                    tocarSfxUi('denied');
                    return {
                      sucesso: false,
                      mensagem: 'Esta horta ainda não está pronta para colheita.',
                    };
                  }
                  const proxLista = [...trabalhosFazendeiroRef.current, novoTrab];
                  trabalhosFazendeiroRef.current = proxLista;
                  setTrabalhosFazendeiro(proxLista);
                  tocarSfxUi('confirm');
                  const nomeItem = CATALOGO_ITENS[novoTrab.cultura].nome;
                  mostrarAvisoHud(
                    `Trabalho aceito: colha ${novoTrab.alvo}× ${nomeItem} (+${novoTrab.recompensaQtdItem}× / ${novoTrab.recompensaMoedas}m).`,
                  );
                  return {
                    sucesso: true,
                    mensagem: `Trabalho aceito! Colha todos os ${novoTrab.alvo} pés de ${nomeItem} para receber ${novoTrab.recompensaQtdItem}× e ${novoTrab.recompensaMoedas} moedas.`,
                  };
                }}
                onFechar={() => setAgricultorDialogoVilaId(null)}
                onEntregarVegetal={(plantacaoId, itemId) => {
                  const rem = removerItemDaMochila(inventarioRef.current, itemId, 1);
                  if (!rem.ok) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Você não tem esse vegetal na mochila.' };
                  }
                  setInventario(rem.inv);
                  inventarioRef.current = rem.inv;
                  const proxPlant = trocarCulturaProximoCiclo(vAgric.plantacoes, plantacaoId, itemId);
                  const proxMap: EstadoProgressoVilas = {
                    ...progressoVilasRef.current,
                    [agricultorDialogoVilaId]: { ...vAgric, plantacoes: proxPlant },
                  };
                  progressoVilasRef.current = proxMap;
                  setProgressoVilas(proxMap);
                  tocarSfxUi('confirm');
                  return {
                    sucesso: true,
                    mensagem: `No próximo ciclo a horta vai cultivar ${CATALOGO_ITENS[itemId].nome}!`,
                  };
                }}
                onVenderSemente={(quantidade) => {
                  const res = venderSementeAgricultor(inventarioRef.current, quantidade);
                  if (!res.sucesso) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: res.mensagem };
                  }
                  inventarioRef.current = res.inventario;
                  setInventario(res.inventario);
                  tocarSfxUi('confirm');
                  return { sucesso: true, mensagem: res.mensagem };
                }}
              />
            );
          })()}

          {dialogoNecromanteAberto && !vida.morto && !dormindo && (
            <DialogoNecromante
              aberto={dialogoNecromanteAberto}
              inventario={inventario}
              onFechar={() => setDialogoNecromanteAberto(false)}
              onTrocar={() => {
                const res = trocarOssosPorAjudanteEsqueleto(inventarioRef.current);
                if (!res.ok) {
                  tocarSfxUi('denied');
                  return { ok: false, mensagem: res.mensagem };
                }
                inventarioRef.current = res.inv;
                setInventario(res.inv);
                tocarSfxUi('confirm');
                mostrarAvisoHud('Ajudante Esqueleto construído! Equipe-o no slot de Adorno.');
                return { ok: true, mensagem: res.mensagem };
              }}
            />
          )}

          {dialogoAnjoAberto && !vida.morto && !dormindo && (
            <DialogoAnjo
              aberto={dialogoAnjoAberto}
              bencaosAtuais={bencaosAnjo}
              onFechar={() => setDialogoAnjoAberto(false)}
              onEscolherBencao={(tipo: TipoBencaoAnjo) => {
                const proxBencaos = aplicarBencaoAnjo(bencaosAnjoRef.current, tipo);
                bencaosAnjoRef.current = proxBencaos;
                setBencaosAnjo(proxBencaos);
                const bonus = calcularBonusBencaosAnjo(proxBencaos);
                if (tipo === 'vida') {
                  const vidaMaxBonusTotal =
                    obterEfeitosAdorno(inventarioRef.current.equipados.adorno).vidaMaxBonus +
                    bonus.vidaBonusPermanente;
                  setVida((atual) => ({
                    ...atual,
                    vidaBonusExtra: Math.min(
                      vidaMaxBonusTotal,
                      Math.max(0, atual.vidaBonusExtra ?? 0) + BENCAO_VIDA_VALOR,
                    ),
                  }));
                  mostrarAvisoHud(`Bênção recebida: +${BENCAO_VIDA_VALOR} de vida permanentemente!`);
                } else if (tipo === 'dano') {
                  engineRef.current?.definirMultDanoBencao(bonus.multDanoPermanente);
                  mostrarAvisoHud(
                    `Bênção recebida: +${Math.round(BENCAO_DANO_PCT * 100)}% de dano permanentemente!`,
                  );
                } else if (tipo === 'energia') {
                  const inv = inventarioRef.current;
                  const maxEfetiva =
                    calcularEnergiaMaximaSobrevivencia({ fome: inv.fome, sono: inv.sono }) +
                    obterEfeitosAdorno(inv.equipados.adorno).energiaMaxBonus +
                    obterBonusEnergiaMaxCulinaria(estadoCulinariaRef.current) +
                    bonus.energiaBonusPermanente;
                  engineRef.current?.definirEnergiaMax(maxEfetiva);
                  engineRef.current?.adicionarEnergia(BENCAO_ENERGIA_VALOR);
                  setEnergiaFP((atual) => Math.min(maxEfetiva, atual + BENCAO_ENERGIA_VALOR));
                  mostrarAvisoHud(
                    `Bênção recebida: +${BENCAO_ENERGIA_VALOR} de energia permanentemente!`,
                  );
                }
                const proxEvento: EstadoEventosNoturnos = {
                  ...eventoNoturnoRef.current,
                  anjoReclamado: true,
                };
                eventoNoturnoRef.current = proxEvento;
                setEventoNoturno(proxEvento);
                engineRef.current?.definirEventoNoturno(proxEvento);
                setDialogoAnjoAberto(false);
                tocarSfxUi('confirm');
              }}
            />
          )}

          {lojaVilaAberto && !vida.morto && !dormindo && (() => {
            const eng = engineRef.current;
            const vPosPrincipal = eng?.obterPosicaoVilaMundo() ?? null;
            const outraPos = progressoVilas.principal?.missao.outraVila ?? null;
            let vilaLojaId = 'principal';
            let vilaLojaCentro = vPosPrincipal;
            if (eng && outraPos && progressoVilas.outra) {
              const jPos = eng.obterPosicaoJogadorMundo();
              const dPrincipal = vPosPrincipal
                ? Math.hypot(jPos.mundoX - vPosPrincipal.mundoX, jPos.mundoZ - vPosPrincipal.mundoZ)
                : Infinity;
              const dOutra = Math.hypot(jPos.mundoX - outraPos.mundoX, jPos.mundoZ - outraPos.mundoZ);
              if (dOutra < dPrincipal) {
                vilaLojaId = 'outra';
                vilaLojaCentro = { mundoX: outraPos.mundoX, mundoZ: outraPos.mundoZ };
              }
            }
            const ehLojaCidade = lojaCidadeAtiva !== null;
            const vilaLoja = progressoVilas[vilaLojaId] ?? progressoVilas.principal;
            const nivelLoja = ehLojaCidade ? 99 : vilaLoja?.nivel ?? 1;
            const nomeVilaLoja = ehLojaCidade ? `Mercador — ${lojaCidadeAtiva.cidadeNome}` : vilaLoja?.nomeVila;

            const estacoesNoPerimetro = (() => {
              if (ehLojaCidade || !eng || !vilaLojaCentro) return [];
              const todasEstacoes: EstacaoMundoPos[] = [];
              for (const fn of eng.listarFornosPosicoes()) {
                const pm = eng.cenaParaMundo(fn.x, fn.z);
                todasEstacoes.push({ tipo: 'forno_tijolos', mundoX: pm.mundoX, mundoZ: pm.mundoZ });
              }
              for (const fj of Object.values(forjas)) {
                const pm = eng.cenaParaMundo(fj.x, fj.z);
                todasEstacoes.push({ tipo: fj.tipo, mundoX: pm.mundoX, mundoZ: pm.mundoZ });
              }
              return listarTiposEstacoesNaVila(
                todasEstacoes,
                vilaLojaCentro.mundoX,
                vilaLojaCentro.mundoZ,
              );
            })();

            const catalogoLoja = ehLojaCidade
              ? montarCatalogoLojaCidade()
              : montarCatalogoLojaVila({
                  nivelVila: nivelLoja,
                  estacoesNoPerimetro,
                });

            const diaLoja = obterDiaNoMundo(eng?.obterHorasDecorridasMundo() ?? 0);
            const compradosHoje =
              estoqueLojaLegumes.dia === diaLoja ? estoqueLojaLegumes.comprados : {};
            const ofertasLegumes = ehLojaCidade
              ? []
              : gerarOfertasLegumesLoja(
                  vilaLoja?.plantacoes ?? [],
                  compradosHoje,
                  bonusHabilidades.plantacaoVilaMult,
                );
            return (
            <MenuLojaVila
              inventario={inventario}
              nivelVila={nivelLoja}
              nomeVila={nomeVilaLoja}
              ofertas={catalogoLoja}
              ofertasLegumes={ofertasLegumes}
              onComprar={(ofertaId) => {
                if (ofertaId.startsWith('loja_legume_')) {
                  const oferta = ofertasLegumes.find((o) => o.id === ofertaId);
                  if (!oferta || oferta.estoqueRestante <= 0) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Estoque diário esgotado. Volte amanhã!' };
                  }
                  const moedas = contarMoedas(inventarioRef.current);
                  if (moedas < oferta.precoMoedas) {
                    tocarSfxUi('denied');
                    return {
                      sucesso: false,
                      mensagem: `Moedas insuficientes (precisa de ${oferta.precoMoedas}).`,
                    };
                  }
                  const semMoedas = removerItemDaMochila(inventarioRef.current, 'moeda', oferta.precoMoedas);
                  if (!semMoedas.ok) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Moedas insuficientes.' };
                  }
                  const add = adicionarItemNaMochila(semMoedas.inv, oferta.itemId, 1);
                  if (add.adicionados <= 0) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Mochila cheia para receber o vegetal.' };
                  }
                  setInventario(add.inv);
                  inventarioRef.current = add.inv;
                  setEstoqueLojaLegumes({
                    dia: diaLoja,
                    comprados: {
                      ...compradosHoje,
                      [oferta.itemId]: (compradosHoje[oferta.itemId] ?? 0) + 1,
                    },
                  });
                  tocarSfxUi('craft');
                  return {
                    sucesso: true,
                    mensagem: `Comprou 1× ${CATALOGO_ITENS[oferta.itemId].nome} por ${oferta.precoMoedas} moedas!`,
                  };
                }
                const res = comprarItemLoja(inventarioRef.current, ofertaId, catalogoLoja);
                if (res.sucesso) {
                  setInventario(res.inventario);
                  tocarSfxUi('craft');
                } else {
                  tocarSfxUi('denied');
                }
                return { sucesso: res.sucesso, mensagem: res.mensagem };
              }}
              onVender={(slotIdx, qtd) => {
                const itemVendido = inventarioRef.current.mochila[slotIdx]?.itemId;
                const res = venderItemLoja(inventarioRef.current, slotIdx, qtd);
                if (res.sucesso) {
                  setInventario(res.inventario);
                  tocarSfxUi('confirm');
                  const pvMap = progressoVilasRef.current;
                  if (itemVendido && Object.keys(pvMap).length > 0) {
                    let mudouV = false;
                    const proxMap: EstadoProgressoVilas = { ...pvMap };
                    for (const [vid, v] of Object.entries(pvMap)) {
                      if (v.missao.status !== 'ativa') continue;
                      const proxM = registrarVendaLojaMissao(v.missao, itemVendido, res.quantidadeVendida ?? qtd);
                      if (proxM !== v.missao) {
                        proxMap[vid] = { ...v, missao: proxM };
                        mudouV = true;
                        if (vid === 'principal') {
                          missoesEventoRef.current = proxM;
                          setMissoesEvento(proxM);
                        }
                        if (proxM.status === 'pronta_entrega') {
                          mostrarAvisoHud(`Venda concluída (${v.nomeVila})! Volte ao aldeão para receber moedas e XP.`);
                        }
                      }
                    }
                    if (mudouV) {
                      progressoVilasRef.current = proxMap;
                      setProgressoVilas(proxMap);
                    }
                  }
                } else {
                  tocarSfxUi('denied');
                }
                return { sucesso: res.sucesso, mensagem: res.mensagem };
              }}
              onFechar={() => {
                setLojaVilaAberto(false);
                setLojaCidadeAtiva(null);
              }}
            />
            );
          })()}

          {lojaMercadorAmaldicoadoAberta && !vida.morto && !dormindo && (() => {
            const ofertasMerc = eventoDiurno.ofertas.map((o) => ({
              id: o.id,
              itemId: o.itemId,
              quantidade: 1,
              precoMoedas: o.precoMoedas,
              categoriaLoja: 'ferramenta' as const,
              origem: 'especial' as const,
            }));
            const esgotadosIds = new Set(
              eventoDiurno.ofertas.filter((o) => o.comprado).map((o) => o.id),
            );
            const precosOriginais = new Map(
              eventoDiurno.ofertas.map((o) => [o.id, o.precoNormal]),
            );
            return (
              <MenuLojaVila
                inventario={inventario}
                tituloCustomizado="Mercador Amaldiçoado"
                avisoTopo={!eventoDiurno.maldicaoAtiva ? AVISO_MERCADOR_AMALDICOADO : undefined}
                somenteCompra
                semRolagem
                ofertas={ofertasMerc}
                esgotadosIds={esgotadosIds}
                precosOriginais={precosOriginais}
                onComprar={(ofertaId) => {
                  const oferta = eventoDiurnoRef.current.ofertas.find((o) => o.id === ofertaId);
                  if (!oferta || oferta.comprado) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Este item já foi comprado.' };
                  }
                  const moedas = contarMoedas(inventarioRef.current);
                  if (moedas < oferta.precoMoedas) {
                    tocarSfxUi('denied');
                    return {
                      sucesso: false,
                      mensagem: `Moedas insuficientes (precisa de ${oferta.precoMoedas}).`,
                    };
                  }
                  const semMoedas = removerItemDaMochila(inventarioRef.current, 'moeda', oferta.precoMoedas);
                  if (!semMoedas.ok) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Moedas insuficientes.' };
                  }
                  const add = adicionarItemNaMochila(semMoedas.inv, oferta.itemId, 1);
                  if (add.adicionados <= 0) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Mochila cheia para receber o item.' };
                  }
                  const diaAtualCompra = obterDiaNoMundo(
                    engineRef.current?.obterHorasDecorridasMundo() ?? 0,
                  );
                  const reg = registrarCompraMercadorAmaldicoado(
                    eventoDiurnoRef.current,
                    ofertaId,
                    diaAtualCompra,
                    horaRef.current,
                  );
                  if (!reg.ok) {
                    tocarSfxUi('denied');
                    return { sucesso: false, mensagem: 'Oferta indisponível.' };
                  }
                  inventarioRef.current = add.inv;
                  setInventario(add.inv);
                  eventoDiurnoRef.current = reg.estado;
                  setEventoDiurno(reg.estado);
                  tocarSfxUi('craft');
                  return {
                    sucesso: true,
                    mensagem: `Comprou 1× ${CATALOGO_ITENS[oferta.itemId].nome} por ${oferta.precoMoedas} moedas. A maldição foi selada...`,
                  };
                }}
                onVender={() => ({ sucesso: false, mensagem: 'O Mercador Amaldiçoado não compra itens.' })}
                onFechar={() => {
                  setLojaMercadorAmaldicoadoAberta(false);
                  tocarSfxUi('close');
                }}
              />
            );
          })()}

          {dialogoForasteiroAberto && !vida.morto && !dormindo && (() => {
            const evDia = eventoDiurno;
            const qtdPistas = evDia.pistasLobisomem.length;
            const podeExpulsar = podeExpulsarForasteiro(evDia, hora);
            const vidFor = evDia.lobisomemVilaId ?? 'principal';
            const vFor = progressoVilas[vidFor];
            const estadoBase = vFor?.missao ?? missoesEvento;
            if (!estadoBase) return null;
            return (
              <DialogoMissaoEvento
                aberto={dialogoForasteiroAberto}
                estado={estadoBase}
                inventario={inventario}
                nomeVila={vFor?.nomeVila ?? 'Vila Principal'}
                onFechar={() => setDialogoForasteiroAberto(false)}
                onAceitar={() => {}}
                onResgatar={() => {}}
                dialogoPersonalizado={{
                  titulo: 'Forasteiro',
                  subtitulo: vFor?.nomeVila ?? 'Vila Principal',
                  selo: 'Evento Diurno',
                  fala:
                    'Venho de longe e a estrada está perigosa... Só preciso de um canto seguro para passar a noite até o amanhecer.',
                  aviso: podeExpulsar
                    ? 'Você reuniu provas suficientes. Pode expulsá-lo antes das 18:30!'
                    : evDia.investigacaoIniciada
                      ? 'Procure marcas de garras numa casa, pelos de lobo no chão ou fale com um morador.'
                      : 'Algo nele parece estranho... Você pode deixá-lo ficar ou investigar a vila.',
                  resumoExtra: `Pistas encontradas: ${qtdPistas}/${PISTAS_PARA_EXPULSAR} necessárias para expulsar`,
                  acoes: [
                    {
                      id: 'pode_ficar',
                      label: 'Pode ficar',
                      variante: 'secundario',
                      onClick: () => {
                        setDialogoForasteiroAberto(false);
                        mostrarAvisoHud('Você permitiu que o forasteiro ficasse até o anoitecer.');
                      },
                    },
                    {
                      id: 'investigar',
                      label: 'Vou investigar',
                      variante: 'primario',
                      onClick: () => {
                        const proxEv: EstadoEventosDiurnos = {
                          ...eventoDiurnoRef.current,
                          investigacaoIniciada: true,
                        };
                        eventoDiurnoRef.current = proxEv;
                        setEventoDiurno(proxEv);
                        setDialogoForasteiroAberto(false);
                        mostrarAvisoHud(
                          'Investigue a vila: procure marcas de garras, pelos de lobo e um morador que ouviu uivos.',
                        );
                      },
                    },
                    ...(podeExpulsar
                      ? [
                          {
                            id: 'expulsar',
                            label: 'Expulsar',
                            variante: 'perigo' as const,
                            onClick: () => {
                              engineRef.current?.encerrarLobisomemDisfarcado();
                              const rec = reclamarRecompensaExpulsaoLobisomem(
                                eventoDiurnoRef.current,
                              );
                              eventoDiurnoRef.current = rec.estado;
                              setEventoDiurno(rec.estado);
                              setDialogoForasteiroAberto(false);
                              if (rec.concedida) {
                                const pvMap = progressoVilasRef.current;
                                const vAlvo = pvMap[vidFor];
                                if (vAlvo) {
                                  const xpV = concederXpVila(vAlvo, rec.xpVila);
                                  const proxMap: EstadoProgressoVilas = {
                                    ...pvMap,
                                    [vidFor]: xpV.vila,
                                  };
                                  progressoVilasRef.current = proxMap;
                                  setProgressoVilas(proxMap);
                                }
                                ganharXpJogador(rec.xpJogador);
                                tocarSfxUi('confirm');
                                mostrarAvisoHud(
                                  `Você desmascarou e expulsou o forasteiro! +${rec.xpJogador} XP para você e +${rec.xpVila} XP para a vila.`,
                                );
                              }
                            },
                          },
                        ]
                      : []),
                  ],
                }}
              />
            );
          })()}

          {forjaAbertoId && forjas[forjaAbertoId] && !vida.morto && !dormindo && (() => {
            const forjaAtual = forjas[forjaAbertoId]!;
            const bausProximosForja = obterBausProximosEm(forjaAtual.x, forjaAtual.z, false);
            return (
              <MenuForja
                forja={forjaAtual}
                inventario={inventario}
                bausProximos={bausProximosForja}
                custoZero={modoVooAtivo}
                onForjar={handleForjarItem}
                onIniciarMesa={handleIniciarEstacao}
                onColetarProntosMesa={handleColetarProntosEstacao}
                onFechar={() => setForjaAbertoId(null)}
              />
            );
          })()}

          {inventarioAberto && !vida.morto && !dormindo && (() => {
            const posJogador = engineRef.current?.obterPosicaoJogadorCena();
            const bausProximosInv = posJogador
              ? obterBausProximosEm(posJogador.x, posJogador.z, false)
              : [];
            return (
              <MenuInventario
                inventario={inventario}
                atributos={atributos}
                energiaAtual={energiaFP}
                custoZero={modoVooAtivo}
                bausProximos={bausProximosInv}
                onBauProximoAtivoChange={setBauProximoInvId}
                onPegarDoBauProximo={handlePegarDoBauProximo}
                onPegarTodosBauProximo={handlePegarTodosBauProximo}
                onGuardarNoBauProximo={handleGuardarNoBauProximo}
                onFechar={() => setInventarioAberto(false)}
                onAbrirHabilidades={() => setHabilidadesAberto(true)}
                pontosHabilidades={habilidades.pontos}
                abaEsquerda={abaInventario}
                onMudarAbaEsquerda={setAbaInventario}
                onUsarItemSlot={(slotIdx) => {
                const slot = inventarioRef.current.mochila[slotIdx];
                if (slot) consumirPorId(slot.itemId, { preferirSlotMochila: slotIdx });
              }}
              onEquiparSlot={(slotIdx) => {
                const slotItem = inventarioRef.current.mochila[slotIdx];
                const arcoMaoAtiva = ehArmaDuasMaos(obterArmaAtiva(inventarioRef.current).itemId);
                if (slotItem?.itemId === 'tocha_improvisada') {
                  if (arcoMaoAtiva) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud('A mão esquerda fica bloqueada com arco ou cajado equipado.');
                    return;
                  }
                  // Mão esquerda: não mexe na arma/ferramenta da mão direita
                  const r = equiparTochaDaMochila(tochaRef.current, inventarioRef.current);
                  if (!r.ok) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud(r.mensagem);
                    return;
                  }
                  tocarSfxUi('equip');
                  inventarioRef.current = r.inv;
                  setInventario(r.inv);
                  tochaRef.current = r.estado;
                  setTocha(r.estado);
                  mostrarAvisoHud(r.mensagem);
                  return;
                }
                if (slotItem && ehEscudoFisico(slotItem.itemId) && arcoMaoAtiva) {
                  tocarSfxUi('denied');
                  mostrarAvisoHud('A mão esquerda fica bloqueada com arco ou cajado equipado.');
                  return;
                }
                tocarSfxUi('equip');
                setInventario((prev) => equiparItemDaMochila(prev, slotIdx));
              }}
              tochaMaoEsquerda={tocha}
              onAlternarTocha={() => {
                if (ehArmaDuasMaos(obterArmaAtiva(inventarioRef.current).itemId)) {
                  tocarSfxUi('denied');
                  mostrarAvisoHud('A mão esquerda fica bloqueada com arco ou cajado equipado.');
                  return;
                }
                const atual = tochaRef.current;
                if (!atual.equipada) return;
                if (!atual.acesa && !temPederneira(inventarioRef.current)) {
                  tocarSfxUi('denied');
                  mostrarAvisoHud('Você precisa de uma Pederneira na mochila para acender a tocha.');
                  return;
                }
                const prox = alternarTochaMaoEsquerda(atual);
                tocarSfxUi('equip');
                tochaRef.current = prox;
                setTocha(prox);
                mostrarAvisoHud(prox.acesa ? 'Tocha acesa na mão esquerda.' : 'Tocha apagada (o tempo restante foi guardado).');
              }}
              onDesequipar={(slotEquip: SlotEquipamentoId) => {
                const atual = inventarioRef.current;
                const proximo = desequiparSlot(atual, slotEquip);
                if (proximo === atual) {
                  if (atual.equipados[slotEquip]) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud(
                      slotEquip === 'adorno' && atual.equipados.adorno === 'cinto_equipamentos'
                        ? 'Espaço insuficiente na mochila para guardar o cinto e as ferramentas dos slots 3 e 4.'
                        : 'Mochila cheia para desequipar este item.',
                    );
                  }
                  return;
                }
                tocarSfxUi('equip');
                inventarioRef.current = proximo;
                setInventario(proximo);
              }}
              onDesequiparArmaAB={handleDesequiparArmaAB}
              onDescartarSlot={(slotIdx) => {
                tocarSfxUi('drop');
                setInventario((prev) => descartarSlotMochila(prev, slotIdx));
              }}
              onCriarItem={handleCriarItem}
              onEquiparConstrucaoSlot={handleEquiparConstrucaoSlot}
              onDesequiparConstrucao={handleDesequiparConstrucao}
              onEquiparConsumivelSlot={(slotIdx) => {
                const res = equiparConsumivelDaMochila(inventarioRef.current, slotIdx);
                if (!res.ok) {
                  tocarSfxUi('denied');
                  return;
                }
                tocarSfxUi('equip');
                inventarioRef.current = res.inv;
                setInventario(res.inv);
                const ci = res.slot ?? 0;
                const idEq = res.inv.consumiveisBarra[ci];
                const nome = idEq ? CATALOGO_ITENS[idEq].nome : 'Consumível';
                mostrarAvisoHud(
                  res.jaEquipado
                    ? nome + ' empilhado no slot de consumível ' + (ci + 1)
                    : nome + ' equipado no slot de consumível ' + (ci + 1) +
                        (res.substituiu ? ' (substituiu ' + CATALOGO_ITENS[res.substituiu].nome + ')' : ''),
                );
              }}
              onDesequiparConsumivel={handleDesequiparConsumivel}
              onDesequiparFeitico={handleDesequiparFeitico}
              atalhoSel={atalhoInvSel}
              onSelecionarAtalho={setAtalhoInvSel}
              onEncantarArmaSlot={(slotIdx) => {
                const res = encantarArmaAtivaDaMochila(
                  inventarioRef.current,
                  slotIdx,
                  bonusHabilidadesRef.current.encantoDuracaoMult,
                );
                if (!res.ok) {
                  tocarSfxUi('denied');
                  mostrarAvisoHud(res.mensagem);
                  return;
                }
                tocarSfxUi('equip');
                inventarioRef.current = res.inv;
                setInventario(res.inv);
                mostrarAvisoHud(res.mensagem);
              }}
              onEquiparFeiticoSlot={(slotIdx) => {
                const res = equiparFeiticoNaBarra(inventarioRef.current, slotIdx);
                if (!res.ok) {
                  tocarSfxUi('denied');
                  mostrarAvisoHud(res.mensagem);
                  return;
                }
                tocarSfxUi('equip');
                inventarioRef.current = res.inv;
                setInventario(res.inv);
                mostrarAvisoHud(res.mensagem);
              }}
              onUsarExploracaoSlot={(slotIdx) => {
                const slot = inventarioRef.current.mochila[slotIdx];
                if (slot) usarExploracao(slot.itemId);
              }}
            />
            );
          })()}

          {habilidadesAberto && !vida.morto && !dormindo && (
            <MenuHabilidades
              estado={habilidades}
              onComprar={handleComprarHabilidade}
              onFechar={() => setHabilidadesAberto(false)}
            />
          )}

          {fornoAbertoId !== null && fornos[fornoAbertoId] && !vida.morto && !dormindo && (() => {
            const posForno =
              engineRef.current?.obterPosicaoForno(fornoAbertoId) ??
              engineRef.current?.obterPosicaoJogadorCena();
            const bausProximosForno = posForno
              ? obterBausProximosEm(posForno.x, posForno.z, false)
              : [];
            return (
              <MenuForno
                forno={fornos[fornoAbertoId]}
                inventario={inventario}
                bausProximos={bausProximosForno}
                custoZero={modoVooAtivo}
                onFechar={() => setFornoAbertoId(null)}
                onIniciarFabricacao={handleIniciarFabricacaoForno}
                onColetarProntos={handleColetarProntosForno}
              />
            );
          })()}

          {bauAberto && !vida.morto && !dormindo && (() => {
            const ehBauInicial = bauAtivoId === 'inicial';
            const ehBauRuina = bauAtivoId.startsWith(PREFIXO_BAU_RUINA);
            const ehBauCaverna = bauAtivoId.startsWith(PREFIXO_BAU_CAVERNA);
            const infoBauCaverna = ehBauCaverna
              ? engineRef.current?.obterInfoBauCaverna(bauAtivoId) ?? null
              : null;
            const bauAtual = ehBauInicial
              ? bau
              : (bausExtras[bauAtivoId] ?? criarBauTesteInicial());
            const obterBauRefAtual = () =>
              bauAtivoIdRef.current === 'inicial'
                ? bauRef.current
                : (bausExtrasRef.current[bauAtivoIdRef.current] ?? criarBauTesteInicial());
            const salvarBauAtual = (novoBau: Array<SlotInventario | null>) => {
              const idAlvo = bauAtivoIdRef.current;
              if (idAlvo === 'inicial') {
                bauRef.current = novoBau;
                setBau(novoBau);
              } else {
                const prox = { ...bausExtrasRef.current, [idAlvo]: novoBau };
                bausExtrasRef.current = prox;
                setBausExtras(prox);
              }
            };
            const vazio = bauEstaVazio(bauAtual);
            return (
              <MenuBau
                bau={bauAtual}
                inventario={inventario}
                titulo={
                  ehBauInicial
                    ? 'Baú de equipamentos'
                    : ehBauRuina
                      ? 'Baú das Ruínas'
                      : ehBauCaverna
                        ? `Baú da Caverna (${infoBauCaverna?.nomeProfundidade ?? 'Rasa'})`
                        : 'Baú'
                }
                podeRecolher={!ehBauRuina && !ehBauCaverna}
                estaVazio={vazio}
                onRecolher={() => {
                  const idAlvo = bauAtivoIdRef.current;
                  if (!bauEstaVazio(obterBauRefAtual())) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud('Esvazie o baú antes de recolher.');
                    return;
                  }
                  const add = adicionarItemNaMochila(inventarioRef.current, 'bau_madeira', 1);
                  if (add.adicionados <= 0) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud('Mochila cheia para recolher o baú!');
                    return;
                  }
                  const ok = engineRef.current?.recolherBauColocado(idAlvo) ?? false;
                  if (!ok) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud('Não foi possível recolher o baú.');
                    return;
                  }
                  if (idAlvo !== 'inicial') {
                    const proxExtras = { ...bausExtrasRef.current };
                    delete proxExtras[idAlvo];
                    bausExtrasRef.current = proxExtras;
                    setBausExtras(proxExtras);
                  }
                  inventarioRef.current = add.inv;
                  setInventario(add.inv);
                  setVersaoEstacoesVila((v) => v + 1);
                  bauAtivoIdRef.current = 'inicial';
                  setBauAtivoId('inicial');
                  setBauAberto(false);
                  tocarSfxUi('gather');
                  mostrarAvisoHud('Baú recolhido para reposicionar!');
                }}
                onFechar={() => setBauAberto(false)}
                onPegar={(bauIdx) => {
                  const bAtual = obterBauRefAtual();
                  const res = transferirDoBauParaMochila(inventarioRef.current, bAtual, bauIdx);
                  if (res.transferiu) {
                    setInventario(res.inv);
                    salvarBauAtual(res.bau);
                  }
                }}
                onPegarTodos={() => {
                  let invAtual = inventarioRef.current;
                  let bAtual = obterBauRefAtual();
                  let qtdTotal = 0;
                  for (let i = 0; i < bAtual.length; i++) {
                    const origem = bAtual[i];
                    if (!origem) continue;
                    const r = transferirDoBauParaMochila(invAtual, bAtual, i);
                    if (!r.transferiu) break;
                    invAtual = r.inv;
                    bAtual = r.bau;
                    qtdTotal++;
                  }
                  if (qtdTotal > 0) {
                    setInventario(invAtual);
                    salvarBauAtual(bAtual);
                  }
                }}
                onGuardar={(mochilaIdx) => {
                  const res = transferirDaMochilaParaBau(
                    inventarioRef.current,
                    obterBauRefAtual(),
                    mochilaIdx,
                  );
                  if (res.transferiu) {
                    setInventario(res.inv);
                    salvarBauAtual(res.bau);
                  }
                }}
              />
            );
          })()}

          {modalDormirAberto && !vida.morto && !dormindo && (() => {
            const aquecido =
              dormindoEmCasa ||
              dormindoNaTenda ||
              (engineRef.current?.temFogueiraAcesaParaSono(sacoDormirAtivoId) ?? false);
            return (
              <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 px-4">
                <div className="w-full max-w-xs rounded-xl border border-[#f4c668]/45 bg-[#0e161e]/95 p-5 text-center shadow-2xl">
                  <p className="font-display text-base font-semibold text-slate-100">
                    {hora < 6 || hora >= 18
                      ? 'Deseja dormir até o amanhecer?'
                      : 'Deseja dormir até a noite?'}
                  </p>
                  <p className={`mt-1.5 text-[11px] ${aquecido ? 'text-slate-400' : 'text-sky-300/90'}`}>
                    {dormindoEmCasa
                      ? 'Abrigo da casa: recupera 1 coração de vida.'
                      : dormindoNaTenda
                        ? 'Tenda Grande aquecida: não precisa de fogueira e recupera 1 coração de vida.'
                        : aquecido
                          ? 'Recupera 1 coração de vida.'
                          : 'Sem fogueira acesa por perto: não recuperará ferimentos.'}
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    <div className="flex justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={confirmarDormir}
                        className="flex-1 rounded-lg border border-[#f4c668]/60 bg-[#f4c668]/25 px-4 py-2 text-xs font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/35"
                      >
                        Dormir
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalDormirAberto(false)}
                        className="flex-1 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20"
                      >
                        Cancelar
                      </button>
                    </div>
                    {!dormindoEmCasa && (
                      <button
                        type="button"
                        onClick={() => {
                          const itemRecolher = dormindoNaTenda ? 'tenda_grande' : 'saco_dormir';
                          const nomeRecolher = dormindoNaTenda ? 'tenda grande' : 'saco de dormir';
                          const add = adicionarItemNaMochila(inventarioRef.current, itemRecolher, 1);
                          if (add.adicionados <= 0) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud(`Mochila cheia para guardar a ${nomeRecolher}!`);
                            return;
                          }
                          const ok = dormindoNaTenda
                            ? (engineRef.current?.recolherTendaGrande(sacoDormirAtivoIdRef.current) ?? false)
                            : (engineRef.current?.recolherSacoDormir(sacoDormirAtivoIdRef.current) ?? false);
                          setModalDormirAberto(false);
                          setDormindoNaTenda(false);
                          if (!ok) {
                            mostrarAvisoHud(`Não foi possível recolher ${dormindoNaTenda ? 'a tenda grande' : 'o saco de dormir'}.`);
                            return;
                          }
                          inventarioRef.current = add.inv;
                          setInventario(add.inv);
                          setVersaoEstacoesVila((v) => v + 1);
                          tocarSfxUi('gather');
                          mostrarAvisoHud(
                            dormindoNaTenda
                              ? 'Tenda Grande guardada na bolsa!'
                              : 'Saco de dormir guardado na bolsa!',
                          );
                        }}
                        className="w-full rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                      >
                        Guardar na bolsa
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {gaiolaAberta && !vida.morto && !dormindo && (() => {
            const capturada = gaiolaAberta.estado === 'capturada' && gaiolaAberta.animalTipo !== null;
            const animalNome = gaiolaAberta.animalTipo
              ? (CATALOGO_CRIATURAS[gaiolaAberta.animalTipo]?.nome ?? gaiolaAberta.animalTipo)
              : null;
            const domavel = capturada && ehAnimalHostilDomavel(gaiolaAberta.animalTipo);
            const diasParaDomar = resolverDiasCarneParaDomar(bonusHabilidades.diasParaDomarAnimal);
            const domadoEfetivo =
              gaiolaAberta.domado || gaiolaAberta.diasAlimentado >= diasParaDomar;
            const diaAtualGaiola = obterDiaNoMundo(engineRef.current?.obterHorasDecorridasMundo() ?? 0);
            const carneDisp = domavel ? encontrarCarneDisponivelParaGaiola(inventario) : null;
            const jaAlimentouHoje =
              gaiolaAberta.ultimoDiaAlimentado !== null &&
              gaiolaAberta.ultimoDiaAlimentado >= diaAtualGaiola;
            const petItemId = obterPetDoAnimal(gaiolaAberta.animalTipo);
            return (
              <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 px-4">
                <div className="w-full max-w-xs rounded-xl border border-amber-300/45 bg-[#0e161e]/95 p-5 text-center shadow-2xl">
                  <p className="font-display text-base font-semibold text-slate-100">
                    Gaiola Grande
                  </p>
                  {!capturada ? (
                    <p className="mt-1.5 text-[11px] text-slate-300">
                      Armadilha aberta no chão (cruz 3×3). Afaste-se até 30 tiles sem olhar para ela ou aguarde um animal de médio porte passar por cima.
                    </p>
                  ) : domavel ? (
                    <div className="mt-2 space-y-1.5">
                      <p className="text-xs font-semibold text-amber-200">
                        Capturado: {animalNome}
                      </p>
                      <p className="text-[11px] text-slate-300">
                        {domadoEfetivo
                          ? 'Animal domesticado! Pronto para virar seu Pet.'
                          : `Doma com carne: ${gaiolaAberta.diasAlimentado}/${diasParaDomar} ${diasParaDomar === 1 ? 'dia' : 'dias'}`}
                      </p>
                      {!domadoEfetivo && (
                        <div className="mx-auto mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-emerald-400 transition-all"
                            style={{
                              width: `${Math.min(100, (gaiolaAberta.diasAlimentado / diasParaDomar) * 100)}%`,
                            }}
                          />
                        </div>
                      )}
                      {!domadoEfetivo && (
                        <p className="text-[10px] text-slate-400">
                          {jaAlimentouHoje
                            ? `Já alimentado no dia ${diaAtualGaiola}. Volte amanhã.`
                            : carneDisp
                              ? `Carne disponível: ${CATALOGO_ITENS[carneDisp].nome}`
                              : 'Sem carne na mochila ou barra.'}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-200">
                      Capturado: <span className="font-semibold text-emerald-200">{animalNome}</span>
                      <span className="mt-1 block text-[11px] text-slate-400">
                        Este animal não é domado na gaiola — você pode soltá-lo ou laçá-lo com a corda.
                      </span>
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-2">
                    {domavel && domadoEfetivo && petItemId && (
                      <button
                        type="button"
                        onClick={() => {
                          const add = adicionarItemNaMochila(inventarioRef.current, petItemId, 1);
                          if (add.adicionados <= 0) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud('Mochila cheia para receber o Pet!');
                            return;
                          }
                          inventarioRef.current = add.inv;
                          setInventario(add.inv);
                          const reaberta: EstadoGaiolaDados = {
                            ...gaiolaAberta,
                            estado: 'aberta',
                            animalTipo: null,
                            diasAlimentado: 0,
                            ultimoDiaAlimentado: null,
                            domado: false,
                          };
                          engineRef.current?.atualizarEstadoGaiola(reaberta);
                          setGaiolaAberta(null);
                          tocarSfxUi('gather');
                          mostrarAvisoHud(`${CATALOGO_ITENS[petItemId].nome} adicionado! Equipe no slot Pet.`);
                        }}
                        className="w-full rounded-lg border border-emerald-400/60 bg-emerald-500/25 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/35"
                      >
                        Domesticar e pegar Pet
                      </button>
                    )}

                    {domavel && !domadoEfetivo && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = alimentarAnimalNaGaiola(
                            gaiolaAberta,
                            inventarioRef.current,
                            diaAtualGaiola,
                            undefined,
                            diasParaDomar,
                          );
                          if (!res.ok) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud(res.mensagem);
                            return;
                          }
                          inventarioRef.current = res.inv;
                          setInventario(res.inv);
                          engineRef.current?.atualizarEstadoGaiola(res.gaiola);
                          setGaiolaAberta(res.gaiola);
                          tocarSfxUi('gather');
                          mostrarAvisoHud(res.mensagem);
                        }}
                        className="w-full rounded-lg border border-[#f4c668]/60 bg-[#f4c668]/20 px-4 py-2 text-xs font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/30 disabled:opacity-50"
                      >
                        Alimentar com carne
                      </button>
                    )}

                    {capturada && (
                      <button
                        type="button"
                        onClick={() => {
                          const reaberta: EstadoGaiolaDados = {
                            ...gaiolaAberta,
                            estado: 'aberta',
                            animalTipo: null,
                            diasAlimentado: 0,
                            ultimoDiaAlimentado: null,
                            domado: false,
                          };
                          engineRef.current?.atualizarEstadoGaiola(reaberta);
                          setGaiolaAberta(reaberta);
                          mostrarAvisoHud(`${animalNome} foi solto(a). Gaiola armada novamente.`);
                        }}
                        className="w-full rounded-lg border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                      >
                        Soltar animal
                      </button>
                    )}

                    {!capturada && (
                      <button
                        type="button"
                        onClick={() => {
                          const add = adicionarItemNaMochila(inventarioRef.current, 'gaiola_grande', 1);
                          if (add.adicionados <= 0) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud('Mochila cheia para guardar a gaiola!');
                            return;
                          }
                          const ok = engineRef.current?.recolherGaiolaGrande(gaiolaAberta.id) ?? false;
                          setGaiolaAberta(null);
                          if (!ok) {
                            mostrarAvisoHud('Não foi possível recolher a gaiola.');
                            return;
                          }
                          inventarioRef.current = add.inv;
                          setInventario(add.inv);
                          setVersaoEstacoesVila((v) => v + 1);
                          tocarSfxUi('gather');
                          mostrarAvisoHud('Gaiola Grande guardada na bolsa!');
                        }}
                        className="w-full rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                      >
                        Recolher gaiola na bolsa
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setGaiolaAberta(null)}
                      className="w-full rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20"
                    >
                      Fechar
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {cavaloAberto && !vida.morto && !dormindo && (() => {
            const diaAtualCavalo = obterDiaNoMundo(engineRef.current?.obterHorasDecorridasMundo() ?? 0);
            const macaDisp = encontrarMacaDisponivelParaCavalo(inventario);
            const qtdSelas = contarItemNaMochila(inventario, 'sela');
            const jaAlimentouHoje =
              cavaloAberto.ultimoDiaAlimentadoMaca !== null &&
              cavaloAberto.ultimoDiaAlimentadoMaca >= diaAtualCavalo;
            const domadoEfetivo =
              cavaloAberto.domado || cavaloAberto.diasAlimentadoMaca >= DIAS_MACA_PARA_DOMAR;
            const energiaCav = obterEnergiaCavalo(cavaloAberto);
            const energiaCavPct = Math.round(energiaCav);
            return (
              <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 px-4">
                <div className="w-full max-w-xs rounded-xl border border-amber-300/45 bg-[#0e161e]/95 p-5 text-center shadow-2xl">
                  <p className="font-display text-base font-semibold text-slate-100">
                    Cavalo
                  </p>
                  <div className="mt-2 space-y-1.5">
                    <p className="text-xs font-semibold text-amber-200">
                      {cavaloAberto.selado
                        ? 'Montaria selada e pronta para cavalgar'
                        : domadoEfetivo
                          ? 'Cavalo domado! Falta colocar a Sela'
                          : cavaloAberto.amarrado
                            ? `Doma com maçãs: ${cavaloAberto.diasAlimentadoMaca}/${DIAS_MACA_PARA_DOMAR} dias`
                            : 'Cavalo solto (amarre com corda para iniciar doma)'}
                    </p>
                    {!domadoEfetivo && (
                      <div className="mx-auto mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all"
                          style={{
                            width: `${Math.min(100, (cavaloAberto.diasAlimentadoMaca / DIAS_MACA_PARA_DOMAR) * 100)}%`,
                          }}
                        />
                      </div>
                    )}
                    {domadoEfetivo && (
                      <div className="mt-1 space-y-1 rounded-lg border border-amber-300/20 bg-white/5 px-2.5 py-2">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-amber-200">
                          <span>Energia / Fome</span>
                          <span className="tabular-nums">{energiaCavPct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                          <div
                            className={`h-full rounded-full transition-all ${
                              energiaCavPct <= 15
                                ? 'bg-red-500'
                                : energiaCavPct <= 40
                                  ? 'bg-amber-400'
                                  : 'bg-amber-500'
                            }`}
                            style={{ width: `${energiaCav}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {macaDisp
                            ? `Maçã silvestre recarrega +${RECARGA_MACA_CAVALO_PCT}% da energia do cavalo.`
                            : 'Sem Maçã silvestre na mochila ou barra.'}
                        </p>
                      </div>
                    )}
                    {!domadoEfetivo && (
                      <p className="text-[10px] text-slate-400">
                        {!cavaloAberto.amarrado
                          ? 'Use uma Corda para amarrar o cavalo em uma árvore ou outro apoio.'
                          : jaAlimentouHoje
                            ? `Já alimentado no dia ${diaAtualCavalo}. Volte amanhã com maçã.`
                            : macaDisp
                              ? `Disponível: ${CATALOGO_ITENS[macaDisp].nome}`
                              : 'Sem Maçã silvestre na mochila ou barra.'}
                      </p>
                    )}
                    {domadoEfetivo && !cavaloAberto.selado && (
                      <p className="text-[10px] text-slate-400">
                        {qtdSelas > 0
                          ? `Sela disponível na mochila (×${qtdSelas}).`
                          : 'Fabrique uma Sela na Mesa de Artesanato para montar.'}
                      </p>
                    )}
                    {cavaloAberto.selado && (
                      <p className="text-[10px] text-slate-400">
                        W anda para frente, A/D viram o cavalo e o mouse move apenas a câmera.
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    {!domadoEfetivo && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = alimentarCavaloComMaca(
                            cavaloAberto,
                            inventarioRef.current,
                            diaAtualCavalo,
                          );
                          if (!res.ok) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud(res.mensagem);
                            return;
                          }
                          inventarioRef.current = res.inv;
                          setInventario(res.inv);
                          engineRef.current?.atualizarEstadoCavalo(res.cavalo);
                          setCavaloAberto(res.cavalo);
                          tocarSfxUi('gather');
                          mostrarAvisoHud(res.mensagem);
                        }}
                        className="w-full rounded-lg border border-[#f4c668]/60 bg-[#f4c668]/20 px-4 py-2 text-xs font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/30"
                      >
                        Alimentar com Maçã silvestre
                      </button>
                    )}

                    {domadoEfetivo && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = recarregarEnergiaCavaloComMaca(
                            cavaloAberto,
                            inventarioRef.current,
                          );
                          if (!res.ok) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud(res.mensagem);
                            return;
                          }
                          inventarioRef.current = res.inv;
                          setInventario(res.inv);
                          engineRef.current?.atualizarEstadoCavalo(res.cavalo);
                          setCavaloAberto(res.cavalo);
                          tocarSfxUi('gather');
                          mostrarAvisoHud(res.mensagem);
                        }}
                        className="w-full rounded-lg border border-[#f4c668]/60 bg-[#f4c668]/20 px-4 py-2 text-xs font-semibold text-[#f4c668] transition hover:bg-[#f4c668]/30"
                      >
                        {`Dar Maçã silvestre (+${RECARGA_MACA_CAVALO_PCT}% Energia)`}
                      </button>
                    )}

                    {domadoEfetivo && !cavaloAberto.selado && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = colocarSelaNoCavalo(cavaloAberto, inventarioRef.current);
                          if (!res.ok) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud(res.mensagem);
                            return;
                          }
                          inventarioRef.current = res.inv;
                          setInventario(res.inv);
                          engineRef.current?.atualizarEstadoCavalo(res.cavalo);
                          setCavaloAberto(res.cavalo);
                          tocarSfxUi('equip');
                          mostrarAvisoHud(res.mensagem);
                        }}
                        className="w-full rounded-lg border border-emerald-400/60 bg-emerald-500/25 px-4 py-2 text-xs font-semibold text-emerald-100 transition hover:bg-emerald-500/35"
                      >
                        Colocar Sela
                      </button>
                    )}

                    {cavaloAberto.selado && (
                      <button
                        type="button"
                        onClick={() => {
                          if (estadoMagiaRef.current.modoMontaria) {
                            desmontarCavaloAtual(true);
                          }
                          const montado = engineRef.current?.montarNoCavalo(cavaloAberto.uid);
                          if (!montado) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud('Não foi possível montar neste cavalo.');
                            return;
                          }
                          cavaloMontadoRef.current = montado;
                          setCavaloMontado(montado);
                          setEnergiaCavaloFP(obterEnergiaCavalo(montado));
                          setEstadoMagia((e) => ({ ...e, modoMontaria: true, modoBarco: false }));
                          setCavaloAberto(null);
                          tocarSfxUi('equip');
                          mostrarAvisoHud('Montado no cavalo! Pressione R para desmontar.');
                        }}
                        className="w-full rounded-lg border border-amber-300/70 bg-amber-500/25 px-4 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-500/35"
                      >
                        Montar no Cavalo
                      </button>
                    )}

                    {cavaloAberto.selado && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = retirarSelaDoCavalo(cavaloAberto, inventarioRef.current);
                          if (!res.ok) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud(res.mensagem);
                            return;
                          }
                          inventarioRef.current = res.inv;
                          setInventario(res.inv);
                          engineRef.current?.atualizarEstadoCavalo(res.cavalo);
                          setCavaloAberto(res.cavalo);
                          tocarSfxUi('gather');
                          mostrarAvisoHud(res.mensagem);
                        }}
                        className="w-full rounded-lg border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
                      >
                        Retirar Sela
                      </button>
                    )}

                    {cavaloAberto.amarrado && (
                      <button
                        type="button"
                        onClick={() => {
                          const add = adicionarItemNaMochila(inventarioRef.current, 'corda', 1);
                          if (add.adicionados <= 0) {
                            tocarSfxUi('denied');
                            mostrarAvisoHud('Mochila cheia para guardar a corda!');
                            return;
                          }
                          inventarioRef.current = add.inv;
                          setInventario(add.inv);
                          const proxCav: EstadoCavaloDados = {
                            ...cavaloAberto,
                            amarrado: false,
                            ancoraX: undefined,
                            ancoraY: undefined,
                            ancoraZ: undefined,
                          };
                          engineRef.current?.atualizarEstadoCavalo(proxCav);
                          setCavaloAberto(proxCav);
                          tocarSfxUi('gather');
                          mostrarAvisoHud('Cavalo desamarrado! +1 Corda');
                        }}
                        className="w-full rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20"
                      >
                        Desamarrar (recuperar corda)
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setCavaloAberto(null)}
                      className="w-full rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20"
                    >
                      Fechar
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {menuFogueiraAberto && !vida.morto && !dormindo && (() => {
            const posFogueira =
              engineRef.current?.obterPosicaoFogueira(fogueiraAtivaId) ??
              engineRef.current?.obterPosicaoJogadorCena();
            const bausProximosFogueira = posFogueira
              ? obterBausProximosEm(posFogueira.x, posFogueira.z, false)
              : [];
            return (
              <MenuFogueira
                estado={estadoFogueira}
                inventario={inventario}
                bausProximos={bausProximosFogueira}
                onFechar={() => setMenuFogueiraAberto(false)}
                onAlternarFogueira={(acesa) => {
                  const posAtual =
                    engineRef.current?.obterPosicaoFogueira(fogueiraAtivaIdRef.current) ??
                    engineRef.current?.obterPosicaoJogadorCena();
                  const bausAtual = posAtual
                    ? obterBausProximosEm(posAtual.x, posAtual.z, true)
                    : [];
                  if (
                    acesa &&
                    !temPederneira(inventarioRef.current) &&
                    !jogadorPossuiItemComBaus(inventarioRef.current, bausAtual, 'pederneira_pedra')
                  ) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud('Você precisa de uma Pederneira na mochila ou em um baú próximo para acender a fogueira.');
                    return;
                  }
                  const novo = engineRef.current?.alternarFogueira(acesa, fogueiraAtivaIdRef.current);
                  if (novo) {
                    setEstadoFogueira(novo);
                    fogueirasAcesasMapRef.current.set(fogueiraAtivaIdRef.current, novo.acesa);
                    setVersaoEstacoesVila((v) => v + 1);
                  }
                  tocarSfxUi('click');
                  mostrarAvisoHud(acesa ? 'Fogueira acesa por 12h!' : 'Fogueira apagada.');
                }}
                onAssar={(receita: ReceitaFogueira) => {
                  const posAtual =
                    engineRef.current?.obterPosicaoFogueira(fogueiraAtivaIdRef.current) ??
                    engineRef.current?.obterPosicaoJogadorCena();
                  const bausAtual = posAtual
                    ? obterBausProximosEm(posAtual.x, posAtual.z, true)
                    : [];
                  const res = assarNaFogueira(inventarioRef.current, receita, estadoFogueira.acesa, {
                    bausProximos: bausAtual,
                  });
                  if (!res.ok) {
                    tocarSfxUi('denied');
                    mostrarAvisoHud(res.erro ?? 'Não foi possível assar.');
                    return;
                  }
                  inventarioRef.current = res.inv;
                  setInventario(res.inv);
                  aplicarBausAtualizados(res.bausAtualizados);
                  tocarSfxUi('craft');
                  mostrarAvisoHud(`${receita.nome} pronto!`);
                }}
              />
            );
          })()}

          {fadeSono > 0.005 && (
            <div
              className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black px-6 text-center"
              style={{ opacity: fadeSono }}
              aria-hidden={!mensagemSono}
            >
              {mensagemSono && (
                <p className="max-w-md font-display text-lg font-medium tracking-wide text-slate-200 drop-shadow">
                  {mensagemSono}
                </p>
              )}
            </div>
          )}

          {mergulho.submerso && !vida.morto && !dormindo && (
            <div
              className={`pointer-events-none fixed inset-0 z-[12] transition-opacity duration-200 ${
                mergulho.arSeg <= 3
                  ? 'bg-gradient-to-b from-[#074270]/55 via-[#065288]/50 to-[#032445]/68 ring-inset ring-8 ring-red-500/30'
                  : 'bg-gradient-to-b from-[#0b68a6]/45 via-[#08548a]/40 to-[#042f54]/58'
              }`}
              aria-hidden="true"
            />
          )}

          {flashDano && (
            <div
              className="pointer-events-none fixed inset-0 z-10 bg-red-600/20 transition-opacity duration-300"
              aria-hidden="true"
            />
          )}

          {vida.morto && (
            <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 px-4">
              <div className="flex w-full max-w-xs flex-col items-center rounded-xl border border-red-400/35 bg-[#1b1214]/95 p-6 text-center shadow-2xl">
                <h2 className="font-display text-2xl font-bold text-red-100">Você morreu</h2>
                <p className="mt-2 text-xs text-red-100/75">
                  Todos os 4 corações foram destruídos.
                </p>
                <div className="mt-5 flex w-full flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleRenascer}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-300/45 bg-red-600/80 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Renascer
                  </button>
                  <button
                    type="button"
                    onClick={handleVoltarMenu}
                    className="inline-flex w-full items-center justify-center rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20"
                  >
                    Voltar ao menu
                  </button>
                </div>
              </div>
            </div>
          )}

          {(() => {
            const clima = classificarClimaBioma(biomaAtual.id, ehNoiteAgora);
            const pertoTenda = engineRef.current?.estaPertoDeTenda() ?? false;
            const alertaClima: 'frio' | 'calor' | null =
              clima === 'frio' &&
              !efeitosAdorno.protegeFrio &&
              !temMantoNeve &&
              estadoCulinaria.protegeFrioSeg <= 0 &&
              !pertoTenda &&
              bonusHabilidades.frioReducaoPenalidade < 1
                ? 'frio'
                : clima === 'calor' &&
                    !efeitosAdorno.protegeCalor &&
                    estadoCulinaria.protegeCalorSeg <= 0 &&
                    bonusHabilidades.calorReducaoPenalidade < 1
                  ? 'calor'
                  : null;
            return (
              <Minimapa
                ref={minimapRef}
                rgba={mapa?.minimapRgba ?? null}
                tamanhoMapa={mapa?.tamanho ?? 128}
                resolverChunk={resolverChunkMinimap}
                onIrParaTile={() => {}}
                marcadores={marcadoresMinimapa}
                onAbrirMapaExpandido={() => setMapaExpandidoAberto(true)}
                celulasExploradas={celulasExploradas}
                marcadoresCustom={marcadoresMapa}
                diaAtual={obterDiaNoMundo(engineRef.current?.obterHorasDecorridasMundo() ?? 0)}
                nomeBioma={biomaAtual.nome}
                alertaClima={alertaClima}
              />
            );
          })()}

          {(() => {
            const missaoMapaAtiva = (() => {
              const lista: Array<{ vilaId: string; estado: EstadoMissoesEvento }> = [];
              if (
                missoesEvento &&
                missoesEvento.missao &&
                (missoesEvento.status === 'ativa' || missoesEvento.status === 'pronta_entrega')
              ) {
                lista.push({ vilaId: 'principal', estado: missoesEvento });
              }
              for (const [vilaId, pv] of Object.entries(progressoVilas)) {
                if (
                  pv.missao.missao &&
                  (pv.missao.status === 'ativa' || pv.missao.status === 'pronta_entrega')
                ) {
                  lista.push({ vilaId, estado: pv.missao });
                }
              }
              return (
                lista.find((item) => item.estado.missao?.escolta?.estado === 'seguindo') ??
                lista[0] ??
                null
              );
            })();
            return (
              <MapaExpandido
                aberto={mapaExpandidoAberto}
                onFechar={() => setMapaExpandidoAberto(false)}
                rgba={mapa?.minimapRgba ?? null}
                tamanhoMapa={mapa?.tamanho ?? 128}
                resolverChunk={resolverChunkMinimap}
                obterOverviewMundo={obterOverviewMundoMapa}
                refinarChunk={refinarChunkMinimap}
                jogadorMundoX={posJogadorMapa.x}
                jogadorMundoZ={posJogadorMapa.z}
                jogadorYaw={posJogadorMapa.yaw}
                vila={engineRef.current?.obterPosicaoVilaMundo() ?? null}
                areaMissao={
                  missaoMapaAtiva?.estado.status === 'ativa'
                    ? (missaoMapaAtiva.estado.missao?.areaMapa ?? null)
                    : null
                }
                outraVila={
                  missoesEvento?.outraVila
                    ? {
                        mundoX: missoesEvento.outraVila.mundoX,
                        mundoZ: missoesEvento.outraVila.mundoZ,
                        nome: missoesEvento.outraVila.nome,
                      }
                    : null
                }
                vilas={engineRef.current?.obterTodasVilasMapa()}
                cidades={engineRef.current?.obterTodasCidadesMapa()}
                acampamentosBandidos={engineRef.current?.obterTodosAcampamentosBandidosMapa()}
                vilarejoRuinas={engineRef.current?.obterVilarejoRuinasMapa() ?? null}
                estradas={engineRef.current?.obterEstradasMapa()}
                versaoEstradas={versaoEstradas}
                monstrosProximos={engineRef.current?.listarMonstrosProximosAdorno()}
                celulasExploradas={celulasExploradas}
                marcadores={marcadoresMapa}
                onAdicionarMarcador={(m) =>
                  setMarcadoresMapa((prev) => [
                    ...prev,
                    { ...m, id: `mk_${Date.now()}_${Math.floor(Math.random() * 9999)}` },
                  ])
                }
                onRemoverMarcador={(id) =>
                  setMarcadoresMapa((prev) => prev.filter((m) => m.id !== id))
                }
                missaoAtiva={
                  missaoMapaAtiva?.estado.missao
                    ? {
                        titulo: missaoMapaAtiva.estado.missao.titulo,
                        pedidoResumo: missaoMapaAtiva.estado.missao.pedidoResumo,
                      }
                    : null
                }
                onDesistirMissao={
                  missaoMapaAtiva
                    ? () => handleDesistirMissao(missaoMapaAtiva.vilaId)
                    : undefined
                }
              />
            );
          })()}
        </>
      )}
    </div>
  );
}
