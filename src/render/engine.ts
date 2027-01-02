/**
 * Motor principal de renderização WebGL com Three.js.
 *
 * Coordena:
 *   - WebGLRenderer (guarda software WebGL + afterDraw via fenceSync, ACESFilmic, RoomEnvironment)
 *   - Chunks 32×32 de terreno com atlas procedural e shader de troca instantânea dos modos 1–8
 *   - Chunks de água + plano infinito de oceano
 *   - Props compostos em InstancedMesh com vento e LOD
 *   - Partículas por bioma e névoa baixa no pântano
 *   - Iluminação 3-pontos e ciclo de dia/noite
 *   - Pós-processamento (EffectComposer com bloom, vinheta, correção por bioma e FXAA)
 *   - Câmera ortográfica isométrica e destaque visual do tile sob o mouse/selecionado
 */

import { anexarAtributosTransicao } from './atributosTransicao';
import { bloquearSeObjetoPesado } from './guardaPesoObjetos';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BIOMAS, LISTA_BIOMAS } from '../dados/biomas';
import {
  ATLAS_CELULA_PX,
  ATLAS_COLUNAS,
  ATLAS_MAX_MIP_CELULA,
  ATLAS_TAMANHO_PX,
  LISTA_TILES,
  TILE_RGB,
} from '../dados/tiles';
import { preencherMapaCoresModo } from '../gen/paletasDebug';
import {
  avaliarAlturaSuperficieMapa,
  criarGeometriaTopTileVazia,
  obterGeometriaTopTileMapa,
} from '../gen/relevoSuperficie';
import {
  ENTRADA_CAVERNA_U,
  ESTRADA_CAVERNA_COMPRIMENTO,
  PREFIXO_BAU_CAVERNA,
  calcularFatorEscuridaoCavernaPosicao,
  obterCavernasProximas,
  type BauCavernaInfo,
} from '../gen/mundo/cavernas';
import {
  AGUA_FOZ,
  AGUA_LAGOA,
  AGUA_LAVA,
  AGUA_MAR,
  AGUA_OASIS,
  AGUA_RIO,
} from '../gen/rios';
import { clamp, lerp } from '../gen/ruido';
import {
  ALTURA_AGUA_MAR,
  ALTURA_LAJE,
  MARGEM_BLOQUEIO_BORDA,
  MUNDO_MAX_X,
  MUNDO_MAX_Z,
  MUNDO_MIN_X,
  MUNDO_MIN_Z,
  ModoVisualizacao,
  TAMANHO_CHUNK,
  type DadosChunkPuro,
  type EstradaSerializada,
  type InfoTileInspecionado,
  type LotePropInstancias,
  type QualidadeGrafica,
  type ResultadoGeracaoWorker,
  type TipoProp,
  type ZonaCidadeNivelada,
} from '../tipos';
import type { PlanoEstradasMundo } from '../gen/mundo/estradas';
import {
  filtrarLotesPropsForaChunks,
  sincronizarChunksNoMapaInicial,
} from '../gen/mundo/sincronizarMapaAplanamento';
import { obterOuCriarContextoMundo } from '../gen/geracao';
import { obterCandidatosCidadeCosteiraMundo } from '../gen/mundo/cidadeCosteiraSpawn';
import {
  calcularSpawnJogadorNoAcampamento,
  escolherLocalAcampamento,
  escolherLocalVila,
} from '../jogo/escolhaLocalEstrutura';
import {
  planejarVilasDistribuidasNoMundo,
  RAIO_CONSTRUCAO_VILA_REMOTA,
  TOTAL_VILAS_MUNDO,
  type InfoVilaMapa,
} from '../jogo/distribuicaoVilasMundo';
import {
  RAIO_CONSTRUCAO_CIDADE,
  TOTAL_CIDADES_MUNDO,
  avancarRelogioParaMeiaNoite,
  estaDentroPoligonoCidade,
  planejarCidadesNoMundo,
  type InfoCidadeMapa,
} from '../jogo/distribuicaoCidadesMundo';
import {
  CidadeMurada,
  obterPontoForaPortao,
  planejarEstruturasCidadeMurada,
  type PlanoCidadeMurada,
} from './cidadeMurada';
import { CasaNecromante3D } from './casaNecromante';
import {
  planejarCasasNecromanteNoMundo,
  RAIO_CONSTRUCAO_CASA_NECROMANTE,
  RAIO_PLANO_CASA_NECROMANTE,
  type CasaNecromantePlanejada,
} from '../jogo/casaNecromanteLogica';
import { AcampamentoBandidos3D } from './acampamentoBandidos';
import {
  planejarAcampamentosBandidosNoMundo,
  RAIO_CONSTRUCAO_ACAMPAMENTO_BANDIDOS,
  RAIO_PLANO_ACAMPAMENTO_BANDIDOS,
  type AcampamentoBandidosPlanejado,
  type InfoAcampamentoBandidosMapa,
} from '../jogo/acampamentoBandidosLogica';
import { VilarejoRuinas3D } from './vilarejoRuinas';
import {
  planejarVilarejosRuinasNoMundo,
  PREFIXO_BAU_RUINA,
  RAIO_CONSTRUCAO_VILAREJO_RUINAS,
  RAIO_PLANO_VILAREJO_RUINAS,
  type InfoVilarejoRuinasMapa,
  type TierRuina,
  type VilarejoRuinasPlanejado,
} from '../jogo/vilarejoRuinasLogica';
import {
  criarIndiceZonasPerigo,
  gerarZonasPerigoComRelatorio,
  listarPlacasProximas,
  obterZonaPerigoNoPonto,
  type PlacaZonaPerigo,
} from '../jogo/zonasPerigoLogica';
import { GerenciadorPlacasPerigo } from './placasZonasPerigo';
import { corHexTelhadoVilaBioma, gerarNomeVilaPorBioma } from './vilaPaletasBioma';
import {
  AcampamentoInicial,
  criarBauMadeiraPadrao,
  criarFogueiraPadrao,
  criarRecursosBauPadrao,
  criarRecursosFogueiraPadrao,
  type InstanciaFogueiraPadrao,
  type RecursosBauPadrao,
  type RecursosFogueiraPadrao,
} from './acampamento';
import { RAIO_BAUS_PROXIMOS_TILES } from '../jogo/bausProximosLogica';
import { ArmaPrimeiraPessoa } from './armaPrimeiraPessoa';
import {
  ALCANCE_LUZ_TOCHA_MUNDO,
  DECAIMENTO_LUZ_TOCHA_MUNDO,
  INTENSIDADE_LUZ_TOCHA_MUNDO,
  TochaPrimeiraPessoa,
} from './tochaPrimeiraPessoa';
import { EscudoPrimeiraPessoa, type TipoEscudoPrimeiraPessoa } from './escudoPrimeiraPessoa';
import { MaoColetandoPrimeiraPessoa } from './maoColetando';
import { CavaloPrimeiraPessoa } from './cavaloPrimeiraPessoa';
import type { EstadoAjudanteVila } from '../jogo/vilaProgressoLogica';
import {
  escolherVegetalSelvagemPorBioma,
  type EstadoPlantacaoVila,
} from '../jogo/plantacaoVilaLogica';
import {
  AR_MAX_SUBMERSO_SEG,
  atualizarEstadoMergulho,
  criarEstadoMergulhoInicial,
  estaCameraSubmersa,
  type EstadoMergulho,
} from '../jogo/mergulhoLogica';
import {
  construirMalhaCulturaHex,
  descartarGeometriasCultura,
} from './plantacoes3D';
import { criarMaterialAgua, criarOceanoInfinito, type UniformsAgua } from './agua';
import { criarAtlasTexturas } from './atlas';
import {
  SistemaConstrucao,
  type EstadoConstrucaoSalva,
  type ModoConstrucao,
} from './construcao';
import { GerenciadorFornos } from './forno';
import { GerenciadorForjas } from './forjas';
import { GerenciadorNodosColeta } from './nodosColeta';
import { GerenciadorPontesEstrada } from './pontes';
import {
  tocarSomBatidaMadeira,
  tocarSomBatidaRocha,
  tocarSomFisgadaPeixe,
} from '../audio/sistemaSfxUi';
import {
  DURACAO_FOGUEIRA_HORAS,
  RAIO_AQUECIMENTO_FOGUEIRA,
  avancarFogueira,
  avaliarPassagemArbustoEspinhos,
  classificarTrabalhoNodo,
  criarEstadoFogueiraInicial,
  custoEnergiaComBuffSopaRoxa,
  estaPertoDeFogueiraAcesa,
  type EstadoFogueira,
} from '../jogo/culinariaLogica';
import {
  avaliarColetaNodo,
  calcularDropsColetaNodo,
  ehFoice,
  obterExtrasVisuaisArvore,
  obterInfoNodoColeta,
  selecionarAlvoInteracaoColeta,
  type DropColeta,
  type TipoForja,
} from '../jogo/recursosForjasLogica';
import {
  CATALOGO_ITENS,
  classificarTipoColetaPa,
  ehPa,
  ehEstacaoPosicionavel,
  type TipoBlocoConstrucao,
  type TipoColetaPa,
  type TipoEstacaoPosicionavel,
  type TipoItemConstrucao,
  type TipoItemId,
} from '../jogo/inventarioLogica';
import {
  EFEITOS_ADORNO_NEUTRO,
  RAIO_RADAR_MONSTROS_BRINCOS,
  calcularDanoComAdorno,
  obterEfeitosAdorno,
  type EfeitosAdorno,
} from '../jogo/adornosLogica';
import {
  calcularMultVelocidadeColeta,
  type BonusHabilidades,
} from '../jogo/habilidadesLogica';
import { MATERIAL_BLOCO_PADRAO } from './texturasBlocos';
import { ControladorCameraIsometrica, FRUSTUM_BASE } from './camera';
import {
  CHANCE_CAPTURA_OFFSCREEN,
  RAIO_ATIVACAO_GAIOLA_TILES,
  podeCapturarOffscreen,
  pontoNaCruzGaiola,
  sortearAnimalMedioBioma,
  type EstadoGaiolaDados,
} from '../jogo/gaiolaLogica';
import {
  DIAS_MACA_PARA_DOMAR,
  type EstadoCavaloDados,
  type EstadoCavaloSalvo,
} from '../jogo/cavaloDomacaoLogica';
import {
  ControladorPrimeiraPessoa,
  OLHO_ALTURA,
  type InfoTerrenoFP,
} from './cameraPrimeiraPessoa';
import { calcularRaioRenderEfetivo } from './vooLogica';
import { MAX_ZONAS_CHUVA, type ZonaChuva } from '../jogo/mundoAtivo';
import {
  ATLAS_MARGEM_LOCAL_UV,
  DIST_TRANSICAO_TERRENO_FIM,
  DIST_TRANSICAO_TERRENO_INICIO,
} from './transicaoTerreno';
import { ControladorCeuELuz } from './ceu';
import { HORA_INICIAL_JOGO, avancarHoraCiclo } from './ceuLogica';
import { SistemaChuva } from './chuva';
import { CoberturaGrama, alturaCoberturaGramaTile } from './coberturaGrama';
import { ColisaoProps3D } from './colisaoProps';
import {
  atualizarPuxadaArco,
  avaliarImpactoProjetilCaverna,
  cancelarPuxadaArco,
  decidirAcaoCliquePrincipal,
  estaEmCombateComInimigoProximo,
  criarEstadoTensaoArco,
  estaPontoProjetadoVisivelNaTela,
  iniciarPuxadaArco,
  jogadorEstaTocandoAgua,
  obterDropsCriatura,
  obterParametrosAtaqueArma,
  soltarPuxadaArco,
  temInimigoAmeacaDiretaMineracao,
  type EstadoTensaoArco,
} from './combateLogica';
import {
  converterNdcParaTela,
  type ProjecaoTela,
} from '../jogo/indicadoresDanoLogica';
import {
  GerenciadorCriaturas,
  calcularPosicaoAtrasJogador,
  type InfoAmostraMundoCriatura,
  type ResultadoAtaque,
} from './gerenciadorCriaturas';
import { NeblinaPantano } from './neblinaPantano';
import { SistemaParticulas } from './particulas';
import { GerenciadorPeixes, RAIO_ALERTA_ATAQUE_AGUA } from './peixes';
import { BoiaPesca3D } from './boiaPesca';
import {
  ALCANCE_VARA_PESCA_TILES,
  INTERVALO_TENTATIVA_PESCA_SEG,
  avancarChancePesca,
  chanceInicialPesca,
} from '../jogo/pescaLogica';
import { PipelinePosProcessamento } from './posProcessamento';
import { SistemaProjeteisEImpactos } from './projeteis';
import { GerenciadorProps } from './props';
import { RecursosChao, type SubtipoRecursoChao } from './recursosChao';
import { StreamingMundo, type TelemetriaStreaming } from './streamingMundo';
import {
  calcularRaioPequenosEColetaveisChunks,
  limitarRaioChunks,
  limitarRaioPreModeloChunks,
  RAIO_CHUNKS_PADRAO,
  RAIO_PRE_MODELO_PADRAO,
} from './otimizacaoDinamicaLogica';
import {
  MAX_POINT_LIGHTS_MUNDO,
  aplicarPoolPointLights,
  type FonteLuzPool,
} from './poolLuzes';
import { centroGlobalChunkJanela } from './exclusaoJanelaLogica';
import { calcularDistanciasVisibilidadeObjetos } from './visibilidadeObjetosLogica';
import {
  atualizarEstadoAdaptadorGpu,
  criarEstadoAdaptadorGpu,
  deveAtualizarShadowMap,
  obterConfigAdaptativaRender,
  resetarEstadoAdaptadorGpu,
  type EstadoAdaptadorGpu,
} from './adaptadorDesempenhoLogica';
import {
  adicionarOuSubstituirZonas,
  criarZonaCaixaRotacionada,
  criarZonaCirculo,
  criarZonaEstacaoConstrucao,
  pontoEmZonasConstrucao,
  removerZonaPorId,
  type ZonaExclusaoConstrucao,
} from '../jogo/zonasExclusaoConstrucao';
import { VilaHexagonal } from './vila';
import type { TipoCriatura } from './criaturas/catalogo';
import {
  INTERVALO_RESPAWN_MISSAO_COMBATE_SEG,
  RAIO_VILA_CONSTRUCAO_MISSAO,
  type AreaMapaMissao,
  type DadosOutraVila,
  type MissaoEvento,
  type StatusMissaoEvento,
} from '../jogo/missoesEventoLogica';
import {
  ehNoiteEvento,
  escolherLocalRitualSacrificio,
  type EstadoEventosNoturnos,
} from '../jogo/eventosNoturnosLogica';
import { encontrarCaminhoTiles } from '../jogo/pathfinderTiles';
import { ControladorSinalCeu } from './sinalCeu';
import { IndicadorPa3D } from './indicadorPa';
import { RAIO_PLANO_VILA, RAIO_PLANO_ACAMPAMENTO, alturaNaLaje } from '../jogo/iaVilaLogica';
import {
  ErroInicializacaoWebGL,
  classificarFalhaWebGL,
  deveInterromperFallbackWebGL,
  montarDiagnosticoFalhaWebGL,
  obterNomeGpuWebGL,
  obterOpcoesContextoWebGL2,
} from './webglStatus';

export interface CallbacksPrimeiraPessoaEngine {
  onTentarCruzarTile: (novoX: number, novoZ: number, antigoX: number, antigoZ: number) => boolean;
  onObterInfoTerreno: (gx: number, gz: number) => InfoTerrenoFP;
  onPointerLockChange: (ativo: boolean) => void;
  onEnergiaChange?: (energia: number) => void;
  onEnergiaCavaloChange?: (energia: number) => void;
}

export interface ViewportMinimap {
  mundoX: number;
  mundoZ: number;
  yaw?: number;
  cantosMundo: Array<[number, number]>;
  versaoChunks: number;
  seedKey: string;
  acampamento?: { mundoX: number; mundoZ: number } | null;
  areaMissao?: AreaMapaMissao | null;
  outraVila?: { mundoX: number; mundoZ: number; nome: string } | null;
  vilas?: InfoVilaMapa[];
  cidades?: InfoCidadeMapa[];
  acampamentosBandidos?: InfoAcampamentoBandidosMapa[];
  vilarejoRuinas?: InfoVilarejoRuinasMapa | null;
  monstros?: Array<{ mundoX: number; mundoZ: number }>;
}

export type AlvoMiraFP =
  | { tipo: 'nenhum' }
  | { tipo: 'terra'; gx: number; gz: number; tipoColeta: TipoColetaPa }
  | { tipo: 'grama'; id: number }
  | { tipo: 'recurso_chao'; id: number; subtipo: SubtipoRecursoChao }
  | { tipo: 'drop'; id: number; itemId: TipoItemId; quantidade: number }
  | { tipo: 'forno'; fornoId: string }
  | { tipo: 'forja'; forjaId: string; forjaTipo: TipoForja }
  | { tipo: 'nodo_coleta'; nome: string; dica: string; vida: number; vidaMax: number }
  | { tipo: 'bau'; bauId: string }
  | { tipo: 'saco_dormir'; sacoId: string }
  | { tipo: 'casa_dormir'; casaId: string }
  | { tipo: 'tenda_dormir'; tendaId: string }
  | { tipo: 'gaiola_grande'; gaiolaId: string; estado: EstadoGaiolaDados }
  | { tipo: 'animal_laco'; uid: number; nome: string; lacado: boolean }
  | { tipo: 'prender_corda'; animalNome: string; destino: 'arvore' | 'cerca' | 'construcao' | 'rocha' | 'objeto' }
  | { tipo: 'animal_amarrado'; uid: number; nome: string }
  | {
      tipo: 'cavalo_interagir';
      uid: number;
      amarrado: boolean;
      domado: boolean;
      selado: boolean;
      diasAlimentado: number;
      diasNecessarios: number;
    }
  | { tipo: 'fogueira'; fogueiraId: string; acesa: boolean; horasRestantes: number }
  | { tipo: 'ovelha_la'; uid: number; comTesoura: boolean }
  | { tipo: 'ovelha_tosquiada'; uid: number }
  | { tipo: 'loja_vila' }
  | { tipo: 'vendedor_cidade'; cidadeId: string; cidadeNome: string }
  | { tipo: 'npc_missao_evento'; vilaId?: string }
  | {
      tipo: 'npc_escolta_missao';
      vilaId: string;
      missaoId: string;
      nome: string;
      estado: 'esperando' | 'seguindo';
      vida: number;
      vidaMax: number;
      destinoNome: string;
    }
  | { tipo: 'npc_outra_vila'; vilaId?: string }
  | { tipo: 'npc_ajudante'; vilaId: string; ajudanteId: string }
  | { tipo: 'npc_agricultor'; vilaId: string }
  | { tipo: 'npc_necromante'; casaId: string }
  | { tipo: 'mercador_amaldicoado'; vilaId: string }
  | { tipo: 'forasteiro_lobisomem'; vilaId: string }
  | { tipo: 'npc_pista_lobisomem'; vilaId: string }
  | { tipo: 'pista_lobisomem'; pista: 'garras' | 'pelos' }
  | { tipo: 'anjo_sinal_ceu' }
  | { tipo: 'cultura_vila'; vilaId: string; plantacaoId: string; celulaIdx: number; cultura: TipoItemId }
  | { tipo: 'cultura_selvagem'; key: string; cultura: TipoItemId }
  | { tipo: 'item_perdido_missao'; nome: string }
  | { tipo: 'peixe_morto'; id: number; quantidadePeixe: number }
  | { tipo: 'monstro_hp'; nome: string; vidaAprox: number; vidaMax: number }
  | {
      tipo: 'agua_pesca';
      gx: number;
      gz: number;
      temPeixe: boolean;
      pescando: boolean;
      chance?: number;
    };

export interface EstadoAcampamentoSave {
  centroX: number;
  centroZ: number;
  alturaBase?: number;
  yaw: number;
  sacoInicialVisivel: boolean;
  bauInicialVisivel?: boolean;
  fogueiraAcesa: boolean;
  fogueiraHorasRestantes: number;
  sacosColocados: Array<{ id: string; mundoX: number; mundoZ: number; y: number; yaw: number }>;
  fogueirasColocadas?: Array<{
    id: string;
    mundoX: number;
    mundoZ: number;
    y: number;
    yaw: number;
    acesa: boolean;
    horasRestantes: number;
  }>;
  bausColocados?: Array<{ id: string; mundoX: number; mundoZ: number; y: number; yaw: number }>;
  casasColocadas?: Array<{ id: string; mundoX: number; mundoZ: number; y: number; yaw: number }>;
  tendasColocadas?: Array<{ id: string; mundoX: number; mundoZ: number; y: number; yaw: number }>;
  gaiolasColocadas?: Array<EstadoGaiolaDados & { mundoX: number; mundoZ: number }>;
  cavalosPersistidos?: EstadoCavaloSalvo[];
}

export interface EstadoVilaPrincipalSave {
  mundoX: number;
  mundoZ: number;
  alturaBase: number;
}

export interface CallbacksEngine {
  onHoverTile: (info: InfoTileInspecionado | null) => void;
  onCliqueTile: (info: InfoTileInspecionado | null) => void;
  onTelemetria: (fps: number, camX: number, camY: number, zoom: number) => void;
  onCantosMinimap: (cantos: Array<[number, number]>) => void;
  onViewportMinimap?: (vp: ViewportMinimap) => void;
  onContextoPerdido: (perdido: boolean) => void;
  onHoraAuto?: (hora: number) => void;
  onDanoJogador?: (dano: number, fonte: string) => void;
  onQuedaComDano?: (alturaTiles: number, dano: number, zeraEnergia: boolean) => void;
  onEsquivaEstadoChange?: (restanteSeg: number) => void;
  onMergulhoChange?: (submerso: boolean, arSeg: number) => void;
  onGanchoConcluido?: () => void;
  onInteragirSacoDormir?: (sacoId: string) => void;
  onInteragirCasaDormir?: (casaId: string) => void;
  onInteragirTendaDormir?: (tendaId: string) => void;
  onInteragirGaiola?: (estado: EstadoGaiolaDados) => void;
  onInteragirCavalo?: (estado: EstadoCavaloDados) => void;
  onGaiolaCapturou?: (estado: EstadoGaiolaDados, viaOffscreen: boolean) => void;
  onConsumirCordaEquipada?: () => boolean;
  onDevolverCordaDesamarrada?: () => boolean;
  onInteragirFogueira?: (fogueiraId: string, estado: EstadoFogueira) => void;
  onEstadoFogueiraChange?: (fogueiraId: string, estado: EstadoFogueira) => void;
  onTosquiarOvelha?: (qtdLa: number) => boolean;
  onInteragirBau?: (bauId: string) => void;
  onInteragirForno?: (fornoId: string) => void;
  onInteragirForja?: (forjaId: string) => void;
  onInteragirLojaVila?: () => void;
  onInteragirLojaCidade?: (cidadeId: string, cidadeNome: string) => void;
  onInteragirNpcMissaoEvento?: (vilaId: string) => void;
  onIniciarEscoltaMissao?: (evento: { vilaId: string; missaoId: string }) => void;
  onAtualizarEscoltaMissao?: (evento: {
    vilaId: string;
    missaoId: string;
    mundoX: number;
    mundoZ: number;
    vida: number;
  }) => void;
  onInteragirNpcOutraVila?: () => void;
  onInteragirNpcAjudante?: (vilaId: string, ajudanteId: string) => void;
  onInteragirNpcAgricultor?: (vilaId: string) => void;
  onInteragirNpcNecromante?: (casaId: string) => void;
  onNecromanteHostil?: (casaId: string) => void;
  onColherCulturaVila?: (
    vilaId: string,
    plantacaoId: string,
    celulaIdx: number,
    cultura: TipoItemId,
  ) => boolean;
  onColherCulturaSelvagem?: (cultura: TipoItemId) => boolean;
  onCristalSombrioDestruido?: (cristalId: string) => void;
  onFimCombateVila?: () => void;
  onAldeaoMortoVila?: (evento: { vilaId: string; npcChave: string; nomeNpc: string }) => void;
  onSacrificioVitoria?: (vilaId: string) => void;
  onSacrificioFim?: (evento: { vilaId: string; motivo: 'mortes' | 'amanhecer' }) => void;
  onInteragirMercadorAmaldicoado?: (vilaId: string) => void;
  onCacadorAmaldicoadoDerrotado?: () => void;
  onInteragirForasteiroLobisomem?: (vilaId: string) => void;
  onDescobrirPistaLobisomem?: (pista: 'garras' | 'pelos' | 'morador') => void;
  onLobisomemEventoDerrotado?: () => void;
  onInimigoAtaqueVilaDerrotado?: (evento: { vilaId: string; tipo: string }) => void;
  onAldeaoMortoLobisomem?: () => void;
  onColetarItemPerdidoMissao?: () => void;
  onLerPlacaPerigo?: (placa: PlacaZonaPerigo) => void;
  onColetarEsqueletoPerigo?: (placa: PlacaZonaPerigo) => boolean;
  onInteragirAnjo?: () => void;
  onVerificarEspacoNodo?: (drops: DropColeta[]) => boolean;
  onColetarDropsNodo?: (drops: DropColeta[], nomeNodo: string) => void;
  onAvisoColeta?: (mensagem: string) => void;
  onColetarTerra?: (gx: number, gz: number, tipoColeta: TipoColetaPa) => void;
  onColetarGrama?: () => boolean;
  onColetarRecursoChao?: (subtipo: SubtipoRecursoChao) => boolean;
  onColetarDrop?: (itemId: TipoItemId, quantidade: number) => boolean;
  onColetarPeixeMorto?: (quantidade: number) => boolean;
  onPeixePescado?: (quantidade: number) => boolean;
  onEstadoPescaChange?: (estado: { ativo: boolean; chance: number; comMinhoca: boolean } | null) => void;
  onAcertoCriatura?: (resultados: ResultadoAtaque[]) => void;
  onAlvoMiraChange?: (alvo: AlvoMiraFP) => void;
  onConfirmarConstrucao?: (tipo: TipoBlocoConstrucao, qtdBlocos: number) => boolean;
  /** Clique no modo construção com uma estação/bancada selecionada: posiciona no ponto mirado. */
  onColocarEstacaoConstrucao?: (
    tipo: TipoEstacaoPosicionavel,
    pos: { x: number; y: number; z: number; yaw: number },
  ) => boolean;
  onVerificarDisponivelConstrucao?: (tipo: TipoBlocoConstrucao, qtdBlocos: number) => boolean;
  onAtaqueArma?: () => void;
  onVerificarFlecha?: () => boolean;
  onConsumirFlecha?: () => boolean;
  onTensaoArcoChange?: (tensao: number) => void;
  onBotaoDireito?: () => void;
  onEstadoConstrucao?: (info: {
    ativo: boolean;
    modo: ModoConstrucao;
    ancorado: boolean;
    altura: number;
    comprimento: number;
    custo: number;
  }) => void;
  onAmbienteAudio?: (info: {
    biomaId: string;
    tileId?: string;
    ehAgua: boolean;
    intensidadeChuva: number;
    intensidadeChuvaVisual?: number;
  }) => void;
  onEstradasProntas?: () => void;
  onDisparoFlecha?: () => void;
  onSomCriatura?: (evento: {
    fase: 'proximidade' | 'combate' | 'morte';
    tipo: TipoCriatura;
    uid: number;
    x: number;
    z: number;
    distancia: number;
  }) => void;
  onAmeacaAudio?: (info: {
    distMonstroMaisProximo: number;
    temMonstroPerseguindo: boolean;
    combateRecenteAtivo: boolean;
    pausado: boolean;
    camX: number;
    camZ: number;
    rightX: number;
    rightZ: number;
  }) => void;
  onAtingirLimiteMundo?: () => void;
}

function detectarSoftwareWebGLPorContexto(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  if (gl.isContextLost()) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function liberarContextoWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null | undefined): void {
  if (!gl) return;
  try {
    if (!gl.isContextLost()) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    // ignora falha ao liberar contexto WebGL
  }
}

/**
 * Cria um contexto WebGL2 diretamente antes de instanciar THREE.WebGLRenderer,
 * tentando alternativas mais leves caso MSAA ou alpha: false sejam rejeitados,
 * mas interrompendo imediatamente quando a GPU/WebGL está desativada ou bloqueada.
 */
function criarWebGLRendererSeguro(): THREE.WebGLRenderer {
  const possuiWebGL2Global = typeof WebGL2RenderingContext !== 'undefined';
  let ultimoDetalhe = '';

  if (!possuiWebGL2Global) {
    throw new ErroInicializacaoWebGL(montarDiagnosticoFalhaWebGL('sem_suporte', ''));
  }

  const opcoesWebGL = obterOpcoesContextoWebGL2('media');
  for (const opcao of opcoesWebGL) {
    const canvas = document.createElement('canvas');
    let detalheTentativa = '';
    const onCreationError = (ev: Event) => {
      const msg = (ev as WebGLContextEvent).statusMessage;
      if (msg) {
        detalheTentativa = msg;
        ultimoDetalhe = msg;
      }
    };

    canvas.addEventListener('webglcontextcreationerror', onCreationError, false);
    let gl: WebGL2RenderingContext | null = null;
    try {
      gl = (
        opcao.atributos
          ? canvas.getContext('webgl2', opcao.atributos)
          : canvas.getContext('webgl2')
      ) as WebGL2RenderingContext | null;
    } catch (err) {
      detalheTentativa = err instanceof Error ? err.message : String(err);
      ultimoDetalhe = detalheTentativa;
    } finally {
      canvas.removeEventListener('webglcontextcreationerror', onCreationError, false);
    }

    if (gl && !gl.isContextLost()) {
      try {
        return new THREE.WebGLRenderer({
          canvas,
          context: gl,
          antialias: opcao.antialias,
          alpha: opcao.alpha,
          powerPreference: opcao.atributos?.powerPreference ?? 'default',
        });
      } catch (err) {
        detalheTentativa = err instanceof Error ? err.message : String(err);
        ultimoDetalhe = detalheTentativa;
        liberarContextoWebGL(gl);
        continue;
      }
    }

    if (deveInterromperFallbackWebGL(detalheTentativa)) {
      break;
    }
  }

  const motivo = classificarFalhaWebGL(ultimoDetalhe, possuiWebGL2Global);
  throw new ErroInicializacaoWebGL(montarDiagnosticoFalhaWebGL(motivo, ultimoDetalhe));
}

interface UniformsTerreno {
  uMapaDebug: { value: THREE.DataTexture };
  uUsarDebug: { value: number };
  uTamanhoMapa: { value: number };
  uLodDistante: { value: number };
  uNumZonasChuva: { value: number };
  uZonasChuva: { value: THREE.Vector4[] };
}

function criarMaterialTerreno(
  atlas: THREE.CanvasTexture,
  bumpMap: THREE.CanvasTexture,
  mapaDebug: THREE.DataTexture,
  tamanhoMapa: number,
): { material: THREE.MeshLambertMaterial; uniforms: UniformsTerreno } {
  const uniforms: UniformsTerreno = {
    uMapaDebug: { value: mapaDebug },
    uUsarDebug: { value: 0 },
    uTamanhoMapa: { value: tamanhoMapa },
    uLodDistante: { value: 0 },
    uNumZonasChuva: { value: 0 },
    uZonasChuva: {
      value: Array.from({ length: MAX_ZONAS_CHUVA }, () => new THREE.Vector4(0, 0, 0, 0)),
    },
  };

  const material = new THREE.MeshLambertMaterial({
    map: atlas,
    vertexColors: true,
    // Garante que tetos e paredes internas de caverna bloqueiem luz solar mesmo com faces simples
    shadowSide: THREE.DoubleSide,
  });
  void bumpMap;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uMapaDebug = uniforms.uMapaDebug;
    shader.uniforms.uUsarDebug = uniforms.uUsarDebug;
    shader.uniforms.uTamanhoMapa = uniforms.uTamanhoMapa;
    shader.uniforms.uLodDistante = uniforms.uLodDistante;
    shader.uniforms.uNumZonasChuva = uniforms.uNumZonasChuva;
    shader.uniforms.uZonasChuva = uniforms.uZonasChuva;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec2 vWorldXZ;
        varying vec3 vWorldPosTerreno;
        varying float vNormalY;
        varying float vDistCam;
        attribute vec2 aTransLocal;
        attribute float aTransTopo;
        attribute float aTransLados;
        attribute vec4 aTransViz0;
        attribute vec4 aTransViz1;
        attribute vec4 aTransViz2;
        attribute vec4 aTransViz3;
        varying vec2 vTransLocal;
        varying float vTransTopo;
        varying float vTransLados;
        varying vec4 vTransViz[4];
        `,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vec4 wpTerreno = modelMatrix * vec4(transformed, 1.0);
        vWorldXZ = wpTerreno.xz;
        vWorldPosTerreno = wpTerreno.xyz;
        vNormalY = normal.y;
        vDistCam = length(wpTerreno.xyz - cameraPosition);
        vTransLocal = aTransLocal;
        vTransTopo = aTransTopo;
        vTransLados = aTransLados;
        vTransViz[0] = aTransViz0;
        vTransViz[1] = aTransViz1;
        vTransViz[2] = aTransViz2;
        vTransViz[3] = aTransViz3;
        `,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform sampler2D uMapaDebug;
        uniform float uUsarDebug;
        uniform float uTamanhoMapa;
        uniform float uLodDistante;
        uniform float uNumZonasChuva;
        uniform vec4 uZonasChuva[${MAX_ZONAS_CHUVA}];
        varying vec2 vWorldXZ;
        varying vec3 vWorldPosTerreno;
        varying float vNormalY;
        varying float vDistCam;
        varying vec2 vTransLocal;
        varying float vTransTopo;
        varying float vTransLados;
        varying vec4 vTransViz[4];

        `,
      )
      .replace(
        '#include <map_pars_fragment>',
        /* glsl */ `#include <map_pars_fragment>
        const float ATLAS_COLS = ${ATLAS_COLUNAS.toFixed(1)};
        const float ATLAS_CELL_PX = ${ATLAS_CELULA_PX.toFixed(1)};
        const float ATLAS_PX = ${ATLAS_TAMANHO_PX.toFixed(1)};
        const float ATLAS_MAX_MIP = ${ATLAS_MAX_MIP_CELULA.toFixed(1)};
        const float ATLAS_CELL_UV = 1.0 / ATLAS_COLS;

        float hashGradeTransicao(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }

        // Ruído macro suave travado no espaço de mundo (elimina cintilação de 1 pixel ao mover a câmera)
        float ruidoMacroTerreno(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hashGradeTransicao(i);
          float b = hashGradeTransicao(i + vec2(1.0, 0.0));
          float c = hashGradeTransicao(i + vec2(0.0, 1.0));
          float d = hashGradeTransicao(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }

        // Amostra uma célula potência-de-2 do atlas limitando o mipmap ao máximo 1×1 por célula
        // e recuando meio-texel do nível superior (ceil(lod)) para impedir vazamento entre tiles vizinhos.
        vec4 amostrarAtlasIsolado(sampler2D tex, vec2 uv, vec2 celula, float lod) {
          float texelNivelSeg = exp2(min(ceil(lod), ATLAS_MAX_MIP));
          float meioTexel = 0.5 * texelNivelSeg / ATLAS_PX;
          vec2 cellMin = celula * ATLAS_CELL_UV;
          vec2 cellMax = cellMin + ATLAS_CELL_UV;
          vec2 uvSeg = clamp(uv, cellMin + meioTexel, cellMax - meioTexel);
          return textureLod(tex, uvSeg, lod);
        }

        // Amostra a célula vizinha com UV estritamente isolado e LOD contínuo vindo do espaço de mundo.
        vec3 amostrarVizinhoTransicao(vec4 rect, vec2 loc, float lod) {
          vec2 locSeg = clamp(loc, ${ATLAS_MARGEM_LOCAL_UV.toFixed(4)}, ${(1 - ATLAS_MARGEM_LOCAL_UV).toFixed(4)});
          vec2 uvN = vec2(mix(rect.x, rect.z, locSeg.x), mix(rect.w, rect.y, locSeg.y));
          vec2 celulaN = floor((rect.xy + rect.zw) * 0.5 * ATLAS_COLS);
          return amostrarAtlasIsolado(map, uvN, celulaN, lod).rgb;
        }
        `,
      )
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        // Derivadas contínuas no espaço de mundo (nunca saltam na junção entre tiles nem dentro de branches).
        float texelsPorPixelTerreno = max(length(dFdx(vWorldPosTerreno)), length(dFdy(vWorldPosTerreno))) * ATLAS_CELL_PX;
        float lodAtlasTerreno = clamp(log2(max(texelsPorPixelTerreno, 1.0)), 0.0, ATLAS_MAX_MIP);
        #ifdef USE_MAP
          vec2 celulaAtualAtlas = floor(vMapUv * ATLAS_COLS);
          vec4 sampledDiffuseColor = amostrarAtlasIsolado(map, vMapUv, celulaAtualAtlas, lodAtlasTerreno);
          // Em zoom muito distante, suaviza levemente para a cor média do mapa
          if (uLodDistante > 0.01 && vNormalY > 0.2 && uUsarDebug < 0.5) {
            vec2 uvLod = clamp((vWorldXZ + uTamanhoMapa * 0.5) / uTamanhoMapa, 0.0, 1.0);
            vec3 corLod = pow(texture2D(uMapaDebug, uvLod).rgb, vec3(2.2));
            sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, corLod, uLodDistante * 0.55);
          }
          diffuseColor *= sampledDiffuseColor;
        #endif
        // Transição suave contínua entre terrenos/biomas vizinhos diferentes:
        // saída rápida em faces laterais, tiles sem transição ou acima de DIST_TRANSICAO_TERRENO_FIM.
        #ifdef USE_MAP
        if (vTransTopo > 0.5 && vTransLados > 0.5 && uUsarDebug < 0.5 && vDistCam < ${DIST_TRANSICAO_TERRENO_FIM.toFixed(1)}) {
          float fadeDist = 1.0 - smoothstep(${DIST_TRANSICAO_TERRENO_INICIO.toFixed(1)}, ${DIST_TRANSICAO_TERRENO_FIM.toFixed(1)}, vDistCam);
          if (fadeDist > 0.005) {
            vec2 loc = clamp(vTransLocal, 0.0, 1.0);
            float lm = floor(vTransLados + 0.5);
            float b0 = mod(lm, 2.0);
            float b1 = mod(floor(lm * 0.5), 2.0);
            float b2 = mod(floor(lm * 0.25), 2.0);
            float b3 = mod(floor(lm * 0.125), 2.0);

            float d0 = b0 > 0.5 ? loc.y : 2.0;
            float d1 = b1 > 0.5 ? 1.0 - loc.x : 2.0;
            float d2 = b2 > 0.5 ? 1.0 - loc.y : 2.0;
            float d3 = b3 > 0.5 ? loc.x : 2.0;

            float melhorD = d0;
            int melhorLado = b0 > 0.5 ? 0 : -1;
            if (d1 < melhorD) { melhorD = d1; melhorLado = 1; }
            if (d2 < melhorD) { melhorD = d2; melhorLado = 2; }
            if (d3 < melhorD) { melhorD = d3; melhorLado = 3; }

            if (melhorLado >= 0 && melhorD < 0.78) {
              float macro = ruidoMacroTerreno(vWorldXZ * 1.15);
              // Converge exatamente para 0.5 na borda (d = 0) para emenda C0 perfeita nos dois lados da fronteira
              float pesoBase = smoothstep(0.76, 0.0, melhorD) * 0.5;
              float envMacro = smoothstep(0.0, 0.16, melhorD) * smoothstep(0.76, 0.20, melhorD);
              float fatorMistura = clamp(pesoBase + (macro - 0.5) * 0.34 * envMacro, 0.0, 0.5) * fadeDist;
              if (fatorMistura > 0.01) {
                vec4 rect = vTransViz[0];
                if (melhorLado == 1) rect = vTransViz[1];
                else if (melhorLado == 2) rect = vTransViz[2];
                else if (melhorLado == 3) rect = vTransViz[3];
                diffuseColor.rgb = mix(diffuseColor.rgb, amostrarVizinhoTransicao(rect, loc, lodAtlasTerreno), fatorMistura);
              }
            }
          }
        }
        #endif
        if (uUsarDebug < 0.5 && uNumZonasChuva > 0.5) {
          float maskChuva = 0.0;
          for (int k = 0; k < ${MAX_ZONAS_CHUVA}; k++) {
            if (float(k) >= uNumZonasChuva) break;
            vec4 zc = uZonasChuva[k];
            if (zc.z > 0.5) {
              vec2 dvChuva = vWorldXZ - zc.xy;
              float d2 = dot(dvChuva, dvChuva);
              float r2 = zc.z * zc.z;
              if (d2 < r2) {
                float rIn = zc.z * 0.78;
                float m = smoothstep(r2, rIn * rIn, d2) * zc.w;
                maskChuva = max(maskChuva, m);
              }
            }
          }
          if (maskChuva > 0.005) {
            diffuseColor.rgb *= mix(vec3(1.0), vec3(0.68, 0.75, 0.85), maskChuva * 0.65);
          }
        }
        if (uUsarDebug > 0.5) {
          vec2 uvDbg = clamp((vWorldXZ + uTamanhoMapa * 0.5) / uTamanhoMapa, 0.0, 1.0);
          vec3 dbgLin = pow(texture2D(uMapaDebug, uvDbg).rgb, vec3(2.2));
          if (vNormalY < 0.2) dbgLin *= 0.76;
          diffuseColor.rgb = mix(diffuseColor.rgb, dbgLin, uUsarDebug);
        }
        // Apenas tiles de neve/gelo (face superior clara e levemente fria) recebem brilho de luz
        float lumTerreno = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float ehNeveGelo = smoothstep(0.42, 0.56, lumTerreno)
          * smoothstep(-0.01, 0.04, diffuseColor.b - diffuseColor.r)
          * smoothstep(0.25, 0.65, vNormalY)
          * (1.0 - uUsarDebug);
        `,
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #if defined( USE_COLOR_ALPHA )
          diffuseColor *= vColor;
        #elif defined( USE_COLOR )
          float aoProxy = clamp(dot(vColor.rgb, vec3(0.3333)) * 0.48 + 0.56, 0.55, 1.05);
          diffuseColor.rgb *= mix(vColor.rgb, vec3(aoProxy), uUsarDebug);
        #endif
        `,
      );
  };
  material.customProgramCacheKey = () => 'terreno-atlas-debug-transicao-lambert-v8';
  return { material, uniforms };
}

function criarDestaqueTile(): THREE.LineSegments {
  const r = 0.51;
  // 8 segmentos de borda acompanhando os 4 cantos + 4 pontos médios do tile
  const verts = new Float32Array([
    -r, 0, -r,  0, 0, -r,
     0, 0, -r,  r, 0, -r,
     r, 0, -r,  r, 0,  0,
     r, 0,  0,  r, 0,  r,
     r, 0,  r,  0, 0,  r,
     0, 0,  r, -r, 0,  r,
    -r, 0,  r, -r, 0,  0,
    -r, 0,  0, -r, 0, -r,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  const mat = new THREE.LineBasicMaterial({
    color: '#f7cf78',
    transparent: true,
    opacity: 0.95,
    depthTest: true,
  });
  const seg = new THREE.LineSegments(geo, mat);
  seg.visible = false;
  seg.frustumCulled = false;
  seg.renderOrder = 6;
  return seg;
}

export class EngineIlha {
  readonly isSoftwareGl: boolean;
  readonly cameraCtrl: ControladorCameraIsometrica;
  readonly cameraFP: ControladorPrimeiraPessoa;

  private readonly container: HTMLElement;
  private readonly callbacks: CallbacksEngine;
  private callbacksFP: CallbacksPrimeiraPessoaEngine | null = null;
  private readonly frenteFPTemp = new THREE.Vector3();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private readonly ceu: ControladorCeuELuz;
  private readonly atlas: THREE.CanvasTexture;
  private readonly atlasBump: THREE.CanvasTexture;
  private readonly grupoTerreno = new THREE.Group();
  private readonly grupoAgua = new THREE.Group();
  private readonly props: GerenciadorProps;
  private readonly colisaoProps = new ColisaoProps3D();
  private readonly coberturaGrama: CoberturaGrama;
  private readonly recursosChao: RecursosChao;
  private readonly vila = new VilaHexagonal();
  private readonly outraVila = new VilaHexagonal();
  private outraVilaConstruida = false;
  private outraVilaInfo: { mundoX: number; mundoZ: number; nome: string } | null = null;
  private infoVilaPrincipal: InfoVilaMapa | null = null;
  private readonly vilasRemotas = new Map<
    string,
    { info: InfoVilaMapa; vila: VilaHexagonal; construida: boolean }
  >();
  private ultimoCheckVilasRemotasMs = 0;
  private readonly cidadesMuradas = new Map<
    string,
    { info: InfoCidadeMapa; cidade: CidadeMurada; construida: boolean }
  >();
  private ultimoCheckCidadesMuradasMs = 0;
  private readonly casasNecromante = new Map<
    string,
    { info: CasaNecromantePlanejada; casa: CasaNecromante3D | null; construida: boolean }
  >();
  private ultimoCheckCasasNecromanteMs = 0;
  private readonly acampamentosBandidos = new Map<
    string,
    { info: AcampamentoBandidosPlanejado; estrutura: AcampamentoBandidos3D | null; construida: boolean }
  >();
  private ultimoCheckAcampamentosBandidosMs = 0;
  private readonly vilarejosRuinas = new Map<
    string,
    { info: VilarejoRuinasPlanejado; estrutura: VilarejoRuinas3D | null; construida: boolean }
  >();
  private readonly bauRuinaParaRuinaId = new Map<string, string>();
  private ultimoCheckVilarejosRuinasMs = 0;
  private planoEstradasAtual: PlanoEstradasMundo | null = null;
  private sessaoEstradasId = 0;
  private recursosBauCaverna: RecursosBauPadrao | null = null;
  private readonly bausCavernas3D = new Map<
    string,
    {
      bau: BauCavernaInfo;
      grupo: THREE.Group;
      alvos: THREE.Object3D[];
      tampa: THREE.Group;
      aberto: boolean;
      anguloTampa: number;
      geos: THREE.BufferGeometry[];
      cenaX: number;
      cenaZ: number;
    }
  >();
  private readonly cavernasPopuladas = new Set<string>();
  private ultimoCheckCavernasProximasMs = 0;
  private esqueletoAjudanteAtivo = false;
  private petEquipadoAtual: TipoItemId | null = null;
  private readonly gaiolasEstado = new Map<string, EstadoGaiolaDados>();
  private readonly gaiolasCooldownOffscreenMs = new Map<string, number>();
  private readonly gaiolasEstavamDentroRaio = new Set<string>();
  private ultimoCheckGaiolasMs = 0;
  private dentroCidadeAmaldicoada = false;
  private horaAntesCidadeAmaldicoada: number | null = null;
  private ultimoSyncHoraAmaldicoadaMs = 0;
  private areaMissaoAtiva: AreaMapaMissao | null = null;
  private readonly grupoItemPerdido = new THREE.Group();
  private itemPerdidoAtivo: { sx: number; y: number; sz: number; nome: string } | null = null;
  private spawnMissaoPendente: {
    missaoId: string;
    tipo: TipoCriatura;
    quantidade: number;
    mundoX: number;
    mundoZ: number;
    spawnado: boolean;
    timerRespawnSeg: number;
    buffChefe?: { nomeProprio: string; multVida: number; multDano: number; multEscala: number };
    acompanhante?: { tipo: TipoCriatura; qtd: number };
  } | null = null;
  private escoltasMissaoPendentes: Array<{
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
  private ultimoSyncEscoltaMs = 0;
  private readonly acampamento = new AcampamentoInicial();
  private readonly construcao = new SistemaConstrucao();
  private readonly fornos = new GerenciadorFornos();
  private readonly forjas = new GerenciadorForjas();
  private readonly nodosColeta = new GerenciadorNodosColeta();
  private golpesPendentes: Array<{
    nodoId: string;
    tipo: TipoProp;
    arma: TipoItemId | null;
    danoAoNodo: number;
    x: number;
    y: number;
    z: number;
    decorrido: number;
    tempoImpacto: number;
    tempoFaisca: number;
    tempoFim: number;
    impactoFeito: boolean;
    faiscaFeita: boolean;
    esgotou: boolean;
    corPart: number;
    ehMetal: boolean;
  }> = [];
  private ataquesCorpoACorpoPendentes: Array<{
    arma: TipoItemId | null;
    ehLanca: boolean;
    alcance: number;
    raioGolpe: number;
    dano: number;
    forcaEmpurrao: number;
    decorrido: number;
    tempoImpacto: number;
  }> = [];
  private readonly armaFP: ArmaPrimeiraPessoa;
  /** Tocha Improvisada na mão esquerda (independente da arma da mão direita). */
  private tochaFP: TochaPrimeiraPessoa | null = null;
  private tochaMaoEsquerdaAtiva = false;
  /** Escudo na mão esquerda (slot próprio, independente dos slots A e B). */
  private escudoFP: EscudoPrimeiraPessoa | null = null;
  private escudoMaoEsquerdaAtivo = false;
  /** Mão direita articulada para coleta de itens no chão e colheita de vegetais. */
  private maoColetandoFP: MaoColetandoPrimeiraPessoa | null = null;
  /** Cabeça/pescoço e rédeas do cavalo em primeira pessoa ao cavalgar. */
  private cavaloFP: CavaloPrimeiraPessoa | null = null;
  private readonly grupoCulturasSelvagens = new THREE.Group();
  private readonly culturasSelvagens = new Map<
    string,
    { grupo: THREE.Group; hit: THREE.Mesh; cultura: TipoItemId; x: number; z: number }
  >();
  private readonly culturasSelvagensColhidas = new Set<string>();
  private readonly geoHitCulturaSelvagem = new THREE.CylinderGeometry(0.46, 0.46, 0.9, 6);
  private readonly matHitCulturaSelvagem = new THREE.MeshBasicMaterial({ visible: false });
  private ultimaCelulaSelvagem = '';
  private readonly zonasConstrucao: ZonaExclusaoConstrucao[] = [];
  private readonly poolPointLights: THREE.PointLight[] = Array.from(
    { length: MAX_POINT_LIGHTS_MUNDO },
    () => {
      const l = new THREE.PointLight(0xffa248, 0, ALCANCE_LUZ_TOCHA_MUNDO, DECAIMENTO_LUZ_TOCHA_MUNDO);
      l.castShadow = false;
      l.visible = true;
      return l;
    },
  );
  private readonly fonteLuzJogador: FonteLuzPool = {
    x: 0,
    y: 0,
    z: 0,
    cor: 0xffa248,
    intensidade: 0,
    distancia: ALCANCE_LUZ_TOCHA_MUNDO,
    decay: DECAIMENTO_LUZ_TOCHA_MUNDO,
  };
  private readonly fontesLuzPool: FonteLuzPool[] = [];
  private readonly tmpPosLuzJogador = new THREE.Vector3();
  private readonly tmpAmostraCriatura: InfoAmostraMundoCriatura = {
    altura: 0,
    ehAgua: false,
    biomaId: 'planicie',
    tileId: undefined,
    alturaAgua: undefined,
  };
  private armaEquipadaAtual: TipoItemId | null = null;
  private adornoEquipadoId: TipoItemId | null = null;
  private adornoEfeitos: EfeitosAdorno = { ...EFEITOS_ADORNO_NEUTRO };
  private buffGeleiaAtivo = false;
  /** Buff da Sopa de Cogumelo Roxa ativo (metade da energia em trabalhos de madeira/pedra). */
  private buffSopaRoxaAtivo = false;
  private encantoArmaAtiva: TipoItemId | null = null;
  private multVelocidadeExtra = 1;
  private invisivelJogador = false;
  private luzGuiaAtiva = false;
  private bonusDanoForca = 0;
  private multDanoCulinaria = 1;
  private descontoAtaqueCulinaria = false;
  private bonusHabilidades: BonusHabilidades | null = null;
  private habVelForaCombateMult = 1;
  private custoEnergiaClimaMult = 1;
  private estavaEmCombatePassoLeve = false;
  private furiaAteMs = 0;
  private furiaBonusPct = 0;
  private sangueFrioAteMs = 0;
  private sangueFrioBonusPct = 0;
  private habSentidoPerigo = false;
  private habSentidoPerigoMult = 1;
  private habOlhoCacador = false;
  private habOlhoCacadorAlcanceBonus = 0;
  /** true apenas enquanto o jogador está efetivamente voando no ar (entre tecla H e o pouso com G). */
  private otimizacaoVooAtiva = false;
  private ultimoDanoEspinhosMs = -1e9;
  private ultimoAlvoMiraChave = 'nenhum';
  private ultimoCheckMiraMs = 0;
  private ultimaPosFPArmaX = NaN;
  private ultimaPosFPTochaX = NaN;
  private ultimaPosFPTochaZ = NaN;
  private ultimaPosFPArmaZ = NaN;
  private readonly criaturas = new GerenciadorCriaturas();
  private readonly placasPerigo = new GerenciadorPlacasPerigo();
  private readonly pontesEstrada = new GerenciadorPontesEstrada();
  private sinalCeu!: ControladorSinalCeu;
  private indicadorPa!: IndicadorPa3D;
  private readonly dirForwardPa = new THREE.Vector3();
  private multDanoBencao = 1;
  private eventoNoturno: EstadoEventosNoturnos | null = null;
  private recursosFogueiraSacrificio: RecursosFogueiraPadrao | null = null;
  private fogueiraSacrificio: InstanciaFogueiraPadrao | null = null;
  private pistasLobisomemAtivas: Array<{
    pista: 'garras' | 'pelos';
    grupo: THREE.Group;
    x: number;
    y: number;
    z: number;
  }> = [];
  private testeFrentePlacaPendente = false;
  private readonly peixes = new GerenciadorPeixes();
  private readonly boiaPesca = new BoiaPesca3D();
  private buffMinhocaAtivo = false;
  private pescaAtiva: {
    gx: number;
    gz: number;
    cx: number;
    cz: number;
    nivelAgua: number;
    origemX: number;
    origemZ: number;
    timerSeg: number;
    chance: number;
    comMinhoca: boolean;
  } | null = null;
  private readonly tmpPontaVara = new THREE.Vector3();
  private readonly projeteis = new SistemaProjeteisEImpactos();
  private estadoFogueira: EstadoFogueira = criarEstadoFogueiraInicial();
  private fogueirasColocadasEstado = new Map<string, EstadoFogueira>();
  private ultimoEmitFogueiraMs = 0;
  private acampamentoSavePendente: EstadoAcampamentoSave | null = null;
  private vilaPrincipalSavePendente: EstadoVilaPrincipalSave | null = null;
  private fallbackSpawnAcampamento: { gx: number; gz: number } | null = null;
  private readonly tmpOrigCombate = new THREE.Vector3();
  private readonly tmpDirCombate = new THREE.Vector3();
  private readonly tmpVisCamPos = new THREE.Vector3();
  private readonly tmpVisPonto = new THREE.Vector3();
  private readonly tmpVisDir = new THREE.Vector3();
  private readonly tmpVisProj = new THREE.Vector3();
  private readonly tmpProjDanoVec = new THREE.Vector3();
  private readonly grupoCordaGancho = new THREE.Group();
  private meshCordaGancho: THREE.Mesh | null = null;
  private readonly grupoGanchoPonta = new THREE.Group();
  private matCordaGancho: THREE.MeshStandardMaterial | null = null;
  private matPontaGancho: THREE.MeshStandardMaterial | null = null;
  private readonly geosGanchoDisposables: THREE.BufferGeometry[] = [];
  private readonly tmpGanchoOrig = new THREE.Vector3();
  private readonly tmpGanchoAncora = new THREE.Vector3();
  private readonly tmpGanchoDir = new THREE.Vector3();
  private readonly tmpGanchoMeio = new THREE.Vector3();
  private readonly tmpGanchoQuat = new THREE.Quaternion();
  private readonly tmpGanchoUp = new THREE.Vector3(0, 1, 0);
  private readonly raycasterInteracao = new THREE.Raycaster();
  private readonly ndcInteracao = new THREE.Vector2();
  private ultimoCompConstrucao = -1;
  private ultimaAncoraConstrucao = false;
  private ultimoModoConstrucao: ModoConstrucao = 'parede';
  private ultimoCustoConstrucao = -1;
  private jogadorMorto = false;
  private estadoMergulho: EstadoMergulho = criarEstadoMergulhoInicial();
  private ultimoEmitSubmerso = false;
  private ultimoEmitArDecimos = Math.round(AR_MAX_SUBMERSO_SEG * 10);
  private fogSubmersoAtivo = false;
  private fogNearAntesSubmerso = 96;
  private fogFarAntesSubmerso = 420;
  private readonly corNeblinaSubmerso = new THREE.Color('#0b4f82');
  private escuridaoCavernaAtual = 0;
  private intensidadeLuzCavernaSuave = 0;
  private tremulacaoTochaAtual = 1;
  private fogCavernaAtivo = false;
  private fogNearAntesCaverna = 96;
  private fogFarAntesCaverna = 420;
  private readonly corNeblinaCaverna = new THREE.Color('#05050a');
  private readonly corFundoCaverna = new THREE.Color('#040408');
  private readonly corHemiCeuCaverna = new THREE.Color('#23293b');
  private readonly corHemiSoloCaverna = new THREE.Color('#0b0c12');
  private readonly corAmbCaverna = new THREE.Color('#141724');
  private inputBloqueadoUI = false;
  private mundoPausado = false;
  private ultimoSpawnTile: [number, number] | null = null;
  private readonly particulas: SistemaParticulas;
  private readonly chuva: SistemaChuva;
  private readonly neblinaPantano: NeblinaPantano;
  private posProc: PipelinePosProcessamento | null = null;
  private readonly destaqueHover: THREE.LineSegments;
  private readonly destaqueFixo: THREE.LineSegments;
  private readonly auxGeoDestaque = criarGeometriaTopTileVazia();
  private modoJogo = true;

  private mapaDebugTex: THREE.DataTexture;
  private mapaDebugBuf: Uint8Array;
  private mapaMetaTex: THREE.DataTexture;
  private readonly matTerreno: THREE.MeshLambertMaterial;
  private readonly uniformsTerreno: UniformsTerreno;
  private readonly matAgua: THREE.ShaderMaterial;
  private readonly uniformsAgua: UniformsAgua;
  private oceanoInfinito: THREE.Mesh;
  private readonly streaming: StreamingMundo;
  private origemJanelaX = 0;
  private origemJanelaZ = 0;
  private offsetCenaX = 0;
  private offsetCenaZ = 0;
  private raioRenderAtual = RAIO_CHUNKS_PADRAO;
  private raioPreModeloAtual = RAIO_PRE_MODELO_PADRAO;
  private uploadsPorFrameBase = 2;
  private adaptadorGpu: EstadoAdaptadorGpu = criarEstadoAdaptadorGpu();
  private ultimaShadowUpdateMs = -1;
  private ultimaSombraX = Number.NaN;
  private ultimaSombraZ = Number.NaN;
  private ultimaHoraSombra = Number.NaN;
  private ultimoEhNoiteCriaturas: boolean | null = null;
  private readonly vilasExtrasTemp: Array<{ id: string; vila: VilaHexagonal }> = [];
  private readonly necromanteOrigTemp = new THREE.Vector3();
  private readonly necromanteDirTemp = new THREE.Vector3();
  private readonly tintBranco: [number, number, number] = [1, 1, 1];
  private ultimoItemPerdidoYMs = -1;
  private ultimoItemPerdidoYBase = 0;
  private readonly fwdTempStreaming = new THREE.Vector3();

  private mapaAtual: ResultadoGeracaoWorker | null = null;
  private mapaVersao = 0;
  private readonly cantosMundoTemp: Array<[number, number]> = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ];
  private modo: ModoVisualizacao = ModoVisualizacao.TilesFinais;
  private qualidade: QualidadeGrafica = 'media';
  private readonly nomeGpu: string = 'Desconhecida';
  private hora = HORA_INICIAL_JOGO;
  private horaTotalJogo = HORA_INICIAL_JOGO;
  /** Horas de jogo decorridas desde o início do mundo (ciclo automático + sono + saltos de tempo). */
  private horasDecorridasMundo = 0;
  private cicloAutomatico = false;
  private reduzMovimento = false;
  private ventoX = Math.cos((38 * Math.PI) / 180);
  private ventoZ = Math.sin((38 * Math.PI) / 180);
  private tileFixo: [number, number] | null = null;
  private ultimoHoverKey = -1;

  private destruido = false;
  private contextoPerdido = false;
  private frameId = 0;
  private tempoAnteriorMs = 0;
  private tempoAcumulado = 0;
  private framesJanela = 0;
  private inicioJanelaFps = 0;
  private ultimoSyncHoraMs = 0;
  private ultimoSyncAudioMs = 0;
  private ultimoSyncAmeacaMs = 0;
  private proxAtaquePermitidoMs = 0;
  private combatePorAcertoAteMs = 0;
  private estadoArco: EstadoTensaoArco = criarEstadoTensaoArco();
  private ultimaTensaoArcoEmitida = 0;
  private ultimoVisChunkX = Number.NaN;
  private ultimoVisChunkZ = Number.NaN;
  private ultimoVisChunkEmFP = false;
  private ultimoMinimapMs = 0;
  private ultimoMinimapX = Number.NaN;
  private ultimoMinimapZ = Number.NaN;
  private ultimoMinimapVersao = -1;
  private ultimoMinimapYaw = Number.NaN;
  private readonly resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: CallbacksEngine) {
    this.container = container;
    this.callbacks = callbacks;
    this.reduzMovimento =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

    const largura = Math.max(1, container.clientWidth || window.innerWidth);
    const altura = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = criarWebGLRendererSeguro();
    try {
      this.isSoftwareGl = detectarSoftwareWebGLPorContexto(this.renderer.getContext());
      this.nomeGpu = obterNomeGpuWebGL(this.renderer.getContext());
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.02;
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(largura, altura);
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = !this.isSoftwareGl;
      this.renderer.domElement.style.display = 'block';
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      container.appendChild(this.renderer.domElement);
    } catch (err) {
      const gl = this.renderer.getContext();
      this.renderer.dispose();
      liberarContextoWebGL(gl);
      throw err;
    }

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored, false);

    this.scene = new THREE.Scene();

    // Ambiente PBR procedural (RoomEnvironment) em todos os dispositivos
    this.gerarAmbientePBR();

    this.ceu = new ControladorCeuELuz(this.scene);

    // Texturas placeholder 1×1 até o primeiro mapa chegar do Web Worker
    this.mapaDebugBuf = new Uint8Array([20, 56, 92, 255]);
    this.mapaDebugTex = new THREE.DataTexture(this.mapaDebugBuf, 1, 1, THREE.RGBAFormat);
    this.mapaDebugTex.needsUpdate = true;

    this.mapaMetaTex = new THREE.DataTexture(new Uint8Array([0, 255, 0, 0]), 1, 1, THREE.RGBAFormat);
    this.mapaMetaTex.magFilter = THREE.NearestFilter;
    this.mapaMetaTex.minFilter = THREE.NearestFilter;
    this.mapaMetaTex.needsUpdate = true;

    const atlasRes = criarAtlasTexturas(this.renderer.capabilities.getMaxAnisotropy());
    this.atlas = atlasRes.map;
    this.atlasBump = atlasRes.bumpMap;
    const terreno = criarMaterialTerreno(this.atlas, this.atlasBump, this.mapaDebugTex, 256);
    this.matTerreno = terreno.material;
    this.uniformsTerreno = terreno.uniforms;

    const agua = criarMaterialAgua(this.mapaDebugTex, 256);
    this.matAgua = agua.material;
    this.uniformsAgua = agua.uniforms;

    this.oceanoInfinito = criarOceanoInfinito(256, this.matAgua);
    this.scene.add(this.oceanoInfinito);
    this.scene.add(this.grupoTerreno);
    this.scene.add(this.grupoAgua);

    this.props = new GerenciadorProps();
    this.scene.add(this.props.grupo);
    this.grupoCordaGancho.visible = false;
    this.scene.add(this.grupoCordaGancho);

    this.streaming = new StreamingMundo(
      this.matTerreno,
      this.matAgua,
      (lotes, sombras, modoVoo, modoDetalhe) =>
        this.props.criarGrupoPropsChunk(lotes, sombras, modoVoo, modoDetalhe),
      {
        criarGramaChunk: (chave, dados, seedNum, ox, oz, nivelMar, tamanhoPlanicies, lotesProps) =>
          this.coberturaGrama.criarMeshChunkStreaming(chave, dados, seedNum, ox, oz, nivelMar, tamanhoPlanicies, lotesProps),
        criarRecursosChunk: (chave, dados, lotesProps, ox, oz, seedNum, nivelMar, tamanhoPlanicies) =>
          this.recursosChao.criarGrupoRecursosChunk(chave, dados, lotesProps, ox, oz, seedNum, nivelMar, tamanhoPlanicies),
        aoCarregarPropsChunk: (chave, lotes, ox, oz, grupoProps) => {
          this.colisaoProps.registrarChunk(chave, lotes, ox, oz, this.otimizacaoVooAtiva);
          if (grupoProps) {
            this.nodosColeta.registrarChunk(chave, lotes, grupoProps, this.horaTotalJogo, ox, oz);
            if (this.zonasConstrucao.length > 0) {
              this.props.ocultarInstanciasEmZonas(this.zonasConstrucao, grupoProps, ox, oz);
            }
          }
          if (this.zonasConstrucao.length > 0) {
            this.colisaoProps.removerCilindrosPropEmZonas(this.zonasConstrucao, chave);
          }
        },
        aoRemoverChunk: (chave) => {
          this.colisaoProps.removerGrupo(chave);
          this.nodosColeta.removerChunk(chave);
          this.coberturaGrama.removerChunk(chave);
          this.recursosChao.removerChunk(chave);
        },
        aoRemoverGramaChunk: (chave) => this.coberturaGrama.removerChunk(chave),
        aoRemoverRecursosChunk: (chave) => this.recursosChao.removerChunk(chave),
        limparPropsPequenosGrupo: (grupo, disposables) =>
          GerenciadorProps.removerPequenosEExtrasDeGrupo(grupo, disposables),
      },
    );
    this.scene.add(this.streaming.grupo);

    this.coberturaGrama = new CoberturaGrama();
    this.scene.add(this.coberturaGrama.grupo);

    this.recursosChao = new RecursosChao();
    this.scene.add(this.recursosChao.grupo);

    this.scene.add(this.vila.grupo);
    this.scene.add(this.outraVila.grupo);
    this.grupoItemPerdido.visible = false;
    this.scene.add(this.grupoItemPerdido);
    this.scene.add(this.acampamento.grupo);
    this.scene.add(this.construcao.grupo);
    this.scene.add(this.fornos.grupo);
    this.scene.add(this.forjas.grupo);
    this.scene.add(this.nodosColeta.grupoRachaduras);
    this.scene.add(this.criaturas.grupo);
    this.scene.add(this.placasPerigo.grupo);
    this.scene.add(this.pontesEstrada.grupo);
    this.sinalCeu = new ControladorSinalCeu(this.scene);
    this.indicadorPa = new IndicadorPa3D(this.scene);
    this.scene.add(this.peixes.grupo);
    this.scene.add(this.boiaPesca.grupo);
    this.scene.add(this.projeteis.grupo);
    this.armaFP = new ArmaPrimeiraPessoa(largura, altura);
    this.tochaFP = new TochaPrimeiraPessoa(this.armaFP.cena);
    this.escudoFP = new EscudoPrimeiraPessoa(this.armaFP.cena);
    this.maoColetandoFP = new MaoColetandoPrimeiraPessoa(this.armaFP.cena);
    this.cavaloFP = new CavaloPrimeiraPessoa(
      this.scene,
      !this.isSoftwareGl && this.qualidade !== 'baixa',
    );
    this.scene.add(this.grupoCulturasSelvagens);
    for (const l of this.poolPointLights) {
      l.intensity = 0;
      l.visible = true;
      this.scene.add(l);
    }

    this.neblinaPantano = new NeblinaPantano(256, this.mapaMetaTex);
    this.scene.add(this.neblinaPantano.mesh);

    this.particulas = new SistemaParticulas(256, this.mapaMetaTex, 380);
    this.scene.add(this.particulas.pontos);

    this.chuva = new SistemaChuva(256, this.mapaMetaTex, 1800);
    this.scene.add(this.chuva.pontos);
    this.scene.add(this.chuva.linhas);
    this.scene.add(this.chuva.nuvens);

    this.destaqueHover = criarDestaqueTile();
    this.destaqueFixo = criarDestaqueTile();
    (this.destaqueFixo.material as THREE.LineBasicMaterial).color.set('#ffffff');
    this.scene.add(this.destaqueHover);
    this.scene.add(this.destaqueFixo);

    this.cameraCtrl = new ControladorCameraIsometrica(
      this.renderer.domElement,
      largura,
      altura,
      {
        onHoverTile: (gx, gz) => this.tratarHover(gx, gz),
        onCliqueTile: (gx, gz) => this.tratarClique(gx, gz),
        onAvaliarAlturaGlobal: (wx, wz) =>
          this.streaming.obterElevacaoInterpoladaGlobal(wx - this.offsetCenaX, wz - this.offsetCenaZ),
      },
    );

    this.cameraFP = new ControladorPrimeiraPessoa(
      this.renderer.domElement,
      largura,
      altura,
      {
        onHoverTile: (gx, gz) => this.tratarHover(gx, gz),
        onCliqueTile: (gx, gz) => this.tratarClique(gx, gz),
        onTentarCruzarTile: (nx, nz, ox, oz) =>
          this.callbacksFP?.onTentarCruzarTile(nx, nz, ox, oz) ?? true,
        onObterInfoTerreno: (gx, gz) =>
          this.callbacksFP?.onObterInfoTerreno(gx, gz) ?? {
            naAgua: false,
            naPonte: false,
            naJangada: false,
            lentoFloresta: false,
            lentoSubida: false,
          },
        onAvaliarAguaTerreno: (x, z, footY) => {
          const am = this.amostrarMundoCriatura(x, z);
          if (!am?.ehAgua) return false;
          const nivelAgua = am.alturaAgua ?? ALTURA_AGUA_MAR;
          const topoObj = this.colisaoProps.obterTopoSobPonto(x, z, footY, 0.35);
          if (topoObj !== null && topoObj > nivelAgua + 0.05) return false;
          return footY <= nivelAgua + 0.25;
        },
        onAvaliarGeloTerreno: (x, z) => {
          const am = this.amostrarMundoCriatura(x, z);
          if (!am || am.tileId !== 'rio_congelado') return null;
          return am.alturaAgua ?? am.altura;
        },
        onPointerLockChange: (ativo) => this.callbacksFP?.onPointerLockChange(ativo),
        onQuedaComDano: (alturaTiles, dano, zeraEnergia) => this.callbacks.onQuedaComDano?.(alturaTiles, dano, zeraEnergia),
        onEsquivaEstadoChange: (restanteSeg) => this.callbacks.onEsquivaEstadoChange?.(restanteSeg),
        onGanchoConcluido: () => {
          this.grupoCordaGancho.visible = false;
          this.callbacks.onGanchoConcluido?.();
        },
        onObterAlvoCombate: () =>
          this.modoJogo && !this.jogadorMorto
            ? this.criaturas.obterInimigoEmCombate(
                this.cameraFP.posicao.x,
                this.cameraFP.posicao.z,
                10,
                18,
                (x, yBase, z, alt, raio) => this.estaInimigoVisivelNaTela(x, yBase, z, alt, raio),
              )
            : null,
        onObterAlvoPorUid: (uid) =>
          this.modoJogo && !this.jogadorMorto
            ? this.criaturas.obterPosicaoInimigoPorUid(uid)
            : null,
        onAvaliarAlturaGlobal: (wx, wz) =>
          this.streaming.obterElevacaoInterpoladaGlobal(wx - this.offsetCenaX, wz - this.offsetCenaZ),
        onAvaliarElevacaoRapidaGlobal: (wx, wz) =>
          this.streaming.obterElevacaoRapidaGlobal(wx - this.offsetCenaX, wz - this.offsetCenaZ),
        onAmostraBordaGlobal: (gx, gz) =>
          this.streaming.obterAmostraBordaGlobal(gx + this.origemJanelaX, gz + this.origemJanelaZ),
        onResolverColisao3D: (x, z, footY, alturaJogador, raioJogador) =>
          this.colisaoProps.resolverColisaoHorizontal(x, z, footY, alturaJogador, raioJogador),
        onConsultarCaverna: (sx, footY, sz) =>
          this.streaming.consultarCavernaGlobal(sx - this.offsetCenaX, footY, sz - this.offsetCenaZ),
        onResolverMovimentoCaverna: (candX, candZ, oldX, oldZ, footY, alturaJogador, raioJogador) => {
          const [wx, wz] = this.streaming.resolverMovimentoCavernaGlobal(
            candX - this.offsetCenaX,
            candZ - this.offsetCenaZ,
            oldX - this.offsetCenaX,
            oldZ - this.offsetCenaZ,
            footY,
            alturaJogador,
            raioJogador,
          );
          return [wx + this.offsetCenaX, wz + this.offsetCenaZ];
        },
        onObterTopoObjeto3D: (x, z, footY, raioJogador) =>
          this.colisaoProps.obterTopoSobPonto(x, z, footY, raioJogador),
        onAvaliarSobrePonte: (x, z, footY, raioJogador) =>
          this.colisaoProps.estaSobrePonte(x, z, footY, raioJogador),
        onConsultarEscadaParede: (x, footY, z, dirFrenteX, dirFrenteZ) =>
          this.construcao.consultarEscadaParaSubida(x, footY, z, dirFrenteX, dirFrenteZ),
        onEnergiaChange: (energia) => this.callbacksFP?.onEnergiaChange?.(energia),
        onEnergiaCavaloChange: (energia) => this.callbacksFP?.onEnergiaCavaloChange?.(energia),
        onBotaoDireito: () => {
          this.cancelarArcoAtivo();
          this.callbacks.onBotaoDireito?.();
        },
        onCliqueEsquerdoEspecial: (clientX, clientY, usarCentro) =>
          this.tratarCliqueEsquerdoEspecial(clientX, clientY, usarCentro),
        onBotaoEsquerdoSolto: () => this.tratarSolturaArco(),
        onPermitirPosicaoMundo: (x, z) =>
          this.streaming.estaDentroLimiteOceanoCosta(x - this.offsetCenaX, z - this.offsetCenaZ),
        onAtingirLimiteMundo: () => this.callbacks.onAtingirLimiteMundo?.(),
      },
    );

    this.cameraCtrl.modoJogo = true;
    this.cameraCtrl.ativo = false;
    this.cameraFP.definirAtivo(true);
    this.definirQualidade('media');

    this.resizeObserver = new ResizeObserver(() => this.redimensionar());
    this.resizeObserver.observe(container);

    this.tempoAnteriorMs = performance.now();
    this.inicioJanelaFps = this.tempoAnteriorMs;
    this.iniciarLoop();
  }

  private gerarAmbientePBR(): void {
    if (this.renderer.getContext().isContextLost()) return;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    const novoEnvRT = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    if (this.envRT) {
      this.envRT.dispose();
    }
    this.envRT = novoEnvRT;
    this.scene.environment = novoEnvRT.texture;
  }

  private garantirPosProc(camera: THREE.Camera): PipelinePosProcessamento {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    if (!this.posProc) {
      this.posProc = new PipelinePosProcessamento(this.renderer, this.scene, camera, w, h);
      this.posProc.configurarQualidade(this.qualidade);
    } else {
      this.posProc.definirCamera(camera);
    }
    return this.posProc;
  }

  private readonly onContextLost = (e: Event) => {
    e.preventDefault();
    this.contextoPerdido = true;
    this.callbacks.onContextoPerdido(true);
  };

  private readonly onContextRestored = () => {
    if (this.destruido) return;
    this.contextoPerdido = false;
    this.atlas.needsUpdate = true;
    this.atlasBump.needsUpdate = true;
    this.mapaDebugTex.needsUpdate = true;
    this.mapaMetaTex.needsUpdate = true;
    this.gerarAmbientePBR();
    this.callbacks.onContextoPerdido(false);
    this.agendarProximoFrame();
  };

  private montarInfoTile(gx: number, gz: number): InfoTileInspecionado | null {
    const m = this.mapaAtual;
    if (!m || gx < 0 || gz < 0 || gx >= m.tamanho || gz >= m.tamanho) {
      if (m) {
        return this.streaming.obterInfoTileGlobal(gx + this.origemJanelaX, gz + this.origemJanelaZ);
      }
      return null;
    }
    const i = gz * m.tamanho + gx;
    const tDef = LISTA_TILES[m.tile[i]];
    const bDef = LISTA_BIOMAS[m.bioma[i]];
    return {
      x: gx,
      y: gz,
      tileId: tDef.id,
      tileNome: tDef.nome,
      tileCor: tDef.cor,
      andavel: tDef.andavel,
      ehAgua: Boolean(tDef.ehAgua || m.tipoAgua[i] !== 0),
      biomaId: bDef.id,
      biomaNome: m.tipoAgua[i] === 1 ? 'Oceano' : bDef.nome,
      biomaCor: m.tipoAgua[i] === 1 ? tDef.cor : bDef.corMapa,
      altitude: m.altitude[i],
      lajes: m.lajes[i],
      elevacao: m.elevacao[i],
      inclinacao: m.inclinacao[i],
      temperatura: m.temperatura[i],
      umidade: m.umidade[i],
      vegetacao: m.vegetacao[i],
      fertilidade: m.fertilidade[i],
      pedregosidade: m.pedregosidade[i],
      fluxo: m.fluxo[i],
    };
  }

  private posicionarDestaque(mesh: THREE.LineSegments, gx: number, gz: number): void {
    const m = this.mapaAtual;
    if (!m || gx < 0 || gz < 0 || gx >= m.tamanho || gz >= m.tamanho) {
      mesh.visible = false;
      return;
    }
    const metade = m.tamanho * 0.5;
    const cob =
      this.modo === ModoVisualizacao.TilesFinais && (this.modoJogo || this.cameraCtrl.zoomAtual >= 0.56)
        ? alturaCoberturaGramaTile(m, gx, gz)
        : 0;
    const offset = cob > 0 ? cob + 0.04 : 0.05;
    const g = obterGeometriaTopTileMapa(m, gx, gz, this.auxGeoDestaque);
    const yNW = Math.max(ALTURA_AGUA_MAR, g.yNW) + offset;
    const ySW = Math.max(ALTURA_AGUA_MAR, g.ySW) + offset;
    const ySE = Math.max(ALTURA_AGUA_MAR, g.ySE) + offset;
    const yNE = Math.max(ALTURA_AGUA_MAR, g.yNE) + offset;
    const midN = Math.max(ALTURA_AGUA_MAR, g.midN) + offset;
    const midW = Math.max(ALTURA_AGUA_MAR, g.midW) + offset;
    const midS = Math.max(ALTURA_AGUA_MAR, g.midS) + offset;
    const midE = Math.max(ALTURA_AGUA_MAR, g.midE) + offset;

    const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    posAttr.setY(0, yNW); posAttr.setY(1, midN);
    posAttr.setY(2, midN); posAttr.setY(3, yNE);
    posAttr.setY(4, yNE); posAttr.setY(5, midE);
    posAttr.setY(6, midE); posAttr.setY(7, ySE);
    posAttr.setY(8, ySE); posAttr.setY(9, midS);
    posAttr.setY(10, midS); posAttr.setY(11, ySW);
    posAttr.setY(12, ySW); posAttr.setY(13, midW);
    posAttr.setY(14, midW); posAttr.setY(15, yNW);
    posAttr.needsUpdate = true;

    mesh.position.set(gx - metade + 0.5, 0, gz - metade + 0.5);
    mesh.visible = true;
  }

  private tratarHover(gx: number, gz: number): void {
    const key = gx < 0 ? -1 : gz * 2048 + gx;
    if (key === this.ultimoHoverKey) return;
    this.ultimoHoverKey = key;
    this.posicionarDestaque(this.destaqueHover, gx, gz);
    this.callbacks.onHoverTile(this.montarInfoTile(gx, gz));
  }

  private tratarClique(gx: number, gz: number): void {
    if (gx < 0) {
      this.limparSelecao();
      return;
    }
    if (!this.modoJogo) {
      this.tileFixo = [gx, gz];
      this.posicionarDestaque(this.destaqueFixo, gx, gz);
    }
    this.callbacks.onCliqueTile(this.montarInfoTile(gx, gz));
  }

  limparSelecao(): void {
    this.tileFixo = null;
    this.destaqueFixo.visible = false;
    this.callbacks.onCliqueTile(null);
  }

  private limparGrupo(grupo: THREE.Group): void {
    while (grupo.children.length > 0) {
      const obj = grupo.children[grupo.children.length - 1];
      grupo.remove(obj);
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    }
  }

  /** Carrega na GPU os chunks 32×32, água, props e texturas retornados pelo Web Worker. */
  carregarMapa(resultado: ResultadoGeracaoWorker, centralizarCamera = true): void {
    this.mapaAtual = resultado;
    this.mapaVersao++;
    this.ultimoSpawnTile = null;
    this.tileFixo = null;
    this.destaqueFixo.visible = false;
    this.destaqueHover.visible = false;
    this.ultimoHoverKey = -1;

    const tam = resultado.tamanho;
    const metade = tam * 0.5;
    const origX = resultado.origemX ?? 0;
    const origZ = resultado.origemZ ?? 0;
    this.origemJanelaX = origX;
    this.origemJanelaZ = origZ;
    const offsetCenaX = -origX - metade;
    const offsetCenaZ = -origZ - metade;
    this.offsetCenaX = offsetCenaX;
    this.offsetCenaZ = offsetCenaZ;
    this.criaturas.atualizarOffsetCenaZonas(offsetCenaX, offsetCenaZ);
    const rad = (resultado.parametros.direcaoVento * Math.PI) / 180;
    this.ventoX = Math.cos(rad);
    this.ventoZ = Math.sin(rad);

    // Recria textura de metadados para partículas e névoa do pântano
    this.mapaMetaTex.dispose();
    this.mapaMetaTex = new THREE.DataTexture(resultado.metaShaderRgba, tam, tam, THREE.RGBAFormat);
    this.mapaMetaTex.magFilter = THREE.NearestFilter;
    this.mapaMetaTex.minFilter = THREE.NearestFilter;
    this.mapaMetaTex.needsUpdate = true;

    // Recria textura de cores de depuração / LOD
    this.mapaDebugTex.dispose();
    this.mapaDebugBuf = new Uint8Array(tam * tam * 4);
    this.mapaDebugTex = new THREE.DataTexture(this.mapaDebugBuf, tam, tam, THREE.RGBAFormat);
    this.mapaDebugTex.magFilter = THREE.NearestFilter;
    this.mapaDebugTex.minFilter = THREE.LinearFilter;
    this.uniformsTerreno.uMapaDebug.value = this.mapaDebugTex;
    this.uniformsTerreno.uTamanhoMapa.value = tam;
    this.uniformsAgua.uMapaDebug.value = this.mapaDebugTex;
    this.uniformsAgua.uTamanhoMapa.value = tam;
    this.atualizarTexturaDebug();

    // Reconstrói oceano infinito amplo e centralizado sob a câmera ao longo da exploração
    this.scene.remove(this.oceanoInfinito);
    this.oceanoInfinito.geometry.dispose();
    this.oceanoInfinito = criarOceanoInfinito(Math.max(tam, 1600), this.matAgua);
    this.scene.add(this.oceanoInfinito);

    // Alinha grupos da janela central ao espaço de cena (chunks usam coordenadas globais de mundo)
    this.grupoTerreno.position.set(offsetCenaX, 0, offsetCenaZ);
    this.grupoAgua.position.set(offsetCenaX, 0, offsetCenaZ);

    // Monta malhas dos chunks 16×16 de terreno com bounding box em coordenadas globais
    this.limparGrupo(this.grupoTerreno);
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    for (const c of resultado.chunksTerreno) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(c.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(c.normals, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(c.uvs, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(c.colors, 3));
      anexarAtributosTransicao(geo, c);
      geo.setIndex(new THREE.BufferAttribute(c.indices, 1));

      const x0 = c.cx * TAMANHO_CHUNK;
      const z0 = c.cz * TAMANHO_CHUNK;
      geo.boundingBox = new THREE.Box3(
        new THREE.Vector3(x0, c.minY, z0),
        new THREE.Vector3(x0 + TAMANHO_CHUNK, c.maxY, z0 + TAMANHO_CHUNK),
      );
      geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());

      const mesh = new THREE.Mesh(geo, this.matTerreno);
      mesh.castShadow = usarSombras;
      mesh.receiveShadow = true;
      mesh.frustumCulled = true;
      mesh.userData.cx = x0 + TAMANHO_CHUNK * 0.5 + offsetCenaX;
      mesh.userData.cz = z0 + TAMANHO_CHUNK * 0.5 + offsetCenaZ;
      this.grupoTerreno.add(mesh);
    }

    // Monta malhas dos chunks 16×16 de água em coordenadas globais
    this.limparGrupo(this.grupoAgua);
    for (const w of resultado.chunksAgua) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(w.positions, 3));
      geo.setAttribute('aTipo', new THREE.BufferAttribute(w.tipos, 1));
      geo.setAttribute('aProfundidade', new THREE.BufferAttribute(w.profundidades, 1));
      geo.setAttribute('aFluxo', new THREE.BufferAttribute(w.fluxos, 2));
      geo.setAttribute('aEspuma', new THREE.BufferAttribute(w.espumas, 1));
      geo.setIndex(new THREE.BufferAttribute(w.indices, 1));

      const x0 = w.cx * TAMANHO_CHUNK;
      const z0 = w.cz * TAMANHO_CHUNK;
      geo.boundingBox = new THREE.Box3(
        new THREE.Vector3(x0, w.minY - 0.2, z0),
        new THREE.Vector3(x0 + TAMANHO_CHUNK, w.maxY + 0.2, z0 + TAMANHO_CHUNK),
      );
      geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());

      const mesh = new THREE.Mesh(geo, this.matAgua);
      mesh.renderOrder = 1;
      mesh.frustumCulled = true;
      mesh.userData.cx = x0 + TAMANHO_CHUNK * 0.5 + offsetCenaX;
      mesh.userData.cz = z0 + TAMANHO_CHUNK * 0.5 + offsetCenaZ;
      this.grupoAgua.add(mesh);
    }

    // Ajusta lotes de props da janela central para o espaço de cena
    const lotesCena = resultado.lotesProps.map((lp) => {
      const copia = new Float32Array(lp.dados.length);
      for (let i = 0; i < lp.dados.length; i += 9) {
        copia[i] = lp.dados[i] + offsetCenaX;
        copia[i + 1] = lp.dados[i + 1];
        copia[i + 2] = lp.dados[i + 2] + offsetCenaZ;
        copia[i + 3] = lp.dados[i + 3];
        copia[i + 4] = lp.dados[i + 4];
        copia[i + 5] = lp.dados[i + 5];
        copia[i + 6] = lp.dados[i + 6];
        copia[i + 7] = lp.dados[i + 7];
        copia[i + 8] = lp.dados[i + 8];
      }
      return { tipo: lp.tipo, quantidade: lp.quantidade, dados: copia };
    });




    const cxMinJanela = Math.round(origX / TAMANHO_CHUNK);
    const czMinJanela = Math.round(origZ / TAMANHO_CHUNK);
    const ladoJanela = Math.round(tam / TAMANHO_CHUNK);
    this.streaming.configurarMundo(
      resultado.parametros,
      offsetCenaX,
      offsetCenaZ,
      usarSombras,
      ladoJanela > 0
        ? {
            cxMin: cxMinJanela,
            cxMax: cxMinJanela + ladoJanela - 1,
            czMin: czMinJanela,
            czMax: czMinJanela + ladoJanela - 1,
          }
        : null,
    );

    this.chunksTerrenoJanelaRemovidos.clear();
    this.chunksAguaJanelaRemovidos.clear();
    this.lotesCenaJanela = lotesCena;

    this.otimizacaoVooAtiva = false;
    this.coberturaGrama.grupo.visible = true;
    this.streaming.definirModoVoo(false);
    this.colisaoProps.limparTudo();
    this.colisaoProps.definirJanelaInicial(lotesCena, this.otimizacaoVooAtiva);
    this.props.carregarLotes(lotesCena, usarSombras, this.otimizacaoVooAtiva);
    this.zonasConstrucao.length = 0;
    this.coberturaGrama.resetarAreasSemGrama();
    this.recursosChao.resetarAreasSemRecursos();
    this.nodosColeta.resetarAreasBloqueadas();
    const planoCavInicial = this.streaming.obterPlanoCavernas();
    const cavIni = planoCavInicial?.cavernaPrincipal;
    if (cavIni) {
      const distEstrada = ENTRADA_CAVERNA_U + ESTRADA_CAVERNA_COMPRIMENTO + 2;
      const aproxGx = cavIni.entradaGx - cavIni.dirX * distEstrada;
      const aproxGz = cavIni.entradaGz - cavIni.dirZ * distEstrada;
      const entMinX = Math.min(aproxGx, cavIni.acessoGx, cavIni.entradaGx) - 4.5 + offsetCenaX;
      const entMaxX = Math.max(aproxGx, cavIni.acessoGx, cavIni.entradaGx) + 4.5 + offsetCenaX;
      const entMinZ = Math.min(aproxGz, cavIni.acessoGz, cavIni.entradaGz) - 4.5 + offsetCenaZ;
      const entMaxZ = Math.max(aproxGz, cavIni.acessoGz, cavIni.entradaGz) + 4.5 + offsetCenaZ;
      this.coberturaGrama.registrarAreaSemGrama(entMinX, entMaxX, entMinZ, entMaxZ, 'caverna_entrada');
      this.recursosChao.registrarZonasSemRecursos([
        { id: 'caverna_entrada', tipo: 'caixa', minX: entMinX, maxX: entMaxX, minZ: entMinZ, maxZ: entMaxZ },
      ]);
    }
    this.escuridaoCavernaAtual = 0;
    this.intensidadeLuzCavernaSuave = 0;
    this.tremulacaoTochaAtual = 1;
    if (this.fogCavernaAtivo && this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = this.fogNearAntesCaverna;
      this.scene.fog.far = this.fogFarAntesCaverna;
    }
    this.fogCavernaAtivo = false;
    this.nodosColeta.limpar();
    this.golpesPendentes = [];
    this.ataquesCorpoACorpoPendentes = [];
    this.nodosColeta.registrarChunk('inicial', lotesCena, this.props.grupo, this.horaTotalJogo);
    if (this.otimizacaoVooAtiva) {
      this.coberturaGrama.limpar(false);
      this.recursosChao.limpar(false);
    } else {
      this.coberturaGrama.carregarMapa(resultado);
      this.recursosChao.carregarMapa(resultado, lotesCena);
    }
    this.vila.limpar();
    this.limparVilasRemotas();
    this.limparCidadesMuradas();
    this.limparCasasNecromante();
    this.limparAcampamentosBandidos();
    this.limparVilarejoRuinas();
    this.limparCavernas3D();
    this.outraVila.limpar();
    this.outraVilaConstruida = false;
    this.outraVilaInfo = null;
    this.infoVilaPrincipal = null;
    this.planoEstradasAtual = null;
    this.sessaoEstradasId++;
    this.areaMissaoAtiva = null;
    this.itemPerdidoAtivo = null;
    this.ultimoItemPerdidoYMs = -1;
    this.spawnMissaoPendente = null;
    this.escoltasMissaoPendentes = [];
    this.ultimoSyncEscoltaMs = 0;
    this.grupoItemPerdido.visible = false;
    this.acampamento.limpar();
    this.estadoFogueira = criarEstadoFogueiraInicial();
    this.fogueirasColocadasEstado.clear();
    this.gaiolasEstado.clear();
    this.gaiolasCooldownOffscreenMs.clear();
    this.gaiolasEstavamDentroRaio.clear();
    this.ultimoCheckGaiolasMs = 0;
    this.construcao.limpar();
    this.fornos.limpar();
    this.forjas.limpar();
    this.criaturas.limpar();
    this.placasPerigo.configurar(null, []);
    this.pontesEstrada.limpar(this.colisaoProps, (id) => this.removerZonaConstrucao(id));
    this.peixes.limpar();
    this.cancelarPesca();
    this.projeteis.limpar();

    // Atualiza névoa do pântano, chuva e partículas
    this.neblinaPantano.atualizarTamanho(tam, this.mapaMetaTex);
    this.particulas.atualizarMapa(tam, this.mapaMetaTex);
    this.chuva.atualizarMapa(tam, this.mapaMetaTex);

    // Configura câmeras (em modo jogo não aquece nem posiciona a câmera isométrica antiga)
    if (!this.modoJogo) {
      this.cameraCtrl.configurarMapa(tam, resultado.centroIlha, resultado.elevacao, centralizarCamera, resultado);
    }
    this.cameraFP.configurarMapa(tam, resultado);
    this.cameraFP.definirFarVoo(false);
    this.cameraFP.definirLimitesMundo(
      MUNDO_MIN_X + MARGEM_BLOQUEIO_BORDA + this.offsetCenaX,
      MUNDO_MAX_X - MARGEM_BLOQUEIO_BORDA + this.offsetCenaX,
      MUNDO_MIN_Z + MARGEM_BLOQUEIO_BORDA + this.offsetCenaZ,
      MUNDO_MAX_Z - MARGEM_BLOQUEIO_BORDA + this.offsetCenaZ,
    );
    this.ceu.definirModoPrimeiraPessoa(this.modoJogo, tam);
    if (this.modoJogo) {
      // Neblina sincronizada ao raio de carregamento LOD dos chunks 16×16
      this.uniformsAgua.uFogNear.value = 84.0;
      this.uniformsAgua.uFogFar.value = TAMANHO_CHUNK * Math.max(6, this.raioRenderAtual + 2);
    } else {
      this.uniformsAgua.uFogNear.value = 1900.0;
      this.uniformsAgua.uFogFar.value = 4200.0;
    }

    this.aplicarRaioStreamingEfetivo(this.raioRenderAtual, this.uploadsPorFrameBase);
    this.framesJanela = 0;
    this.inicioJanelaFps = performance.now();

    // Pré-aquecimento de shaders em GPU real (ignorado em software WebGL ou contexto perdido)
    if (!this.isSoftwareGl && !this.contextoPerdido && !this.renderer.getContext().isContextLost()) {
      this.renderer.compile(this.scene, this.modoJogo ? this.cameraFP.camera : this.cameraCtrl.camera);
    }
  }

  /**
   * Preenche um buffer RGBA 16×16 para um chunk global `(cx, cz)` no minimapa dinâmico.
   * Usa `mapaAtual` na janela inicial, depois os chunks carregados/LRU do `StreamingMundo`
   * e, se ainda não gerado, uma prévia macro (marcada como `provisorio: true`).
   */
  preencherChunkMinimapRgba(
    cx: number,
    cz: number,
    outRgba: Uint8ClampedArray,
  ): { ok: boolean; provisorio: boolean } {
    const m = this.mapaAtual;
    if (m) {
      const tam = m.tamanho;
      const baseX = cx * TAMANHO_CHUNK - this.origemJanelaX;
      const baseZ = cz * TAMANHO_CHUNK - this.origemJanelaZ;
      if (baseX >= 0 && baseZ >= 0 && baseX + TAMANHO_CHUNK <= tam && baseZ + TAMANHO_CHUNK <= tam) {
        const tiles = m.tile;
        for (let lz = 0; lz < TAMANHO_CHUNK; lz++) {
          const srcRow = (baseZ + lz) * tam + baseX;
          const dstRow = lz * TAMANHO_CHUNK;
          for (let lx = 0; lx < TAMANHO_CHUNK; lx++) {
            const tIdx = tiles[srcRow + lx] * 3;
            const o4 = (dstRow + lx) * 4;
            outRgba[o4] = TILE_RGB[tIdx];
            outRgba[o4 + 1] = TILE_RGB[tIdx + 1];
            outRgba[o4 + 2] = TILE_RGB[tIdx + 2];
            outRgba[o4 + 3] = 255;
          }
        }
        return { ok: true, provisorio: false };
      }
    }

    const tilesChunk = this.streaming.obterTilesChunkGlobal(cx, cz);
    if (tilesChunk) {
      const total = TAMANHO_CHUNK * TAMANHO_CHUNK;
      for (let i = 0; i < total; i++) {
        const tIdx = tilesChunk[i] * 3;
        const o4 = i * 4;
        outRgba[o4] = TILE_RGB[tIdx];
        outRgba[o4 + 1] = TILE_RGB[tIdx + 1];
        outRgba[o4 + 2] = TILE_RGB[tIdx + 2];
        outRgba[o4 + 3] = 255;
      }
      return { ok: true, provisorio: false };
    }

    const okMacro = this.streaming.preencherRgbaMacroChunk(cx, cz, outRgba);
    return { ok: okMacro, provisorio: true };
  }

  /** Refina sob demanda os tiles 16×16 reais de um chunk explorado fora da janela inicial. */
  refinarChunkMinimapSobDemanda(cx: number, cz: number): boolean {
    const m = this.mapaAtual;
    if (m) {
      const tam = m.tamanho;
      const baseX = cx * TAMANHO_CHUNK - this.origemJanelaX;
      const baseZ = cz * TAMANHO_CHUNK - this.origemJanelaZ;
      if (baseX >= 0 && baseZ >= 0 && baseX + TAMANHO_CHUNK <= tam && baseZ + TAMANHO_CHUNK <= tam) {
        return false;
      }
    }
    return this.streaming.refinarTilesChunkMinimapSobDemanda(cx, cz);
  }

  /** Retorna (gerando 1× por seed) a visão geral RGBA 256×256 de todo o mundo com os biomas reais. */
  obterOverviewMundoMapa() {
    return this.streaming.obterOverviewMundoRgba();
  }

  private atualizarTexturaDebug(): void {
    const m = this.mapaAtual;
    if (!m) return;
    // No modo 1 (Tiles finais), preenche com cores médias de tile para o LOD de zoom distante
    preencherMapaCoresModo(m, this.modo, this.mapaDebugBuf);
    this.mapaDebugTex.needsUpdate = true;
    const usarDbg = this.modo === ModoVisualizacao.TilesFinais ? 0 : 1;
    this.uniformsTerreno.uUsarDebug.value = usarDbg;
    this.uniformsAgua.uUsarDebug.value = usarDbg;
  }

  definirModo(modo: ModoVisualizacao): void {
    if (this.modo === modo) return;
    this.modo = modo;
    this.atualizarTexturaDebug();
  }

  private aplicarConfigAdaptativaGpu(): void {
    const cfg = obterConfigAdaptativaRender(
      this.adaptadorGpu.nivel,
      this.qualidade,
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      this.isSoftwareGl,
    );
    if (Math.abs(this.renderer.getPixelRatio() - cfg.pixelRatio) > 0.001) {
      this.renderer.setPixelRatio(cfg.pixelRatio);
    }
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    if (cfg.usarComposer) {
      const cameraAtiva = this.modoJogo ? this.cameraFP.camera : this.cameraCtrl.camera;
      const posProc = this.garantirPosProc(cameraAtiva);
      posProc.configurarQualidade(this.qualidade, cfg.usarFxaa);
      posProc.redimensionar(w, h, cfg.pixelRatio);
    } else if (this.posProc) {
      this.posProc.dispose();
      this.posProc = null;
    }
    this.ultimaShadowUpdateMs = -1;
  }

  definirQualidade(qualidade: QualidadeGrafica): void {
    this.qualidade = qualidade;
    this.adaptadorGpu = resetarEstadoAdaptadorGpu(performance.now());

    const sombras = !this.isSoftwareGl && qualidade !== 'baixa';
    this.renderer.shadowMap.enabled = sombras;
    this.ceu.sol.castShadow = sombras;
    // Invalida o cache de visibilidade/sombras para respeitar o limite de distância em FP
    this.ultimoVisChunkX = Number.NaN;
    this.ultimoVisChunkZ = Number.NaN;
    if (!this.modoJogo) {
      for (const c of this.grupoTerreno.children) {
        if (c instanceof THREE.Mesh) c.castShadow = sombras;
      }
    } else {
      const alvoX = this.cameraFP.posicao.x;
      const alvoZ = this.cameraFP.posicao.z;
      const raioPertoSq = (TAMANHO_CHUNK * 4.5) ** 2;
      for (const c of this.grupoTerreno.children) {
        if (!(c instanceof THREE.Mesh)) continue;
        const dx = (c.userData.cx as number) - alvoX;
        const dz = (c.userData.cz as number) - alvoZ;
        c.castShadow = sombras && dx * dx + dz * dz <= raioPertoSq;
      }
    }
    this.props.definirSombras(sombras);
    this.cavaloFP?.definirSombras(sombras);
    this.aplicarConfigAdaptativaGpu();
    if (sombras) {
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  private aplicarRaioStreamingEfetivo(raioChunks: number, uploadsPorFrame: number): void {
    this.raioRenderAtual = limitarRaioChunks(raioChunks);
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    this.streaming.definirParametrosStreaming(
      this.raioRenderAtual,
      uploadsPorFrame,
      usarSombras,
      this.raioPreModeloAtual,
    );
    if (this.modoJogo) {
      const raioEfetivo = calcularRaioRenderEfetivo(this.raioRenderAtual, this.otimizacaoVooAtiva);
      this.ceu.definirAlcanceFogChunks(raioEfetivo, this.otimizacaoVooAtiva);
      this.uniformsAgua.uFogNear.value = this.otimizacaoVooAtiva ? 220.0 : 84.0;
      this.uniformsAgua.uFogFar.value = TAMANHO_CHUNK * Math.max(6, raioEfetivo + (this.otimizacaoVooAtiva ? 6 : 2));
    }
    this.ultimoVisChunkX = Number.NaN;
    this.ultimoVisChunkZ = Number.NaN;
    this.ultimaCelulaSelvagem = '';
  }

  private atualizarAdaptacaoGpuPorFps(fps: number, agoraMs: number, janelaMs: number): void {
    if (
      !this.modoJogo ||
      this.otimizacaoVooAtiva ||
      (typeof document !== 'undefined' && document.hidden) ||
      janelaMs > 2000 ||
      fps <= 0
    ) {
      return;
    }

    if (!this.isSoftwareGl) {
      const resAdapt = atualizarEstadoAdaptadorGpu(this.adaptadorGpu, fps, agoraMs, true);
      this.adaptadorGpu = resAdapt.estado;
      if (resAdapt.mudouNivel) {
        this.aplicarConfigAdaptativaGpu();
      }
    }
  }

  definirParametrosStreaming(
    raioRenderChunks: number,
    uploadsPorFrame: number,
    raioPreModeloChunks?: number,
  ): void {
    this.uploadsPorFrameBase = Math.max(1, Math.min(8, Math.round(uploadsPorFrame)));
    if (raioPreModeloChunks !== undefined) {
      this.raioPreModeloAtual = limitarRaioPreModeloChunks(raioPreModeloChunks);
    }
    const raioLimitado = limitarRaioChunks(raioRenderChunks);
    this.aplicarRaioStreamingEfetivo(raioLimitado, this.uploadsPorFrameBase);
  }

  obterNomeGpu(): string {
    return this.nomeGpu;
  }

  obterTelemetriaStreaming(): TelemetriaStreaming {
    return this.streaming.obterTelemetria();
  }

  /** Retorna métricas de renderização em tempo real (somente leitura, sem UI). */
  obterMetricasRender(): {
    drawCalls: number;
    triangles: number;
    geometries: number;
    textures: number;
    pixelRatio: number;
    nivelAdaptativo: number;
    composerAtivo: boolean;
    fxaaAtivo: boolean;
    sombrasAtivas: boolean;
    raioChunksAtual: number;
  } {
    const cfg = obterConfigAdaptativaRender(
      this.adaptadorGpu.nivel,
      this.qualidade,
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      this.isSoftwareGl,
    );
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      pixelRatio: this.renderer.getPixelRatio(),
      nivelAdaptativo: cfg.nivel,
      composerAtivo: cfg.usarComposer,
      fxaaAtivo: cfg.usarFxaa,
      sombrasAtivas: this.renderer.shadowMap.enabled,
      raioChunksAtual: this.raioRenderAtual,
    };
  }

  private descartarGrupoRecursivo(grupo: THREE.Object3D): void {
    const matsVistos = new Set<THREE.Material>();
    grupo.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        if (!obj.geometry?.userData?.geoCompartilhada) {
          obj.geometry?.dispose();
        }
        const m = obj.material;
        if (Array.isArray(m)) {
          for (let i = 0; i < m.length; i++) {
            const mat = m[i];
            if (mat && !matsVistos.has(mat)) {
              matsVistos.add(mat);
              mat.dispose();
            }
          }
        } else if (m && !matsVistos.has(m)) {
          matsVistos.add(m);
          m.dispose();
        }
      }
    });
  }

  definirMargemEsquerda(px: number): void {
    this.cameraCtrl.margemEsquerdaPx = px;
  }

  definirHora(hora: number): void {
    this.hora = ((hora % 24) + 24) % 24;
    const ehNoite = this.hora < 6 || this.hora >= 18;
    if (ehNoite !== this.ultimoEhNoiteCriaturas) {
      this.ultimoEhNoiteCriaturas = ehNoite;
      this.criaturas.definirBonusCombateHabilidades({ ehNoite });
    }
  }

  /** Soma horas de jogo decorridas no mundo (ex.: tempo dormido). */
  adicionarHorasDecorridasMundo(horas: number): void {
    if (Number.isFinite(horas) && horas > 0) {
      this.horasDecorridasMundo += horas;
      const antesAcesa = this.estadoFogueira.acesa;
      this.estadoFogueira = avancarFogueira(this.estadoFogueira, horas);
      this.acampamento.definirFogueiraAcesa(this.estadoFogueira.acesa);
      if (antesAcesa !== this.estadoFogueira.acesa || horas >= 0.05) {
        this.callbacks.onEstadoFogueiraChange?.('inicial', this.estadoFogueira);
      }
      for (const [id, est] of this.fogueirasColocadasEstado.entries()) {
        if (!est.acesa) continue;
        const antes = est.acesa;
        const prox = avancarFogueira(est, horas);
        this.fogueirasColocadasEstado.set(id, prox);
        this.acampamento.definirFogueiraColocadaAcesa(id, prox.acesa);
        if (antes !== prox.acesa || horas >= 0.05) {
          this.callbacks.onEstadoFogueiraChange?.(id, prox);
        }
      }
    }
  }

  obterEstadoFogueira(fogueiraId = 'inicial'): EstadoFogueira {
    if (fogueiraId === 'inicial') return { ...this.estadoFogueira };
    const est = this.fogueirasColocadasEstado.get(fogueiraId);
    return est ? { ...est } : { acesa: false, horasRestantes: 0 };
  }

  alternarFogueira(acesa: boolean, fogueiraId = 'inicial'): EstadoFogueira {
    const novo: EstadoFogueira = acesa
      ? { acesa: true, horasRestantes: DURACAO_FOGUEIRA_HORAS }
      : { acesa: false, horasRestantes: 0 };
    if (fogueiraId === 'inicial') {
      this.estadoFogueira = novo;
      this.acampamento.definirFogueiraAcesa(novo.acesa);
    } else {
      this.fogueirasColocadasEstado.set(fogueiraId, novo);
      this.acampamento.definirFogueiraColocadaAcesa(fogueiraId, novo.acesa);
    }
    this.callbacks.onEstadoFogueiraChange?.(fogueiraId, { ...novo });
    return { ...novo };
  }

  temFogueiraAcesaParaSono(sacoId: string, raio = RAIO_AQUECIMENTO_FOGUEIRA): boolean {
    const sacoPos = this.acampamento.obterPosicaoSacoPorId(sacoId);
    const refX = sacoPos ? sacoPos.x : this.cameraFP.posicao.x;
    const refZ = sacoPos ? sacoPos.z : this.cameraFP.posicao.z;
    const fogs: Array<{ x: number; z: number; acesa: boolean }> = [];
    if (this.acampamento.ativo) {
      const f0 = this.acampamento.obterPosicaoFogueira();
      fogs.push({ x: f0.x, z: f0.z, acesa: this.estadoFogueira.acesa });
    }
    for (const fc of this.acampamento.listarFogueirasColocadas()) {
      const est = this.fogueirasColocadasEstado.get(fc.id);
      fogs.push({ x: fc.x, z: fc.z, acesa: Boolean(est?.acesa) });
    }
    return estaPertoDeFogueiraAcesa(refX, refZ, fogs, raio);
  }

  recolherSacoDormir(sacoId: string): boolean {
    if (sacoId === 'inicial') {
      if (!this.acampamento.estaSacoInicialVisivel()) return false;
      this.acampamento.definirSacoInicialVisivel(false);
      this.removerZonaConstrucao('camp_saco_inicial');
      return true;
    }
    const ok = this.acampamento.removerSacoColocado(sacoId);
    if (ok) {
      this.removerZonaConstrucao(`estacao:saco_dormir:${sacoId}`);
    }
    return ok;
  }

  recolherBauColocado(bauId: string): boolean {
    if (bauId === 'inicial') {
      if (!this.acampamento.estaBauInicialVisivel()) return false;
      this.acampamento.definirBauInicialVisivel(false);
      this.colisaoProps.removerGrupo('acampamento_bau');
      this.removerZonaConstrucao('camp_bau');
      return true;
    }
    const ok = this.acampamento.removerBauColocado(bauId);
    if (ok) {
      this.colisaoProps.removerGrupo(`bau_${bauId}`);
      this.removerZonaConstrucao(`estacao:bau_madeira:${bauId}`);
    }
    return ok;
  }

  estaPertoDeTenda(
    x = this.cameraFP.posicao.x,
    z = this.cameraFP.posicao.z,
    raio = 5.5,
  ): boolean {
    return this.acampamento.temTendaProxima(x, z, raio);
  }

  recolherTendaGrande(tendaId: string): boolean {
    const ok = this.acampamento.removerTendaColocada(tendaId);
    if (ok) {
      this.removerZonaConstrucao(`estacao:tenda_grande:${tendaId}`);
    }
    return ok;
  }

  obterEstadoGaiola(gaiolaId: string): EstadoGaiolaDados | null {
    const g = this.gaiolasEstado.get(gaiolaId);
    return g ? { ...g } : null;
  }

  atualizarEstadoGaiola(estado: EstadoGaiolaDados): boolean {
    const atual = this.gaiolasEstado.get(estado.id);
    if (!atual) return false;
    const prox: EstadoGaiolaDados = {
      ...atual,
      ...estado,
      x: atual.x,
      y: atual.y,
      z: atual.z,
      yaw: atual.yaw,
    };
    this.gaiolasEstado.set(estado.id, prox);
    this.acampamento.atualizarEstadoGaiola(prox.id, prox.estado === 'aberta', prox.animalTipo);
    this.ultimoCheckMiraMs = 0;
    return true;
  }

  recolherGaiolaGrande(gaiolaId: string): boolean {
    const ok = this.acampamento.removerGaiolaColocada(gaiolaId);
    this.gaiolasEstado.delete(gaiolaId);
    this.gaiolasCooldownOffscreenMs.delete(gaiolaId);
    this.gaiolasEstavamDentroRaio.delete(gaiolaId);
    if (ok) {
      this.removerZonaConstrucao(`estacao:gaiola_grande:${gaiolaId}`);
    }
    return ok;
  }

  obterEstadoCavalo(uid: number): EstadoCavaloDados | null {
    return this.criaturas.obterEstadoCavalo(uid);
  }

  atualizarEstadoCavalo(dados: EstadoCavaloDados): boolean {
    const ok = this.criaturas.atualizarEstadoCavalo(dados);
    if (ok) this.ultimoCheckMiraMs = 0;
    return ok;
  }

  montarNoCavalo(uid: number): EstadoCavaloDados | null {
    const atual = this.criaturas.obterEstadoCavalo(uid);
    if (!atual || !atual.selado) return null;
    const estavaAmarrado = atual.amarrado;
    const removido = this.criaturas.removerCavaloPorUid(uid);
    if (!removido) return null;
    if (estavaAmarrado) {
      this.callbacks.onDevolverCordaDesamarrada?.();
    }
    const energiaCavalo = typeof atual.energia === 'number' ? atual.energia : 100;
    this.cameraFP.iniciarMontaria(atual.yaw, energiaCavalo);
    this.ultimoCheckMiraMs = 0;
    return {
      ...removido,
      energia: energiaCavalo,
    };
  }

  restaurarCavaloMontadoFP(dados: EstadoCavaloDados | null): void {
    if (dados) {
      const energiaCavalo = typeof dados.energia === 'number' ? dados.energia : 100;
      this.cameraFP.restaurarCavaloMontado(energiaCavalo);
    } else {
      this.cameraFP.definirModoMontaria(false);
    }
  }

  desmontarCavalo(dados: EstadoCavaloDados): boolean {
    const px = this.cameraFP.posicao.x;
    const pz = this.cameraFP.posicao.z;
    const cavYawMundo = this.cameraFP.obterCavaloYaw() - Math.PI;
    const cavYawCam = this.cameraFP.obterCavaloYaw();
    const energiaAtual = this.cameraFP.obterEnergiaCavalo();
    this.cameraFP.definirModoMontaria(false);
    let sx = px - Math.cos(cavYawCam) * 1.45;
    let sz = pz + Math.sin(cavYawCam) * 1.45;
    let am = this.amostrarMundoCriatura(sx, sz);
    if (!am || am.ehAgua) {
      sx = px - Math.sin(cavYawCam) * 1.4;
      sz = pz - Math.cos(cavYawCam) * 1.4;
      am = this.amostrarMundoCriatura(sx, sz);
    }
    if (!am) {
      sx = px;
      sz = pz;
    }
    const sy = am && Number.isFinite(am.altura)
      ? am.altura
      : Math.max(ALTURA_AGUA_MAR, this.cameraFP.posicao.y - OLHO_ALTURA);
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    this.criaturas.spawnarCavaloPersistido(
      {
        id: dados.id,
        x: sx,
        y: sy,
        z: sz,
        yaw: cavYawMundo,
        diasAlimentadoMaca: Math.max(DIAS_MACA_PARA_DOMAR, dados.diasAlimentadoMaca),
        ultimoDiaAlimentadoMaca: dados.ultimoDiaAlimentadoMaca,
        domado: true,
        selado: true,
        energia: energiaAtual,
      },
      usarSombras,
    );
    this.ultimoCheckMiraMs = 0;
    return true;
  }

  prepararAcampamentoDoSave(
    estado: EstadoAcampamentoSave | null | undefined,
    fallbackSpawn: { gx: number; gz: number },
  ): void {
    this.acampamentoSavePendente = estado
      ? {
          ...estado,
          sacosColocados: estado.sacosColocados?.map((s) => ({ ...s })) ?? [],
          fogueirasColocadas: estado.fogueirasColocadas?.map((f) => ({ ...f })) ?? [],
          bausColocados: estado.bausColocados?.map((b) => ({ ...b })) ?? [],
          casasColocadas: estado.casasColocadas?.map((c) => ({ ...c })) ?? [],
          tendasColocadas: estado.tendasColocadas?.map((t) => ({ ...t })) ?? [],
          gaiolasColocadas: estado.gaiolasColocadas?.map((g) => ({ ...g })) ?? [],
          cavalosPersistidos: estado.cavalosPersistidos?.map((c) => ({ ...c })) ?? [],
        }
      : null;
    this.fallbackSpawnAcampamento = { gx: fallbackSpawn.gx, gz: fallbackSpawn.gz };
  }

  prepararVilaPrincipalDoSave(estado: EstadoVilaPrincipalSave | null | undefined): void {
    this.vilaPrincipalSavePendente =
      estado &&
      typeof estado.mundoX === 'number' &&
      Number.isFinite(estado.mundoX) &&
      typeof estado.mundoZ === 'number' &&
      Number.isFinite(estado.mundoZ) &&
      typeof estado.alturaBase === 'number' &&
      Number.isFinite(estado.alturaBase)
        ? { mundoX: estado.mundoX, mundoZ: estado.mundoZ, alturaBase: estado.alturaBase }
        : null;
  }

  exportarVilaPrincipal(): EstadoVilaPrincipalSave | null {
    if (!this.vila.ativa) return null;
    return {
      mundoX: this.vila.centroX - this.offsetCenaX,
      mundoZ: this.vila.centroZ - this.offsetCenaZ,
      alturaBase: this.vila.alturaBase,
    };
  }

  exportarEstadoAcampamento(): EstadoAcampamentoSave | null {
    if (!this.acampamento.ativo && !this.acampamento.temObjetosColocados()) return null;
    return {
      centroX: this.acampamento.centroX - this.offsetCenaX,
      centroZ: this.acampamento.centroZ - this.offsetCenaZ,
      alturaBase: this.acampamento.obterAlturaBase(),
      yaw: this.acampamento.yawOrientacao,
      sacoInicialVisivel: this.acampamento.estaSacoInicialVisivel(),
      bauInicialVisivel: this.acampamento.estaBauInicialVisivel(),
      fogueiraAcesa: this.estadoFogueira.acesa,
      fogueiraHorasRestantes: this.estadoFogueira.horasRestantes,
      sacosColocados: this.acampamento.listarSacosColocados().map((s) => ({
        id: s.id,
        mundoX: s.x - this.offsetCenaX,
        mundoZ: s.z - this.offsetCenaZ,
        y: s.y,
        yaw: s.yaw,
      })),
      fogueirasColocadas: this.acampamento.listarFogueirasColocadas().map((f) => {
        const est = this.fogueirasColocadasEstado.get(f.id);
        return {
          id: f.id,
          mundoX: f.x - this.offsetCenaX,
          mundoZ: f.z - this.offsetCenaZ,
          y: f.y,
          yaw: f.yaw,
          acesa: Boolean(est?.acesa),
          horasRestantes: est?.horasRestantes ?? 0,
        };
      }),
      bausColocados: this.acampamento.listarBausColocados().map((b) => ({
        id: b.id,
        mundoX: b.x - this.offsetCenaX,
        mundoZ: b.z - this.offsetCenaZ,
        y: b.y,
        yaw: b.yaw,
      })),
      casasColocadas: this.acampamento.listarCasasColocadas().map((c) => ({
        id: c.id,
        mundoX: c.x - this.offsetCenaX,
        mundoZ: c.z - this.offsetCenaZ,
        y: c.y,
        yaw: c.yaw,
      })),
      tendasColocadas: this.acampamento.listarTendasColocadas().map((t) => ({
        id: t.id,
        mundoX: t.x - this.offsetCenaX,
        mundoZ: t.z - this.offsetCenaZ,
        y: t.y,
        yaw: t.yaw,
      })),
      gaiolasColocadas: Array.from(this.gaiolasEstado.values(), (g) => ({
        ...g,
        mundoX: g.x - this.offsetCenaX,
        mundoZ: g.z - this.offsetCenaZ,
      })),
      cavalosPersistidos: this.criaturas.exportarCavalosPersistidos(
        this.offsetCenaX,
        this.offsetCenaZ,
      ),
    };
  }

  /** Define as horas de jogo decorridas no mundo (ex.: ao carregar um save ou começar mundo novo). */
  definirHorasDecorridasMundo(horas: number): void {
    this.horasDecorridasMundo = Number.isFinite(horas) && horas > 0 ? horas : 0;
  }

  obterHorasDecorridasMundo(): number {
    return this.horasDecorridasMundo;
  }

  definirCicloAutomatico(ativo: boolean): void {
    this.cicloAutomatico = ativo;
  }

  definirEdgeScrolling(ativo: boolean): void {
    this.cameraCtrl.edgeScrolling = ativo;
  }

  definirCallbacksPrimeiraPessoa(callbacks: CallbacksPrimeiraPessoaEngine): void {
    this.callbacksFP = callbacks;
  }

  definirPermitirPointerLock(permitir: boolean): void {
    this.cameraFP.definirPermitirPointerLock(permitir);
  }

  sairPointerLock(): void {
    this.cameraFP.sairPointerLock();
  }

  private cancelarArcoAtivo(): void {
    if (!this.estadoArco.puxando && this.ultimaTensaoArcoEmitida <= 0) return;
    this.estadoArco = cancelarPuxadaArco();
    this.armaFP.definirTensaoArco(0);
    if (this.ultimaTensaoArcoEmitida !== 0) {
      this.ultimaTensaoArcoEmitida = 0;
      this.callbacks.onTensaoArcoChange?.(0);
    }
  }

  private tratarSolturaArco(): void {
    if (!this.estadoArco.puxando) return;
    const arma = this.armaEquipadaAtual;
    if (arma !== 'arco_simples' && arma !== 'arco_ferro') {
      this.cancelarArcoAtivo();
      return;
    }
    const defArma = CATALOGO_ITENS[arma];
    const ehNoite = this.ceu.estado.fatorNoite >= 0.5;
    const multBaseArco =
      (this.bonusHabilidades?.danoArcoMult ?? 1) *
      (this.bonusHabilidades?.danoGlobalMult ?? 1) *
      this.multDanoCulinaria *
      this.multDanoBencao;
    const danoBase =
      calcularDanoComAdorno(
        1 + (defArma?.danoBonus ?? 0),
        this.adornoEquipadoId,
        ehNoite,
      ) * multBaseArco;
    const paramsArma = obterParametrosAtaqueArma(arma);
    const res = soltarPuxadaArco(this.estadoArco, danoBase);
    this.estadoArco = res.proximo;
    this.armaFP.definirTensaoArco(0);
    if (this.ultimaTensaoArcoEmitida !== 0) {
      this.ultimaTensaoArcoEmitida = 0;
      this.callbacks.onTensaoArcoChange?.(0);
    }
    if (!res.disparou) return;

    if (this.callbacks.onConsumirFlecha && !this.callbacks.onConsumirFlecha()) {
      this.callbacks.onAvisoColeta?.('Sem flechas! Fabrique mais na Mesa de Artesanato.');
      return;
    }
    if (!this.cameraFP.consumirEnergia(paramsArma.custoEnergia)) {
      this.callbacks.onAvisoColeta?.('Sem energia! Coma ou descanse para atirar.');
      return;
    }
    const danoFlecha = Math.max(1, Math.round(res.dano * this.obterMultCombateDinamico(true)));
    const perfuracoes = this.bonusHabilidades?.flechaPerfurante
      ? this.bonusHabilidades.flechasExtraPerfuracao
      : 0;
    this.proxAtaquePermitidoMs = performance.now() + paramsArma.cooldownSeg * 1000;
    this.armaFP.dispararSolturaArco();
    this.callbacks.onAtaqueArma?.();
    this.cameraFP.camera.getWorldPosition(this.tmpOrigCombate);
    this.cameraFP.camera.getWorldDirection(this.tmpDirCombate);
    this.projeteis.dispararFlecha(
      this.tmpOrigCombate,
      this.tmpDirCombate,
      res.velocidade,
      danoFlecha,
      arma === 'arco_ferro',
      perfuracoes,
    );
    this.callbacks.onDisparoFlecha?.();
  }

  definirBloqueadoInput(bloqueado: boolean): void {
    this.inputBloqueadoUI = bloqueado;
    if (bloqueado) {
      this.cancelarArcoAtivo();
      this.ataquesCorpoACorpoPendentes = [];
    }
    this.cameraFP.definirBloqueadoInput(bloqueado);
  }

  definirMundoPausado(pausado: boolean): void {
    this.mundoPausado = pausado;
  }

  definirBauAberto(aberto: boolean, bauId = 'inicial'): void {
    this.acampamento.definirBauAberto(aberto, bauId);
    for (const entry of this.vilarejosRuinas.values()) {
      if (entry.construida && entry.estrutura) {
        entry.estrutura.definirBauAberto(aberto && entry.estrutura.info.bau.bauId === bauId);
      }
    }
    for (const b of this.bausCavernas3D.values()) {
      b.aberto = aberto && b.bau.bauId === bauId;
    }
  }

  /** Liga/desliga a Tocha Improvisada acesa na mão esquerda. */
  definirTochaMaoEsquerda(ativa: boolean): void {
    this.tochaMaoEsquerdaAtiva = ativa;
    if (!ativa) {
      this.fonteLuzJogador.intensidade = 0;
      this.poolPointLights[0].intensity = 0;
      this.tochaFP?.atualizar(0, false, false, this.armaFP.camera.aspect);
    }
  }

  /** Liga/desliga o Escudo equipado no braço esquerdo (independente dos slots A e B). */
  definirEscudoMaoEsquerda(escudo: TipoEscudoPrimeiraPessoa | boolean | null): void {
    const ativo = Boolean(escudo);
    this.escudoMaoEsquerdaAtivo = ativo;
    if (escudo === 'escudo_madeira' || escudo === 'escudo_cobre' || escudo === 'escudo_ferro') {
      this.escudoFP?.definirTipo(escudo);
    }
    if (!ativo) {
      this.escudoFP?.atualizar(0, false, false, this.armaFP.camera.aspect);
    }
  }

  definirArmaEquipada(itemId: TipoItemId | null): void {
    if (this.armaEquipadaAtual !== itemId) {
      this.cancelarArcoAtivo();
      this.ataquesCorpoACorpoPendentes = [];
      if (itemId !== 'corda') {
        this.criaturas.soltarLacoJogador();
      }
    }
    this.armaEquipadaAtual = itemId;
    this.armaFP.definirArma(itemId);
  }

  definirEnergiaMax(max: number): void {
    this.cameraFP.definirEnergiaMax(max);
  }

  adicionarEnergia(delta: number): void {
    this.cameraFP.adicionarEnergia(delta);
  }

  definirEstadoSonoAnim(frac: number): void {
    this.cameraFP.definirEstadoSonoAnim(frac);
  }

  /** Item selecionado no modo construção (null = nenhum item equipado nos atalhos). */
  private itemModoConstrucao: TipoItemConstrucao | null = null;
  private previewEstacaoGrupo: THREE.Group | null = null;
  private previewEstacaoTipo: TipoEstacaoPosicionavel | null = null;
  private previewEstacaoAlvo: { x: number; y: number; z: number; yaw: number; valido: boolean } | null = null;

  definirModoConstrucao(ativo: boolean, tipo?: TipoItemConstrucao | null): void {
    this.construcao.definirAtivo(ativo);
    this.aplicarItemModoConstrucao(tipo ?? null);
    this.emitirEstadoConstrucao();
  }

  definirTipoConstrucao(tipo: TipoItemConstrucao | null): void {
    this.aplicarItemModoConstrucao(tipo);
    if (this.construcao.ativo && this.mapaAtual) {
      if (tipo === 'escada_madeira_amarrada') {
        this.atualizarPreviewEscadaNaTela(0, 0, true);
      } else {
        const custo = this.construcao.obterCustoAtual();
        const disp = this.callbacks.onVerificarDisponivelConstrucao
          ? this.callbacks.onVerificarDisponivelConstrucao(this.construcao.tipoAtual, custo)
          : true;
        this.construcao.definirPreviewInsuficiente(!disp);
      }
    }
    this.emitirEstadoConstrucao();
  }

  private atualizarPreviewEscadaNaTela(
    clientX: number,
    clientY: number,
    usarCentro: boolean,
  ): void {
    if (usarCentro) {
      this.ndcInteracao.set(0, 0);
    } else {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndcInteracao.set(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
    }
    this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
    const temRecurso = this.callbacks.onVerificarDisponivelConstrucao
      ? this.callbacks.onVerificarDisponivelConstrucao('escada_madeira_amarrada', 1)
      : true;
    this.construcao.atualizarPreviewEscadaParede(
      this.raycasterInteracao.ray.origin,
      this.raycasterInteracao.ray.direction,
      [this.grupoTerreno, this.streaming.grupoTerreno],
      (sx, sz) => this.amostrarMundoCriatura(sx, sz)?.altura ?? 0,
      temRecurso,
    );
  }

  private aplicarItemModoConstrucao(tipo: TipoItemConstrucao | null): void {
    this.itemModoConstrucao = tipo;
    const ehBloco = tipo !== null && !ehEstacaoPosicionavel(tipo);
    this.construcao.definirPreviewSuspenso(!ehBloco);
    if (ehBloco) this.construcao.definirTipo(tipo as TipoBlocoConstrucao);
    this.atualizarPreviewEstacao();
    if (this.construcao.ativo && this.mapaAtual && ehBloco) {
      if (tipo === 'escada_madeira_amarrada') {
        this.atualizarPreviewEscadaNaTela(0, 0, true);
      } else {
        const custo = this.construcao.obterCustoAtual();
        const disp = this.callbacks.onVerificarDisponivelConstrucao
          ? this.callbacks.onVerificarDisponivelConstrucao(this.construcao.tipoAtual, custo)
          : true;
        this.construcao.definirPreviewInsuficiente(!disp);
      }
    }
  }

  /** Ponto mirado para posicionar uma estação: tile sob a mira, limitado a ~7 tiles do jogador. */
  private calcularAlvoEstacao(): { x: number; y: number; z: number; yaw: number; valido: boolean } | null {
    if (!this.mapaAtual) return null;
    const metade = this.mapaAtual.tamanho * 0.5;
    const [gx, gz] = this.obterTileConstrucao(0, 0, true);
    let x = gx - metade + 0.5;
    let z = gz - metade + 0.5;
    const px = this.cameraFP.posicao.x;
    const pz = this.cameraFP.posicao.z;
    const dx = x - px;
    const dz = z - pz;
    const dist = Math.hypot(dx, dz);
    const ehCasa = this.itemModoConstrucao === 'casa_pequena_madeira';
    const maxDist = ehCasa ? 8.5 : 7;
    const minDist = ehCasa ? 3.2 : 1.3;
    const fallbackDist = ehCasa ? 3.8 : 2.2;
    if (dist > maxDist) {
      x = px + (dx / dist) * maxDist;
      z = pz + (dz / dist) * maxDist;
    } else if (dist < minDist) {
      this.cameraFP.obterFrenteHorizontal(this.frenteFPTemp);
      x = px + this.frenteFPTemp.x * fallbackDist;
      z = pz + this.frenteFPTemp.z * fallbackDist;
    }
    const am = this.amostrarMundoCriatura(x, z);
    const yaw = Math.atan2(px - x, pz - z);
    if (!am) return { x, y: 0, z, yaw, valido: false };
    let valido = !am.ehAgua;
    if (valido && ehCasa && Math.hypot(x - px, z - pz) < 2.95) {
      valido = false;
    }
    return { x, y: am.altura, z, yaw, valido };
  }

  private atualizarPreviewEstacao(): void {
    const tipo = this.itemModoConstrucao;
    const mostrar = this.construcao.ativo && tipo !== null && ehEstacaoPosicionavel(tipo) && !!this.mapaAtual;
    if (!mostrar) {
      if (this.previewEstacaoGrupo) this.previewEstacaoGrupo.visible = false;
      this.previewEstacaoAlvo = null;
      return;
    }
    if (!this.previewEstacaoGrupo || this.previewEstacaoTipo !== tipo) {
      if (this.previewEstacaoGrupo) {
        this.scene.remove(this.previewEstacaoGrupo);
        this.descartarGrupoRecursivo(this.previewEstacaoGrupo);
      }
      const g = new THREE.Group();
      const dims: Record<TipoEstacaoPosicionavel, [number, number, number]> = {
        mesa_artesanato: [1.6, 1.0, 0.95],
        mesa_encantamento: [1.5, 1.1, 1.05],
        bancada_culinaria: [1.5, 1.0, 0.9],
        forja_cobre: [1.5, 1.5, 1.5],
        forja_ferro: [1.6, 1.6, 1.6],
        forno_tijolos: [1.3, 1.4, 1.3],
        forno_tijolos_profissional: [1.7, 1.8, 1.7],
        saco_dormir: [0.95, 0.3, 1.85],
        fogueira: [1.2, 0.7, 1.2],
        bau_madeira: [1.05, 0.72, 0.7],
        casa_pequena_madeira: [4.5, 4.3, 4.5],
        tenda_grande: [2.9, 2.35, 3.4],
        gaiola_grande: [3.0, 1.35, 3.0],
        barril_fermentacao: [0.95, 1.05, 0.95],
        bancada_alquimia: [1.55, 1.15, 0.9],
        bancada_magia: [1.5, 1.25, 1.05],
        coletor_agua: [1.15, 1.0, 1.15],
        colmeia: [0.9, 1.2, 0.85],
        galinheiro: [2.0, 1.7, 1.65],
        cerca_espinhos: [2.2, 1.25, 0.45],
        torre_vigia: [2.1, 4.4, 2.1],
        braseiro: [0.95, 1.25, 0.95],
        altar_lunar: [1.75, 1.65, 1.75],
        mesa_cartografia: [1.55, 1.0, 1.0],
        caixa_fria: [1.22, 0.9, 0.9],
        totem_ossos: [1.0, 2.1, 0.6],
        cama_peles: [1.2, 0.55, 2.05],
        armadilha_pegajosa: [1.4, 0.25, 1.4],
      };
      const [w, h, d] = dims[tipo as TipoEstacaoPosicionavel];
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf4c668,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      });
      const caixa = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      caixa.position.y = h * 0.5;
      g.add(caixa);
      const borda = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
        new THREE.LineBasicMaterial({ color: 0xf4c668 }),
      );
      borda.position.y = h * 0.5;
      g.add(borda);
      // Marca a frente da estação
      const frente = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.3, 0.06, 0.18),
        new THREE.MeshBasicMaterial({ color: 0xfff1c2 }),
      );
      frente.position.set(0, 0.04, d * 0.5 + 0.12);
      g.add(frente);
      this.scene.add(g);
      this.previewEstacaoGrupo = g;
      this.previewEstacaoTipo = tipo as TipoEstacaoPosicionavel;
    }
    const alvo = this.calcularAlvoEstacao();
    this.previewEstacaoAlvo = alvo;
    const g = this.previewEstacaoGrupo!;
    if (!alvo) {
      g.visible = false;
      return;
    }
    g.visible = true;
    g.position.set(alvo.x, alvo.y, alvo.z);
    g.rotation.y = alvo.yaw;
    const cor = alvo.valido ? 0xf4c668 : 0xef4444;
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | THREE.LineBasicMaterial | undefined;
      if (m && 'color' in m) m.color.setHex(cor);
    });
  }

  /** Posiciona uma estação exatamente no ponto indicado (mesma lógica 3D/colisor da colocação existente). */
  colocarEstacaoEm(
    tipo: TipoEstacaoPosicionavel,
    id: string,
    x: number,
    y: number,
    z: number,
    yaw: number,
  ): void {
    if (tipo === 'saco_dormir') {
      this.acampamento.adicionarSacoColocado(id, x, y, z, yaw);
      this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, id, x, z, yaw)]);
      return;
    }
    if (tipo === 'fogueira') {
      this.acampamento.adicionarFogueiraColocada(id, x, y, z, yaw, false);
      this.fogueirasColocadasEstado.set(id, { acesa: false, horasRestantes: 0 });
      this.colisaoProps.registrarCilindros(`fogueira_${id}`, [
        { x, z, yBase: y - 0.1, altura: 0.85, raio: 0.52 },
      ]);
      this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, id, x, z, yaw)]);
      return;
    }
    if (tipo === 'bau_madeira') {
      this.acampamento.adicionarBauColocado(id, x, y, z, yaw);
      this.colisaoProps.registrarCilindros(`bau_${id}`, [
        { x, z, yBase: y, altura: 0.72, raio: 0.56 },
      ]);
      this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, id, x, z, yaw)]);
      return;
    }
    if (tipo === 'casa_pequena_madeira') {
      this.acampamento.adicionarCasaColocada(id, x, y, z, yaw);
      this.colisaoProps.registrarCilindros(`casa_${id}`, [
        { x, z, yBase: y - 1.2, altura: 5.5, raio: 2.38 },
      ]);
      this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, id, x, z, yaw)]);
      return;
    }
    if (tipo === 'tenda_grande') {
      this.acampamento.adicionarTendaColocada(id, x, y, z, yaw);
      this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, id, x, z, yaw)]);
      return;
    }
    if (tipo === 'gaiola_grande') {
      const estGaiola: EstadoGaiolaDados = {
        id,
        x,
        y,
        z,
        yaw,
        estado: 'aberta',
        animalTipo: null,
        diasAlimentado: 0,
        ultimoDiaAlimentado: null,
        domado: false,
      };
      this.gaiolasEstado.set(id, estGaiola);
      this.acampamento.adicionarGaiolaColocada(id, x, y, z, yaw, true, null);
      this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, id, x, z, yaw)]);
      return;
    }
    if (tipo === 'forno_tijolos') {
      this.fornos.adicionarForno(id, x, y, z, yaw);
      this.colisaoProps.registrarCilindros(`forno_${id}`, [
        { x, z, yBase: y, altura: 1.5, raio: 0.72 },
      ]);
    } else {
      this.forjas.adicionarForja(id, tipo, x, y, z, yaw);
      if (tipo !== 'armadilha_pegajosa' && tipo !== 'cama_peles') {
        const raioCol =
          tipo === 'torre_vigia'
            ? 1.08
            : tipo === 'galinheiro'
              ? 0.95
              : tipo === 'colmeia' || tipo === 'barril_fermentacao' || tipo === 'coletor_agua' || tipo === 'braseiro' || tipo === 'totem_ossos'
                ? 0.56
                : 0.86;
        const altCol = tipo === 'torre_vigia' ? 4.2 : 1.8;
        this.colisaoProps.registrarCilindros(`forja_${id}`, [
          { x, z, yBase: y, altura: altCol, raio: raioCol },
        ]);
      }
    }
    this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, id, x, z, yaw)]);
  }

  alternarModoConstrucao(): ModoConstrucao {
    const modo = this.construcao.alternarModo();
    if (this.construcao.ativo && this.mapaAtual) {
      const metade = this.mapaAtual.tamanho * 0.5;
      const [gx, gz] = this.obterTileConstrucao(0, 0, true);
      this.construcao.atualizarPreview(
        gx,
        gz,
        metade,
        (sx, sz) => this.amostrarMundoCriatura(sx, sz)?.altura ?? 0,
      );
      const custo = this.construcao.obterCustoAtual();
      const disp = this.callbacks.onVerificarDisponivelConstrucao
        ? this.callbacks.onVerificarDisponivelConstrucao(this.construcao.tipoAtual, custo)
        : true;
      this.construcao.definirPreviewInsuficiente(!disp);
    }
    this.emitirEstadoConstrucao();
    return modo;
  }

  elevarAlturaConstrucao(): number {
    const h = this.construcao.elevarAltura();
    if (this.construcao.ativo && this.mapaAtual) {
      const metade = this.mapaAtual.tamanho * 0.5;
      const [gx, gz] = this.obterTileConstrucao(0, 0, true);
      this.construcao.atualizarPreview(
        gx,
        gz,
        metade,
        (sx, sz) => this.amostrarMundoCriatura(sx, sz)?.altura ?? 0,
      );
      const custo = this.construcao.obterCustoAtual();
      const disp = this.callbacks.onVerificarDisponivelConstrucao
        ? this.callbacks.onVerificarDisponivelConstrucao(this.construcao.tipoAtual, custo)
        : true;
      this.construcao.definirPreviewInsuficiente(!disp);
    }
    this.emitirEstadoConstrucao();
    return h;
  }

  cancelarSelecaoConstrucao(): void {
    this.construcao.cancelarSelecao();
    this.emitirEstadoConstrucao();
  }

  private obterTileConstrucao(
    clientX: number,
    clientY: number,
    usarCentro: boolean,
  ): [number, number] {
    const metade = this.mapaAtual ? this.mapaAtual.tamanho * 0.5 : 0;

    // Permite mirar e posicionar diretamente sobre um tile já construído
    if (usarCentro) {
      this.ndcInteracao.set(0, 0);
    } else {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndcInteracao.set(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
    }
    this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
    const hitBloco = this.construcao.intersecarBlocoConstruido(
      this.raycasterInteracao.ray.origin,
      this.raycasterInteracao.ray.direction,
      28,
    );

    const tileTerreno = this.cameraFP.obterTileNaTela(clientX, clientY, usarCentro);
    if (hitBloco) {
      // Nudge leve para dentro da face atingida garante o tile exato ao mirar no topo ou lateral
      const px = hitBloco.point.x - hitBloco.normal.x * 0.05;
      const pz = hitBloco.point.z - hitBloco.normal.z * 0.05;
      const tileBloco: [number, number] = [
        Math.floor(px + metade),
        Math.floor(pz + metade),
      ];
      if (!tileTerreno) return tileBloco;
      // Usa o tile do bloco construído quando estiver mais próximo que o terreno natural
      const tx = tileTerreno[0] - metade + 0.5;
      const tz = tileTerreno[1] - metade + 0.5;
      const ty = this.amostrarMundoCriatura(tx, tz)?.altura ?? 0;
      const distTerreno = Math.hypot(
        tx - this.raycasterInteracao.ray.origin.x,
        ty - this.raycasterInteracao.ray.origin.y,
        tz - this.raycasterInteracao.ray.origin.z,
      );
      if (hitBloco.distance <= distTerreno + 0.55) {
        return tileBloco;
      }
    }

    if (tileTerreno) return tileTerreno;
    this.cameraFP.obterFrenteHorizontal(this.frenteFPTemp);
    return [
      Math.floor(this.cameraFP.posicao.x + this.frenteFPTemp.x * 3.2 + metade),
      Math.floor(this.cameraFP.posicao.z + this.frenteFPTemp.z * 3.2 + metade),
    ];
  }

  /** Liga/desliga o buff da Sopa de Cogumelo Roxa. */
  definirBuffSopaRoxa(ativo: boolean): void {
    this.buffSopaRoxaAtivo = ativo;
  }

  /** Liga/desliga o buff da Geleia de amora (2× regeneração de energia por 1 minuto). */
  definirBuffGeleiaAmora(ativo: boolean): void {
    this.buffGeleiaAtivo = ativo;
    this.atualizarMultiplicadoresEnergia();
  }

  /** Sincroniza os efeitos ativos do adorno/encantamento equipado no slot de adorno. */
  definirAdornoEquipado(itemId: TipoItemId | null): void {
    this.adornoEquipadoId = itemId;
    this.adornoEfeitos = obterEfeitosAdorno(itemId);
    this.atualizarMultiplicadorVelocidadeTotal();
    this.atualizarMultiplicadoresEnergia();
    if (
      !this.adornoEfeitos.luzSuaveAoRedor &&
      !this.luzGuiaAtiva &&
      this.encantoArmaAtiva !== 'encantamento_luminoso' &&
      !this.tochaMaoEsquerdaAtiva
    ) {
      this.fonteLuzJogador.intensidade = 0;
      this.poolPointLights[0].intensity = 0;
    }
  }

  definirEfeitosMagiaAlquimia(opcoes: {
    encantoArmaAtiva: TipoItemId | null;
    invisivel: boolean;
    luzGuia: boolean;
    modoBarco: boolean;
    modoMontaria: boolean;
    bonusDanoForca: number;
    multDano?: number;
    multVelocidadeCulinaria?: number;
    energiaInfinita?: boolean;
    descontoAtaque?: boolean;
    modoVoo?: boolean;
  }): void {
    this.encantoArmaAtiva = opcoes.encantoArmaAtiva;
    this.invisivelJogador = opcoes.invisivel;
    this.luzGuiaAtiva = opcoes.luzGuia;
    this.bonusDanoForca = opcoes.bonusDanoForca;
    this.multDanoCulinaria = opcoes.multDano ?? 1;
    this.descontoAtaqueCulinaria = Boolean(opcoes.descontoAtaque);
    this.cameraFP.definirEnergiaInfinita(Boolean(opcoes.energiaInfinita));
    this.cameraFP.definirModoMontaria(Boolean(opcoes.modoMontaria));
    if (opcoes.modoVoo !== undefined) {
      const modoVooPermitido = Boolean(opcoes.modoVoo);
      this.cameraFP.definirModoVooPermitido(modoVooPermitido);
      this.aplicarOtimizacaoVoo(this.modoJogo && this.cameraFP.estaVoando());
    }
    const multExtra =
      (opcoes.modoBarco ? 1.55 : opcoes.modoMontaria ? 1.45 : 1) *
      (opcoes.multVelocidadeCulinaria ?? 1);
    this.multVelocidadeExtra = multExtra;
    this.atualizarMultiplicadorVelocidadeTotal();
  }

  /**
   * Alterna a otimização de memória do voo:
   * - Em voo (`ativo = true`): libera e pula grama, moitas, pedras pequenas, gravetos, frutas e mel de árvores.
   * - Ao retornar ao chão (`ativo = false`): restaura imediatamente todo o processamento e renderização desses itens.
   */
  private aplicarOtimizacaoVoo(ativo: boolean): void {
    if (this.otimizacaoVooAtiva === ativo) return;
    this.otimizacaoVooAtiva = ativo;
    this.coberturaGrama.grupo.visible = !ativo;
    this.recursosChao.grupo.visible = true;
    this.nodosColeta.grupoRachaduras.visible = true;
    this.props.grupo.visible = true;
    if (ativo) {
      this.coberturaGrama.limpar(true);
      this.recursosChao.limparItensChao(true);
      this.props.limparPequenosEExtrasModoVoo();
      this.nodosColeta.removerNodosPequenosEExtras((tipo) => this.props.ehTipoPequeno(tipo));
      this.colisaoProps.removerTiposPequenos();
      for (const key of Array.from(this.culturasSelvagens.keys())) {
        this.removerCulturaSelvagem(key, false);
      }
      this.ultimaCelulaSelvagem = '';
    } else if (this.mapaAtual) {
      const m = this.mapaAtual;
      const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
      const lotesFiltrados = filtrarLotesPropsForaChunks(
        this.lotesCenaJanela,
        this.offsetCenaX,
        this.offsetCenaZ,
        this.chunksTerrenoJanelaRemovidos,
      );
      this.colisaoProps.definirJanelaInicial(lotesFiltrados, false);
      this.props.carregarLotes(lotesFiltrados, usarSombras, false);
      this.nodosColeta.removerChunk('inicial');
      this.nodosColeta.registrarChunk('inicial', lotesFiltrados, this.props.grupo, this.horaTotalJogo);
      this.coberturaGrama.carregarMapa(m, this.chunksTerrenoJanelaRemovidos, true);
      this.recursosChao.carregarMapa(m, lotesFiltrados, this.chunksTerrenoJanelaRemovidos, true);
      if (this.zonasConstrucao.length > 0) {
        this.props.ocultarInstanciasEmZonas(this.zonasConstrucao);
        this.colisaoProps.removerCilindrosPropEmZonas(this.zonasConstrucao, '__janela__');
      }
      this.ultimaCelulaSelvagem = '';
    }
    this.streaming.definirModoVoo(ativo);
    const raioEfetivoVoo = calcularRaioRenderEfetivo(this.raioRenderAtual, ativo);
    this.ceu.definirAlcanceFogChunks(raioEfetivoVoo, ativo);
    this.cameraFP.definirFarVoo(ativo);
    if (this.modoJogo) {
      this.uniformsAgua.uFogNear.value = ativo ? 220.0 : 84.0;
      this.uniformsAgua.uFogFar.value = TAMANHO_CHUNK * Math.max(6, raioEfetivoVoo + (ativo ? 6 : 2));
    }
    this.ultimoVisChunkX = Number.NaN;
    this.ultimoVisChunkZ = Number.NaN;
    if (!ativo) {
      this.framesJanela = 0;
      this.inicioJanelaFps = performance.now();
    }
  }

  zerarEnergia(): void {
    this.cameraFP.adicionarEnergia(-9999);
  }

  definirBonusHabilidades(bonus: BonusHabilidades): void {
    this.bonusHabilidades = bonus;
    this.habVelForaCombateMult = bonus.velocidadeForaCombateMult;
    this.habSentidoPerigo = bonus.sentidoPerigo;
    this.habSentidoPerigoMult = bonus.sentidoPerigoMult;
    this.habOlhoCacador = bonus.olhoCacador;
    this.habOlhoCacadorAlcanceBonus = bonus.olhoCacadorAlcanceBonus;
    this.criaturas.definirOlhoCacador(
      bonus.olhoCacador,
      12 + bonus.olhoCacadorAlcanceBonus,
    );
    this.criaturas.definirBonusCombateHabilidades({
      danoNoturnoMult: bonus.danoNoturnoMult,
      danoChefeMult: bonus.danoChefeMult,
      ehNoite: this.hora < 6 || this.hora >= 18,
    });
    this.criaturas.definirDomadorMult(bonus.domadorMult);
    this.peixes.definirPescaRaroMult(bonus.pescaRaroMult);
    this.cameraFP.definirEquilibrioMinPct(bonus.equilibrio ? bonus.equilibrioMinPct : 0);
    this.cameraFP.definirMultiplicadorDistanciaPulo(bonus.saltoDistanciaMult);
    this.cameraFP.definirMultiplicadorSubirEncostas(bonus.subirEncostasMult);
    this.cameraFP.definirMultiplicadorCustoNado(bonus.nadoCustoEnergiaMult);
    this.atualizarMultiplicadoresEnergia();
    this.atualizarMultiplicadorVelocidadeTotal();
    this.ultimoCheckMiraMs = 0;
  }

  definirCustoEnergiaClimaMult(mult: number): void {
    const val = Number.isFinite(mult) && mult > 0 ? mult : 1;
    if (this.custoEnergiaClimaMult === val) return;
    this.custoEnergiaClimaMult = val;
    this.atualizarMultiplicadoresEnergia();
  }

  ativarFuriaCombate(duracaoSeg: number, bonusPct: number): void {
    if (duracaoSeg <= 0 || bonusPct <= 0) return;
    this.furiaBonusPct = bonusPct;
    this.furiaAteMs = performance.now() + duracaoSeg * 1000;
  }

  ativarSangueFrioCombate(duracaoSeg: number, bonusPct: number): void {
    if (duracaoSeg <= 0 || bonusPct <= 0) return;
    this.sangueFrioBonusPct = bonusPct;
    this.sangueFrioAteMs = performance.now() + duracaoSeg * 1000;
  }

  estaJogadorEmMovimento(): boolean {
    return this.cameraFP.estaEmMovimento();
  }

  private obterMultCombateDinamico(consumirFuria = false): number {
    const agora = performance.now();
    let mult = 1;
    if (this.furiaBonusPct > 0 && agora < this.furiaAteMs) {
      mult *= 1 + this.furiaBonusPct / 100;
      if (consumirFuria) {
        this.furiaAteMs = 0;
      }
    }
    if (this.sangueFrioBonusPct > 0 && agora < this.sangueFrioAteMs) {
      mult *= 1 + this.sangueFrioBonusPct / 100;
    }
    return mult;
  }

  private atualizarMultiplicadorVelocidadeTotal(): void {
    const emCombate = this.estaEmCombateComInimigoProximo();
    this.estavaEmCombatePassoLeve = emCombate;
    const multPassoLeve = !emCombate ? this.habVelForaCombateMult : 1;
    this.cameraFP.definirMultiplicadorVelocidade(
      this.adornoEfeitos.multVelocidade * this.multVelocidadeExtra * multPassoLeve,
    );
  }

  consumirEnergiaFeitico(custo: number): boolean {
    return this.cameraFP.consumirEnergia(custo);
  }

  executarEfeitoAreaMagico(
    raio: number,
    dano: number,
    opcoes?: {
      lentoSeg?: number;
      presoSeg?: number;
      queimaSeg?: number;
      venenoSeg?: number;
      corParticula?: number;
    },
  ): { acertou: number; matou: number } {
    const px = this.cameraFP.posicao.x;
    const pz = this.cameraFP.posicao.z;
    this.cameraFP.camera.getWorldDirection(this.tmpDirCombate);
    const len = Math.hypot(this.tmpDirCombate.x, this.tmpDirCombate.z) || 1;
    const ax = px + (this.tmpDirCombate.x / len) * (dano > 0 ? 3.2 : 0);
    const az = pz + (this.tmpDirCombate.z / len) * (dano > 0 ? 3.2 : 0);
    const multDin = dano > 0 ? this.obterMultCombateDinamico(true) : 1;
    const danoFinalMag =
      dano > 0
        ? Math.max(
            1,
            Math.round(
              dano *
                (this.bonusHabilidades?.danoGlobalMult ?? 1) *
                this.multDanoCulinaria *
                this.multDanoBencao *
                multDin,
            ),
          )
        : 0;
    const acertos = this.criaturas.aplicarEfeitoMagicoEmRaio(ax, az, raio, danoFinalMag, opcoes);
    this.projeteis.emitirImpacto(
      ax,
      this.cameraFP.posicao.y - 0.5,
      az,
      opcoes?.corParticula ?? 0xf97316,
      18,
    );
    if (acertos.length > 0) {
      this.processarAcertosCombate(acertos);
    }
    return {
      acertou: acertos.length,
      matou: acertos.filter((a) => a.morreu).length,
    };
  }

  purificarCriaturasProximas(raio = 16): number {
    const px = this.cameraFP.posicao.x;
    const pz = this.cameraFP.posicao.z;
    const qtd = this.criaturas.purificarCristaisEmRaio(px, pz, raio);
    this.projeteis.emitirImpacto(px, this.cameraFP.posicao.y - 0.4, pz, 0xd8b4fe, 22);
    return qtd;
  }

  executarPassoSombrio(dist = 7): void {
    this.cameraFP.teleportarFrenteCurto(dist);
    this.projeteis.emitirImpacto(
      this.cameraFP.posicao.x,
      this.cameraFP.posicao.y - 0.5,
      this.cameraFP.posicao.z,
      0x6366f1,
      16,
    );
  }

  private garantirMalhaCordaGancho(): void {
    if (this.meshCordaGancho) return;
    this.matCordaGancho = new THREE.MeshStandardMaterial({
      color: 0xb68b52,
      roughness: 0.92,
      metalness: 0.05,
    });
    this.matPontaGancho = new THREE.MeshStandardMaterial({
      color: 0x525d6d,
      roughness: 0.38,
      metalness: 0.78,
    });

    const geoCorda = new THREE.CylinderGeometry(0.026, 0.026, 1, 8);
    this.geosGanchoDisposables.push(geoCorda);
    this.meshCordaGancho = new THREE.Mesh(geoCorda, this.matCordaGancho);
    this.meshCordaGancho.castShadow = true;
    this.grupoCordaGancho.add(this.meshCordaGancho);

    const geoHaste = new THREE.CylinderGeometry(0.032, 0.042, 0.24, 6);
    const geoGarra = new THREE.BoxGeometry(0.24, 0.035, 0.04);
    this.geosGanchoDisposables.push(geoHaste, geoGarra);

    const haste = new THREE.Mesh(geoHaste, this.matPontaGancho);
    this.grupoGanchoPonta.add(haste);

    for (let i = 0; i < 3; i++) {
      const braco = new THREE.Mesh(geoGarra, this.matPontaGancho);
      braco.rotation.y = (i * Math.PI * 2) / 3;
      braco.rotation.z = 0.45;
      braco.position.y = -0.06;
      this.grupoGanchoPonta.add(braco);
    }
    this.grupoCordaGancho.add(this.grupoGanchoPonta);
  }

  private atualizarVisualCordaGancho(): void {
    if (!this.cameraFP.estaEmGancho() || !this.modoJogo || this.jogadorMorto) {
      this.grupoCordaGancho.visible = false;
      return;
    }
    this.garantirMalhaCordaGancho();
    this.cameraFP.obterOrigemCordaGancho(this.tmpGanchoOrig);
    this.cameraFP.obterAncoraGancho(this.tmpGanchoAncora);
    this.tmpGanchoDir.subVectors(this.tmpGanchoAncora, this.tmpGanchoOrig);
    const dist = this.tmpGanchoDir.length();
    if (dist < 0.08 || !this.meshCordaGancho) {
      this.grupoCordaGancho.visible = false;
      return;
    }
    this.tmpGanchoDir.divideScalar(dist);
    this.tmpGanchoMeio.addVectors(this.tmpGanchoOrig, this.tmpGanchoAncora).multiplyScalar(0.5);
    this.tmpGanchoQuat.setFromUnitVectors(this.tmpGanchoUp, this.tmpGanchoDir);

    this.meshCordaGancho.position.copy(this.tmpGanchoMeio);
    this.meshCordaGancho.quaternion.copy(this.tmpGanchoQuat);
    this.meshCordaGancho.scale.set(1, dist, 1);

    this.grupoGanchoPonta.position.copy(this.tmpGanchoAncora);
    this.grupoGanchoPonta.quaternion.copy(this.tmpGanchoQuat);
    this.grupoCordaGancho.visible = true;
  }

  executarCordaGancho(): boolean {
    if (!this.modoJogo || this.jogadorMorto || !this.mapaAtual) return false;
    if (this.cameraFP.estaEmGancho()) return false;

    const ALCANCE_MAX_GANCHO = 10;
    const cam = this.cameraFP.camera;
    cam.updateMatrixWorld();
    cam.getWorldPosition(this.tmpOrigCombate);
    cam.getWorldDirection(this.tmpDirCombate).normalize();

    let melhorDist = ALCANCE_MAX_GANCHO + 1;
    let hitX = 0;
    let hitY = 0;
    let hitZ = 0;
    let acertou = false;

    const hitParede = this.construcao.intersecarParedes(
      this.tmpOrigCombate,
      this.tmpDirCombate,
      ALCANCE_MAX_GANCHO,
    );
    if (hitParede) {
      const d = hitParede.distanceTo(this.tmpOrigCombate);
      if (d >= 0.7 && d <= ALCANCE_MAX_GANCHO && d < melhorDist) {
        melhorDist = d;
        hitX = hitParede.x;
        hitY = hitParede.y;
        hitZ = hitParede.z;
        acertou = true;
      }
    }

    this.raycasterInteracao.set(this.tmpOrigCombate, this.tmpDirCombate);
    this.raycasterInteracao.near = 0.7;
    this.raycasterInteracao.far = ALCANCE_MAX_GANCHO;
    if (this.grupoTerreno.children.length > 0) {
      const hitsTerreno = this.raycasterInteracao.intersectObjects(this.grupoTerreno.children, false);
      if (hitsTerreno.length > 0 && hitsTerreno[0].distance < melhorDist) {
        melhorDist = hitsTerreno[0].distance;
        hitX = hitsTerreno[0].point.x;
        hitY = hitsTerreno[0].point.y;
        hitZ = hitsTerreno[0].point.z;
        acertou = true;
      }
    }

    // Fallback por amostragem contínua de elevação (cobre blocos próximos/arestas inclinadas até 10 tiles)
    const limiteMarch = acertou ? Math.min(ALCANCE_MAX_GANCHO, melhorDist) : ALCANCE_MAX_GANCHO;
    for (let t = 0.7; t <= limiteMarch; t += 0.2) {
      const px = this.tmpOrigCombate.x + this.tmpDirCombate.x * t;
      const py = this.tmpOrigCombate.y + this.tmpDirCombate.y * t;
      const pz = this.tmpOrigCombate.z + this.tmpDirCombate.z * t;
      const am = this.amostrarMundoCriatura(px, pz);
      if (!am) continue;
      if (py <= am.altura + 0.1) {
        if (t < melhorDist) {
          melhorDist = t;
          hitX = px;
          hitY = Math.max(py, am.altura);
          hitZ = pz;
          acertou = true;
        }
        break;
      }
    }

    if (!acertou) return false;

    // Avança ligeiramente na direção do raio para capturar exatamente o tile/parede travada (limitado a 10 tiles)
    const tileProbeX = hitX + this.tmpDirCombate.x * 0.35;
    const tileProbeZ = hitZ + this.tmpDirCombate.z * 0.35;
    const destX = Math.floor(tileProbeX) + 0.5;
    const destZ = Math.floor(tileProbeZ) + 0.5;
    if (!this.streaming.estaDentroLimiteOceanoCosta(destX - this.offsetCenaX, destZ - this.offsetCenaZ)) {
      return false;
    }

    const amDest = this.amostrarMundoCriatura(destX, destZ);
    const soloDest = amDest?.altura ?? hitY;
    const topoObjDest = this.colisaoProps.obterTopoSobPonto(destX, destZ, Math.max(hitY, soloDest) + 3.0, 0.32);
    const destY = Math.max(hitY, soloDest, topoObjDest ?? -Infinity);
    const ancoraY = Math.max(hitY, destY);

    this.cancelarArcoAtivo();
    this.cancelarPesca();
    const iniciou = this.cameraFP.iniciarGancho(hitX, ancoraY, hitZ, destX, destY, destZ);
    if (!iniciou) return false;
    this.atualizarVisualCordaGancho();
    return true;
  }

  obterAlvoLuneta(dist = 42): { mundoX: number; mundoZ: number } {
    this.cameraFP.camera.getWorldDirection(this.tmpDirCombate);
    const len = Math.hypot(this.tmpDirCombate.x, this.tmpDirCombate.z) || 1;
    const x = this.cameraFP.posicao.x + (this.tmpDirCombate.x / len) * dist - this.offsetCenaX;
    const z = this.cameraFP.posicao.z + (this.tmpDirCombate.z / len) * dist - this.offsetCenaZ;
    return { mundoX: x, mundoZ: z };
  }

  private atualizarMultiplicadoresEnergia(): void {
    const multGeleia = this.buffGeleiaAtivo ? 2 : 1;
    this.cameraFP.definirMultiplicadorRegenEnergia(
      multGeleia *
        this.adornoEfeitos.multRegenEnergia *
        (this.bonusHabilidades?.energiaRegenMult ?? 1),
    );
    this.cameraFP.definirMultiplicadorCustoEnergia(
      this.custoEnergiaClimaMult * (this.bonusHabilidades?.energiaCustoMult ?? 1),
    );
  }

  private calcularRaioRadarMonstros(raioBase = RAIO_RADAR_MONSTROS_BRINCOS): number {
    if (this.adornoEfeitos.mostraMonstrosMapa || this.luzGuiaAtiva) {
      return Math.round(raioBase * this.habSentidoPerigoMult);
    }
    if (this.habSentidoPerigo) {
      // Nível 1 da habilidade mostra em alcance 3x menor (16 tiles); potencializada dobra (32 tiles).
      const raioNivel1 = Math.max(8, Math.round(raioBase / 3));
      return this.habSentidoPerigoMult >= 2 ? raioNivel1 * 2 : raioNivel1;
    }
    return 0;
  }

  /** Retorna monstros hostis próximos quando Brincos de prata, Luz Guia ou Sentido do Perigo estão ativos. */
  listarMonstrosProximosAdorno(
    raio = RAIO_RADAR_MONSTROS_BRINCOS,
  ): Array<{ mundoX: number; mundoZ: number }> {
    const raioEf = this.calcularRaioRadarMonstros(raio);
    if (raioEf <= 0) return [];
    const mx = this.cameraFP.posicao.x - this.offsetCenaX;
    const mz = this.cameraFP.posicao.z - this.offsetCenaZ;
    return this.criaturas.listarMonstrosProximos(
      mx,
      mz,
      raioEf,
      this.offsetCenaX,
      this.offsetCenaZ,
    );
  }

  /** Liga/desliga o buff da minhoca (pesca começa em 20% por 1 minuto). */
  definirBuffMinhoca(ativo: boolean): void {
    this.buffMinhocaAtivo = ativo;
  }

  /** Cancela a pesca ativa e esconde a boia na água. */
  private cancelarPesca(aviso?: string): void {
    if (!this.pescaAtiva) return;
    this.pescaAtiva = null;
    this.boiaPesca.esconder();
    this.armaFP.definirPescaAtiva(false);
    this.callbacks.onEstadoPescaChange?.(null);
    if (aviso) this.callbacks.onAvisoColeta?.(aviso);
  }

  /** Atravessar um arbusto com espinhos causa dano (com intervalo entre danos). */
  private verificarEspinhosAoAtravessar(agoraMs: number): void {
    const espinhos = this.nodosColeta.listarNodosEspinhosAtivos();
    if (espinhos.length === 0) return;
    const px = this.cameraFP.posicao.x;
    const py = this.cameraFP.posicao.y;
    const pz = this.cameraFP.posicao.z;
    for (const e of espinhos) {
      if (Math.abs(py - e.y) > 2.2) continue;
      const d = Math.hypot(px - e.x, pz - e.z);
      const res = avaliarPassagemArbustoEspinhos(d, Math.max(0.45, e.raio * 0.8), agoraMs, this.ultimoDanoEspinhosMs);
      if (res.dano > 0) {
        this.ultimoDanoEspinhosMs = res.ultimoDanoMs;
        this.aplicarDanoJogadorSeNaoImune(res.dano, 'Arbusto com espinhos');
        this.projeteis.emitirImpacto(px, py - 0.8, pz, 0x8a3fd0, 5);
        return;
      }
      if (d <= Math.max(0.45, e.raio * 0.8)) return;
    }
  }

  colocarForjaNaFrente(forjaId: string, tipo: TipoForja): { x: number; y: number; z: number; yaw: number } | null {
    if (!this.modoJogo || !this.mapaAtual) return null;
    this.cameraFP.obterFrenteHorizontal(this.frenteFPTemp);
    const fx = this.cameraFP.posicao.x + this.frenteFPTemp.x * 2.6;
    const fz = this.cameraFP.posicao.z + this.frenteFPTemp.z * 2.6;
    const am = this.amostrarMundoCriatura(fx, fz);
    if (!am || am.ehAgua) return null;
    const yawForja = Math.atan2(this.cameraFP.posicao.x - fx, this.cameraFP.posicao.z - fz);
    this.forjas.adicionarForja(forjaId, tipo, fx, am.altura, fz, yawForja);
    this.colisaoProps.registrarCilindros(`forja_${forjaId}`, [
      { x: fx, z: fz, yBase: am.altura, altura: 1.8, raio: 0.92 },
    ]);
    this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, forjaId, fx, fz, yawForja)]);
    return { x: fx, y: am.altura, z: fz, yaw: yawForja };
  }

  restaurarForja(forjaId: string, tipo: TipoForja, x: number, y: number, z: number, yaw: number): void {
    this.forjas.adicionarForja(forjaId, tipo, x, y, z, yaw);
    if (tipo !== 'armadilha_pegajosa' && tipo !== 'cama_peles') {
      const raioCol =
        tipo === 'torre_vigia'
          ? 1.08
          : tipo === 'galinheiro'
            ? 0.95
            : tipo === 'colmeia' || tipo === 'barril_fermentacao' || tipo === 'coletor_agua' || tipo === 'braseiro' || tipo === 'totem_ossos'
              ? 0.56
              : 0.86;
      const altCol = tipo === 'torre_vigia' ? 4.2 : 1.8;
      this.colisaoProps.registrarCilindros(`forja_${forjaId}`, [
        { x, z, yBase: y, altura: altCol, raio: raioCol },
      ]);
    }
    this.registrarZonasConstrucao([criarZonaEstacaoConstrucao(tipo, forjaId, x, z, yaw)]);
  }

  exportarEstadoColeta(): {
    nodosEsgotados: string[];
    recursosChaoColetados: string[];
    gramaColetada: string[];
    esqueletosPerigoColetados: string[];
  } {
    const est = this.nodosColeta.exportarEstado();
    return {
      nodosEsgotados: est.esgotados,
      recursosChaoColetados: this.recursosChao.exportarColetados(),
      gramaColetada: this.coberturaGrama.exportarColetados(),
      esqueletosPerigoColetados: this.placasPerigo.obterIdsColetados(),
    };
  }

  importarEstadoColeta(dados?: {
    nodosEsgotados?: string[];
    recursosChaoColetados?: string[];
    gramaColetada?: string[];
    esqueletosPerigoColetados?: string[];
  }): void {
    if (!dados) return;
    this.nodosColeta.importarEstado(dados.nodosEsgotados);
    if (dados.nodosEsgotados && dados.nodosEsgotados.length > 0) {
      this.colisaoProps.removerPorIds(dados.nodosEsgotados);
    }
    this.recursosChao.importarColetados(dados.recursosChaoColetados);
    this.coberturaGrama.importarColetados(dados.gramaColetada);
    if (dados.esqueletosPerigoColetados) {
      this.placasPerigo.definirColetados(dados.esqueletosPerigoColetados);
    }
  }

    colocarFornoNaFrente(fornoId: string): boolean {
    if (!this.modoJogo || !this.mapaAtual) return false;
    this.cameraFP.obterFrenteHorizontal(this.frenteFPTemp);
    const fx = this.cameraFP.posicao.x + this.frenteFPTemp.x * 2.4;
    const fz = this.cameraFP.posicao.z + this.frenteFPTemp.z * 2.4;
    const am = this.amostrarMundoCriatura(fx, fz);
    if (!am || am.ehAgua) return false;
    const yawForno = Math.atan2(this.cameraFP.posicao.x - fx, this.cameraFP.posicao.z - fz);
    this.fornos.adicionarForno(fornoId, fx, am.altura, fz, yawForno);
    this.colisaoProps.registrarCilindros(`forno_${fornoId}`, [
      { x: fx, z: fz, yBase: am.altura, altura: 1.5, raio: 0.72 },
    ]);
    this.registrarZonasConstrucao([
      criarZonaEstacaoConstrucao('forno_tijolos', fornoId, fx, fz, yawForno),
    ]);
    return true;
  }

  definirFornoAtivo(fornoId: string, ativo: boolean): void {
    this.fornos.definirFornoAtivo(fornoId, ativo);
  }

  restaurarForno(
    fornoId: string,
    x: number,
    y: number,
    z: number,
    yaw: number,
    ativo: boolean,
  ): void {
    this.fornos.adicionarForno(fornoId, x, y, z, yaw);
    this.fornos.definirFornoAtivo(fornoId, ativo);
    this.colisaoProps.registrarCilindros(`forno_${fornoId}`, [
      { x, z, yBase: y, altura: 1.5, raio: 0.72 },
    ]);
    this.registrarZonasConstrucao([
      criarZonaEstacaoConstrucao('forno_tijolos', fornoId, x, z, yaw),
    ]);
  }

  listarFornosPosicoes(): Array<{ id: string; x: number; y: number; z: number; yaw: number }> {
    return this.fornos.listarFornos().map((f) => ({
      id: f.id,
      x: f.x,
      y: f.y,
      z: f.z,
      yaw: f.yaw,
    }));
  }

  obterPosicaoJogadorCena(): { x: number; y: number; z: number } {
    return {
      x: this.cameraFP.posicao.x,
      y: this.cameraFP.posicao.y,
      z: this.cameraFP.posicao.z,
    };
  }

  obterPosicaoForno(fornoId: string): { x: number; y: number; z: number } | null {
    const f = this.fornos.listarFornos().find((item) => item.id === fornoId);
    if (!f) return null;
    return { x: f.x, y: f.y, z: f.z };
  }

  obterPosicaoFogueira(fogueiraId = 'inicial'): { x: number; y: number; z: number } | null {
    return this.acampamento.obterPosicaoFogueiraPorId(fogueiraId);
  }

  listarBausNoRaio(
    x: number,
    z: number,
    raio = RAIO_BAUS_PROXIMOS_TILES,
  ): Array<{ id: string; x: number; z: number; dist: number; fonte: 'inicial' | 'colocado' | 'caverna' | 'ruina' }> {
    const raioSq = raio * raio;
    const encontrados: Array<{
      id: string;
      x: number;
      z: number;
      dist: number;
      fonte: 'inicial' | 'colocado' | 'caverna' | 'ruina';
    }> = [];

    if (this.acampamento.ativo && this.acampamento.estaBauInicialVisivel()) {
      const posInicial = this.acampamento.obterPosicaoBauPorId('inicial');
      if (posInicial) {
        const dx = posInicial.x - x;
        const dz = posInicial.z - z;
        const distSq = dx * dx + dz * dz;
        if (distSq <= raioSq) {
          encontrados.push({
            id: 'inicial',
            x: posInicial.x,
            z: posInicial.z,
            dist: Math.sqrt(distSq),
            fonte: 'inicial',
          });
        }
      }
    }

    const colocados = this.acampamento.listarBausColocados();
    for (let i = 0; i < colocados.length; i++) {
      const b = colocados[i];
      const dx = b.x - x;
      const dz = b.z - z;
      const distSq = dx * dx + dz * dz;
      if (distSq <= raioSq) {
        encontrados.push({
          id: b.id,
          x: b.x,
          z: b.z,
          dist: Math.sqrt(distSq),
          fonte: 'colocado',
        });
      }
    }

    for (const entry of this.vilarejosRuinas.values()) {
      if (!entry.construida || !entry.estrutura) continue;
      const pb = entry.estrutura.obterPosicaoBauCena();
      const dx = pb.x - x;
      const dz = pb.z - z;
      const distSq = dx * dx + dz * dz;
      if (distSq <= raioSq) {
        encontrados.push({
          id: entry.estrutura.info.bau.bauId,
          x: pb.x,
          z: pb.z,
          dist: Math.sqrt(distSq),
          fonte: 'ruina',
        });
      }
    }

    for (const b of this.bausCavernas3D.values()) {
      const dx = b.cenaX - x;
      const dz = b.cenaZ - z;
      const distSq = dx * dx + dz * dz;
      if (distSq <= raioSq) {
        encontrados.push({
          id: b.bau.bauId,
          x: b.cenaX,
          z: b.cenaZ,
          dist: Math.sqrt(distSq),
          fonte: 'caverna',
        });
      }
    }

    encontrados.sort((a, b) => a.dist - b.dist);
    return encontrados;
  }

  exportarConstrucaoSalva(): EstadoConstrucaoSalva {
    return this.construcao.exportarEstadoConstrucao();
  }

  importarConstrucaoSalva(estado: EstadoConstrucaoSalva | null | undefined): void {
    const colisores = this.construcao.importarEstadoConstrucao(estado);
    for (let i = 0; i < colisores.length; i++) {
      this.colisaoProps.registrarCilindros(colisores[i].chaveColisao, colisores[i].cilindros);
    }
    this.registrarZonasConstrucao(this.construcao.obterZonasConstrucao());
  }

  private emitirEstadoConstrucao(): void {
    const comp = this.construcao.obterComprimentoAtual();
    const ancorado = this.construcao.ancora !== null;
    const modo = this.construcao.modo;
    const custo = this.construcao.obterCustoAtual();
    this.ultimoCompConstrucao = comp;
    this.ultimaAncoraConstrucao = ancorado;
    this.ultimoModoConstrucao = modo;
    this.ultimoCustoConstrucao = custo;
    this.callbacks.onEstadoConstrucao?.({
      ativo: this.construcao.ativo,
      modo,
      ancorado,
      altura: this.construcao.alturaTijolos,
      comprimento: comp,
      custo,
    });
  }

  private estaEmCavernaAtual(): boolean {
    const footY = this.cameraFP.posicao.y - 1.65;
    return Boolean(
      this.streaming.consultarCavernaGlobal(
        this.cameraFP.posicao.x - this.offsetCenaX,
        footY,
        this.cameraFP.posicao.z - this.offsetCenaZ,
      )?.emCaverna,
    );
  }

  private ehNodoMineralMineravel(tipo: TipoProp): boolean {
    const cat = obterInfoNodoColeta(tipo)?.categoria;
    return (
      cat === 'rocha' ||
      cat === 'carvao' ||
      cat === 'cobre' ||
      cat === 'ferro' ||
      cat === 'prata' ||
      cat === 'ouro' ||
      cat === 'cristal_sombrio'
    );
  }

  /** Verdadeiro quando há monstro hostil vivo perto do jogador (ou perseguindo-o) ou até 3s após acertar um golpe em criatura/animal. */
  estaEmCombateComInimigoProximo(): boolean {
    if (!this.modoJogo || this.jogadorMorto) return false;
    if (performance.now() < this.combatePorAcertoAteMs) return true;
    const jogadorY = this.cameraFP.posicao.y - 1.65;
    return estaEmCombateComInimigoProximo(
      this.cameraFP.posicao.x,
      this.cameraFP.posicao.z,
      this.criaturas.listarHostisParaCombate(),
      undefined,
      undefined,
      jogadorY,
    );
  }

  private aplicarDanoJogadorSeNaoImune(dano: number, fonte: string): void {
    if (this.cameraFP.estaImuneEsquiva()) return;
    this.callbacks.onDanoJogador?.(dano, fonte);
  }

  projetarMundoParaTela(x: number, y: number, z: number): ProjecaoTela | null {
    if (!this.modoJogo) return null;
    const dom = this.renderer.domElement;
    const largura = dom.clientWidth || window.innerWidth;
    const altura = dom.clientHeight || window.innerHeight;
    if (largura <= 0 || altura <= 0) return null;
    const cam = this.cameraFP.camera;
    cam.updateMatrixWorld();
    const v = this.tmpProjDanoVec.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
    const camSpaceZ = v.z;
    if (camSpaceZ >= -0.15) {
      return converterNdcParaTela(0, 0, camSpaceZ, largura, altura);
    }
    v.applyMatrix4(cam.projectionMatrix);
    return converterNdcParaTela(v.x, v.y, camSpaceZ, largura, altura);
  }

  private estaInimigoVisivelNaTela(
    x: number,
    yBase: number,
    z: number,
    alturaTotal: number,
    raioCorpo = 0.45,
  ): boolean {
    const cam = this.cameraFP.camera;
    cam.updateMatrixWorld();
    cam.getWorldPosition(this.tmpVisCamPos);
    const dx = x - this.tmpVisCamPos.x;
    const dz = z - this.tmpVisCamPos.z;
    const distHoriz = Math.hypot(dx, dz);
    const latX = distHoriz > 0.05 ? (-dz / distHoriz) * (raioCorpo * 0.85) : 0;
    const latZ = distHoriz > 0.05 ? (dx / distHoriz) * (raioCorpo * 0.85) : 0;
    const hTotal = Math.max(0.6, alturaTotal);
    const fracoes = [0.65, 0.95, 0.35, 1.05];
    const laterais = [0, -1, 1];
    // Em corpo a corpo bem próximo, inimigos baixos ficam na metade inferior da tela mesmo olhando reto
    const margemYInferior = distHoriz <= 2.6 ? 1.55 : 1.02;

    for (let i = 0; i < fracoes.length; i++) {
      for (let l = 0; l < laterais.length; l++) {
        const px = x + latX * laterais[l];
        const py = yBase + hTotal * fracoes[i];
        const pz = z + latZ * laterais[l];
        this.tmpVisPonto.set(px, py, pz);
        this.tmpVisProj.copy(this.tmpVisPonto).project(cam);
        if (
          !estaPontoProjetadoVisivelNaTela(
            this.tmpVisProj.x,
            this.tmpVisProj.y,
            this.tmpVisProj.z,
            margemYInferior,
          )
        ) {
          continue;
        }
        this.tmpVisDir.copy(this.tmpVisPonto).sub(this.tmpVisCamPos);
        const dist = this.tmpVisDir.length();
        if (dist <= 0.65) return true;
        this.tmpVisDir.divideScalar(dist);

        if (this.construcao.intersecarParedes(this.tmpVisCamPos, this.tmpVisDir, Math.max(0, dist - 0.35))) {
          continue;
        }

        let bloqueadoRelevo = false;
        for (let s = 1; s <= 4; s++) {
          const f = s * 0.2;
          const sx = this.tmpVisCamPos.x + (px - this.tmpVisCamPos.x) * f;
          const sy = this.tmpVisCamPos.y + (py - this.tmpVisCamPos.y) * f;
          const sz = this.tmpVisCamPos.z + (pz - this.tmpVisCamPos.z) * f;
          const am = this.amostrarMundoCriatura(sx, sz);
          if (am && !am.ehAgua && am.altura > sy + 0.65) {
            bloqueadoRelevo = true;
            break;
          }
        }
        if (!bloqueadoRelevo) return true;
      }
    }
    return false;
  }

  private tratarCliqueEsquerdoEspecial(
    clientX: number,
    clientY: number,
    usarCentro: boolean,
  ): boolean {
    if (!this.modoJogo || this.jogadorMorto || !this.mapaAtual) return false;

    // 1. Modo construção: escada vertical de parede OU estrutura linear (parede/plano/rampa)
    if (this.construcao.ativo) {
      const itemSel = this.itemModoConstrucao;
      if (itemSel === null) {
        // Nenhum item equipado nos atalhos de construção: nada a posicionar.
        return true;
      }
      if (ehEstacaoPosicionavel(itemSel)) {
        this.atualizarPreviewEstacao();
        const alvo = this.previewEstacaoAlvo;
        if (!alvo || !alvo.valido) return true;
        this.callbacks.onColocarEstacaoConstrucao?.(itemSel, {
          x: alvo.x,
          y: alvo.y,
          z: alvo.z,
          yaw: alvo.yaw,
        });
        this.emitirEstadoConstrucao();
        return true;
      }
      if (this.construcao.tipoAtual === 'escada_madeira_amarrada') {
        this.atualizarPreviewEscadaNaTela(clientX, clientY, usarCentro);
        const resEscada = this.construcao.colocarEscadaParede(() => {
          if (!this.callbacks.onConfirmarConstrucao) return true;
          return this.callbacks.onConfirmarConstrucao('escada_madeira_amarrada', 1);
        });
        if (resEscada.acao === 'construido' && resEscada.zona) {
          this.registrarZonasConstrucao([resEscada.zona]);
        }
        this.emitirEstadoConstrucao();
        return true;
      }
      const [gx, gz] = this.obterTileConstrucao(clientX, clientY, usarCentro);
      const metade = this.mapaAtual.tamanho * 0.5;
      const res = this.construcao.cliqueEsquerdo(
        gx,
        gz,
        metade,
        (sx, sz) => this.amostrarMundoCriatura(sx, sz)?.altura ?? 0,
        (qtdBlocos, tipo) => {
          if (!this.callbacks.onConfirmarConstrucao) return true;
          return this.callbacks.onConfirmarConstrucao(tipo, qtdBlocos);
        },
      );
      if (res.acao === 'construido') {
        if (res.chaveColisao && res.cilindros) {
          this.colisaoProps.registrarCilindros(res.chaveColisao, res.cilindros);
        }
        if (res.zonas && res.zonas.length > 0) {
          this.registrarZonasConstrucao(res.zonas);
        }
      }
      this.emitirEstadoConstrucao();
      return true;
    }

    // 1a. Interação com forjas de cobre/ferro posicionadas no mundo
    const alvosForja = this.forjas.obterAlvosRaycast();
    if (alvosForja.length > 0) {
      if (usarCentro) {
        this.ndcInteracao.set(0, 0);
      } else {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.ndcInteracao.set(
          ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
        );
      }
      this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
      const alvoForja = this.forjas.buscarForjaAlvo(this.raycasterInteracao, 4.6);
      if (alvoForja) {
        this.callbacks.onInteragirForja?.(alvoForja.id);
        return true;
      }
    }

    // 1a2. Interação com a Loja da vila (balcão/janela aberta)
    if (this.vila.ativa && this.vila.posicaoBalcaoLoja && this.vila.alvosInteracaoLoja.length > 0) {
      const b = this.vila.posicaoBalcaoLoja;
      const dlx = this.cameraFP.posicao.x - b.x;
      const dlz = this.cameraFP.posicao.z - b.z;
      if (dlx * dlx + dlz * dlz <= 5.2 * 5.2) {
        if (usarCentro) {
          this.ndcInteracao.set(0, 0);
        } else {
          const rect = this.renderer.domElement.getBoundingClientRect();
          this.ndcInteracao.set(
            ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
            -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
          );
        }
        this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
        this.raycasterInteracao.far = 5.4;
        const hitsLoja = this.raycasterInteracao.intersectObjects(this.vila.alvosInteracaoLoja, false);
        if (hitsLoja.length > 0 && !this.criaturas.estaVilaEmSacrificio('principal')) {
          this.callbacks.onInteragirLojaVila?.();
          return true;
        }
      }
    }

    // 1a-missao. Interação com NPC de Missão de Evento, aldeão da outra vila ou item perdido
    {
      if (usarCentro) {
        this.ndcInteracao.set(0, 0);
      } else {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.ndcInteracao.set(
          ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
        );
      }
      if (
        this.sinalCeu?.estaAtivo() &&
        this.sinalCeu.estaPertoDoAnjo(this.cameraFP.posicao.x, this.cameraFP.posicao.z, 5.5)
      ) {
        this.callbacks.onInteragirAnjo?.();
        return true;
      }
      this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
      const npcAlvo = this.criaturas.buscarNpcMissaoAlvo(
        this.raycasterInteracao.ray.origin,
        this.raycasterInteracao.ray.direction,
        4.6,
      );
      if (npcAlvo) {
        if (npcAlvo.tipo === 'vendedor_cidade') {
          this.callbacks.onInteragirLojaCidade?.(npcAlvo.cidadeId, npcAlvo.cidadeNome);
        } else if (npcAlvo.tipo === 'npc_ajudante') {
          if (!this.criaturas.estaVilaEmSacrificio(npcAlvo.vilaId)) {
            this.callbacks.onInteragirNpcAjudante?.(npcAlvo.vilaId, npcAlvo.ajudanteId);
          }
        } else if (npcAlvo.tipo === 'npc_agricultor') {
          if (!this.criaturas.estaVilaEmSacrificio(npcAlvo.vilaId)) {
            this.callbacks.onInteragirNpcAgricultor?.(npcAlvo.vilaId);
          }
        } else if (npcAlvo.tipo === 'mercador_amaldicoado') {
          this.callbacks.onInteragirMercadorAmaldicoado?.(npcAlvo.vilaId);
        } else if (npcAlvo.tipo === 'forasteiro_lobisomem') {
          this.callbacks.onInteragirForasteiroLobisomem?.(npcAlvo.vilaId);
        } else if (npcAlvo.tipo === 'npc_pista_lobisomem') {
          this.callbacks.onDescobrirPistaLobisomem?.('morador');
        } else if (npcAlvo.tipo === 'npc_necromante') {
          if (!this.criaturas.ehCasaNecromanteHostil(npcAlvo.casaId)) {
            this.callbacks.onInteragirNpcNecromante?.(npcAlvo.casaId);
          }
        } else if (npcAlvo.tipo === 'npc_escolta_missao') {
          if (npcAlvo.estado === 'esperando') {
            this.criaturas.iniciarSeguimentoNpcEscolta(npcAlvo.missaoId);
            for (let k = 0; k < this.escoltasMissaoPendentes.length; k++) {
              if (this.escoltasMissaoPendentes[k].missaoId === npcAlvo.missaoId) {
                this.escoltasMissaoPendentes[k].estado = 'seguindo';
              }
            }
            this.callbacks.onIniciarEscoltaMissao?.({
              vilaId: npcAlvo.vilaId,
              missaoId: npcAlvo.missaoId,
            });
          } else {
            this.callbacks.onAvisoColeta?.(
              `${npcAlvo.nome}: "Siga na frente! Precisamos chegar em ${npcAlvo.destinoNome}."`,
            );
          }
        } else if (npcAlvo.tipo === 'npc_missao_evento') {
          if (!this.criaturas.estaVilaEmSacrificio(npcAlvo.vilaId)) {
            this.callbacks.onInteragirNpcMissaoEvento?.(npcAlvo.vilaId);
          }
        } else {
          if (!this.criaturas.estaVilaEmSacrificio('outra')) {
            this.callbacks.onInteragirNpcOutraVila?.();
          }
        }
        return true;
      }
      if (this.pistasLobisomemAtivas.length > 0) {
        const pxJ = this.cameraFP.posicao.x;
        const pyJ = this.cameraFP.posicao.y;
        const pzJ = this.cameraFP.posicao.z;
        const dir = this.raycasterInteracao.ray.direction;
        let melhorPista: 'garras' | 'pelos' | null = null;
        let melhorDist = 4.2;
        for (const p of this.pistasLobisomemAtivas) {
          const rx = p.x - pxJ;
          const ry = p.y - pyJ;
          const rz = p.z - pzJ;
          const d = Math.hypot(rx, ry, rz);
          if (d <= melhorDist && d > 1e-4) {
            const dot = (rx * dir.x + ry * dir.y + rz * dir.z) / d;
            if (dot >= 0.82 || d <= 1.8) {
              melhorDist = d;
              melhorPista = p.pista;
            }
          }
        }
        if (melhorPista) {
          this.maoColetandoFP?.disparar();
          this.callbacks.onDescobrirPistaLobisomem?.(melhorPista);
          return true;
        }
      }
      if (
        this.itemPerdidoAtivo &&
        this.grupoItemPerdido.visible &&
        performance.now() >= this.combatePorAcertoAteMs
      ) {
        const ip = this.itemPerdidoAtivo;
        const distIp = Math.hypot(
          this.cameraFP.posicao.x - ip.sx,
          this.cameraFP.posicao.z - ip.sz,
        );
        if (distIp <= 4.0) {
          this.maoColetandoFP?.disparar();
          this.callbacks.onColetarItemPerdidoMissao?.();
          return true;
        }
      }
    }

        // 1b. Interação com fornos de tijolos simples posicionados no mundo
    const alvosForno = this.fornos.obterAlvosInteracao();
    if (alvosForno.length > 0) {
      if (usarCentro) {
        this.ndcInteracao.set(0, 0);
      } else {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.ndcInteracao.set(
          ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
        );
      }
      this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
      this.raycasterInteracao.far = 4.6;
      const hitsForno = this.raycasterInteracao.intersectObjects(alvosForno, false);
      if (hitsForno.length > 0) {
        const fornoId = hitsForno[0].object.userData.fornoId as string | undefined;
        if (fornoId) {
          this.callbacks.onInteragirForno?.(fornoId);
          return true;
        }
      }
    }

    // 2. Interação com saco de dormir, fogueira ou baú (inicial ou posicionado)
    if (this.acampamento.ativo || this.acampamento.temObjetosColocados()) {
      if (usarCentro) {
        this.ndcInteracao.set(0, 0);
      } else {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.ndcInteracao.set(
          ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
        );
      }
      this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
      this.raycasterInteracao.far = 4.2;
      const hits = this.raycasterInteracao.intersectObjects(
        this.acampamento.obterAlvosInteracao(),
        false,
      );
      if (hits.length > 0) {
        const tipo = hits[0].object.userData.interacao;
        if (tipo === 'bau_teste') {
          const bauId = (hits[0].object.userData.bauId as string | undefined) ?? 'inicial';
          const bauPos = this.acampamento.obterPosicaoBauPorId(bauId);
          if (bauPos) {
            const dbX = this.cameraFP.posicao.x - bauPos.x;
            const dbZ = this.cameraFP.posicao.z - bauPos.z;
            if (dbX * dbX + dbZ * dbZ <= 2.55 * 2.55) {
              this.callbacks.onInteragirBau?.(bauId);
              return true;
            }
          }
        }
        if (tipo === 'fogueira') {
          const fogueiraId = (hits[0].object.userData.fogueiraId as string | undefined) ?? 'inicial';
          const fogPos = this.acampamento.obterPosicaoFogueiraPorId(fogueiraId);
          if (fogPos) {
            const dfX = this.cameraFP.posicao.x - fogPos.x;
            const dfZ = this.cameraFP.posicao.z - fogPos.z;
            if (dfX * dfX + dfZ * dfZ <= 2.65 * 2.65) {
              this.callbacks.onInteragirFogueira?.(fogueiraId, this.obterEstadoFogueira(fogueiraId));
              return true;
            }
          }
        }
        if (tipo === 'saco_dormir') {
          const sacoId = (hits[0].object.userData.sacoId as string | undefined) ?? 'inicial';
          const sacoPos = this.acampamento.obterPosicaoSacoPorId(sacoId);
          if (sacoPos) {
            const dsX = this.cameraFP.posicao.x - sacoPos.x;
            const dsZ = this.cameraFP.posicao.z - sacoPos.z;
            if (dsX * dsX + dsZ * dsZ <= 2.45 * 2.45) {
              this.callbacks.onInteragirSacoDormir?.(sacoId);
              return true;
            }
          }
        }
        if (tipo === 'casa_dormir') {
          const casaId = (hits[0].object.userData.casaId as string | undefined) ?? '';
          const portaPos = casaId ? this.acampamento.obterPosicaoPortaCasaPorId(casaId) : null;
          if (portaPos) {
            const dcX = this.cameraFP.posicao.x - portaPos.x;
            const dcZ = this.cameraFP.posicao.z - portaPos.z;
            if (dcX * dcX + dcZ * dcZ <= 2.65 * 2.65) {
              this.callbacks.onInteragirCasaDormir?.(casaId);
              return true;
            }
          }
        }
        if (tipo === 'tenda_dormir') {
          const tendaId = (hits[0].object.userData.tendaId as string | undefined) ?? '';
          const tendaPos = tendaId ? this.acampamento.obterPosicaoTendaPorId(tendaId) : null;
          if (tendaPos) {
            const dtX = this.cameraFP.posicao.x - tendaPos.x;
            const dtZ = this.cameraFP.posicao.z - tendaPos.z;
            if (dtX * dtX + dtZ * dtZ <= 3.35 * 3.35) {
              this.callbacks.onInteragirTendaDormir?.(tendaId);
              return true;
            }
          }
        }
        if (tipo === 'gaiola_grande') {
          const gaiolaId = (hits[0].object.userData.gaiolaId as string | undefined) ?? '';
          const gaiolaPos = gaiolaId ? this.acampamento.obterPosicaoGaiolaPorId(gaiolaId) : null;
          const gaiolaEst = gaiolaId ? this.gaiolasEstado.get(gaiolaId) : null;
          if (gaiolaPos && gaiolaEst) {
            const dgX = this.cameraFP.posicao.x - gaiolaPos.x;
            const dgZ = this.cameraFP.posicao.z - gaiolaPos.z;
            if (dgX * dgX + dgZ * dgZ <= 3.25 * 3.25) {
              this.callbacks.onInteragirGaiola?.({ ...gaiolaEst });
              return true;
            }
          }
        }
      }
    }

    if (usarCentro) {
      this.ndcInteracao.set(0, 0);
    } else {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndcInteracao.set(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
    }
    const bauRuinaClique = this.buscarBauRuinaNaMira();
    if (bauRuinaClique) {
      this.callbacks.onInteragirBau?.(bauRuinaClique);
      return true;
    }

    // 2a-anjo. Interação com o Anjo do Sinal no Céu
    {
      const meshAnjo = this.sinalCeu?.obterMeshInteracao();
      if (meshAnjo) {
        this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
        this.raycasterInteracao.far = 6.0;
        const hitsAnjo = this.raycasterInteracao.intersectObject(meshAnjo, false);
        if (hitsAnjo.length > 0) {
          this.callbacks.onInteragirAnjo?.();
          return true;
        }
      }
    }

    // 2a-placas. Placas de aviso e esqueletos caídos das zonas de perigo
    {
      const alvosPerigo = this.placasPerigo.obterMeshesInterativos();
      if (alvosPerigo.length > 0) {
        this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
        this.raycasterInteracao.far = 4.8;
        const hitsPerigo = this.raycasterInteracao.intersectObjects(
          alvosPerigo as THREE.Object3D[],
          false,
        );
        if (hitsPerigo.length > 0) {
          const ud = hitsPerigo[0].object.userData as {
            tipoInteracaoPerigo?: 'placa' | 'esqueleto';
            placaPerigo?: PlacaZonaPerigo;
          };
          if (ud.placaPerigo && ud.tipoInteracaoPerigo === 'placa') {
            this.callbacks.onLerPlacaPerigo?.(ud.placaPerigo);
            return true;
          }
          if (
            ud.placaPerigo &&
            ud.tipoInteracaoPerigo === 'esqueleto' &&
            !this.placasPerigo.jaColetado(ud.placaPerigo.id)
          ) {
            const coletou = this.callbacks.onColetarEsqueletoPerigo?.(ud.placaPerigo) ?? false;
            if (coletou) {
              this.placasPerigo.marcarColetado(ud.placaPerigo.id);
            }
            return true;
          }
        }
      }
    }

    // 2a-combate. Em combate com inimigo por perto, o clique ataca em vez de coletar
    // (itens do chão, mato, árvores/rochas/arbustos e terra com pá).
    const emCombateClique =
      decidirAcaoCliquePrincipal(true, this.estaEmCombateComInimigoProximo()) === 'atacar';

    // 2b. Coleta manual de recursos simples no chão (pedregulho, graveto ou grama)
    if (usarCentro) {
      this.ndcInteracao.set(0, 0);
    } else {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndcInteracao.set(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
    }
    this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
    const raioOrig = this.raycasterInteracao.ray.origin;
    const raioDir = this.raycasterInteracao.ray.direction;

    // 2a-corda. Laçar animal não-hostil, prender em árvore/cerca/parede/rocha, abrir menu do cavalo ou desamarrar
    {
      const alvoPassivo = this.criaturas.buscarPassivoAlvo(raioOrig, raioDir, 4.2);
      const cavaloInteragivel =
        alvoPassivo?.tipo === 'cavalo' &&
        (alvoPassivo.amarrado || alvoPassivo.cavaloDomado || alvoPassivo.cavaloSelado);
      if (cavaloInteragivel && alvoPassivo) {
        const estadoCav = this.criaturas.obterEstadoCavalo(alvoPassivo.uid);
        if (estadoCav) {
          this.callbacks.onInteragirCavalo?.(estadoCav);
          this.ultimoCheckMiraMs = 0;
          return true;
        }
      }
      if (
        alvoPassivo?.amarrado &&
        (!this.armaEquipadaAtual || this.armaEquipadaAtual === 'corda')
      ) {
        const resSoltar = this.criaturas.desamarrarAnimal(alvoPassivo.uid);
        if (resSoltar.ok) {
          this.maoColetandoFP?.disparar();
          this.callbacks.onDevolverCordaDesamarrada?.();
          this.callbacks.onAvisoColeta?.(`${resSoltar.nome} solto(a) da corda.`);
          this.ultimoCheckMiraMs = 0;
          return true;
        }
      }
      if (this.armaEquipadaAtual === 'corda') {
        const lacado = this.criaturas.obterAnimalLacadoPeloJogador();
        if (lacado) {
          const destinoCorda = this.buscarDestinoAmarrarCorda(raioOrig, raioDir);
          if (destinoCorda) {
            const resPrender = this.criaturas.prenderAnimalLacadoEm(
              destinoCorda.x,
              destinoCorda.y,
              destinoCorda.z,
            );
            if (resPrender.ok) {
              this.maoColetandoFP?.disparar();
              this.callbacks.onConsumirCordaEquipada?.();
              const rotuloDestino =
                destinoCorda.destino === 'cerca'
                  ? 'na cerca da vila'
                  : destinoCorda.destino === 'construcao'
                    ? 'na construção'
                    : destinoCorda.destino === 'rocha'
                      ? 'na rocha'
                      : destinoCorda.destino === 'objeto'
                        ? 'no apoio'
                        : 'na árvore';
              this.callbacks.onAvisoColeta?.(`${resPrender.nome} preso(a) ${rotuloDestino}!`);
              this.ultimoCheckMiraMs = 0;
              return true;
            }
          }
        }
        if (alvoPassivo && !alvoPassivo.amarrado) {
          if (alvoPassivo.lacado) {
            this.criaturas.soltarLacoJogador();
            this.callbacks.onAvisoColeta?.(`Você soltou ${alvoPassivo.nome}.`);
            this.ultimoCheckMiraMs = 0;
            return true;
          }
          const resLaco = this.criaturas.lacarAnimalPeloJogador(alvoPassivo.uid);
          if (resLaco.ok) {
            this.maoColetandoFP?.disparar();
            this.callbacks.onAvisoColeta?.(
              `${resLaco.nome} laçado(a)! Clique em uma árvore, cerca, rocha ou parede para prender.`,
            );
            this.ultimoCheckMiraMs = 0;
            return true;
          }
        }
      }
    }

    const alvoDrop = emCombateClique ? null : this.recursosChao.buscarDropAlvo(raioOrig, raioDir, 4.2);
    if (alvoDrop) {
      const aceito = this.callbacks.onColetarDrop
        ? this.callbacks.onColetarDrop(alvoDrop.itemId, alvoDrop.quantidade)
        : true;
      if (aceito) {
        this.maoColetandoFP?.disparar();
        this.recursosChao.coletarDrop(alvoDrop.id);
        this.ultimoCheckMiraMs = 0;
      }
      return true;
    }

    const alvoPeixeMorto = emCombateClique ? null : this.peixes.buscarPeixeMortoAlvo(raioOrig, raioDir, 4.4);
    if (alvoPeixeMorto) {
      const aceito = this.callbacks.onColetarPeixeMorto
        ? this.callbacks.onColetarPeixeMorto(alvoPeixeMorto.quantidadePeixe)
        : true;
      if (aceito) {
        this.maoColetandoFP?.disparar();
        this.peixes.coletarPeixeMorto(alvoPeixeMorto.id);
        this.ultimoCheckMiraMs = 0;
      }
      return true;
    }

    // 2b-veg. Colheita de vegetais maduros nas hortas das vilas ou vegetais selvagens raros
    if (!emCombateClique) {
      const alvosVegVila = this.obterTodosAlvosColheitaVilas();
      if (alvosVegVila.length > 0) {
        this.raycasterInteracao.far = 4.2;
        const hitsVeg = this.raycasterInteracao.intersectObjects(alvosVegVila, false);
        if (hitsVeg.length > 0) {
          const ud = hitsVeg[0].object.userData as {
            vilaId: string;
            plantacaoId: string;
            celulaIdx: number;
            cultura: TipoItemId;
          };
          const aceito = this.callbacks.onColherCulturaVila
            ? this.callbacks.onColherCulturaVila(ud.vilaId, ud.plantacaoId, ud.celulaIdx, ud.cultura)
            : true;
          if (aceito) {
            this.maoColetandoFP?.disparar();
            this.ultimoCheckMiraMs = 0;
          }
          return true;
        }
      }

      if (this.culturasSelvagens.size > 0) {
        const hitsSelv = this.raycasterInteracao.intersectObjects(
          Array.from(this.culturasSelvagens.values(), (v) => v.hit),
          false,
        );
        if (hitsSelv.length > 0) {
          const ud = hitsSelv[0].object.userData as { key: string; cultura: TipoItemId };
          const aceito = this.callbacks.onColherCulturaSelvagem
            ? this.callbacks.onColherCulturaSelvagem(ud.cultura)
            : true;
          if (aceito) {
            this.maoColetandoFP?.disparar();
            this.removerCulturaSelvagem(ud.key, true);
            this.ultimoCheckMiraMs = 0;
          }
          return true;
        }
      }
    }

    const permitirMineracaoCaverna =
      emCombateClique &&
      this.estaEmCavernaAtual() &&
      !temInimigoAmeacaDiretaMineracao(
        this.cameraFP.posicao.x,
        this.cameraFP.posicao.y - 1.65,
        this.cameraFP.posicao.z,
        raioDir.x,
        raioDir.z,
        this.criaturas.listarHostisParaCombate(),
      );
    const alvoNodoBruto =
      !emCombateClique || permitirMineracaoCaverna
        ? this.nodosColeta.buscarNodoAlvoComDistancia(raioOrig, raioDir, 4.3)
        : null;
    const alvoNodoRes =
      !emCombateClique || (alvoNodoBruto && this.ehNodoMineralMineravel(alvoNodoBruto.nodo.tipo))
        ? alvoNodoBruto
        : null;
    const alvoRec = emCombateClique ? null : this.recursosChao.buscarRecursoAlvo(raioOrig, raioDir, 4.2);
    const alvoGrama = emCombateClique ? null : this.coberturaGrama.buscarGramaAlvo(raioOrig, raioDir, 3.8);
    const alvoEscolhido = emCombateClique
      ? (alvoNodoRes ? 'nodo' : null)
      : selecionarAlvoInteracaoColeta({
          ferramentaEquipada: this.armaEquipadaAtual,
          distRecurso: alvoRec?.dist ?? null,
          distGrama: alvoGrama?.dist ?? null,
          nodoTipo: alvoNodoRes?.nodo.tipo ?? null,
          distNodo: alvoNodoRes?.dist ?? null,
        });

    if (alvoEscolhido === 'recurso' && alvoRec) {
      const aceito = this.callbacks.onColetarRecursoChao
        ? this.callbacks.onColetarRecursoChao(alvoRec.subtipo)
        : true;
      if (aceito) {
        this.maoColetandoFP?.disparar();
        this.recursosChao.coletarRecurso(alvoRec.id);
        this.ultimoCheckMiraMs = 0;
      }
      return true;
    }

    if (alvoEscolhido === 'grama' && alvoGrama) {
      const aceito = this.callbacks.onColetarGrama
        ? this.callbacks.onColetarGrama()
        : true;
      if (aceito) {
        this.maoColetandoFP?.disparar();
        this.coberturaGrama.coletarGrama(alvoGrama.id);
        this.ultimoCheckMiraMs = 0;
      }
      return true;
    }

    // 2c. Coleta ativa em árvores, rochas grandes, veios de minério, pedras soltas, ervas, juncos e arbustos
    const alvoNodo = alvoEscolhido === 'nodo' ? (alvoNodoRes?.nodo ?? null) : null;
    if (alvoNodo) {
      const agoraMs = performance.now();
      const paramsArma = obterParametrosAtaqueArma(this.armaEquipadaAtual);
      if (agoraMs < this.proxAtaquePermitidoMs) {
        return true;
      }
      const aval = avaliarColetaNodo(alvoNodo.tipo, this.armaEquipadaAtual);
      if (aval.danoJogador > 0) {
        this.aplicarDanoJogadorSeNaoImune(aval.danoJogador, aval.causaDano ?? 'Arbusto com espinhos');
        if (aval.aviso) this.callbacks.onAvisoColeta?.(aval.aviso);
        this.projeteis.emitirImpacto(alvoNodo.x, alvoNodo.y + 0.55, alvoNodo.z, 0xd93848, 8);
        return true;
      }
      if (!aval.permitido) {
        if (aval.aviso) this.callbacks.onAvisoColeta?.(aval.aviso);
        return true;
      }
      if (this.callbacks.onVerificarEspacoNodo) {
        const extrasPreview = obterExtrasVisuaisArvore(
          alvoNodo.tipo,
          alvoNodo.x - alvoNodo.offsetX,
          alvoNodo.z - alvoNodo.offsetZ,
        );
        const dropsPreview = calcularDropsColetaNodo(alvoNodo.tipo, this.armaEquipadaAtual, 0.5, extrasPreview);
        if (!this.callbacks.onVerificarEspacoNodo(dropsPreview)) {
          this.proxAtaquePermitidoMs = agoraMs + 320;
          return true;
        }
      }
      const custoNodo = custoEnergiaComBuffSopaRoxa(
        paramsArma.custoEnergia,
        this.buffSopaRoxaAtivo,
        classificarTrabalhoNodo(alvoNodo.tipo),
      );
      if (!this.cameraFP.consumirEnergia(custoNodo)) {
        this.callbacks.onAvisoColeta?.('Sem energia! Coma ou descanse para agir.');
        return true;
      }
      const velColeta = this.bonusHabilidades
        ? calcularMultVelocidadeColeta(this.bonusHabilidades, this.armaEquipadaAtual)
        : 1;
      this.proxAtaquePermitidoMs = agoraMs + (paramsArma.cooldownSeg * 1000) / velColeta;
      const catNodo = obterInfoNodoColeta(alvoNodo.tipo)?.categoria;
      const ehColetaManualSempre =
        catNodo === 'cogumelo' || catNodo === 'pedra_mao' || catNodo === 'erva_medicinal';
      const ehColetaFoiceOuMao =
        catNodo === 'moita' ||
        catNodo === 'moita_frutas' ||
        catNodo === 'moita_espinhos' ||
        catNodo === 'junco';
      const ehMoitaOuCogumelo = ehColetaManualSempre || ehColetaFoiceOuMao;
      const usaFoice = ehFoice(this.armaEquipadaAtual);
      const usarMaoColeta =
        !this.armaEquipadaAtual ||
        ehColetaManualSempre ||
        (ehColetaFoiceOuMao && !usaFoice);

      let animOk = false;
      if (usarMaoColeta) {
        this.maoColetandoFP?.disparar();
        animOk = true;
      } else {
        animOk = this.armaFP.dispararAtaque(velColeta);
      }

      if (animOk) {
        // Durabilidade só gasta quando uma ferramenta foi de fato usada em um recurso válido
        if (!usarMaoColeta && this.armaEquipadaAtual) this.callbacks.onAtaqueArma?.();

        const corPart =
          alvoNodo.tipo === 'veio_cobre'
            ? 0xf07822
            : alvoNodo.tipo === 'veio_ouro'
              ? 0xffd54f
              : alvoNodo.tipo === 'veio_prata'
                ? 0xeef5ff
                : alvoNodo.tipo === 'veio_ferro'
                  ? 0x8ba1bf
                  : alvoNodo.tipo === 'veio_carvao'
                    ? 0x22262e
                    : alvoNodo.tipo === 'cristal_sombrio'
                      ? 0xc084fc
                      : ehMoitaOuCogumelo
                        ? 0x52a84c
                        : 0xb88652;
        const ehMetal =
          alvoNodo.tipo === 'veio_cobre' ||
          alvoNodo.tipo === 'veio_ferro' ||
          alvoNodo.tipo === 'veio_prata' ||
          alvoNodo.tipo === 'veio_ouro' ||
          alvoNodo.tipo === 'veio_minerio';

        // Sincroniza impacto (som + rachadura), faíscas pós-colisão e coleta ao término da animação
        const tempoImpacto = (usarMaoColeta ? 0.30 : usaFoice ? 0.40 : 0.38) / velColeta;
        const tempoFaisca = tempoImpacto + 0.04 / velColeta;
        const tempoFim = (usarMaoColeta ? 0.65 : usaFoice ? 0.76 : 0.72) / velColeta;

        // Evita acumular múltiplos golpes pendentes caso o golpe anterior já esteja derrubando o nodo
        const jaTemFatal = this.golpesPendentes.some((g) => g.nodoId === alvoNodo.id && g.esgotou);
        if (!jaTemFatal) {
          this.golpesPendentes.push({
            nodoId: alvoNodo.id,
            tipo: alvoNodo.tipo,
            arma: usarMaoColeta ? null : this.armaEquipadaAtual,
            danoAoNodo: aval.danoAoNodo,
            x: alvoNodo.x,
            y: alvoNodo.y + Math.min(1.1, alvoNodo.altura * 0.45),
            z: alvoNodo.z,
            decorrido: 0,
            tempoImpacto,
            tempoFaisca,
            tempoFim,
            impactoFeito: false,
            faiscaFeita: false,
            esgotou: false,
            corPart,
            ehMetal,
          });
        }
        this.ultimoCheckMiraMs = 0;
      }
      return true;
    }

    // 3. Coleta de argila/terra seca ou areia (deserto) com a pá
    if (!emCombateClique && ehPa(this.armaEquipadaAtual)) {
      const tileTerra = this.obterTileTerraAlcancavel(clientX, clientY, usarCentro);
      if (tileTerra) {
        const agoraMs = performance.now();
        const paramsPa = obterParametrosAtaqueArma(this.armaEquipadaAtual ?? 'pa_madeira');
        if (agoraMs < this.proxAtaquePermitidoMs) return true;
        if (!this.cameraFP.consumirEnergia(paramsPa.custoEnergia)) {
          this.callbacks.onAvisoColeta?.('Sem energia! Coma ou descanse para agir.');
          return true;
        }
        const velPa = this.bonusHabilidades?.coletaVelMult ?? 1;
        this.proxAtaquePermitidoMs = agoraMs + (paramsPa.cooldownSeg * 1000) / velPa;
        if (this.armaFP.dispararAtaque(velPa)) {
          this.callbacks.onAtaqueArma?.();
          this.callbacks.onColetarTerra?.(tileTerra.gx, tileTerra.gz, tileTerra.tipoColeta);
        }
        return true;
      }
    }

    // 3b. Vara de pesca simples: lança/recolhe boia em tile de água (até 3 tiles) com peixe vivo
    if (!emCombateClique && this.armaEquipadaAtual === 'vara_pesca_simples') {
      if (this.pescaAtiva) {
        this.cancelarPesca('Pesca cancelada.');
        return true;
      }
      const alvoAgua = this.obterTileAguaAlcancavel(clientX, clientY, usarCentro);
      if (!alvoAgua) {
        this.callbacks.onAvisoColeta?.('Aponte para um tile de água a até 3 tiles.');
        return true;
      }
      const m = this.mapaAtual;
      if (!m) return true;
      const metade = m.tamanho * 0.5;
      if (!this.peixes.temPeixeVivoNoTile(alvoAgua.gx, alvoAgua.gz, metade)) {
        this.callbacks.onAvisoColeta?.('Nenhum peixe nadando neste tile!');
        return true;
      }
      const agoraMs = performance.now();
      const paramsVara = obterParametrosAtaqueArma('vara_pesca_simples');
      if (agoraMs < this.proxAtaquePermitidoMs) return true;
      if (!this.cameraFP.consumirEnergia(paramsVara.custoEnergia)) {
        this.callbacks.onAvisoColeta?.('Sem energia! Coma ou descanse para pescar.');
        return true;
      }
      this.proxAtaquePermitidoMs = agoraMs + paramsVara.cooldownSeg * 1000;
      const comMinhoca = this.buffMinhocaAtivo;
      const chance = chanceInicialPesca(comMinhoca);
      this.pescaAtiva = {
        gx: alvoAgua.gx,
        gz: alvoAgua.gz,
        cx: alvoAgua.cx,
        cz: alvoAgua.cz,
        nivelAgua: alvoAgua.nivelAgua,
        origemX: this.cameraFP.posicao.x,
        origemZ: this.cameraFP.posicao.z,
        timerSeg: 0,
        chance,
        comMinhoca,
      };
      this.boiaPesca.mostrar(alvoAgua.cx, alvoAgua.nivelAgua, alvoAgua.cz);
      this.armaFP.dispararAtaque();
      this.armaFP.definirPescaAtiva(true);
      this.projeteis.emitirImpacto(alvoAgua.cx, alvoAgua.nivelAgua + 0.03, alvoAgua.cz, 0x9bdaf5, 8);
      this.callbacks.onEstadoPescaChange?.({ ativo: true, chance, comMinhoca });
      this.ultimoCheckMiraMs = 0;
      return true;
    }

    // 4. Golpe / disparo com a arma equipada em primeira pessoa (ou soco desarmado se houver inimigo à frente)
    const agoraMs = performance.now();
    const paramsArma = obterParametrosAtaqueArma(this.armaEquipadaAtual);
    if (agoraMs < this.proxAtaquePermitidoMs) {
      return true;
    }

    if (this.armaEquipadaAtual) {
      const arma = this.armaEquipadaAtual;
      const defArma = CATALOGO_ITENS[arma];
      const ehNoite = this.ceu.estado.fatorNoite >= 0.5;
      const dano = calcularDanoComAdorno(
        1 + (defArma?.danoBonus ?? 0),
        this.adornoEquipadoId,
        ehNoite,
      );
      const ehArco = arma === 'arco_simples' || arma === 'arco_ferro';

      if (ehArco) {
        const temFlecha = this.callbacks.onVerificarFlecha ? this.callbacks.onVerificarFlecha() : true;
        if (!temFlecha) {
          this.callbacks.onAvisoColeta?.('Sem flechas! Fabrique flechas na Mesa de Artesanato.');
          return true;
        }
        const custoEfArco =
          paramsArma.custoEnergia *
          this.custoEnergiaClimaMult *
          (this.bonusHabilidades?.energiaCustoMult ?? 1);
        const temEnergia = this.cameraFP.obterEnergia() >= custoEfArco;
        if (!temEnergia) {
          this.callbacks.onAvisoColeta?.('Sem energia! Coma ou descanse para puxar o arco.');
          return true;
        }
        this.estadoArco = iniciarPuxadaArco(this.estadoArco, arma, temFlecha, temEnergia);
        this.armaFP.definirTensaoArco(this.estadoArco.tensao);
        if (Math.abs(this.estadoArco.tensao - this.ultimaTensaoArcoEmitida) > 0.01) {
          this.ultimaTensaoArcoEmitida = this.estadoArco.tensao;
          this.callbacks.onTensaoArcoChange?.(this.estadoArco.tensao);
        }
        return true;
      }

      if (arma === 'tesoura_la') {
        this.cameraFP.camera.getWorldPosition(this.tmpOrigCombate);
        this.cameraFP.camera.getWorldDirection(this.tmpDirCombate);
        const alvoOvelha = this.criaturas.buscarOvelhaAlvo(this.tmpOrigCombate, this.tmpDirCombate, 3.8);
        if (alvoOvelha) {
          if (!this.armaFP.podeDispararAtaque()) return true;
          this.proxAtaquePermitidoMs = agoraMs + 420;
          this.armaFP.dispararAtaque();
          if (!alvoOvelha.comLa) {
            this.callbacks.onAvisoColeta?.('Essa ovelha ainda está sem lã. Aguarde a lã crescer.');
            return true;
          }
          const res = this.criaturas.tosquiarOvelha(alvoOvelha.uid, this.horasDecorridasMundo);
          if (res.ok) {
            this.projeteis.emitirImpacto(res.x, res.y + 0.65, res.z, 0xf4efe4, 14);
            this.callbacks.onTosquiarOvelha?.(res.qtdLa);
          }
          return true;
        }
      }

      if (arma === 'corda') {
        return true;
      }

      if (!this.armaFP.podeDispararAtaque()) {
        return true;
      }
      let custoAtaque =
        this.encantoArmaAtiva === 'encantamento_sereno'
          ? Math.max(1, Math.round(paramsArma.custoEnergia * 0.8))
          : paramsArma.custoEnergia;
      if (this.descontoAtaqueCulinaria) {
        custoAtaque = Math.max(1, Math.round(custoAtaque * 0.7));
      }
      const cooldownAtaque =
        this.encantoArmaAtiva === 'encantamento_veloz'
          ? paramsArma.cooldownSeg * 0.75
          : paramsArma.cooldownSeg;
      if (!this.cameraFP.consumirEnergia(custoAtaque)) {
        this.callbacks.onAvisoColeta?.('Sem energia! Coma ou descanse para atacar.');
        return true;
      }
      this.proxAtaquePermitidoMs = agoraMs + cooldownAtaque * 1000;

      if (this.armaFP.dispararAtaque()) {
        const ehLanca = arma.startsWith('lanca_');
        const temAlcance = Boolean(defArma?.aplicacoes?.some((a) => a.tipo === 'alcance'));
        const alcance = ehLanca ? 3.5 : temAlcance ? 3.2 : 2.3;
        const ehEstocada = ehLanca || arma === 'adaga' || arma === 'adaga_ferro';
        const raioGolpe = ehEstocada ? 0.25 : 0.34;
        const tempoImpacto = ehLanca ? 0.22 : arma === 'adaga' || arma === 'adaga_ferro' ? 0.19 : 0.24;
        const danoComBuff = dano + this.bonusDanoForca;
        const danoEncanto =
          this.encantoArmaAtiva === 'encantamento_sombrio'
            ? Math.max(1, Math.round(danoComBuff * 1.4))
            : danoComBuff;
        const ehNoite = this.hora < 6 || this.hora >= 18;
        const multEspadaLunar = arma === 'espada_lunar' && ehNoite ? 2 : 1;
        const multHabsCorpo =
          (this.bonusHabilidades?.danoCorpoMult ?? 1) *
          (this.bonusHabilidades?.danoGlobalMult ?? 1) *
          this.multDanoBencao *
          this.obterMultCombateDinamico(true);
        const danoFinal =
          this.multDanoCulinaria !== 1 || multEspadaLunar !== 1 || multHabsCorpo !== 1
            ? Math.max(
                1,
                Math.round(danoEncanto * this.multDanoCulinaria * multEspadaLunar * multHabsCorpo),
              )
            : danoEncanto;
        this.ataquesCorpoACorpoPendentes.push({
          arma,
          ehLanca,
          alcance,
          raioGolpe,
          dano: danoFinal,
          forcaEmpurrao: 8.0,
          decorrido: 0,
          tempoImpacto,
        });
      }
      return true;
    }

    // Soco desarmado: só dispara se houver criatura no alcance E energia/animação disponíveis (nunca anima ou pisca sem executar!)
    this.cameraFP.camera.getWorldPosition(this.tmpOrigCombate);
    this.cameraFP.camera.getWorldDirection(this.tmpDirCombate);
    const temAlvoMao = this.criaturas.temCriaturaAlcancavelNoGolpe(
      this.tmpOrigCombate,
      this.tmpDirCombate,
      2.2,
      0.25,
    );
    if (temAlvoMao) {
      if (!this.armaFP.podeDispararColetaMao()) {
        return true;
      }
      if (!this.cameraFP.consumirEnergia(paramsArma.custoEnergia)) {
        this.callbacks.onAvisoColeta?.('Sem energia! Coma ou descanse para atacar.');
        return true;
      }
      this.proxAtaquePermitidoMs = agoraMs + paramsArma.cooldownSeg * 1000;
      if (this.armaFP.dispararColetaMao()) {
        const danoSoco = Math.max(
          1,
          Math.round(this.multDanoCulinaria * this.obterMultCombateDinamico(true)),
        );
        this.ataquesCorpoACorpoPendentes.push({
          arma: null,
          ehLanca: false,
          alcance: 2.2,
          raioGolpe: 0.25,
          dano: danoSoco,
          forcaEmpurrao: 6.0,
          decorrido: 0,
          tempoImpacto: 0.18,
        });
      }
      return true;
    }

    return false;
  }

  private processarAcertosCombate(acertos: ResultadoAtaque[]): void {
    if (acertos.length > 0) {
      this.combatePorAcertoAteMs = performance.now() + 3000;
      this.ultimoCheckMiraMs = 0;
    }
    for (let i = 0; i < acertos.length; i++) {
      const r = acertos[i];
      if (!r.morreu && this.encantoArmaAtiva) {
        if (this.encantoArmaAtiva === 'encantamento_igneo') {
          this.criaturas.aplicarEfeitoMagicoEmRaio(r.x, r.z, 0.8, 0, { queimaSeg: 3 });
        } else if (this.encantoArmaAtiva === 'encantamento_gelido') {
          this.criaturas.aplicarEfeitoMagicoEmRaio(r.x, r.z, 0.8, 0, { lentoSeg: 4 });
        } else if (this.encantoArmaAtiva === 'encantamento_venenoso') {
          this.criaturas.aplicarEfeitoMagicoEmRaio(r.x, r.z, 0.8, 0, { venenoSeg: 5 });
        }
      }
      this.projeteis.emitirImpacto(r.x, r.y + 0.9, r.z, r.morreu ? 0xfbbf24 : 0xff6b5a, r.morreu ? 11 : 9);
      if (!r.morreu) {
        const dist = Math.hypot(r.x - this.cameraFP.posicao.x, r.z - this.cameraFP.posicao.z);
        this.callbacks.onSomCriatura?.({
          fase: 'combate',
          tipo: r.tipo,
          uid: r.uid,
          x: r.x,
          z: r.z,
          distancia: dist,
        });
      }
    }
    this.callbacks.onAcertoCriatura?.(acertos);
  }

  private atualizarProjeteis(dt: number): void {
    this.projeteis.atualizarParticulas(dt);
    const flechas = this.projeteis.flechas;
    const gravidade = 14.0;
    const tempoMax = 6.0;
    const dirSeg = this.tmpDirCombate;

    for (let i = flechas.length - 1; i >= 0; i--) {
      const f = flechas[i];
      f.tempoVida += dt;
      if (f.tempoVida >= tempoMax) {
        this.projeteis.removerFlecha(i);
        continue;
      }

      f.posAnt.copy(f.pos);
      f.vel.y -= gravidade * dt;
      f.pos.addScaledVector(f.vel, dt);

      dirSeg.subVectors(f.pos, f.posAnt);
      const distSeg = dirSeg.length();
      let impactoParede: THREE.Vector3 | null = null;
      if (distSeg > 1e-4) {
        dirSeg.multiplyScalar(1 / distSeg);
        impactoParede = this.construcao.intersecarParedes(f.posAnt, dirSeg, distSeg);
      }

      const cavHitFlecha = this.streaming.consultarCavernaGlobal(
        f.pos.x - this.offsetCenaX,
        f.posAnt.y,
        f.pos.z - this.offsetCenaZ,
      );
      const impactoCavFlecha = avaliarImpactoProjetilCaverna({
        cav: cavHitFlecha,
        posAntY: f.posAnt.y,
        posAtualY: f.pos.y,
        entradaCavernaU: ENTRADA_CAVERNA_U,
      });
      const distCavFlecha = impactoCavFlecha ? Math.max(0.05, impactoCavFlecha.t * distSeg) : Infinity;

      // 1. Impacto em criatura (se não houver parede/rocha mais próxima no mesmo segmento)
      const acerto = this.criaturas.atingirCriaturaPorProjetil(
        f.posAnt,
        f.pos,
        0.25,
        f.dano,
        f.atingidosUids,
      );
      if (acerto) {
        const distCriatura = Math.hypot(acerto.x - f.posAnt.x, acerto.z - f.posAnt.z);
        const distParede = impactoParede ? impactoParede.distanceTo(f.posAnt) : Infinity;
        const distBloqueio = Math.min(distParede, distCavFlecha);
        if (distCriatura <= distBloqueio + 0.5) {
          f.atingidosUids.push(acerto.uid);
          this.processarAcertosCombate([acerto]);
          if (f.perfuracoesRestantes > 0) {
            f.perfuracoesRestantes -= 1;
          } else {
            this.projeteis.removerFlecha(i);
            continue;
          }
        }
      }

      // 1b. Impacto exato em peixe nadando (flecha também alerta todos os outros peixes da água)
      const acertoPeixe = this.peixes.atingirPeixePorProjetil(f.posAnt, f.pos, f.dano);
      if (acertoPeixe) {
        const distPeixe = Math.hypot(acertoPeixe.x - f.posAnt.x, acertoPeixe.z - f.posAnt.z);
        const distParede = impactoParede ? impactoParede.distanceTo(f.posAnt) : Infinity;
        if (distPeixe <= Math.min(distParede, distCavFlecha) + 0.08) {
          this.projeteis.emitirImpacto(acertoPeixe.x, acertoPeixe.nivelAgua - 0.02, acertoPeixe.z, 0x9bdaf5, 12);
          this.projeteis.removerFlecha(i);
          continue;
        }
      }

      // 2. Impacto em parede construída ou teto/rocha de caverna
      if (impactoParede) {
        this.projeteis.emitirImpacto(impactoParede.x, impactoParede.y, impactoParede.z, 0xd6c7b2, 7);
        this.projeteis.removerFlecha(i);
        continue;
      }
      if (impactoCavFlecha) {
        const ix = f.posAnt.x + (f.pos.x - f.posAnt.x) * impactoCavFlecha.t;
        const iy = f.posAnt.y + (f.pos.y - f.posAnt.y) * impactoCavFlecha.t;
        const iz = f.posAnt.z + (f.pos.z - f.posAnt.z) * impactoCavFlecha.t;
        this.projeteis.emitirImpacto(ix, iy, iz, 0x9b958b, 6);
        this.projeteis.removerFlecha(i);
        continue;
      }

      // 3. Impacto no terreno/piso da caverna ou travessia da superfície da água
      const am = this.amostrarMundoCriatura(f.pos.x, f.pos.z, f.posAnt.y);
      if (am && am.ehAgua) {
        const nivelAgua = am.alturaAgua ?? ALTURA_AGUA_MAR;
        if (f.posAnt.y > nivelAgua + 0.01 && f.pos.y <= nivelAgua + 0.01) {
          this.projeteis.emitirImpacto(f.pos.x, nivelAgua + 0.04, f.pos.z, 0x9bdaf5, 9);
          this.peixes.alertarPeixesNaAgua(f.pos.x, f.pos.z, RAIO_ALERTA_ATAQUE_AGUA);
        }
      }
      if (am && f.pos.y <= am.altura + 0.05) {
        this.projeteis.emitirImpacto(f.pos.x, Math.max(am.altura, f.pos.y) + 0.05, f.pos.z, 0xcab99e, 6);
        this.projeteis.removerFlecha(i);
        continue;
      }

      this.projeteis.orientarFlecha(f);
    }

    const magias = this.projeteis.magias;
    if (magias.length > 0) {
      const jogPos = this.cameraFP.posicao;
      for (let i = magias.length - 1; i >= 0; i--) {
        const m = magias[i];
        m.tempoVida += dt;
        if (m.tempoVida >= 4.5) {
          this.projeteis.removerMagia(i);
          continue;
        }
        m.posAnt.copy(m.pos);
        if (m.gravidade > 0) {
          m.vel.y -= m.gravidade * dt;
        }
        m.pos.addScaledVector(m.vel, dt);
        this.projeteis.orientarProjetilMonstro(m, dt);

        dirSeg.subVectors(m.pos, m.posAnt);
        const distSeg = dirSeg.length();
        let bateuParede = false;
        if (distSeg > 1e-4) {
          dirSeg.multiplyScalar(1 / distSeg);
          if (this.construcao.intersecarParedes(m.posAnt, dirSeg, distSeg)) {
            bateuParede = true;
          }
        }
        if (!bateuParede) {
          const cavHit = this.streaming.consultarCavernaGlobal(
            m.pos.x - this.offsetCenaX,
            m.posAnt.y,
            m.pos.z - this.offsetCenaZ,
          );
          if (
            avaliarImpactoProjetilCaverna({
              cav: cavHit,
              posAntY: m.posAnt.y,
              posAtualY: m.pos.y,
              entradaCavernaU: ENTRADA_CAVERNA_U,
            }) !== null
          ) {
            bateuParede = true;
          }
        }
        if (bateuParede) {
          this.projeteis.emitirImpacto(m.pos.x, m.pos.y, m.pos.z, m.corImpacto, 9);
          this.projeteis.removerMagia(i);
          continue;
        }

        const distJog = Math.hypot(
          m.pos.x - jogPos.x,
          m.pos.y - (jogPos.y - 0.55),
          m.pos.z - jogPos.z,
        );
        if (distJog <= m.raioAcerto) {
          this.aplicarDanoJogadorSeNaoImune(m.dano, m.origemNome);
          this.projeteis.emitirImpacto(m.pos.x, m.pos.y, m.pos.z, m.corImpacto, 14);
          this.projeteis.removerMagia(i);
          continue;
        }

        const amM = this.amostrarMundoCriatura(m.pos.x, m.pos.z, m.posAnt.y);
        if (amM && m.pos.y <= amM.altura + 0.08) {
          this.projeteis.emitirImpacto(m.pos.x, Math.max(amM.altura, m.pos.y) + 0.05, m.pos.z, m.corImpacto, 10);
          this.projeteis.removerMagia(i);
        }
      }
    }
  }

  private obterTileTerraAlcancavel(
    clientX: number,
    clientY: number,
    usarCentro: boolean,
  ): { gx: number; gz: number; tipoColeta: TipoColetaPa } | null {
    const m = this.mapaAtual;
    if (!m) return null;
    const tile = this.cameraFP.obterTileNaTela(clientX, clientY, usarCentro);
    if (!tile) return null;
    const [gx, gz] = tile;
    const metade = m.tamanho * 0.5;
    const sx = gx - metade + 0.5;
    const sz = gz - metade + 0.5;
    const dx = sx - this.cameraFP.posicao.x;
    const dz = sz - this.cameraFP.posicao.z;
    if (dx * dx + dz * dz > 5.4 * 5.4) return null;

    const info = this.montarInfoTile(gx, gz);
    if (!info || info.ehAgua) return null;
    const tipoColeta = classificarTipoColetaPa(info.tileId);
    if (!tipoColeta) return null;
    return { gx, gz, tipoColeta };
  }

  /**
   * Localiza um tile de água sob a mira dentro do alcance da vara de pesca (até 3 tiles).
   * Faz amostragem direta ao longo do raio da câmera para acertar tanto o mar quanto rios/lagos elevados.
   */
  private obterTileAguaAlcancavel(
    clientX: number,
    clientY: number,
    usarCentro: boolean,
  ): { gx: number; gz: number; cx: number; cz: number; nivelAgua: number } | null {
    const m = this.mapaAtual;
    if (!m) return null;
    if (usarCentro) {
      this.ndcInteracao.set(0, 0);
    } else {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.ndcInteracao.set(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      );
    }
    this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
    const orig = this.raycasterInteracao.ray.origin;
    const dir = this.raycasterInteracao.ray.direction;
    const metade = m.tamanho * 0.5;
    const [jogGx, jogGz] = this.cameraFP.obterTileAtual();
    const maxDistTile = ALCANCE_VARA_PESCA_TILES + 0.15;

    for (let d = 0.5; d <= 5.6; d += 0.22) {
      const px = orig.x + dir.x * d;
      const py = orig.y + dir.y * d;
      const pz = orig.z + dir.z * d;
      const am = this.amostrarMundoCriatura(px, pz);
      if (!am) continue;
      if (am.ehAgua) {
        const nivelAgua = am.alturaAgua ?? ALTURA_AGUA_MAR;
        if (py <= nivelAgua + 0.12) {
          const gx = Math.floor(px + metade);
          const gz = Math.floor(pz + metade);
          if (gx < 0 || gz < 0 || gx >= m.tamanho || gz >= m.tamanho) return null;
          if (Math.hypot(gx - jogGx, gz - jogGz) > maxDistTile) return null;
          return {
            gx,
            gz,
            cx: gx - metade + 0.5,
            cz: gz - metade + 0.5,
            nivelAgua,
          };
        }
      } else if (py <= am.altura + 0.05) {
        return null;
      }
    }
    return null;
  }

  private atualizarAlvoMira(agora: number): void {
    if (!this.callbacks.onAlvoMiraChange) return;
    if (agora - this.ultimoCheckMiraMs < 95) return;
    this.ultimoCheckMiraMs = agora;

    if (!this.modoJogo || this.jogadorMorto || this.inputBloqueadoUI || this.construcao.ativo || !this.mapaAtual) {
      if (this.ultimoAlvoMiraChave !== 'nenhum') {
        this.ultimoAlvoMiraChave = 'nenhum';
        this.callbacks.onAlvoMiraChange({ tipo: 'nenhum' });
      }
      return;
    }

    this.ndcInteracao.set(0, 0);
    this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);

    const alvoForjaMira = this.forjas.buscarForjaAlvo(this.raycasterInteracao, 4.6);
    if (alvoForjaMira) {
      const chave = `forja:${alvoForjaMira.id}`;
      if (this.ultimoAlvoMiraChave !== chave) {
        this.ultimoAlvoMiraChave = chave;
        this.callbacks.onAlvoMiraChange({
          tipo: 'forja',
          forjaId: alvoForjaMira.id,
          forjaTipo: alvoForjaMira.tipo,
        });
      }
      return;
    }

        const alvosForno = this.fornos.obterAlvosInteracao();
    if (alvosForno.length > 0) {
      this.raycasterInteracao.far = 4.6;
      const hitsForno = this.raycasterInteracao.intersectObjects(alvosForno, false);
      if (hitsForno.length > 0) {
        const fornoId = hitsForno[0].object.userData.fornoId as string | undefined;
        if (fornoId) {
          const chave = `forno:${fornoId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange({ tipo: 'forno', fornoId });
          }
          return;
        }
      }
    }

    if (this.vila.ativa && this.vila.posicaoBalcaoLoja && this.vila.alvosInteracaoLoja.length > 0) {
      const b = this.vila.posicaoBalcaoLoja;
      const dlx = this.cameraFP.posicao.x - b.x;
      const dlz = this.cameraFP.posicao.z - b.z;
      if (dlx * dlx + dlz * dlz <= 5.2 * 5.2) {
        this.ndcInteracao.set(0, 0);
        this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
        this.raycasterInteracao.far = 5.4;
        const hitsLoja = this.raycasterInteracao.intersectObjects(this.vila.alvosInteracaoLoja, false);
        if (hitsLoja.length > 0) {
          if (this.ultimoAlvoMiraChave !== 'loja_vila') {
            this.ultimoAlvoMiraChave = 'loja_vila';
            this.callbacks.onAlvoMiraChange?.({ tipo: 'loja_vila' });
          }
          return;
        }
      }
    }

    {
      this.ndcInteracao.set(0, 0);
      this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
      const npcAlvo = this.criaturas.buscarNpcMissaoAlvo(
        this.raycasterInteracao.ray.origin,
        this.raycasterInteracao.ray.direction,
        4.6,
      );
      if (npcAlvo) {
        if (npcAlvo.tipo === 'vendedor_cidade') {
          const chave = `vendedor_cidade:${npcAlvo.cidadeId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'vendedor_cidade',
              cidadeId: npcAlvo.cidadeId,
              cidadeNome: npcAlvo.cidadeNome,
            });
          }
        } else if (npcAlvo.tipo === 'npc_ajudante') {
          const chave = `npc_ajudante:${npcAlvo.ajudanteId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'npc_ajudante',
              vilaId: npcAlvo.vilaId,
              ajudanteId: npcAlvo.ajudanteId,
            });
          }
        } else if (npcAlvo.tipo === 'npc_agricultor') {
          const chave = `npc_agricultor:${npcAlvo.vilaId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'npc_agricultor',
              vilaId: npcAlvo.vilaId,
            });
          }
        } else if (npcAlvo.tipo === 'mercador_amaldicoado') {
          const chave = `mercador_amaldicoado:${npcAlvo.vilaId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'mercador_amaldicoado',
              vilaId: npcAlvo.vilaId,
            });
          }
        } else if (npcAlvo.tipo === 'forasteiro_lobisomem') {
          const chave = `forasteiro_lobisomem:${npcAlvo.vilaId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'forasteiro_lobisomem',
              vilaId: npcAlvo.vilaId,
            });
          }
        } else if (npcAlvo.tipo === 'npc_pista_lobisomem') {
          const chave = `npc_pista_lobisomem:${npcAlvo.vilaId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'npc_pista_lobisomem',
              vilaId: npcAlvo.vilaId,
            });
          }
        } else if (npcAlvo.tipo === 'npc_escolta_missao') {
          const chave = `npc_escolta_missao:${npcAlvo.missaoId}:${npcAlvo.estado}:${npcAlvo.vida}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'npc_escolta_missao',
              vilaId: npcAlvo.vilaId,
              missaoId: npcAlvo.missaoId,
              nome: npcAlvo.nome,
              estado: npcAlvo.estado,
              vida: npcAlvo.vida,
              vidaMax: npcAlvo.vidaMax,
              destinoNome: npcAlvo.destinoNome,
            });
          }
        } else if (npcAlvo.tipo === 'npc_necromante') {
          const chave = `npc_necromante:${npcAlvo.casaId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'npc_necromante',
              casaId: npcAlvo.casaId,
            });
          }
        } else {
          const chave = `${npcAlvo.tipo}:${npcAlvo.vilaId}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: npcAlvo.tipo,
              vilaId: npcAlvo.vilaId,
            });
          }
        }
        return;
      }
      if (this.pistasLobisomemAtivas.length > 0) {
        const pxJ = this.cameraFP.posicao.x;
        const pyJ = this.cameraFP.posicao.y;
        const pzJ = this.cameraFP.posicao.z;
        const dir = this.raycasterInteracao.ray.direction;
        let melhorPista: 'garras' | 'pelos' | null = null;
        let melhorDist = 4.2;
        for (const p of this.pistasLobisomemAtivas) {
          const rx = p.x - pxJ;
          const ry = p.y - pyJ;
          const rz = p.z - pzJ;
          const d = Math.hypot(rx, ry, rz);
          if (d <= melhorDist && d > 1e-4) {
            const dot = (rx * dir.x + ry * dir.y + rz * dir.z) / d;
            if (dot >= 0.82 || d <= 1.8) {
              melhorDist = d;
              melhorPista = p.pista;
            }
          }
        }
        if (melhorPista) {
          const chave = `pista_lobisomem:${melhorPista}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({
              tipo: 'pista_lobisomem',
              pista: melhorPista,
            });
          }
          return;
        }
      }
      if (
        this.itemPerdidoAtivo &&
        this.grupoItemPerdido.visible &&
        performance.now() >= this.combatePorAcertoAteMs
      ) {
        const ip = this.itemPerdidoAtivo;
        const distIp = Math.hypot(
          this.cameraFP.posicao.x - ip.sx,
          this.cameraFP.posicao.z - ip.sz,
        );
        if (distIp <= 4.0) {
          const chave = 'item_perdido_missao';
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange?.({ tipo: 'item_perdido_missao', nome: ip.nome });
          }
          return;
        }
      }
    }

    const bauRuinaMira = this.buscarBauRuinaNaMira();
    if (bauRuinaMira) {
      const bKey = `bau:${bauRuinaMira}`;
      if (this.ultimoAlvoMiraChave !== bKey) {
        this.ultimoAlvoMiraChave = bKey;
        this.callbacks.onAlvoMiraChange({ tipo: 'bau', bauId: bauRuinaMira });
      }
      return;
    }

    if (this.acampamento.ativo || this.acampamento.temObjetosColocados()) {
      this.raycasterInteracao.far = 4.2;
      const hitsCamp = this.raycasterInteracao.intersectObjects(
        this.acampamento.obterAlvosInteracao(),
        false,
      );
      if (hitsCamp.length > 0) {
        const tipo = hitsCamp[0].object.userData.interacao;
        if (tipo === 'bau_teste') {
          const bauId = (hitsCamp[0].object.userData.bauId as string | undefined) ?? 'inicial';
          const bauPos = this.acampamento.obterPosicaoBauPorId(bauId);
          if (bauPos) {
            const dbX = this.cameraFP.posicao.x - bauPos.x;
            const dbZ = this.cameraFP.posicao.z - bauPos.z;
            if (dbX * dbX + dbZ * dbZ <= 2.55 * 2.55) {
              const bKey = `bau:${bauId}`;
              if (this.ultimoAlvoMiraChave !== bKey) {
                this.ultimoAlvoMiraChave = bKey;
                this.callbacks.onAlvoMiraChange({ tipo: 'bau', bauId });
              }
              return;
            }
          }
        } else if (tipo === 'fogueira') {
          const fogueiraId = (hitsCamp[0].object.userData.fogueiraId as string | undefined) ?? 'inicial';
          const fogPos = this.acampamento.obterPosicaoFogueiraPorId(fogueiraId);
          if (fogPos) {
            const dfX = this.cameraFP.posicao.x - fogPos.x;
            const dfZ = this.cameraFP.posicao.z - fogPos.z;
            if (dfX * dfX + dfZ * dfZ <= 2.65 * 2.65) {
              const estF = this.obterEstadoFogueira(fogueiraId);
              const hKey = `fogueira:${fogueiraId}:${estF.acesa ? 1 : 0}:${Math.round(estF.horasRestantes * 10)}`;
              if (this.ultimoAlvoMiraChave !== hKey) {
                this.ultimoAlvoMiraChave = hKey;
                this.callbacks.onAlvoMiraChange({
                  tipo: 'fogueira',
                  fogueiraId,
                  acesa: estF.acesa,
                  horasRestantes: estF.horasRestantes,
                });
              }
              return;
            }
          }
        } else if (tipo === 'saco_dormir') {
          const sacoId = (hitsCamp[0].object.userData.sacoId as string | undefined) ?? 'inicial';
          const sacoPos = this.acampamento.obterPosicaoSacoPorId(sacoId);
          if (sacoPos) {
            const dsX = this.cameraFP.posicao.x - sacoPos.x;
            const dsZ = this.cameraFP.posicao.z - sacoPos.z;
            if (dsX * dsX + dsZ * dsZ <= 2.45 * 2.45) {
              const sKey = `saco_dormir:${sacoId}`;
              if (this.ultimoAlvoMiraChave !== sKey) {
                this.ultimoAlvoMiraChave = sKey;
                this.callbacks.onAlvoMiraChange({ tipo: 'saco_dormir', sacoId });
              }
              return;
            }
          }
        } else if (tipo === 'casa_dormir') {
          const casaId = (hitsCamp[0].object.userData.casaId as string | undefined) ?? '';
          const portaPos = casaId ? this.acampamento.obterPosicaoPortaCasaPorId(casaId) : null;
          if (portaPos) {
            const dcX = this.cameraFP.posicao.x - portaPos.x;
            const dcZ = this.cameraFP.posicao.z - portaPos.z;
            if (dcX * dcX + dcZ * dcZ <= 2.65 * 2.65) {
              const cKey = `casa_dormir:${casaId}`;
              if (this.ultimoAlvoMiraChave !== cKey) {
                this.ultimoAlvoMiraChave = cKey;
                this.callbacks.onAlvoMiraChange({ tipo: 'casa_dormir', casaId });
              }
              return;
            }
          }
        } else if (tipo === 'tenda_dormir') {
          const tendaId = (hitsCamp[0].object.userData.tendaId as string | undefined) ?? '';
          const tendaPos = tendaId ? this.acampamento.obterPosicaoTendaPorId(tendaId) : null;
          if (tendaPos) {
            const dtX = this.cameraFP.posicao.x - tendaPos.x;
            const dtZ = this.cameraFP.posicao.z - tendaPos.z;
            if (dtX * dtX + dtZ * dtZ <= 3.35 * 3.35) {
              const tKey = `tenda_dormir:${tendaId}`;
              if (this.ultimoAlvoMiraChave !== tKey) {
                this.ultimoAlvoMiraChave = tKey;
                this.callbacks.onAlvoMiraChange({ tipo: 'tenda_dormir', tendaId });
              }
              return;
            }
          }
        } else if (tipo === 'gaiola_grande') {
          const gaiolaId = (hitsCamp[0].object.userData.gaiolaId as string | undefined) ?? '';
          const gaiolaPos = gaiolaId ? this.acampamento.obterPosicaoGaiolaPorId(gaiolaId) : null;
          const gaiolaEst = gaiolaId ? this.gaiolasEstado.get(gaiolaId) : null;
          if (gaiolaPos && gaiolaEst) {
            const dgX = this.cameraFP.posicao.x - gaiolaPos.x;
            const dgZ = this.cameraFP.posicao.z - gaiolaPos.z;
            if (dgX * dgX + dgZ * dgZ <= 3.25 * 3.25) {
              const gKey = `gaiola:${gaiolaId}:${gaiolaEst.estado}:${gaiolaEst.animalTipo ?? ''}:${gaiolaEst.diasAlimentado}`;
              if (this.ultimoAlvoMiraChave !== gKey) {
                this.ultimoAlvoMiraChave = gKey;
                this.callbacks.onAlvoMiraChange({
                  tipo: 'gaiola_grande',
                  gaiolaId,
                  estado: { ...gaiolaEst },
                });
              }
              return;
            }
          }
        }
      }
    }

    const raioOrig = this.raycasterInteracao.ray.origin;
    const raioDir = this.raycasterInteracao.ray.direction;

    // Mira de corda e interação com cavalo: abrir menu do cavalo, desamarrar animal preso, prender ou laçar animal passivo
    {
      const alvoPassivoMira = this.criaturas.buscarPassivoAlvo(raioOrig, raioDir, 4.2);
      const cavaloInteragivelMira =
        alvoPassivoMira?.tipo === 'cavalo' &&
        (alvoPassivoMira.amarrado ||
          alvoPassivoMira.cavaloDomado ||
          alvoPassivoMira.cavaloSelado);
      if (cavaloInteragivelMira && alvoPassivoMira) {
        const chave = `cavalo:${alvoPassivoMira.uid}:${alvoPassivoMira.amarrado ? 1 : 0}:${alvoPassivoMira.cavaloDomado ? 1 : 0}:${alvoPassivoMira.cavaloSelado ? 1 : 0}:${alvoPassivoMira.diasAlimentadoMaca}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({
            tipo: 'cavalo_interagir',
            uid: alvoPassivoMira.uid,
            amarrado: alvoPassivoMira.amarrado,
            domado: alvoPassivoMira.cavaloDomado,
            selado: alvoPassivoMira.cavaloSelado,
            diasAlimentado: alvoPassivoMira.diasAlimentadoMaca,
            diasNecessarios: DIAS_MACA_PARA_DOMAR,
          });
        }
        return;
      }
      if (
        alvoPassivoMira?.amarrado &&
        (!this.armaEquipadaAtual || this.armaEquipadaAtual === 'corda')
      ) {
        const chave = `animal_amarrado:${alvoPassivoMira.uid}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({
            tipo: 'animal_amarrado',
            uid: alvoPassivoMira.uid,
            nome: alvoPassivoMira.nome,
          });
        }
        return;
      }
      if (this.armaEquipadaAtual === 'corda') {
        const lacado = this.criaturas.obterAnimalLacadoPeloJogador();
        if (lacado) {
          const destinoCorda = this.buscarDestinoAmarrarCorda(raioOrig, raioDir);
          if (destinoCorda) {
            const chave = `prender_corda:${lacado.uid}:${destinoCorda.destino}`;
            if (this.ultimoAlvoMiraChave !== chave) {
              this.ultimoAlvoMiraChave = chave;
              this.callbacks.onAlvoMiraChange({
                tipo: 'prender_corda',
                animalNome: lacado.nome,
                destino: destinoCorda.destino,
              });
            }
            return;
          }
        }
        if (alvoPassivoMira && !alvoPassivoMira.amarrado) {
          const chave = `animal_laco:${alvoPassivoMira.uid}:${alvoPassivoMira.lacado ? 1 : 0}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange({
              tipo: 'animal_laco',
              uid: alvoPassivoMira.uid,
              nome: alvoPassivoMira.nome,
              lacado: alvoPassivoMira.lacado,
            });
          }
          return;
        }
      }
    }

    // Mira em ovelha para tosquiar com Tesoura de Lã
    const alvoOvelhaMira = this.criaturas.buscarOvelhaAlvo(raioOrig, raioDir, 3.8);
    if (alvoOvelhaMira) {
      const comTesoura = this.armaEquipadaAtual === 'tesoura_la';
      if (alvoOvelhaMira.comLa) {
        const chave = `ovelha_la:${alvoOvelhaMira.uid}:${comTesoura ? 1 : 0}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({ tipo: 'ovelha_la', uid: alvoOvelhaMira.uid, comTesoura });
        }
        return;
      } else if (comTesoura) {
        const chave = `ovelha_tosquiada:${alvoOvelhaMira.uid}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({ tipo: 'ovelha_tosquiada', uid: alvoOvelhaMira.uid });
        }
        return;
      }
    }

    // Em combate com inimigo por perto o clique ataca, então não mostra dica de coleta.
    const emCombateMira =
      decidirAcaoCliquePrincipal(true, this.estaEmCombateComInimigoProximo()) === 'atacar';
    const alvoDrop = emCombateMira ? null : this.recursosChao.buscarDropAlvo(raioOrig, raioDir, 4.2);
    if (alvoDrop) {
      const chave = `drop:${alvoDrop.id}`;
      if (this.ultimoAlvoMiraChave !== chave) {
        this.ultimoAlvoMiraChave = chave;
        this.callbacks.onAlvoMiraChange({
          tipo: 'drop',
          id: alvoDrop.id,
          itemId: alvoDrop.itemId,
          quantidade: alvoDrop.quantidade,
        });
      }
      return;
    }

    const alvoPeixeMortoMira = emCombateMira ? null : this.peixes.buscarPeixeMortoAlvo(raioOrig, raioDir, 4.4);
    if (alvoPeixeMortoMira) {
      const chave = `peixe_morto:${alvoPeixeMortoMira.id}`;
      if (this.ultimoAlvoMiraChave !== chave) {
        this.ultimoAlvoMiraChave = chave;
        this.callbacks.onAlvoMiraChange({
          tipo: 'peixe_morto',
          id: alvoPeixeMortoMira.id,
          quantidadePeixe: alvoPeixeMortoMira.quantidadePeixe,
        });
      }
      return;
    }

    if (!emCombateMira) {
      const alvosVegVila = this.obterTodosAlvosColheitaVilas();
      if (alvosVegVila.length > 0) {
        this.raycasterInteracao.far = 4.2;
        const hitsVeg = this.raycasterInteracao.intersectObjects(alvosVegVila, false);
        if (hitsVeg.length > 0) {
          const ud = hitsVeg[0].object.userData as {
            vilaId: string;
            plantacaoId: string;
            celulaIdx: number;
            cultura: TipoItemId;
          };
          const chave = `veg_vila:${ud.vilaId}:${ud.plantacaoId}:${ud.celulaIdx}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange({
              tipo: 'cultura_vila',
              vilaId: ud.vilaId,
              plantacaoId: ud.plantacaoId,
              celulaIdx: ud.celulaIdx,
              cultura: ud.cultura,
            });
          }
          return;
        }
      }

      if (this.culturasSelvagens.size > 0) {
        this.raycasterInteracao.far = 4.2;
        const hitsSelv = this.raycasterInteracao.intersectObjects(
          Array.from(this.culturasSelvagens.values(), (v) => v.hit),
          false,
        );
        if (hitsSelv.length > 0) {
          const ud = hitsSelv[0].object.userData as { key: string; cultura: TipoItemId };
          const chave = `veg_selv:${ud.key}`;
          if (this.ultimoAlvoMiraChave !== chave) {
            this.ultimoAlvoMiraChave = chave;
            this.callbacks.onAlvoMiraChange({
              tipo: 'cultura_selvagem',
              key: ud.key,
              cultura: ud.cultura,
            });
          }
          return;
        }
      }
    }

    const alvoRec = emCombateMira ? null : this.recursosChao.buscarRecursoAlvo(raioOrig, raioDir, 4.2);
    const alvoGrama = emCombateMira ? null : this.coberturaGrama.buscarGramaAlvo(raioOrig, raioDir, 3.8);
    const permitirMineracaoMiraCaverna =
      emCombateMira &&
      this.estaEmCavernaAtual() &&
      !temInimigoAmeacaDiretaMineracao(
        this.cameraFP.posicao.x,
        this.cameraFP.posicao.y - 1.65,
        this.cameraFP.posicao.z,
        raioDir.x,
        raioDir.z,
        this.criaturas.listarHostisParaCombate(),
      );
    const alvoNodoMiraBruto =
      !emCombateMira || permitirMineracaoMiraCaverna
        ? this.nodosColeta.buscarNodoAlvoComDistancia(raioOrig, raioDir, 3.9)
        : null;
    const alvoNodoRes =
      !emCombateMira || (alvoNodoMiraBruto && this.ehNodoMineralMineravel(alvoNodoMiraBruto.nodo.tipo))
        ? alvoNodoMiraBruto
        : null;
    const alvoMiraEscolhido = emCombateMira
      ? (alvoNodoRes ? 'nodo' : null)
      : selecionarAlvoInteracaoColeta({
          ferramentaEquipada: this.armaEquipadaAtual,
          distRecurso: alvoRec?.dist ?? null,
          distGrama: alvoGrama?.dist ?? null,
          nodoTipo: alvoNodoRes?.nodo.tipo ?? null,
          distNodo: alvoNodoRes?.dist ?? null,
        });

    if (alvoMiraEscolhido === 'recurso' && alvoRec) {
      const chave = `recurso_chao:${alvoRec.id}`;
      if (this.ultimoAlvoMiraChave !== chave) {
        this.ultimoAlvoMiraChave = chave;
        this.callbacks.onAlvoMiraChange({
          tipo: 'recurso_chao',
          id: alvoRec.id,
          subtipo: alvoRec.subtipo,
        });
      }
      return;
    }

    if (alvoMiraEscolhido === 'grama' && alvoGrama) {
      const chave = `grama:${alvoGrama.id}`;
      if (this.ultimoAlvoMiraChave !== chave) {
        this.ultimoAlvoMiraChave = chave;
        this.callbacks.onAlvoMiraChange({ tipo: 'grama', id: alvoGrama.id });
      }
      return;
    }

    const alvoNodoMira = alvoMiraEscolhido === 'nodo' ? (alvoNodoRes?.nodo ?? null) : null;
    if (alvoNodoMira) {
      const infoN = obterInfoNodoColeta(alvoNodoMira.tipo);
      if (infoN) {
        const chave = `nodo:${alvoNodoMira.id}:${alvoNodoMira.vida}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({
            tipo: 'nodo_coleta',
            nome: infoN.nome,
            dica: infoN.dica,
            vida: alvoNodoMira.vida,
            vidaMax: alvoNodoMira.vidaMax,
          });
        }
        return;
      }
    }

    if (!emCombateMira && ehPa(this.armaEquipadaAtual)) {
      const tileTerra = this.obterTileTerraAlcancavel(0, 0, true);
      if (tileTerra) {
        const chave = `terra:${tileTerra.tipoColeta}:${tileTerra.gx},${tileTerra.gz}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({
            tipo: 'terra',
            gx: tileTerra.gx,
            gz: tileTerra.gz,
            tipoColeta: tileTerra.tipoColeta,
          });
        }
        return;
      }
    }

    if (!emCombateMira && this.armaEquipadaAtual === 'vara_pesca_simples') {
      if (this.pescaAtiva) {
        const chave = `pescando:${this.pescaAtiva.gx},${this.pescaAtiva.gz}:${this.pescaAtiva.chance}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({
            tipo: 'agua_pesca',
            gx: this.pescaAtiva.gx,
            gz: this.pescaAtiva.gz,
            temPeixe: true,
            pescando: true,
            chance: this.pescaAtiva.chance,
          });
        }
        return;
      }
      const alvoAgua = this.obterTileAguaAlcancavel(0, 0, true);
      if (alvoAgua && this.mapaAtual) {
        const temPeixe = this.peixes.temPeixeVivoNoTile(alvoAgua.gx, alvoAgua.gz, this.mapaAtual.tamanho * 0.5);
        const chave = `agua_pesca:${alvoAgua.gx},${alvoAgua.gz}:${temPeixe ? 1 : 0}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({
            tipo: 'agua_pesca',
            gx: alvoAgua.gx,
            gz: alvoAgua.gz,
            temPeixe,
            pescando: false,
          });
        }
        return;
      }
    }

    if (this.habOlhoCacador) {
      const alcanceOlho = 12 + this.habOlhoCacadorAlcanceBonus;
      const monstroMira = this.criaturas.buscarMonstroAlvo(raioOrig, raioDir, alcanceOlho);
      if (monstroMira) {
        const chave = `monstro_hp:${monstroMira.uid}:${monstroMira.vida}`;
        if (this.ultimoAlvoMiraChave !== chave) {
          this.ultimoAlvoMiraChave = chave;
          this.callbacks.onAlvoMiraChange({
            tipo: 'monstro_hp',
            nome: monstroMira.nome,
            vidaAprox: monstroMira.vida,
            vidaMax: monstroMira.vidaMax,
          });
        }
        return;
      }
    }

    if (this.ultimoAlvoMiraChave !== 'nenhum') {
      this.ultimoAlvoMiraChave = 'nenhum';
      this.callbacks.onAlvoMiraChange({ tipo: 'nenhum' });
    }
  }

  private calcularAlturaAguaTile(ta: number, al: number, elevacao: number): number {
    if (ta === AGUA_MAR || ta === AGUA_FOZ) return ALTURA_AGUA_MAR;
    if (ta === AGUA_RIO || ta === AGUA_LAGOA || ta === AGUA_OASIS || ta === AGUA_LAVA) {
      if (al >= 1) return al * ALTURA_LAJE;
      return Math.max(
        ALTURA_AGUA_MAR + ALTURA_LAJE,
        Math.round(elevacao / ALTURA_LAJE) * ALTURA_LAJE,
      );
    }
    if (al >= 1) return al * ALTURA_LAJE;
    return Math.max(ALTURA_AGUA_MAR + 0.02, elevacao + ALTURA_LAJE * 0.5);
  }

  private amostrarMundoCriatura(sx: number, sz: number, yRef?: number): InfoAmostraMundoCriatura | null {
    if (!Number.isFinite(sx) || !Number.isFinite(sz)) return null;
    const wx = sx - this.offsetCenaX;
    const wz = sz - this.offsetCenaZ;
    if (
      wx < MUNDO_MIN_X + 6 ||
      wx > MUNDO_MAX_X - 6 ||
      wz < MUNDO_MIN_Z + 6 ||
      wz > MUNDO_MAX_Z - 6
    ) {
      return null;
    }
    if (yRef !== undefined) {
      const cav = this.streaming.consultarCavernaGlobal(wx, yRef, wz);
      if (cav?.emCaverna) {
        const out = this.tmpAmostraCriatura;
        out.altura = cav.pisoY;
        out.ehAgua = false;
        out.biomaId = 'montanha';
        out.tileId = 'estrada_pedra_cinza';
        out.alturaAgua = undefined;
        return out;
      }
    }
    const m = this.mapaAtual;
    if (m) {
      const tam = m.tamanho;
      const fx = sx + tam * 0.5;
      const fz = sz + tam * 0.5;
      const lx = Math.floor(fx);
      const lz = Math.floor(fz);
      if (lx >= 0 && lz >= 0 && lx < tam && lz < tam) {
        const i = lz * tam + lx;
        const tDef = LISTA_TILES[m.tile[i]];
        const bDef = LISTA_BIOMAS[m.bioma[i]];
        const ta = m.tipoAgua[i];
        const ehGeloAgua = tDef?.id === 'rio_congelado' || tDef?.camadaAgua === 'gelo';
        const ehAgua = ehGeloAgua ? false : Boolean(tDef?.ehAgua || ta !== 0);
        const u = Math.max(0, Math.min(1, fx - lx));
        const v = Math.max(0, Math.min(1, fz - lz));
        const al = m.aguaLajes ? m.aguaLajes[i] : -1;
        const alturaAgua = ehAgua || ehGeloAgua
          ? this.calcularAlturaAguaTile(ta, al, m.elevacao[i])
          : undefined;
        const altura = ehGeloAgua
          ? (alturaAgua ?? m.elevacao[i])
          : ehAgua
            ? (ta === AGUA_MAR ? m.elevacao[i] : Math.min((alturaAgua ?? 0) - ALTURA_LAJE, m.elevacao[i]))
            : avaliarAlturaSuperficieMapa(m, lx, lz, u, v);
        if (!Number.isFinite(altura)) return null;
        const out = this.tmpAmostraCriatura;
        out.altura = altura;
        out.ehAgua = ehAgua;
        out.biomaId = bDef?.id ?? 'planicie';
        out.tileId = tDef?.id;
        out.alturaAgua = alturaAgua;
        return out;
      }
    }
    const amChunk = this.streaming.obterAmostraMundoGlobal(wx, wz);
    if (!amChunk) return null;
    const ehGeloChunk = amChunk.tileId === 'rio_congelado';
    const alturaAgua = amChunk.ehAgua || ehGeloChunk
      ? this.calcularAlturaAguaTile(amChunk.tipoAgua, amChunk.aguaLaje, amChunk.altura)
      : undefined;
    const out = this.tmpAmostraCriatura;
    out.altura = ehGeloChunk ? (alturaAgua ?? amChunk.altura) : amChunk.altura;
    out.ehAgua = ehGeloChunk ? false : amChunk.ehAgua;
    out.biomaId = amChunk.biomaId;
    out.tileId = amChunk.tileId;
    out.alturaAgua = alturaAgua;
    return out;
  }

  private atualizarArmadilhasGaiola(agora: number): void {
    if (!this.modoJogo || this.jogadorMorto || !this.mapaAtual || this.gaiolasEstado.size === 0) {
      return;
    }
    if (agora - this.ultimoCheckGaiolasMs < 250) return;
    this.ultimoCheckGaiolasMs = agora;

    const jogX = this.cameraFP.posicao.x;
    const jogZ = this.cameraFP.posicao.z;
    this.cameraFP.obterFrenteHorizontal(this.frenteFPTemp);
    const dirX = this.frenteFPTemp.x;
    const dirZ = this.frenteFPTemp.z;
    const rMaxSq = RAIO_ATIVACAO_GAIOLA_TILES * RAIO_ATIVACAO_GAIOLA_TILES;

    for (const [id, g] of this.gaiolasEstado.entries()) {
      if (g.estado !== 'aberta') {
        this.gaiolasEstavamDentroRaio.delete(id);
        continue;
      }
      const dx = g.x - jogX;
      const dz = g.z - jogZ;
      const distSq = dx * dx + dz * dz;
      // Nenhuma conta é feita quando o jogador está a mais de 30 tiles de distância.
      if (distSq > rMaxSq) {
        this.gaiolasEstavamDentroRaio.delete(id);
        continue;
      }

      const eraDentro = this.gaiolasEstavamDentroRaio.has(id);
      this.gaiolasEstavamDentroRaio.add(id);

      // 1. Captura presencial: animal de médio porte pisou sobre a cruz 3×3
      const proximos = this.criaturas.listarAnimaisMediosProximos(g.x, g.z, 2.0);
      let capturouLive = false;
      for (const a of proximos) {
        if (pontoNaCruzGaiola(a.x, a.z, g.x, g.z, g.yaw)) {
          this.criaturas.removerCriaturaPorUid(a.uid);
          const novo: EstadoGaiolaDados = {
            ...g,
            estado: 'capturada',
            animalTipo: a.tipo,
            diasAlimentado: 0,
            ultimoDiaAlimentado: null,
            domado: false,
          };
          this.gaiolasEstado.set(id, novo);
          this.acampamento.atualizarEstadoGaiola(id, false, a.tipo);
          this.callbacks.onGaiolaCapturou?.({ ...novo }, false);
          this.ultimoCheckMiraMs = 0;
          capturouLive = true;
          break;
        }
      }
      if (capturouLive) continue;

      // 2. Captura offscreen dentro de 30 tiles quando o jogador NÃO está olhando para a gaiola
      if (podeCapturarOffscreen(jogX, jogZ, dirX, dirZ, g.x, g.z)) {
        const proxOk = this.gaiolasCooldownOffscreenMs.get(id) ?? 0;
        if (!eraDentro || agora >= proxOk) {
          this.gaiolasCooldownOffscreenMs.set(id, agora + 22000);
          if (Math.random() < CHANCE_CAPTURA_OFFSCREEN) {
            const biomaId = this.amostrarMundoCriatura(g.x, g.z)?.biomaId ?? 'planicie';
            const animalTipo = sortearAnimalMedioBioma(biomaId, this.hora);
            const novo: EstadoGaiolaDados = {
              ...g,
              estado: 'capturada',
              animalTipo,
              diasAlimentado: 0,
              ultimoDiaAlimentado: null,
              domado: false,
            };
            this.gaiolasEstado.set(id, novo);
            this.acampamento.atualizarEstadoGaiola(id, false, animalTipo);
            this.callbacks.onGaiolaCapturou?.({ ...novo }, true);
            this.ultimoCheckMiraMs = 0;
          }
        }
      }
    }
  }

  private jogadorEstaNaAgua(): boolean {
    const [gxJog, gzJog] = this.cameraFP.obterTileAtual();
    const infoTerreno = this.callbacksFP?.onObterInfoTerreno(gxJog, gzJog);
    const px = this.cameraFP.posicao.x;
    const pz = this.cameraFP.posicao.z;
    const footY = this.cameraFP.posicao.y - 1.65;
    const amJog = this.amostrarMundoCriatura(px, pz);
    const topoObj = this.colisaoProps.obterTopoSobPonto(px, pz, footY, 0.35);
    return jogadorEstaTocandoAgua({
      naAguaCamera: this.cameraFP.estaNaAgua(),
      amEhAgua: Boolean(amJog?.ehAgua),
      amAlturaAgua: amJog?.alturaAgua,
      alturaAguaMar: ALTURA_AGUA_MAR,
      footY,
      naPonte: Boolean(infoTerreno?.naPonte) || this.colisaoProps.estaSobrePonte(px, pz, footY, 0.35),
      naJangada: infoTerreno?.naJangada,
      topoObjetoSobPes: topoObj,
    });
  }

  private processarAtaquesCorpoACorpoPendentes(dt: number, emFP: boolean): void {
    if (this.ataquesCorpoACorpoPendentes.length === 0) return;
    for (let i = this.ataquesCorpoACorpoPendentes.length - 1; i >= 0; i--) {
      const atk = this.ataquesCorpoACorpoPendentes[i];
      atk.decorrido += dt;
      if (atk.decorrido < atk.tempoImpacto) continue;

      this.ataquesCorpoACorpoPendentes.splice(i, 1);
      if (!emFP || !this.modoJogo || this.jogadorMorto || this.inputBloqueadoUI) continue;
      if (this.armaEquipadaAtual !== atk.arma) continue;

      this.cameraFP.camera.getWorldPosition(this.tmpOrigCombate);
      this.cameraFP.camera.getWorldDirection(this.tmpDirCombate);

      const acertos = this.criaturas.atingirCriaturasNaArea(
        this.tmpOrigCombate,
        this.tmpDirCombate,
        atk.alcance,
        Math.PI / 3,
        atk.dano,
        atk.forcaEmpurrao,
        atk.raioGolpe,
      );
      if (acertos.length > 0) {
        if (atk.arma) this.callbacks.onAtaqueArma?.();
        this.processarAcertosCombate(acertos);
        continue;
      }

      if (atk.ehLanca) {
        const jogadorNaAgua = this.jogadorEstaNaAgua();
        const acertosPeixe = this.peixes.atingirPeixesPorLanca(
          this.tmpOrigCombate,
          this.tmpDirCombate,
          atk.alcance,
          atk.dano,
          jogadorNaAgua,
        );
        if (acertosPeixe.length > 0) {
          this.callbacks.onAtaqueArma?.();
          for (let pi = 0; pi < acertosPeixe.length; pi++) {
            const pHit = acertosPeixe[pi];
            this.projeteis.emitirImpacto(pHit.x, pHit.nivelAgua - 0.05, pHit.z, 0x9bdaf5, 12);
          }
        } else if (
          jogadorNaAgua &&
          this.peixes.alertarPeixesNaAgua(
            this.cameraFP.posicao.x,
            this.cameraFP.posicao.z,
            RAIO_ALERTA_ATAQUE_AGUA,
          )
        ) {
          this.callbacks.onAvisoColeta?.('Você tocou na água e assustou os peixes! Use a lança sem tocar na água.');
        } else {
          // Mesmo errando o peixe, se a ponta da lança entrar na água alerta todos os outros peixes
          for (let d = 0.6; d <= atk.alcance; d += 0.25) {
            const px = this.tmpOrigCombate.x + this.tmpDirCombate.x * d;
            const py = this.tmpOrigCombate.y + this.tmpDirCombate.y * d;
            const pz = this.tmpOrigCombate.z + this.tmpDirCombate.z * d;
            const amP = this.amostrarMundoCriatura(px, pz);
            if (amP?.ehAgua && py <= (amP.alturaAgua ?? ALTURA_AGUA_MAR) + 0.08) {
              this.projeteis.emitirImpacto(px, (amP.alturaAgua ?? ALTURA_AGUA_MAR) + 0.04, pz, 0x9bdaf5, 8);
              this.peixes.alertarPeixesNaAgua(px, pz, RAIO_ALERTA_ATAQUE_AGUA);
              break;
            }
          }
        }
      }
    }
  }

  /**
   * Registra a zona de aplanamento no streaming E sincroniza o mapa inicial + remove malhas antigas
   * sobrepostas (evitando pilares/nascentes da janela inicial atravessando a vila ou o acampamento).
   */
  private aplicarZonaAplanamentoGlobal(zona: {
    mundoX: number;
    mundoZ: number;
    alturaAlvo: number;
    raioPlano: number;
    raioTransicao: number;
  }): void {
    // 1. Regenera TODOS os chunks afetados no streaming (lajes, elevação, altitude, água, tiles e props)
    const chunksRegenerados = this.streaming.registrarZonaAplanamento(zona);

    const m = this.mapaAtual;
    if (!m) return;

    // 2. Copia bit-a-bit os chunks regenerados para dentro do mapa inicial (fonte única da verdade:
    //    lajes, elevação, altitude, tipoAgua, tile, bioma, inclinação, clima e metaShaderRgba).
    //    Assim a física do jogador, criaturas, raycast e colisões veem exatamente o mesmo terreno
    //    plano que a malha visual renderizada.
    sincronizarChunksNoMapaInicial(m, this.origemJanelaX, this.origemJanelaZ, chunksRegenerados);
    if (this.mapaMetaTex) {
      this.mapaMetaTex.needsUpdate = true;
    }

    // 3. Remove malhas antigas (terreno e água) da janela inicial para os chunks regenerados e
    //    LIBERA esses chunks para o streaming desenhar a versão plana regenerada.
    const chavesRegeneradas = new Set<string>();
    for (let i = 0; i < chunksRegenerados.length; i++) {
      const c = chunksRegenerados[i];
      const chave = `${c.cx},${c.cz}`;
      chavesRegeneradas.add(chave);
      this.chunksTerrenoJanelaRemovidos.add(chave);
      this.chunksAguaJanelaRemovidos.add(chave);
      this.streaming.liberarChunkJanelaInicial(c.cx, c.cz);
    }

    const grupos: Array<[THREE.Group, Set<string>]> = [
      [this.grupoTerreno, this.chunksTerrenoJanelaRemovidos],
      [this.grupoAgua, this.chunksAguaJanelaRemovidos],
    ];
    for (const [grp, removidos] of grupos) {
      for (let i = grp.children.length - 1; i >= 0; i--) {
        const obj = grp.children[i];
        const centroCenaX = obj.userData.cx as number | undefined;
        const centroCenaZ = obj.userData.cz as number | undefined;
        if (centroCenaX === undefined || centroCenaZ === undefined) continue;
        const centroGlobalX = centroGlobalChunkJanela(centroCenaX, this.offsetCenaX);
        const centroGlobalZ = centroGlobalChunkJanela(centroCenaZ, this.offsetCenaZ);
        const chave = `${Math.floor(centroGlobalX / TAMANHO_CHUNK)},${Math.floor(centroGlobalZ / TAMANHO_CHUNK)}`;
        if (!chavesRegeneradas.has(chave)) continue;
        grp.remove(obj);
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
        removidos.add(chave);
      }
    }

    // 4. Remove props, colisores, nodos de coleta, grama e recursos de chão pré-aplanamento da janela
    //    inicial nos chunks liberados (agora o streaming assume 100% desses chunks já regenerados).
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const lotesFiltrados = filtrarLotesPropsForaChunks(
      this.lotesCenaJanela,
      this.offsetCenaX,
      this.offsetCenaZ,
      this.chunksTerrenoJanelaRemovidos,
    );
    this.colisaoProps.definirJanelaInicial(lotesFiltrados, this.otimizacaoVooAtiva);
    this.props.carregarLotes(lotesFiltrados, usarSombras, this.otimizacaoVooAtiva);
    this.nodosColeta.removerChunk('inicial');
    this.nodosColeta.registrarChunk('inicial', lotesFiltrados, this.props.grupo, this.horaTotalJogo);
    if (this.otimizacaoVooAtiva) {
      this.coberturaGrama.limpar(true);
      this.recursosChao.limparItensChao(true);
    } else {
      this.coberturaGrama.carregarMapa(m, this.chunksTerrenoJanelaRemovidos, true);
      this.recursosChao.carregarMapa(m, lotesFiltrados, this.chunksTerrenoJanelaRemovidos, true);
    }
    if (this.zonasConstrucao.length > 0) {
      this.props.ocultarInstanciasEmZonas(this.zonasConstrucao);
      this.colisaoProps.removerCilindrosPropEmZonas(this.zonasConstrucao, '__janela__');
    }
  }

  /**
   * Registra a grade pré-nivelada de uma cidade murada (patamares suaves com Δ <= 2 lajes
   * entre tiles vizinhos dentro da cidade) e sincroniza os chunks afetados uma única vez.
   */
  private aplicarZonaCidadeNiveladaGlobal(zona: ZonaCidadeNivelada): void {
    const chunksRegenerados = this.streaming.registrarZonaCidadeNivelada(zona);
    const m = this.mapaAtual;
    if (!m || chunksRegenerados.length === 0) return;

    sincronizarChunksNoMapaInicial(m, this.origemJanelaX, this.origemJanelaZ, chunksRegenerados);
    if (this.mapaMetaTex) {
      this.mapaMetaTex.needsUpdate = true;
    }

    const chavesRegeneradas = new Set<string>();
    for (let i = 0; i < chunksRegenerados.length; i++) {
      const c = chunksRegenerados[i];
      const chave = `${c.cx},${c.cz}`;
      chavesRegeneradas.add(chave);
      this.chunksTerrenoJanelaRemovidos.add(chave);
      this.chunksAguaJanelaRemovidos.add(chave);
      this.streaming.liberarChunkJanelaInicial(c.cx, c.cz);
    }

    let removeuAlgumaMalhaJanela = false;
    const grupos: Array<[THREE.Group, Set<string>]> = [
      [this.grupoTerreno, this.chunksTerrenoJanelaRemovidos],
      [this.grupoAgua, this.chunksAguaJanelaRemovidos],
    ];
    for (const [grp, removidos] of grupos) {
      for (let i = grp.children.length - 1; i >= 0; i--) {
        const obj = grp.children[i];
        const centroCenaX = obj.userData.cx as number | undefined;
        const centroCenaZ = obj.userData.cz as number | undefined;
        if (centroCenaX === undefined || centroCenaZ === undefined) continue;
        const centroGlobalX = centroGlobalChunkJanela(centroCenaX, this.offsetCenaX);
        const centroGlobalZ = centroGlobalChunkJanela(centroCenaZ, this.offsetCenaZ);
        const chave = `${Math.floor(centroGlobalX / TAMANHO_CHUNK)},${Math.floor(centroGlobalZ / TAMANHO_CHUNK)}`;
        if (!chavesRegeneradas.has(chave)) continue;
        grp.remove(obj);
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
        removidos.add(chave);
        removeuAlgumaMalhaJanela = true;
      }
    }

    if (removeuAlgumaMalhaJanela) {
      const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
      const lotesFiltrados = filtrarLotesPropsForaChunks(
        this.lotesCenaJanela,
        this.offsetCenaX,
        this.offsetCenaZ,
        this.chunksTerrenoJanelaRemovidos,
      );
      this.colisaoProps.definirJanelaInicial(lotesFiltrados, this.otimizacaoVooAtiva);
      this.props.carregarLotes(lotesFiltrados, usarSombras, this.otimizacaoVooAtiva);
      this.nodosColeta.removerChunk('inicial');
      this.nodosColeta.registrarChunk('inicial', lotesFiltrados, this.props.grupo, this.horaTotalJogo);
      if (this.otimizacaoVooAtiva) {
        this.coberturaGrama.limpar(true);
        this.recursosChao.limparItensChao(true);
      } else {
        this.coberturaGrama.carregarMapa(m, this.chunksTerrenoJanelaRemovidos, true);
        this.recursosChao.carregarMapa(m, lotesFiltrados, this.chunksTerrenoJanelaRemovidos, true);
      }
      if (this.zonasConstrucao.length > 0) {
        this.props.ocultarInstanciasEmZonas(this.zonasConstrucao);
        this.colisaoProps.removerCilindrosPropEmZonas(this.zonasConstrucao, '__janela__');
      }
    }
  }

  private sincronizarChunksRegeneradosJanelaInicial(
    chunksRegenerados: Array<{ cx: number; cz: number; dados: DadosChunkPuro }>,
  ): void {
    const m = this.mapaAtual;
    if (!m || chunksRegenerados.length === 0) return;

    sincronizarChunksNoMapaInicial(m, this.origemJanelaX, this.origemJanelaZ, chunksRegenerados);
    if (this.mapaMetaTex) {
      this.mapaMetaTex.needsUpdate = true;
    }

    const chavesRegeneradas = new Set<string>();
    for (let i = 0; i < chunksRegenerados.length; i++) {
      const c = chunksRegenerados[i];
      const chave = `${c.cx},${c.cz}`;
      chavesRegeneradas.add(chave);
      this.chunksTerrenoJanelaRemovidos.add(chave);
      this.chunksAguaJanelaRemovidos.add(chave);
      this.streaming.liberarChunkJanelaInicial(c.cx, c.cz);
    }

    let removeuAlgumaMalhaJanela = false;
    const grupos: Array<[THREE.Group, Set<string>]> = [
      [this.grupoTerreno, this.chunksTerrenoJanelaRemovidos],
      [this.grupoAgua, this.chunksAguaJanelaRemovidos],
    ];
    for (const [grp, removidos] of grupos) {
      for (let i = grp.children.length - 1; i >= 0; i--) {
        const obj = grp.children[i];
        const centroCenaX = obj.userData.cx as number | undefined;
        const centroCenaZ = obj.userData.cz as number | undefined;
        if (centroCenaX === undefined || centroCenaZ === undefined) continue;
        const centroGlobalX = centroGlobalChunkJanela(centroCenaX, this.offsetCenaX);
        const centroGlobalZ = centroGlobalChunkJanela(centroCenaZ, this.offsetCenaZ);
        const chave = `${Math.floor(centroGlobalX / TAMANHO_CHUNK)},${Math.floor(centroGlobalZ / TAMANHO_CHUNK)}`;
        if (!chavesRegeneradas.has(chave)) continue;
        grp.remove(obj);
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
        removidos.add(chave);
        removeuAlgumaMalhaJanela = true;
      }
    }

    if (removeuAlgumaMalhaJanela) {
      const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
      const lotesFiltrados = filtrarLotesPropsForaChunks(
        this.lotesCenaJanela,
        this.offsetCenaX,
        this.offsetCenaZ,
        this.chunksTerrenoJanelaRemovidos,
      );
      this.colisaoProps.definirJanelaInicial(lotesFiltrados, this.otimizacaoVooAtiva);
      this.props.carregarLotes(lotesFiltrados, usarSombras, this.otimizacaoVooAtiva);
      this.nodosColeta.removerChunk('inicial');
      this.nodosColeta.registrarChunk('inicial', lotesFiltrados, this.props.grupo, this.horaTotalJogo);
      if (this.otimizacaoVooAtiva) {
        this.coberturaGrama.limpar(true);
        this.recursosChao.limparItensChao(true);
      } else {
        this.coberturaGrama.carregarMapa(m, this.chunksTerrenoJanelaRemovidos, true);
        this.recursosChao.carregarMapa(m, lotesFiltrados, this.chunksTerrenoJanelaRemovidos, true);
      }
      if (this.zonasConstrucao.length > 0) {
        this.props.ocultarInstanciasEmZonas(this.zonasConstrucao);
        this.colisaoProps.removerCilindrosPropEmZonas(this.zonasConstrucao, '__janela__');
      }
    }
  }

  private registrarZonasConstrucao(zonas: readonly ZonaExclusaoConstrucao[]): void {
    if (zonas.length === 0) return;
    adicionarOuSubstituirZonas(this.zonasConstrucao, zonas);
    this.coberturaGrama.registrarZonasSemGrama(zonas);
    this.recursosChao.registrarZonasSemRecursos(zonas);
    this.nodosColeta.registrarZonasBloqueadas(zonas);
    this.props.ocultarInstanciasEmZonas(zonas);
    this.colisaoProps.removerCilindrosPropEmZonas(zonas, '__janela__');
    this.streaming.aplicarEmGruposProps((grupoProps, ox, oz, chave) => {
      this.props.ocultarInstanciasEmZonas(zonas, grupoProps, ox, oz);
      this.colisaoProps.removerCilindrosPropEmZonas(zonas, chave);
    });
    for (const [key, entry] of Array.from(this.culturasSelvagens.entries())) {
      if (pontoEmZonasConstrucao(zonas, entry.x, entry.z)) {
        this.removerCulturaSelvagem(key, false);
      }
    }
  }

  private removerZonaConstrucao(id: string): void {
    removerZonaPorId(this.zonasConstrucao, id);
    this.coberturaGrama.removerAreaSemGrama(id);
    this.recursosChao.removerAreaSemRecursos(id);
    this.nodosColeta.removerZonaBloqueada(id);
  }

  private readonly chunksTerrenoJanelaRemovidos = new Set<string>();
  private readonly chunksAguaJanelaRemovidos = new Set<string>();
  private lotesCenaJanela: LotePropInstancias[] = [];

  /** Retorna a posição da vila principal em coordenadas globais do mundo. */
  obterPosicaoVilaMundo(): { mundoX: number; mundoZ: number } | null {
    if (!this.vila.ativa) return null;
    return {
      mundoX: this.vila.centroX - this.offsetCenaX,
      mundoZ: this.vila.centroZ - this.offsetCenaZ,
    };
  }

  /**
   * Posiciona o jogador com segurança dentro da praça da Vila Principal (ao redor do poço central),
   * sem colidir com o poço nem com as casas, olhando para o centro da vila.
   */
  posicionarJogadorNaPracaVilaPrincipal(): { gx: number; gz: number; yaw: number } | null {
    const m = this.mapaAtual;
    if (!m || !this.vila.ativa) return null;
    const metade = m.tamanho * 0.5;
    const cilindros = this.vila.obterCilindrosColisao();
    const cx = this.vila.centroX;
    const cz = this.vila.centroZ;
    const raios = [3.9, 4.5, 5.1, 3.3, 5.8];
    const angulos = [
      0, 0.785, 1.57, 2.356, 3.142, 3.927, 4.712, 5.498,
      0.393, 1.178, 1.963, 2.749, 3.534, 4.32, 5.105, 5.89,
    ];

    let gxEscolhido = Math.max(2, Math.min(m.tamanho - 3, Math.floor(cx + 4.0 + metade)));
    let gzEscolhido = Math.max(2, Math.min(m.tamanho - 3, Math.floor(cz + metade)));
    let encontrou = false;

    for (const r of raios) {
      for (const a of angulos) {
        const px = cx + Math.cos(a) * r;
        const pz = cz + Math.sin(a) * r;
        const gxCand = Math.max(2, Math.min(m.tamanho - 3, Math.floor(px + metade)));
        const gzCand = Math.max(2, Math.min(m.tamanho - 3, Math.floor(pz + metade)));
        const tileX = gxCand - metade + 0.5;
        const tileZ = gzCand - metade + 0.5;
        if (Math.hypot(tileX - cx, tileZ - cz) < 2.15) continue;
        const livre = cilindros.every((c) => Math.hypot(tileX - c.x, tileZ - c.z) >= c.raio + 0.85);
        if (livre) {
          gxEscolhido = gxCand;
          gzEscolhido = gzCand;
          encontrou = true;
          break;
        }
      }
      if (encontrou) break;
    }

    const finalX = gxEscolhido - metade + 0.5;
    const finalZ = gzEscolhido - metade + 0.5;
    const yaw = Math.atan2(-(cx - finalX), -(cz - finalZ));
    this.cameraFP.posicionarNoTile(gxEscolhido, gzEscolhido, yaw, -0.02);
    this.ultimoSpawnTile = [gxEscolhido, gzEscolhido];
    return { gx: gxEscolhido, gz: gzEscolhido, yaw };
  }

  /**
   * Posiciona o jogador no seu acampamento inicial, ao lado da cama (saco de dormir)
   * e do baú inicial, olhando para eles.
   */
  posicionarJogadorNoAcampamento(): { gx: number; gz: number; yaw: number } | null {
    const m = this.mapaAtual;
    if (!m || !this.acampamento.ativo) return null;
    const posSaco = this.acampamento.obterPosicaoSaco();
    const posBau = this.acampamento.obterPosicaoBau();
    const pos = calcularSpawnJogadorNoAcampamento({
      tamanhoMapa: m.tamanho,
      centroX: this.acampamento.centroX,
      centroZ: this.acampamento.centroZ,
      yawOrientacao: this.acampamento.yawOrientacao,
      sacoX: posSaco.x,
      sacoZ: posSaco.z,
      bauX: posBau.x,
      bauZ: posBau.z,
      ehAgua: (x, z) => Boolean(this.amostrarMundoCriatura(x, z)?.ehAgua),
    });
    this.cameraFP.posicionarNoTile(pos.gx, pos.gz, pos.yaw, -0.06);
    this.ultimoSpawnTile = [pos.gx, pos.gz];
    return pos;
  }

  /** Retorna o plano global determinístico de cavernas do mundo atual. */
  obterPlanoCavernas() {
    return this.streaming.obterPlanoCavernas();
  }

  /**
   * Lista locais especiais reais próximos da vila (consultado apenas ao gerar/virar dia de missão,
   * nunca por frame) para que o sistema nunca ofereça missão de local inexistente.
   */
  obterContextoLocaisMissoes(
    vilaMundoX: number,
    vilaMundoZ: number,
    podeFabricarPicaretaFerro: boolean,
  ): {
    cavernasDisponiveis: Array<{ id: string; tema: string; mundoX: number; mundoZ: number }>;
    ruinasDisponiveis: Array<{ ruinasId: string; bauId: string; mundoX: number; mundoZ: number }>;
    acampamentosDisponiveis: Array<{ acampamentoId: string; mundoX: number; mundoZ: number }>;
    cristaisDisponiveis: Array<{ id: string; mundoX: number; mundoZ: number }>;
    podeFabricarPicaretaFerro: boolean;
    vilasExistentes: Array<{ vilaId: string; nome: string; mundoX: number; mundoZ: number; alturaBase: number; biomaId: string }>;
  } {
    const raioMax = 420;
    const plano = this.streaming.obterPlanoCavernas();
    const cavernasDisponiveis = (plano?.cavernas ?? [])
      .map((c) => {
        const cx = c.salaCentroGx + 0.5;
        const cz = c.salaCentroGz + 0.5;
        return {
          id: c.id,
          tema: c.nomeTemaInimigoCaverna || c.temaInimigoCaverna || 'pedra',
          mundoX: cx,
          mundoZ: cz,
          dist: Math.hypot(cx - vilaMundoX, cz - vilaMundoZ),
        };
      })
      .filter((c) => c.dist >= 50 && c.dist <= raioMax)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 6)
      .map(({ id, tema, mundoX, mundoZ }) => ({ id, tema, mundoX, mundoZ }));

    const ruinasDisponiveis = Array.from(this.vilarejosRuinas.values())
      .map((entry) => ({
        ruinasId: entry.info.ruinasId,
        bauId: entry.info.bau.bauId,
        mundoX: entry.info.mundoX,
        mundoZ: entry.info.mundoZ,
        dist: Math.hypot(entry.info.mundoX - vilaMundoX, entry.info.mundoZ - vilaMundoZ),
      }))
      .filter((r) => r.dist >= 60 && r.dist <= raioMax)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 6)
      .map(({ ruinasId, bauId, mundoX, mundoZ }) => ({ ruinasId, bauId, mundoX, mundoZ }));

    const acampamentosDisponiveis = Array.from(this.acampamentosBandidos.values())
      .map((entry) => ({
        acampamentoId: entry.info.acampamentoId,
        mundoX: entry.info.mundoX,
        mundoZ: entry.info.mundoZ,
        dist: Math.hypot(entry.info.mundoX - vilaMundoX, entry.info.mundoZ - vilaMundoZ),
      }))
      .filter((a) => a.dist <= raioMax + 80)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 4)
      .map(({ acampamentoId, mundoX, mundoZ }) => ({ acampamentoId, mundoX, mundoZ }));

    const cristaisDisponiveis = this.nodosColeta
      .listarCristaisSombriosAtivos()
      .map((cr, i) => ({
        id: `cristal_${i}_${Math.round(cr.x - this.offsetCenaX)}_${Math.round(cr.z - this.offsetCenaZ)}`,
        mundoX: cr.x - this.offsetCenaX,
        mundoZ: cr.z - this.offsetCenaZ,
        dist: Math.hypot(cr.x - this.offsetCenaX - vilaMundoX, cr.z - this.offsetCenaZ - vilaMundoZ),
      }))
      .filter((cr) => cr.dist <= raioMax + 120)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 4)
      .map(({ id, mundoX, mundoZ }) => ({ id, mundoX, mundoZ }));

    const vilasExistentes = this.obterTodasVilasMapa().map((v) => ({
      vilaId: v.vilaId,
      nome: v.nome,
      mundoX: v.mundoX,
      mundoZ: v.mundoZ,
      alturaBase: v.alturaBase,
      biomaId: v.biomaId,
    }));

    return {
      cavernasDisponiveis,
      ruinasDisponiveis,
      acampamentosDisponiveis,
      cristaisDisponiveis,
      podeFabricarPicaretaFerro,
      vilasExistentes,
    };
  }

  private obterVilaPorId(vilaId: string): VilaHexagonal | null {
    if (vilaId === 'principal') return this.vila;
    if (vilaId === 'outra') return this.outraVila;
    return this.vilasRemotas.get(vilaId)?.vila ?? null;
  }

  private obterChaveColisaoVila(vilaId: string): string {
    if (vilaId === 'principal') return 'vila_estruturas';
    if (vilaId === 'outra') return 'outra_vila_estruturas';
    return `vila_estruturas_${vilaId}`;
  }

  private obterTodosAlvosColheitaVilas(): THREE.Object3D[] {
    const lista: THREE.Object3D[] = [...this.vila.obterAlvosColheita()];
    for (const entry of this.vilasRemotas.values()) {
      if (entry.vila.ativa) {
        lista.push(...entry.vila.obterAlvosColheita());
      }
    }
    if (!this.vilasRemotas.has('outra') && this.outraVila.ativa) {
      lista.push(...this.outraVila.obterAlvosColheita());
    }
    return lista;
  }

  private obterAlvosCercaVilas(): THREE.Object3D[] {
    const lista: THREE.Object3D[] = [...this.vila.obterAlvosCerca()];
    for (const entry of this.vilasRemotas.values()) {
      if (entry.vila.ativa) {
        lista.push(...entry.vila.obterAlvosCerca());
      }
    }
    if (!this.vilasRemotas.has('outra') && this.outraVila.ativa) {
      lista.push(...this.outraVila.obterAlvosCerca());
    }
    return lista;
  }

  private buscarDestinoAmarrarCorda(
    orig: THREE.Vector3,
    dir: THREE.Vector3,
  ): { destino: 'arvore' | 'cerca' | 'construcao' | 'rocha' | 'objeto'; x: number; y: number; z: number } | null {
    this.raycasterInteracao.set(orig, dir);
    const alvosCerca = this.obterAlvosCercaVilas();
    if (alvosCerca.length > 0) {
      this.raycasterInteracao.far = 4.3;
      const hitsCerca = this.raycasterInteracao.intersectObjects(alvosCerca, false);
      if (hitsCerca.length > 0) {
        const pos = hitsCerca[0].object.userData.cercaPos as
          | { x: number; y: number; z: number }
          | undefined;
        if (pos) {
          return { destino: 'cerca', x: pos.x, y: pos.y + 0.65, z: pos.z };
        }
      }
    }
    const nodo = this.nodosColeta.buscarNodoAlvo(orig, dir, 4.3);
    if (nodo) {
      const cat = obterInfoNodoColeta(nodo.tipo)?.categoria;
      if (cat === 'arvore' || cat === 'arvore_nobre') {
        return { destino: 'arvore', x: nodo.x, y: nodo.y + 0.95, z: nodo.z };
      }
      if (
        cat === 'rocha' ||
        cat === 'carvao' ||
        cat === 'cobre' ||
        cat === 'ferro' ||
        cat === 'prata' ||
        cat === 'ouro' ||
        cat === 'cristal_sombrio'
      ) {
        return { destino: 'rocha', x: nodo.x, y: nodo.y + 0.65, z: nodo.z };
      }
    }
    const hitParede = this.construcao.intersecarParedes(orig, dir, 4.3);
    if (hitParede) {
      return { destino: 'construcao', x: hitParede.x, y: hitParede.y, z: hitParede.z };
    }
    const alvoForja = this.forjas.buscarForjaAlvo(this.raycasterInteracao, 4.3);
    if (alvoForja) {
      return { destino: 'objeto', x: alvoForja.x, y: alvoForja.y + 0.7, z: alvoForja.z };
    }
    return null;
  }

  private limparVilasRemotas(): void {
    for (const [id, entry] of this.vilasRemotas.entries()) {
      entry.vila.limpar();
      if (id !== 'outra') {
        this.scene.remove(entry.vila.grupo);
        entry.vila.dispose();
      }
    }
    this.vilasRemotas.clear();
    this.ultimoCheckVilasRemotasMs = 0;
  }

  /** Retorna a lista completa das 10 vilas distribuídas no mundo (com cor do telhado do bioma). */
  obterTodasVilasMapa(): InfoVilaMapa[] {
    const lista: InfoVilaMapa[] = [];
    if (this.infoVilaPrincipal) {
      lista.push(this.infoVilaPrincipal);
    } else if (this.vila.ativa) {
      const biomaId = this.vila.biomaId || 'planicie';
      lista.push({
        vilaId: 'principal',
        nome: gerarNomeVilaPorBioma(biomaId, 0),
        mundoX: this.vila.centroX - this.offsetCenaX,
        mundoZ: this.vila.centroZ - this.offsetCenaZ,
        alturaBase: this.vila.alturaBase,
        biomaId,
        ehPrincipal: true,
        corMapa: corHexTelhadoVilaBioma(biomaId),
      });
    }
    for (const entry of this.vilasRemotas.values()) {
      lista.push(entry.info);
    }
    return lista;
  }

  /** Retorna as estradas já planejadas para o mundo atual (para desenho no mapa expandido). */
  obterEstradasMapa(): EstradaSerializada[] {
    return this.planoEstradasAtual?.estradas ?? this.streaming.obterPlanoEstradas()?.estradas ?? [];
  }

  private construirVilaRemota(vilaId: string): void {
    const entry = this.vilasRemotas.get(vilaId);
    if (!entry || entry.construida || !this.mapaAtual) return;
    entry.construida = true;
    if (vilaId === 'outra') this.outraVilaConstruida = true;

    const cenaX = entry.info.mundoX + this.offsetCenaX;
    const cenaZ = entry.info.mundoZ + this.offsetCenaZ;
    const amostraCentro = this.amostrarMundoCriatura(cenaX, cenaZ);
    if (amostraCentro && !amostraCentro.ehAgua) {
      entry.info.biomaId = amostraCentro.biomaId;
      entry.info.corMapa = corHexTelhadoVilaBioma(amostraCentro.biomaId);
    }

    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    entry.vila.construir(
      cenaX,
      cenaZ,
      (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? entry.info.alturaBase,
      usarSombras,
      (x, z) => Boolean(this.amostrarMundoCriatura(x, z)?.ehAgua),
      entry.info.alturaBase,
      entry.info.biomaId,
    );
    this.colisaoProps.registrarCilindros(
      this.obterChaveColisaoVila(vilaId),
      entry.vila.obterCilindrosColisao(),
    );
    this.registrarZonasConstrucao(entry.vila.obterZonasConstrucao());
    this.criaturas.popularVilaRemota(
      vilaId,
      entry.vila,
      (x, z) => this.amostrarMundoCriatura(x, z),
      usarSombras,
    );

    if (vilaId === 'outra') {
      this.outraVilaInfo = {
        mundoX: entry.info.mundoX,
        mundoZ: entry.info.mundoZ,
        nome: entry.info.nome,
      };
    }
  }

  private atualizarConstrucaoVilasRemotas(camCenaX: number, camCenaZ: number): void {
    if (this.vilasRemotas.size === 0 || !this.mapaAtual) return;
    const agora = performance.now();
    if (agora - this.ultimoCheckVilasRemotasMs < 250) return;
    this.ultimoCheckVilasRemotasMs = agora;

    const camMundoX = camCenaX - this.offsetCenaX;
    const camMundoZ = camCenaZ - this.offsetCenaZ;
    for (const [vilaId, entry] of this.vilasRemotas.entries()) {
      if (entry.construida) continue;
      if (Math.hypot(entry.info.mundoX - camMundoX, entry.info.mundoZ - camMundoZ) <= RAIO_CONSTRUCAO_VILA_REMOTA) {
        this.construirVilaRemota(vilaId);
      }
    }
  }

  private limparCidadesMuradas(): void {
    for (const [id, entry] of this.cidadesMuradas.entries()) {
      this.colisaoProps.removerGrupo(`cidade_estruturas_${id}`);
      entry.cidade.limpar();
      this.scene.remove(entry.cidade.grupo);
      entry.cidade.dispose();
    }
    this.cidadesMuradas.clear();
    this.ultimoCheckCidadesMuradasMs = 0;
    this.dentroCidadeAmaldicoada = false;
    this.horaAntesCidadeAmaldicoada = null;
    this.ultimoSyncHoraAmaldicoadaMs = 0;
  }

  /** Retorna a lista completa das 4 cidades muradas únicas do mundo (sempre visíveis no mapa aberto). */
  obterTodasCidadesMapa(): InfoCidadeMapa[] {
    const lista: InfoCidadeMapa[] = [];
    for (const entry of this.cidadesMuradas.values()) {
      lista.push(entry.info);
    }
    return lista;
  }

  /** Retorna os Acampamentos de Bandidos planejados no mundo para exibição no mapa e minimapa. */
  obterTodosAcampamentosBandidosMapa(): InfoAcampamentoBandidosMapa[] {
    const lista: InfoAcampamentoBandidosMapa[] = [];
    for (const entry of this.acampamentosBandidos.values()) {
      lista.push({
        acampamentoId: entry.info.acampamentoId,
        nome: entry.info.nome,
        mundoX: entry.info.mundoX,
        mundoZ: entry.info.mundoZ,
      });
    }
    return lista;
  }

  /** Retorna lista vazia/planejada de Vilarejos em Ruínas (compatibilidade de API). */
  obterVilarejoRuinasMapa(): InfoVilarejoRuinasMapa | null {
    return null;
  }

  /** Retorna o tier de dificuldade/loot de um baú escondido de ruína pelo seu bauId. */
  obterTierBauRuina(bauId: string): TierRuina | null {
    if (!bauId.startsWith(PREFIXO_BAU_RUINA)) return null;
    const ruinasId = this.bauRuinaParaRuinaId.get(bauId);
    if (!ruinasId) return null;
    return this.vilarejosRuinas.get(ruinasId)?.info.tier ?? null;
  }

  private limparVilarejoRuinas(): void {
    for (const [id, entry] of this.vilarejosRuinas.entries()) {
      this.colisaoProps.removerGrupo(`vilarejo_ruinas_${id}`);
      if (entry.estrutura) {
        this.scene.remove(entry.estrutura.grupo);
        entry.estrutura.dispose();
      }
    }
    this.vilarejosRuinas.clear();
    this.bauRuinaParaRuinaId.clear();
    this.ultimoCheckVilarejosRuinasMs = 0;
  }

  /** Retorna a profundidade e o rótulo de um baú de caverna pelo seu bauId. */
  obterInfoBauCaverna(
    bauId: string,
  ): { profundidade: 1 | 2 | 3 | 4; nomeProfundidade: string } | null {
    if (!bauId.startsWith(PREFIXO_BAU_CAVERNA)) return null;
    const built = this.bausCavernas3D.get(bauId);
    if (built) {
      return {
        profundidade: built.bau.profundidade,
        nomeProfundidade: built.bau.nomeProfundidade,
      };
    }
    const plano = this.streaming.obterPlanoCavernas();
    if (!plano) return null;
    for (let i = 0; i < plano.cavernas.length; i++) {
      const bau = plano.cavernas[i].bau;
      if (bau.bauId === bauId) {
        return {
          profundidade: bau.profundidade,
          nomeProfundidade: bau.nomeProfundidade,
        };
      }
    }
    return null;
  }

  private limparCavernas3D(): void {
    for (const entry of this.bausCavernas3D.values()) {
      this.colisaoProps.removerGrupo(`bau_caverna_${entry.bau.bauId}`);
      this.scene.remove(entry.grupo);
      for (const g of entry.geos) g.dispose();
    }
    this.bausCavernas3D.clear();
    this.cavernasPopuladas.clear();
    this.ultimoCheckCavernasProximasMs = 0;
  }

  private atualizarCavernasProximas(camCenaX: number, camCenaZ: number): void {
    const plano = this.streaming.obterPlanoCavernas();
    if (!plano || plano.cavernas.length === 0) return;
    const agora = performance.now();
    if (agora - this.ultimoCheckCavernasProximasMs < 400) return;
    this.ultimoCheckCavernasProximasMs = agora;

    // Remove baús muito distantes (> 220 m) para manter contagem de malhas sempre enxuta em voo
    const raioDescarregarSq = 220 * 220;
    for (const [bauId, entry] of this.bausCavernas3D.entries()) {
      const dx = entry.cenaX - camCenaX;
      const dz = entry.cenaZ - camCenaZ;
      if (dx * dx + dz * dz > raioDescarregarSq) {
        this.colisaoProps.removerGrupo(`bau_caverna_${bauId}`);
        this.scene.remove(entry.grupo);
        for (const g of entry.geos) g.dispose();
        this.bausCavernas3D.delete(bauId);
      }
    }

    const camMundoX = camCenaX - this.offsetCenaX;
    const camMundoZ = camCenaZ - this.offsetCenaZ;
    const candidatas = obterCavernasProximas(plano, camMundoX, camMundoZ, 120);
    if (candidatas.length === 0) return;

    const raioAtivarSq = 110 * 110;
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    let criadosNesteTick = 0;

    for (let i = 0; i < candidatas.length; i++) {
      const cav = candidatas[i];
      const bau = cav.bau;
      const jaBau = this.bausCavernas3D.has(bau.bauId);
      const jaPop = this.cavernasPopuladas.has(cav.id);
      if (jaBau && jaPop) continue;

      const cxCav = (cav.entradaGx + bau.gx) * 0.5 + this.offsetCenaX;
      const czCav = (cav.entradaGz + bau.gz) * 0.5 + this.offsetCenaZ;
      const dx = cxCav - camCenaX;
      const dz = czCav - camCenaZ;
      if (dx * dx + dz * dz > raioAtivarSq) continue;

      if (!jaBau) {
        if (!this.recursosBauCaverna) {
          this.recursosBauCaverna = criarRecursosBauPadrao();
        }
        const cenaX = bau.x + this.offsetCenaX;
        const cenaZ = bau.z + this.offsetCenaZ;
        const inst = criarBauMadeiraPadrao(this.recursosBauCaverna, {
          x: cenaX,
          y: bau.y,
          z: cenaZ,
          yaw: bau.yaw,
          interacao: 'bau_caverna',
          bauId: bau.bauId,
          castShadow: false,
          receiveShadow: usarSombras,
        });
        if (inst) {
          this.scene.add(inst.grupo);
          this.colisaoProps.registrarCilindros(`bau_caverna_${bau.bauId}`, [
            { x: cenaX, z: cenaZ, yBase: bau.y, raio: 0.45, altura: 0.72 },
          ]);
          this.bausCavernas3D.set(bau.bauId, {
            bau,
            grupo: inst.grupo,
            alvos: inst.alvos,
            tampa: inst.tampa,
            aberto: false,
            anguloTampa: 0,
            geos: inst.geos,
            cenaX,
            cenaZ,
          });
        }
      }

      if (!jaPop) {
        this.cavernasPopuladas.add(cav.id);
        this.criaturas.popularCaverna(cav, this.offsetCenaX, this.offsetCenaZ, usarSombras);
      }

      criadosNesteTick++;
      if (criadosNesteTick >= 1) break;
    }
  }

  private construirVilarejoRuinas(ruinasId: string): VilarejoRuinasPlanejado | null {
    const entry = this.vilarejosRuinas.get(ruinasId);
    if (!entry || entry.construida || !this.mapaAtual) return null;

    const info = entry.info;
    const amostraCentro = this.amostrarMundoCriatura(
      info.mundoX + this.offsetCenaX,
      info.mundoZ + this.offsetCenaZ,
    );
    if (!amostraCentro) return null;

    info.alturaBase = alturaNaLaje(Math.max(1.0, amostraCentro.altura));

    this.aplicarZonaAplanamentoGlobal({
      mundoX: info.mundoX,
      mundoZ: info.mundoZ,
      alturaAlvo: info.alturaBase,
      raioPlano: RAIO_PLANO_VILAREJO_RUINAS,
      raioTransicao: 6.5,
    });

    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const estrutura = new VilarejoRuinas3D(info, this.offsetCenaX, this.offsetCenaZ, usarSombras);
    entry.estrutura = estrutura;
    this.scene.add(estrutura.grupo);
    this.colisaoProps.registrarCilindros(
      `vilarejo_ruinas_${ruinasId}`,
      estrutura.obterCilindrosColisao(),
    );
    this.registrarZonasConstrucao(estrutura.obterZonasConstrucao(`vilarejo_ruinas_${ruinasId}`));
    this.criaturas.popularVilarejoRuinas(
      info,
      this.offsetCenaX,
      this.offsetCenaZ,
      (sx, sz) => this.amostrarMundoCriatura(sx, sz),
      usarSombras,
    );
    entry.construida = true;
    return info;
  }

  private atualizarConstrucaoVilarejosRuinas(camCenaX: number, camCenaZ: number): void {
    if (this.vilarejosRuinas.size === 0 || !this.mapaAtual) return;
    const agora = performance.now();
    if (agora - this.ultimoCheckVilarejosRuinasMs < 380) return;
    this.ultimoCheckVilarejosRuinasMs = agora;

    const camMundoX = camCenaX - this.offsetCenaX;
    const camMundoZ = camCenaZ - this.offsetCenaZ;
    let construidasNesteTick = 0;
    for (const [ruinasId, entry] of this.vilarejosRuinas.entries()) {
      if (entry.construida) continue;
      if (
        Math.hypot(entry.info.mundoX - camMundoX, entry.info.mundoZ - camMundoZ) <=
        RAIO_CONSTRUCAO_VILAREJO_RUINAS
      ) {
        this.construirVilarejoRuinas(ruinasId);
        construidasNesteTick++;
        // Constrói no máximo 1 ruína por check para evitar picos de frame em voo
        if (construidasNesteTick >= 1) break;
      }
    }
  }

  private buscarBauRuinaNaMira(): string | null {
    const px = this.cameraFP.posicao.x;
    const pz = this.cameraFP.posicao.z;
    const alvos: THREE.Object3D[] = [];
    for (const entry of this.vilarejosRuinas.values()) {
      if (!entry.construida || !entry.estrutura) continue;
      const dx = entry.estrutura.cenaX - px;
      const dz = entry.estrutura.cenaZ - pz;
      if (dx * dx + dz * dz > 22 * 22) continue;
      const pb = entry.estrutura.obterPosicaoBauCena();
      const bx = pb.x - px;
      const bz = pb.z - pz;
      if (bx * bx + bz * bz <= 3.0 * 3.0) {
        alvos.push(...entry.estrutura.obterAlvosBau());
      }
    }
    for (const b of this.bausCavernas3D.values()) {
      const bx = b.cenaX - px;
      const bz = b.cenaZ - pz;
      if (bx * bx + bz * bz <= 3.2 * 3.2) {
        alvos.push(...b.alvos);
      }
    }
    if (alvos.length === 0) return null;
    this.raycasterInteracao.setFromCamera(this.ndcInteracao, this.cameraFP.camera);
    this.raycasterInteracao.far = 4.2;
    const hits = this.raycasterInteracao.intersectObjects(alvos, false);
    if (hits.length === 0) return null;
    const bauId = hits[0].object.userData.bauId as string | undefined;
    return bauId ?? null;
  }

  private construirCidadeMurada(
    cidadeId: string,
    permitirGerarChunks = false,
  ): PlanoCidadeMurada | null {
    const entry = this.cidadesMuradas.get(cidadeId);
    if (!entry || entry.construida || !this.mapaAtual) return null;

    const info = entry.info;
    const rBox = Math.ceil(Math.max(44, info.raioMedio * 1.45)) + 30;
    if (permitirGerarChunks) {
      this.streaming.garantirChunksAreaParaAmostra(
        info.mundoX - rBox,
        info.mundoZ - rBox,
        info.mundoX + rBox,
        info.mundoZ + rBox,
      );
    }

    const amostrarReal = (mx: number, mz: number) =>
      this.amostrarMundoCriatura(mx + this.offsetCenaX, mz + this.offsetCenaZ);

    // Garante que o terreno real do centro e dos 4 quadrantes da muralha já foi carregado pelo streaming
    const rProbe = Math.max(18, info.raioMedio * 0.85);
    const probes: Array<[number, number]> = [
      [info.mundoX, info.mundoZ],
      [info.mundoX + rProbe, info.mundoZ],
      [info.mundoX - rProbe, info.mundoZ],
      [info.mundoX, info.mundoZ + rProbe],
      [info.mundoX, info.mundoZ - rProbe],
    ];
    for (const [px, pz] of probes) {
      if (!amostrarReal(px, pz)) return null;
    }

    const amostraCentro = amostrarReal(info.mundoX, info.mundoZ);
    if (amostraCentro) {
      info.biomaId = amostraCentro.biomaId;
      info.corMapa = corHexTelhadoVilaBioma(amostraCentro.biomaId);
    }

    const plano = planejarEstruturasCidadeMurada(
      info,
      (mx, mz) => amostrarReal(mx, mz)?.altura ?? info.alturaBase,
      (mx, mz) => Boolean(amostrarReal(mx, mz)?.ehAgua),
    );

    // Aplica a grade pré-nivelada da cidade (pequenos patamares com Δ <= 2 lajes entre vizinhos,
    // preservando rios e suavizando a borda externa contra a montanha)
    this.aplicarZonaCidadeNiveladaGlobal(plano.zonaNivelada);

    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    entry.cidade.construir(info, plano, this.offsetCenaX, this.offsetCenaZ, usarSombras);
    this.colisaoProps.registrarCilindros(
      `cidade_estruturas_${cidadeId}`,
      entry.cidade.obterCilindrosColisao(),
    );
    this.registrarZonasConstrucao(entry.cidade.obterZonasConstrucao());
    // Bloqueia e remove qualquer Cristal Sombrio dentro da cidade (especialmente cidades habitadas sem ameaças)
    if (!info.ehDesabitada) {
      this.nodosColeta.registrarZonaSemCristais(
        `cidade_${cidadeId}`,
        info.mundoX + this.offsetCenaX,
        info.mundoZ + this.offsetCenaZ,
        info.raioMedio + 14,
      );
    }
    this.criaturas.popularCidadeMurada(
      info,
      plano,
      this.offsetCenaX,
      this.offsetCenaZ,
      (sx, sz) => this.amostrarMundoCriatura(sx, sz),
      usarSombras,
    );
    entry.construida = true;
    return plano;
  }

  /**
   * MODO TESTE: posiciona o jogador um pouco antes da entrada da cidade sombria (desabitada)
   * durante o dia (11:30), olhando diretamente para o portão principal.
   */
  private posicionarTestePertoCidade(): boolean {
    if (this.cidadesMuradas.size === 0 || !this.mapaAtual) return false;
    let alvoEntry = Array.from(this.cidadesMuradas.values()).find(
      (e) => e.info.ehDesabitada || e.info.arquetipo === 'desabitada',
    );
    if (!alvoEntry) {
      alvoEntry = this.cidadesMuradas.values().next().value;
    }
    if (!alvoEntry) return false;

    const plano = this.construirCidadeMurada(alvoEntry.info.cidadeId, true);
    if (!plano) return false;

    const ponto = obterPontoForaPortao(
      plano,
      alvoEntry.info.mundoX,
      alvoEntry.info.mundoZ,
      20,
    );
    let testeMundoX = ponto.mundoX;
    let testeMundoZ = ponto.mundoZ;
    const dirOutX = plano.portao.mundoX - alvoEntry.info.mundoX;
    const dirOutZ = plano.portao.mundoZ - alvoEntry.info.mundoZ;
    const dirOutLen = Math.hypot(dirOutX, dirOutZ) || 1;
    const ux = dirOutX / dirOutLen;
    const uz = dirOutZ / dirOutLen;

    // Garante que o jogador nasça fora do perímetro amaldiçoado e da linha do portão
    let passos = 0;
    while (estaDentroPoligonoCidade(alvoEntry.info, testeMundoX, testeMundoZ, 6) && passos < 6) {
      testeMundoX += ux * 5;
      testeMundoZ += uz * 5;
      passos++;
    }
    const yawParaCidade = Math.atan2(
      -(plano.portao.mundoX - testeMundoX),
      -(plano.portao.mundoZ - testeMundoZ),
    );

    this.streaming.garantirChunksAreaParaAmostra(
      testeMundoX - 24,
      testeMundoZ - 24,
      testeMundoX + 24,
      testeMundoZ + 24,
    );
    const metade = this.mapaAtual.tamanho * 0.5;
    const testeGx = testeMundoX + this.offsetCenaX + metade - 0.5;
    const testeGz = testeMundoZ + this.offsetCenaZ + metade - 0.5;
    this.cameraFP.posicionarNoTile(testeGx, testeGz, yawParaCidade, 0.08);

    this.dentroCidadeAmaldicoada = false;
    this.horaAntesCidadeAmaldicoada = null;
    this.definirHora(11.5);
    this.callbacks.onHoraAuto?.(this.hora);
    return true;
  }

  private atualizarConstrucaoCidadesMuradas(camCenaX: number, camCenaZ: number): void {
    if (this.cidadesMuradas.size === 0 || !this.mapaAtual) return;
    const agora = performance.now();
    if (agora - this.ultimoCheckCidadesMuradasMs < 350) return;
    this.ultimoCheckCidadesMuradasMs = agora;

    const camMundoX = camCenaX - this.offsetCenaX;
    const camMundoZ = camCenaZ - this.offsetCenaZ;
    for (const [cidadeId, entry] of this.cidadesMuradas.entries()) {
      if (entry.construida) continue;
      if (
        Math.hypot(entry.info.mundoX - camMundoX, entry.info.mundoZ - camMundoZ) <=
        RAIO_CONSTRUCAO_CIDADE
      ) {
        this.construirCidadeMurada(cidadeId);
      }
    }
  }

  private limparCasasNecromante(): void {
    for (const [id, entry] of this.casasNecromante.entries()) {
      this.colisaoProps.removerGrupo(`casa_necromante_${id}`);
      if (entry.casa) {
        this.scene.remove(entry.casa.grupo);
        entry.casa.dispose();
      }
    }
    this.casasNecromante.clear();
    this.ultimoCheckCasasNecromanteMs = 0;
  }

  private construirCasaNecromante(
    casaId: string,
    permitirGerarChunks = false,
  ): CasaNecromantePlanejada | null {
    const entry = this.casasNecromante.get(casaId);
    if (!entry || entry.construida || !this.mapaAtual) return null;

    const info = entry.info;
    if (permitirGerarChunks) {
      this.streaming.garantirChunksAreaParaAmostra(
        info.mundoX - 28,
        info.mundoZ - 28,
        info.mundoX + 28,
        info.mundoZ + 28,
      );
    }

    const amostrarReal = (mx: number, mz: number) =>
      this.amostrarMundoCriatura(mx + this.offsetCenaX, mz + this.offsetCenaZ);
    const amostraCentro = amostrarReal(info.mundoX, info.mundoZ);
    if (!amostraCentro) return null;

    info.alturaBase = alturaNaLaje(Math.max(1.0, amostraCentro.altura));

    this.aplicarZonaAplanamentoGlobal({
      mundoX: info.mundoX,
      mundoZ: info.mundoZ,
      alturaAlvo: info.alturaBase,
      raioPlano: RAIO_PLANO_CASA_NECROMANTE,
      raioTransicao: 5.5,
    });

    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const casa3D = new CasaNecromante3D(info, this.offsetCenaX, this.offsetCenaZ, usarSombras);
    entry.casa = casa3D;
    this.scene.add(casa3D.grupo);
    this.colisaoProps.registrarCilindros(
      `casa_necromante_${casaId}`,
      casa3D.obterCilindrosColisao(),
    );
    this.registrarZonasConstrucao(casa3D.obterZonasConstrucao(`casa_necromante_${casaId}`));
    this.criaturas.popularCasaNecromante(
      info,
      this.offsetCenaX,
      this.offsetCenaZ,
      (sx, sz) => this.amostrarMundoCriatura(sx, sz),
      usarSombras,
    );
    entry.construida = true;
    return info;
  }

  private atualizarConstrucaoCasasNecromante(camCenaX: number, camCenaZ: number): void {
    if (this.casasNecromante.size === 0 || !this.mapaAtual) return;
    const agora = performance.now();
    if (agora - this.ultimoCheckCasasNecromanteMs < 300) return;
    this.ultimoCheckCasasNecromanteMs = agora;

    const camMundoX = camCenaX - this.offsetCenaX;
    const camMundoZ = camCenaZ - this.offsetCenaZ;
    for (const [casaId, entry] of this.casasNecromante.entries()) {
      if (entry.construida) continue;
      if (
        Math.hypot(entry.info.mundoX - camMundoX, entry.info.mundoZ - camMundoZ) <=
        RAIO_CONSTRUCAO_CASA_NECROMANTE
      ) {
        this.construirCasaNecromante(casaId);
      }
    }
  }

  private limparAcampamentosBandidos(): void {
    for (const [id, entry] of this.acampamentosBandidos.entries()) {
      this.colisaoProps.removerGrupo(`acampamento_bandidos_${id}`);
      if (entry.estrutura) {
        this.scene.remove(entry.estrutura.grupo);
        entry.estrutura.dispose();
      }
    }
    this.acampamentosBandidos.clear();
    this.ultimoCheckAcampamentosBandidosMs = 0;
  }

  private construirAcampamentoBandidos(
    acampamentoId: string,
    permitirGerarChunks = false,
  ): AcampamentoBandidosPlanejado | null {
    const entry = this.acampamentosBandidos.get(acampamentoId);
    if (!entry || entry.construida || !this.mapaAtual) return null;

    const info = entry.info;
    if (permitirGerarChunks) {
      this.streaming.garantirChunksAreaParaAmostra(
        info.mundoX - 28,
        info.mundoZ - 28,
        info.mundoX + 28,
        info.mundoZ + 28,
      );
    }

    const amostrarReal = (mx: number, mz: number) =>
      this.amostrarMundoCriatura(mx + this.offsetCenaX, mz + this.offsetCenaZ);
    const amostraCentro = amostrarReal(info.mundoX, info.mundoZ);
    if (!amostraCentro) return null;

    info.alturaBase = alturaNaLaje(Math.max(1.0, amostraCentro.altura));

    this.aplicarZonaAplanamentoGlobal({
      mundoX: info.mundoX,
      mundoZ: info.mundoZ,
      alturaAlvo: info.alturaBase,
      raioPlano: RAIO_PLANO_ACAMPAMENTO_BANDIDOS,
      raioTransicao: 6.0,
    });

    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const estrutura = new AcampamentoBandidos3D(
      info,
      this.offsetCenaX,
      this.offsetCenaZ,
      usarSombras,
      this.acampamento.obterRecursosFogueira(),
    );
    entry.estrutura = estrutura;
    this.scene.add(estrutura.grupo);
    this.colisaoProps.registrarCilindros(
      `acampamento_bandidos_${acampamentoId}`,
      estrutura.obterCilindrosColisao(),
    );
    this.registrarZonasConstrucao(
      estrutura.obterZonasConstrucao(`acampamento_bandidos_${acampamentoId}`),
    );
    this.criaturas.popularAcampamentoBandidos(
      info,
      this.offsetCenaX,
      this.offsetCenaZ,
      (sx, sz) => this.amostrarMundoCriatura(sx, sz),
      usarSombras,
    );
    entry.construida = true;
    return info;
  }

  private atualizarConstrucaoAcampamentosBandidos(camCenaX: number, camCenaZ: number): void {
    if (this.acampamentosBandidos.size === 0 || !this.mapaAtual) return;
    const agora = performance.now();
    if (agora - this.ultimoCheckAcampamentosBandidosMs < 320) return;
    this.ultimoCheckAcampamentosBandidosMs = agora;

    const camMundoX = camCenaX - this.offsetCenaX;
    const camMundoZ = camCenaZ - this.offsetCenaZ;
    for (const [acampamentoId, entry] of this.acampamentosBandidos.entries()) {
      if (entry.construida) continue;
      if (
        Math.hypot(entry.info.mundoX - camMundoX, entry.info.mundoZ - camMundoZ) <=
        RAIO_CONSTRUCAO_ACAMPAMENTO_BANDIDOS
      ) {
        this.construirAcampamentoBandidos(acampamentoId);
      }
    }
  }

  /**
   * MODO TESTE: posiciona o jogador dentro do bioma Floresta Sombria próximo à Casa do Necromante,
   * olhando diretamente para a casa quadrada, torre hexagonal, horta, necromante e esqueleto amigo.
   */
  private posicionarTesteCasaNecromante(): boolean {
    if (this.casasNecromante.size === 0 || !this.mapaAtual) return false;
    const alvoEntry =
      Array.from(this.casasNecromante.values()).find((e) => e.info.ehFlorestaSombria) ??
      this.casasNecromante.values().next().value;
    if (!alvoEntry) return false;

    const info = this.construirCasaNecromante(alvoEntry.info.casaId, true);
    if (!info) return false;

    const dirFrenteX = Math.sin(info.yaw);
    const dirFrenteZ = Math.cos(info.yaw);
    const dirLatX = Math.cos(info.yaw);
    const dirLatZ = -Math.sin(info.yaw);

    const testeMundoX = info.mundoX + dirFrenteX * 11.5 + dirLatX * 0.6;
    const testeMundoZ = info.mundoZ + dirFrenteZ * 11.5 + dirLatZ * 0.6;

    this.streaming.garantirChunksAreaParaAmostra(
      testeMundoX - 24,
      testeMundoZ - 24,
      testeMundoX + 24,
      testeMundoZ + 24,
    );
    const yawParaCasa = Math.atan2(
      -(info.mundoX - testeMundoX),
      -(info.mundoZ - testeMundoZ),
    );
    const metade = this.mapaAtual.tamanho * 0.5;
    const testeGx = testeMundoX + this.offsetCenaX + metade - 0.5;
    const testeGz = testeMundoZ + this.offsetCenaZ + metade - 0.5;
    this.cameraFP.posicionarNoTile(testeGx, testeGz, yawParaCasa, 0.06);

    this.definirHora(11.5);
    this.callbacks.onHoraAuto?.(this.hora);
    return true;
  }

  definirMultDanoBencao(mult: number): void {
    this.multDanoBencao = Number.isFinite(mult) && mult > 0 ? mult : 1;
  }

  definirTesteFrentePlacaAtivo(ativo: boolean): void {
    this.testeFrentePlacaPendente = ativo;
  }

  /** Sincroniza os eventos noturnos (Lua Sangrenta e Sinal no Céu) com céu, criaturas e Anjo 3D. */
  definirEventoNoturno(estado: EstadoEventosNoturnos | null): void {
    this.eventoNoturno = estado;
    const noiteAtiva = ehNoiteEvento(this.hora);
    const luaSangrentaAtiva = Boolean(estado && estado.evento === 'lua_sangrenta' && noiteAtiva);
    this.ceu.definirLuaSangrenta(luaSangrentaAtiva);
    this.criaturas.definirLuaSangrenta(luaSangrentaAtiva);

    const sinalAtivo = Boolean(
      estado && estado.evento === 'sinal_ceu' && !estado.anjoReclamado && noiteAtiva,
    );
    this.sinalCeu?.configurar(
      sinalAtivo,
      estado?.estrelaMundoX ?? 0,
      estado?.estrelaMundoZ ?? 0,
      this.offsetCenaX,
      this.offsetCenaZ,
      Boolean(estado?.anjoReclamado),
    );
  }

  /** Retorna o ID e o objeto da vila se o jogador estiver dentro de alguma vila ativa agora. */
  obterVilaIdOndeJogadorEsta(): string | null {
    const px = this.cameraFP.posicao.x;
    const pz = this.cameraFP.posicao.z;
    const checar = (v: VilaHexagonal | undefined | null): boolean => {
      if (!v || !v.ativa) return false;
      const r = v.temMuretaNivel8 && v.raioMureta > 0 ? v.raioMureta + 2 : Math.max(v.raio, 20) + 4;
      return Math.hypot(px - v.centroX, pz - v.centroZ) <= r;
    };
    if (checar(this.vila)) return 'principal';
    if (!this.vilasRemotas.has('outra') && checar(this.outraVila)) return 'outra';
    for (const [id, entry] of this.vilasRemotas.entries()) {
      if (checar(entry.vila)) return id;
    }
    return null;
  }

  estaVilaEmSacrificio(vilaId: string): boolean {
    return this.criaturas.estaVilaEmSacrificio(vilaId);
  }

  /** Remove a fogueira ritual de O Sacrifício e libera suas geometrias. */
  removerFogueiraSacrificio(): void {
    if (!this.fogueiraSacrificio) return;
    this.scene.remove(this.fogueiraSacrificio.grupo);
    for (const g of this.fogueiraSacrificio.geos) g.dispose();
    this.fogueiraSacrificio = null;
  }

  /** Encerra O Sacrifício imediatamente (ex.: amanhecer ou reset). */
  encerrarSacrificio(motivo: 'vitoria' | 'mortes' | 'amanhecer' = 'amanhecer'): void {
    this.criaturas.encerrarSacrificio(motivo);
    this.removerFogueiraSacrificio();
  }

  /** Faz o Mercador Amaldiçoado surgir perto do centro da vila (ou do jogador dentro dela). */
  spawnarMercadorAmaldicoadoNaVila(vilaIdAlvo?: string): { ok: boolean; vilaId?: string } {
    const vilaId = vilaIdAlvo ?? this.obterVilaIdOndeJogadorEsta();
    if (!vilaId) return { ok: false };
    const vilaAlvo =
      vilaId === 'principal'
        ? this.vila
        : vilaId === 'outra'
          ? (this.vilasRemotas.get('outra')?.vila ?? this.outraVila)
          : this.vilasRemotas.get(vilaId)?.vila;
    if (!vilaAlvo || !vilaAlvo.ativa) return { ok: false };

    let px = vilaAlvo.centroX + 3.5;
    let pz = vilaAlvo.centroZ + 3.5;
    const amJogador = Math.hypot(
      this.cameraFP.posicao.x - vilaAlvo.centroX,
      this.cameraFP.posicao.z - vilaAlvo.centroZ,
    );
    if (amJogador <= 24) {
      const fwdX = -Math.sin(this.cameraFP.yaw);
      const fwdZ = -Math.cos(this.cameraFP.yaw);
      const candX = this.cameraFP.posicao.x + fwdX * 4.5;
      const candZ = this.cameraFP.posicao.z + fwdZ * 4.5;
      const amC = this.amostrarMundoCriatura(candX, candZ);
      if (amC && !amC.ehAgua && Number.isFinite(amC.altura)) {
        px = candX;
        pz = candZ;
      }
    }
    const am = this.amostrarMundoCriatura(px, pz);
    const py = am && Number.isFinite(am.altura) ? am.altura : vilaAlvo.alturaBase;
    const ok = this.criaturas.spawnarMercadorAmaldicoado(
      vilaId,
      px,
      py,
      pz,
      !this.isSoftwareGl && this.qualidade !== 'baixa',
    );
    return ok ? { ok: true, vilaId } : { ok: false };
  }

  removerMercadorAmaldicoado(): void {
    this.criaturas.removerMercadorAmaldicoado();
  }

  temMercadorAmaldicoadoAtivo(): boolean {
    return this.criaturas.temMercadorAmaldicoadoAtivo();
  }

  /** Faz exatamente 1 Caçador Amaldiçoado surgir a ~14 tiles do jogador. */
  spawnarCacadorAmaldicoadoProximo(): boolean {
    const baseX = this.cameraFP.posicao.x;
    const baseZ = this.cameraFP.posicao.z;
    const angBase = this.cameraFP.yaw + Math.PI * (0.2 + Math.random() * 0.6);
    let sx = baseX + Math.cos(angBase) * 14;
    let sz = baseZ + Math.sin(angBase) * 14;
    let sy = this.cameraFP.posicao.y - 1.65;
    for (let i = 0; i < 12; i++) {
      const ang = angBase + (i * Math.PI * 2) / 12;
      const cx = baseX + Math.cos(ang) * 14;
      const cz = baseZ + Math.sin(ang) * 14;
      const am = this.amostrarMundoCriatura(cx, cz);
      if (am && !am.ehAgua && Number.isFinite(am.altura)) {
        sx = cx;
        sz = cz;
        sy = am.altura;
        break;
      }
    }
    return this.criaturas.spawnarCacadorAmaldicoado(
      sx,
      sy,
      sz,
      !this.isSoftwareGl && this.qualidade !== 'baixa',
    );
  }

  removerCacadorAmaldicoado(): void {
    this.criaturas.removerCacadorAmaldicoado();
  }

  private descartarGrupoPistaLobisomem(grupo: THREE.Group): void {
    this.scene.remove(grupo);
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    grupo.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry) geos.add(obj.geometry);
        if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
        else if (obj.material) mats.add(obj.material);
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }

  removerPistaLobisomem(pista: 'garras' | 'pelos'): void {
    for (let i = this.pistasLobisomemAtivas.length - 1; i >= 0; i--) {
      if (this.pistasLobisomemAtivas[i].pista === pista) {
        this.descartarGrupoPistaLobisomem(this.pistasLobisomemAtivas[i].grupo);
        this.pistasLobisomemAtivas.splice(i, 1);
      }
    }
  }

  limparPistasLobisomem(): void {
    for (const p of this.pistasLobisomemAtivas) {
      this.descartarGrupoPistaLobisomem(p.grupo);
    }
    this.pistasLobisomemAtivas = [];
    this.criaturas.limparPistaMoradorLobisomem();
  }

  private criarPistasVisuaisLobisomem(
    vilaAlvo: VilaHexagonal,
    pistasJaEncontradas: readonly ('garras' | 'pelos' | 'morador')[],
  ): void {
    this.limparPistasLobisomem();
    const encontradas = new Set(pistasJaEncontradas);

    if (!encontradas.has('garras')) {
      const casa = vilaAlvo.casas[1] ?? vilaAlvo.casas[0];
      if (casa) {
        const fx = Math.sin(casa.yaw);
        const fz = Math.cos(casa.yaw);
        const rx = Math.cos(casa.yaw);
        const rz = -Math.sin(casa.yaw);
        const gx = casa.x + fx * 2.18 + rx * 1.05;
        const gz = casa.z + fz * 2.18 + rz * 1.05;
        const gy = casa.y + 1.45;
        const grupoGarras = new THREE.Group();
        const geoRisco = new THREE.BoxGeometry(0.06, 0.72, 0.05);
        const matRisco = new THREE.MeshLambertMaterial({
          color: 0x3b1f1a,
          emissive: 0x6b2c1a,
          emissiveIntensity: 0.45,
          flatShading: true,
        });
        for (let i = -1; i <= 1; i++) {
          const m = new THREE.Mesh(geoRisco, matRisco);
          m.position.set(i * 0.16, i * 0.05, 0);
          m.rotation.z = -0.32;
          grupoGarras.add(m);
        }
        grupoGarras.position.set(gx, gy, gz);
        grupoGarras.rotation.y = casa.yaw;
        bloquearSeObjetoPesado(grupoGarras, 'pista_garras_lobisomem');
        this.scene.add(grupoGarras);
        this.pistasLobisomemAtivas.push({ pista: 'garras', grupo: grupoGarras, x: gx, y: gy, z: gz });
      }
    }

    if (!encontradas.has('pelos')) {
      const fx = vilaAlvo.centroX - 4.2;
      const fz = vilaAlvo.centroZ + 3.6;
      const am = this.amostrarMundoCriatura(fx, fz);
      const fy = am && Number.isFinite(am.altura) ? am.altura : vilaAlvo.alturaBase;
      const grupoPelos = new THREE.Group();
      const geoTufo = new THREE.ConeGeometry(0.11, 0.28, 5);
      const matTufo = new THREE.MeshLambertMaterial({
        color: 0x4b443e,
        emissive: 0x8a6d3b,
        emissiveIntensity: 0.35,
        flatShading: true,
      });
      const offs: Array<[number, number, number]> = [
        [0, 0.12, 0],
        [0.24, 0.10, 0.14],
        [-0.22, 0.11, 0.18],
        [0.10, 0.09, -0.24],
      ];
      for (let i = 0; i < offs.length; i++) {
        const m = new THREE.Mesh(geoTufo, matTufo);
        m.position.set(offs[i][0], offs[i][1], offs[i][2]);
        m.rotation.set(0.35 * (i % 2 ? 1 : -1), i * 1.1, 0.28 * (i - 1.5));
        grupoPelos.add(m);
      }
      grupoPelos.position.set(fx, fy, fz);
      bloquearSeObjetoPesado(grupoPelos, 'pista_pelos_lobisomem');
      this.scene.add(grupoPelos);
      this.pistasLobisomemAtivas.push({ pista: 'pelos', grupo: grupoPelos, x: fx, y: fy + 0.15, z: fz });
    }
  }

  /** Inicia o forasteiro e as 3 pistas (garras, pelos e morador testemunha) em uma vila. */
  iniciarLobisomemDisfarcadoNaVila(
    vilaIdAlvo?: string,
    pistasJaEncontradas: readonly ('garras' | 'pelos' | 'morador')[] = [],
  ): { ok: boolean; vilaId?: string } {
    const vilaId = vilaIdAlvo ?? this.obterVilaIdOndeJogadorEsta();
    if (!vilaId) return { ok: false };
    const vilaAlvo =
      vilaId === 'principal'
        ? this.vila
        : vilaId === 'outra'
          ? (this.vilasRemotas.get('outra')?.vila ?? this.outraVila)
          : this.vilasRemotas.get(vilaId)?.vila;
    if (!vilaAlvo || !vilaAlvo.ativa) return { ok: false };

    let px = vilaAlvo.centroX + 3.0;
    let pz = vilaAlvo.centroZ - 3.5;
    const dJog = Math.hypot(
      this.cameraFP.posicao.x - vilaAlvo.centroX,
      this.cameraFP.posicao.z - vilaAlvo.centroZ,
    );
    if (dJog <= 24) {
      const fwdX = -Math.sin(this.cameraFP.yaw);
      const fwdZ = -Math.cos(this.cameraFP.yaw);
      const candX = this.cameraFP.posicao.x + fwdX * 4.5;
      const candZ = this.cameraFP.posicao.z + fwdZ * 4.5;
      const amC = this.amostrarMundoCriatura(candX, candZ);
      if (amC && !amC.ehAgua && Number.isFinite(amC.altura)) {
        px = candX;
        pz = candZ;
      }
    }
    const am = this.amostrarMundoCriatura(px, pz);
    const py = am && Number.isFinite(am.altura) ? am.altura : vilaAlvo.alturaBase;
    const ok = this.criaturas.spawnarForasteiroLobisomem(
      vilaId,
      px,
      py,
      pz,
      !this.isSoftwareGl && this.qualidade !== 'baixa',
    );
    if (!ok) return { ok: false };
    this.criarPistasVisuaisLobisomem(vilaAlvo, pistasJaEncontradas);
    if (!pistasJaEncontradas.includes('morador')) {
      this.criaturas.marcarMoradorPistaLobisomem(vilaId);
    }
    return { ok: true, vilaId };
  }

  /** Transforma o forasteiro em lobisomem_bipe (sem alterar o comum) e inicia o ataque na vila. */
  transformarForasteiroEmLobisomem(vilaIdAlvo?: string, mortesJaRegistradas = 0): boolean {
    const vilaId = vilaIdAlvo ?? this.obterVilaIdOndeJogadorEsta() ?? 'principal';
    const vilaAlvo =
      vilaId === 'principal'
        ? this.vila
        : vilaId === 'outra'
          ? (this.vilasRemotas.get('outra')?.vila ?? this.outraVila)
          : this.vilasRemotas.get(vilaId)?.vila;
    const baseX = vilaAlvo?.ativa ? vilaAlvo.centroX + 3.0 : this.cameraFP.posicao.x + 8;
    const baseZ = vilaAlvo?.ativa ? vilaAlvo.centroZ - 3.0 : this.cameraFP.posicao.z + 8;
    const am = this.amostrarMundoCriatura(baseX, baseZ);
    const baseY = am && Number.isFinite(am.altura) ? am.altura : (vilaAlvo?.alturaBase ?? 0);
    this.limparPistasLobisomem();
    return this.criaturas.transformarForasteiroEmLobisomem(
      vilaId,
      baseX,
      baseY,
      baseZ,
      !this.isSoftwareGl && this.qualidade !== 'baixa',
      mortesJaRegistradas,
    );
  }

  encerrarLobisomemDisfarcado(): void {
    this.limparPistasLobisomem();
    this.criaturas.encerrarAtaqueLobisomem();
  }

  temForasteiroLobisomemAtivo(): boolean {
    return this.criaturas.temForasteiroLobisomemAtivo();
  }

  temLobisomemEventoAtivo(): boolean {
    return this.criaturas.temLobisomemEventoAtivo();
  }

  temCacadorAmaldicoadoAtivo(): boolean {
    return this.criaturas.temCacadorAmaldicoadoAtivo();
  }

  obterVilaAlvoAtaque(vilaId = 'principal'): {
    vilaId: string;
    nome: string;
    biomaId: string;
    mundoX: number;
    mundoZ: number;
    alturaBase: number;
  } | null {
    const info = this.obterTodasVilasMapa().find((v) => v.vilaId === vilaId);
    if (info) {
      return {
        vilaId: info.vilaId,
        nome: info.nome,
        biomaId: info.biomaId,
        mundoX: info.mundoX,
        mundoZ: info.mundoZ,
        alturaBase: info.alturaBase,
      };
    }
    if (vilaId === 'principal' && this.vila.ativa) {
      return {
        vilaId: 'principal',
        nome: 'Vila Principal',
        biomaId: this.vila.biomaId || 'planicie',
        mundoX: this.vila.centroX - this.offsetCenaX,
        mundoZ: this.vila.centroZ - this.offsetCenaZ,
        alturaBase: this.vila.alturaBase,
      };
    }
    return null;
  }

  iniciarAtaqueVila(params: {
    vilaId: string;
    origemMundoX: number;
    origemMundoZ: number;
    inimigos: string[];
  }): number {
    const vilaAlvo =
      params.vilaId === 'principal'
        ? this.vila
        : this.vilasRemotas.get(params.vilaId)?.vila;
    if (!vilaAlvo || !vilaAlvo.ativa) return 0;

    const origemCenaX = params.origemMundoX + this.offsetCenaX;
    const origemCenaZ = params.origemMundoZ + this.offsetCenaZ;
    return this.criaturas.iniciarAtaqueVila({
      vilaId: params.vilaId,
      origemX: origemCenaX,
      origemZ: origemCenaZ,
      destinoX: vilaAlvo.centroX,
      destinoZ: vilaAlvo.centroZ,
      destinoY: vilaAlvo.alturaBase,
      inimigos: params.inimigos as Parameters<GerenciadorCriaturas['iniciarAtaqueVila']>[0]['inimigos'],
      usarSombras: !this.isSoftwareGl && this.qualidade !== 'baixa',
      amostrarAltura: (sx, sz) => {
        const am = this.amostrarMundoCriatura(sx, sz);
        return am && Number.isFinite(am.altura) ? am.altura : null;
      },
    });
  }

  contarInimigosAtaqueVila(vilaId?: string): number {
    return this.criaturas.contarInimigosAtaqueVila(vilaId);
  }

  /**
   * Inicia o evento noturno "O Sacrifício" em uma vila específica.
   * Calcula um local firme/plano/livre a ~200 tiles, fora de outras vilas/cidades/acampamentos,
   * cria a fogueira padrão acesa e traça um único caminho compartilhado (saindo pelo portão se houver muralha).
   */
  iniciarSacrificioNaVila(vilaIdAlvo?: string): { ok: boolean; vilaId?: string; direcaoTexto?: string; ritualX?: number; ritualZ?: number } {
    if (this.criaturas.obterEstadoSacrificio()?.ativo) return { ok: false };
    const vilaId = vilaIdAlvo ?? this.obterVilaIdOndeJogadorEsta();
    if (!vilaId) return { ok: false };

    const vilaAlvo =
      vilaId === 'principal'
        ? this.vila
        : vilaId === 'outra'
          ? (this.vilasRemotas.get('outra')?.vila ?? this.outraVila)
          : this.vilasRemotas.get(vilaId)?.vila;
    if (!vilaAlvo || !vilaAlvo.ativa) return { ok: false };

    const ehLocalValido = (wx: number, wz: number): boolean => {
      const am = this.amostrarMundoCriatura(wx, wz);
      if (!am || !Number.isFinite(am.altura) || am.ehAgua) return false;
      if (am.biomaId === 'oceano' || am.biomaId === 'rio' || am.biomaId === 'lago') return false;
      // Verifica planura em cruz de 3 tiles
      for (const [ox, oz] of [[3, 0], [-3, 0], [0, 3], [0, -3]] as const) {
        const av = this.amostrarMundoCriatura(wx + ox, wz + oz);
        if (!av || av.ehAgua || Math.abs(av.altura - am.altura) > 0.75) return false;
      }
      // Fora de todas as vilas, cidades e acampamentos
      if (this.vila.ativa && Math.hypot(wx - this.vila.centroX, wz - this.vila.centroZ) < 38) return false;
      if (this.outraVila.ativa && Math.hypot(wx - this.outraVila.centroX, wz - this.outraVila.centroZ) < 38) return false;
      for (const entry of this.vilasRemotas.values()) {
        if (entry.vila.ativa && Math.hypot(wx - entry.vila.centroX, wz - entry.vila.centroZ) < 38) return false;
      }
      for (const entry of this.cidadesMuradas.values()) {
        if (entry.cidade.ativa && Math.hypot(wx - entry.cidade.centroX, wz - entry.cidade.centroZ) < 55) return false;
      }
      for (const entry of this.acampamentosBandidos.values()) {
        if (entry.estrutura && Math.hypot(wx - entry.estrutura.cenaX, wz - entry.estrutura.cenaZ) < 32) return false;
      }
      return true;
    };

    const escolhido = escolherLocalRitualSacrificio(
      vilaAlvo.centroX,
      vilaAlvo.centroZ,
      ehLocalValido,
    );
    if (!escolhido) return { ok: false };

    const ritualX = escolhido.mundoX;
    const ritualZ = escolhido.mundoZ;
    const amRitual = this.amostrarMundoCriatura(ritualX, ritualZ);
    const ritualY = amRitual && Number.isFinite(amRitual.altura) ? amRitual.altura : vilaAlvo.alturaBase;

    // Ponto de saída: se a vila tem muralha (Nível 8), reúne na praça e passa pelo portão
    const caminho: Array<{ x: number; z: number }> = [];
    let origemX = vilaAlvo.centroX;
    let origemZ = vilaAlvo.centroZ;
    if (vilaAlvo.temMuretaNivel8 && vilaAlvo.raioMureta > 0) {
      caminho.push({ x: vilaAlvo.centroX, z: vilaAlvo.centroZ });
      const rGate = vilaAlvo.raioMureta + 2.5;
      const gx = vilaAlvo.centroX + Math.cos(vilaAlvo.angPortaoMureta) * rGate;
      const gz = vilaAlvo.centroZ + Math.sin(vilaAlvo.angPortaoMureta) * rGate;
      caminho.push({ x: gx, z: gz });
      origemX = gx;
      origemZ = gz;
    }

    // Único pathfinding compartilhado para toda a fila indiana
    const resPath = encontrarCaminhoTiles(
      origemX,
      origemZ,
      ritualX,
      ritualZ,
      {
        bloqueado: (tx, tz) => {
          const am = this.amostrarMundoCriatura(tx + 0.5, tz + 0.5);
          return Boolean(am?.ehAgua);
        },
        altura: (tx, tz) => {
          const am = this.amostrarMundoCriatura(tx + 0.5, tz + 0.5);
          return am && Number.isFinite(am.altura) ? am.altura : null;
        },
      },
      { maxNos: 1400, margem: 18, desnivelMax: 1.5, permitirDesnivelAlto: true },
    );
    if (resPath.pontos.length > 0) {
      for (let i = 0; i < resPath.pontos.length; i += 2) {
        caminho.push(resPath.pontos[i]);
      }
    } else {
      // Fallback em linha reta caso o trecho distante ainda esteja em streaming
      const passos = 10;
      for (let i = 1; i <= passos; i++) {
        const t = i / passos;
        caminho.push({
          x: origemX + (ritualX - origemX) * t,
          z: origemZ + (ritualZ - origemZ) * t,
        });
      }
    }
    caminho.push({ x: ritualX, z: ritualZ });

    const iniciou = this.criaturas.iniciarSacrificio({
      vilaId,
      centroVilaX: vilaAlvo.centroX,
      centroVilaZ: vilaAlvo.centroZ,
      ritualX,
      ritualZ,
      ritualY,
      caminho,
      usarSombras: !this.isSoftwareGl && this.qualidade !== 'baixa',
      vilaRef: vilaAlvo,
      amostrarMundo: (sx, sz) => this.amostrarMundoCriatura(sx, sz),
      resolverColisao: (x, z, footY, alt, raio) =>
        this.colisaoProps.resolverColisaoHorizontal(x, z, footY, alt, raio),
    });
    if (!iniciou) return { ok: false };

    // Cria a mesma fogueira padrão do jogo, acesa, no ponto do ritual
    this.removerFogueiraSacrificio();
    if (!this.recursosFogueiraSacrificio) {
      this.recursosFogueiraSacrificio = criarRecursosFogueiraPadrao();
    }
    const fog = criarFogueiraPadrao(this.recursosFogueiraSacrificio, {
      x: ritualX,
      y: ritualY,
      z: ritualZ,
      acesa: true,
      nomeGuarda: 'fogueira_sacrificio',
    });
    if (fog) {
      this.fogueiraSacrificio = fog;
      this.scene.add(fog.grupo);
    }

    return {
      ok: true,
      vilaId,
      direcaoTexto: escolhido.direcaoTexto,
      ritualX,
      ritualZ,
    };
  }

  /** Verifica se uma coordenada de mundo é terra firme (não-água) para posicionar eventos como Sinal no Céu. */
  obterEhTerraFirmeMundo(mundoX: number, mundoZ: number): boolean {
    if (
      mundoX < MUNDO_MIN_X + 1050 ||
      mundoX > MUNDO_MAX_X - 1050 ||
      mundoZ < MUNDO_MIN_Z + 1050 ||
      mundoZ > MUNDO_MAX_Z - 1050
    ) {
      return false;
    }
    const am = this.amostrarMundoCriatura(
      mundoX + this.offsetCenaX,
      mundoZ + this.offsetCenaZ,
    );
    if (am) {
      if (
        am.ehAgua ||
        am.biomaId === 'oceano' ||
        am.tileId === 'ruina_coberta_de_vegetacao' ||
        am.tileId === 'lama_pantano_profunda'
      ) {
        return false;
      }
    }
    return this.streaming.ehCampoAbertoSecoGlobal(mundoX, mundoZ);
  }

  /**
   * Verifica se `(mundoX, mundoZ)` é um campo aberto seguro para o Sinal no Céu / Anjo:
   * terra firme longe de ruínas com monstros, zonas de perigo, acampamentos de bandidos,
   * casas do necromante, cavernas, vilas e cidades muradas.
   */
  obterLocalSeguroSinalCeu(mundoX: number, mundoZ: number): boolean {
    if (!this.obterEhTerraFirmeMundo(mundoX, mundoZ)) return false;

    const rRuinaSq = 125 * 125;
    for (const entry of this.vilarejosRuinas.values()) {
      const dx = mundoX - entry.info.mundoX;
      const dz = mundoZ - entry.info.mundoZ;
      if (dx * dx + dz * dz < rRuinaSq) return false;
    }

    const rBandidoSq = 95 * 95;
    for (const entry of this.acampamentosBandidos.values()) {
      const dx = mundoX - entry.info.mundoX;
      const dz = mundoZ - entry.info.mundoZ;
      if (dx * dx + dz * dz < rBandidoSq) return false;
    }

    const rNecroSq = 85 * 85;
    for (const entry of this.casasNecromante.values()) {
      const dx = mundoX - entry.info.mundoX;
      const dz = mundoZ - entry.info.mundoZ;
      if (dx * dx + dz * dz < rNecroSq) return false;
    }

    if (this.infoVilaPrincipal) {
      const dx = mundoX - this.infoVilaPrincipal.mundoX;
      const dz = mundoZ - this.infoVilaPrincipal.mundoZ;
      if (dx * dx + dz * dz < 85 * 85) return false;
    }
    const rVilaSq = 85 * 85;
    for (const entry of this.vilasRemotas.values()) {
      const dx = mundoX - entry.info.mundoX;
      const dz = mundoZ - entry.info.mundoZ;
      if (dx * dx + dz * dz < rVilaSq) return false;
    }
    const rCidadeSq = 105 * 105;
    for (const entry of this.cidadesMuradas.values()) {
      const dx = mundoX - entry.info.mundoX;
      const dz = mundoZ - entry.info.mundoZ;
      if (dx * dx + dz * dz < rCidadeSq) return false;
    }

    const planoCav = this.streaming.obterPlanoCavernas();
    if (planoCav) {
      const rCavSq = 85 * 85;
      for (const c of planoCav.cavernas) {
        const dx = mundoX - c.origemGx;
        const dz = mundoZ - c.origemGz;
        if (dx * dx + dz * dz < rCavSq) return false;
      }
    }

    const indiceZp = this.placasPerigo.obterIndice();
    if (indiceZp) {
      const margemZp = 45;
      if (
        obterZonaPerigoNoPonto(indiceZp, mundoX, mundoZ) !== null ||
        obterZonaPerigoNoPonto(indiceZp, mundoX + margemZp, mundoZ) !== null ||
        obterZonaPerigoNoPonto(indiceZp, mundoX - margemZp, mundoZ) !== null ||
        obterZonaPerigoNoPonto(indiceZp, mundoX, mundoZ + margemZp) !== null ||
        obterZonaPerigoNoPonto(indiceZp, mundoX, mundoZ - margemZp) !== null
      ) {
        return false;
      }
      if (listarPlacasProximas(indiceZp, mundoX, mundoZ, 45).length > 0) {
        return false;
      }
    }

    return true;
  }

  /**
   * MODO TESTE: posiciona o jogador de frente para a placa de aviso de Zona de Perigo mais próxima,
   * garantindo carregamento dos chunks locais e visibilidade imediata da placa.
   */
  posicionarTesteFrentePlacaPerigo(): boolean {
    const indice = this.placasPerigo.obterIndice();
    if (!indice || !this.mapaAtual) return false;
    let melhor: PlacaZonaPerigo | null = null;
    let melhorDistSq = Infinity;
    const jogX = this.cameraFP.posicao.x - this.offsetCenaX;
    const jogZ = this.cameraFP.posicao.z - this.offsetCenaZ;
    for (let i = 0; i < indice.zonas.length; i++) {
      const p = indice.zonas[i].placa;
      const dx = p.mundoX - jogX;
      const dz = p.mundoZ - jogZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < melhorDistSq) {
        melhorDistSq = dSq;
        melhor = p;
      }
    }
    if (!melhor) return false;

    const yawPlaca =
      melhor.direcao === 'norte'
        ? 0
        : melhor.direcao === 'sul'
          ? Math.PI
          : melhor.direcao === 'leste'
            ? -Math.PI / 2
            : Math.PI / 2;
    const nx = Math.sin(yawPlaca);
    const nz = Math.cos(yawPlaca);
    const testeMundoX = melhor.mundoX + nx * 4.5;
    const testeMundoZ = melhor.mundoZ + nz * 4.5;

    this.streaming.garantirChunksAreaParaAmostra(
      testeMundoX - 24,
      testeMundoZ - 24,
      testeMundoX + 24,
      testeMundoZ + 24,
    );
    const yawParaPlaca = Math.atan2(
      -(melhor.mundoX - testeMundoX),
      -(melhor.mundoZ - testeMundoZ),
    );
    const metade = this.mapaAtual.tamanho * 0.5;
    const testeGx = testeMundoX + this.offsetCenaX + metade - 0.5;
    const testeGz = testeMundoZ + this.offsetCenaZ + metade - 0.5;
    this.cameraFP.posicionarNoTile(testeGx, testeGz, yawParaPlaca, 0.05);

    this.placasPerigo.atualizarProximidade(
      performance.now() + 2000,
      this.cameraFP.posicao.x,
      this.cameraFP.posicao.z,
      this.offsetCenaX,
      this.offsetCenaZ,
      (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? 0,
      !this.isSoftwareGl && this.qualidade !== 'baixa',
    );
    return true;
  }

  /** Sincroniza o Pet equipado no slot de Pet com o gerenciador de criaturas. */
  sincronizarPetEquipado(petItemId: TipoItemId | null): void {
    this.petEquipadoAtual = petItemId;
    this.esqueletoAjudanteAtivo = petItemId === 'esqueleto_ajudante';
    if (!this.mapaAtual || !this.modoJogo) return;
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    this.criaturas.sincronizarPetEquipado(
      this.jogadorMorto ? null : petItemId,
      this.cameraFP.posicao.x,
      this.cameraFP.posicao.y - 1.65,
      this.cameraFP.posicao.z,
      (sx, sz) => this.amostrarMundoCriatura(sx, sz),
      usarSombras,
    );
  }

  /** Compatibilidade legada: sincroniza o Esqueleto Ajudante equipado. */
  sincronizarEsqueletoAjudante(ativo: boolean): void {
    this.sincronizarPetEquipado(ativo ? 'esqueleto_ajudante' : null);
  }

  /** Retorna o bioma predominante no centro da vila (usado na tabela fixa de produção diária). */
  obterBiomaVila(vilaId: string): string {
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa) {
      const remota = this.vilasRemotas.get(vilaId);
      return remota?.info.biomaId ?? 'planicie';
    }
    const am = this.amostrarMundoCriatura(alvo.centroX, alvo.centroZ);
    return am?.biomaId ?? alvo.biomaId ?? 'planicie';
  }

  /** Retorna a posição atual do jogador em coordenadas globais do mundo. */
  obterPosicaoJogadorMundo(): { mundoX: number; mundoZ: number } {
    return {
      mundoX: this.cameraFP.posicao.x - this.offsetCenaX,
      mundoZ: this.cameraFP.posicao.z - this.offsetCenaZ,
    };
  }

  /** Converte coordenadas de cena (Three.js) em coordenadas globais do mundo. */
  cenaParaMundo(sx: number, sz: number): { mundoX: number; mundoZ: number } {
    return {
      mundoX: sx - this.offsetCenaX,
      mundoZ: sz - this.offsetCenaZ,
    };
  }

  /** Atualiza visibilidade do '!' amarelo piscando sobre o NPC de Missão de Evento. */
  definirExclamacaoMissao(ativa: boolean): void {
    this.criaturas.definirExclamacaoMissao(ativa);
  }

  /** Atualiza visibilidade do '!' amarelo para uma vila específica ('principal' | 'outra' | 'vila_3'..'vila_10'). */
  definirExclamacaoMissaoVila(vilaId: string, ativa: boolean): void {
    this.criaturas.definirExclamacaoMissaoVila(vilaId, ativa);
  }

  /** Atualiza visibilidade do marcador sobre o destinatário da segunda vila distante. */
  definirExclamacaoOutraVila(ativa: boolean): void {
    this.criaturas.definirExclamacaoOutraVila(ativa);
  }

  /** Constrói uma nova casinha nas redondezas da vila indicada ao subir de nível. */
  construirCasaExtraVila(vilaId: string): boolean {
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa) return false;
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const nova = alvo.adicionarCasaExtra(
      (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? alvo.alturaBase,
      usarSombras,
      (x, z) => Boolean(this.amostrarMundoCriatura(x, z)?.ehAgua),
    );
    if (!nova) return false;
    this.colisaoProps.registrarCilindros(this.obterChaveColisaoVila(vilaId), alvo.obterCilindrosColisao());
    this.registrarZonasConstrucao([criarZonaCirculo(nova.x, nova.z, 2.75)]);
    return true;
  }

  /** Garante o número de casas extras construídas em uma vila (ex.: ao carregar um save). */
  garantirCasasExtrasVila(vilaId: string, totalEsperado: number): void {
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa) return;
    const extrasAtuais = Math.max(0, alvo.casas.length - 5);
    const faltam = Math.max(0, totalEsperado - extrasAtuais);
    for (let i = 0; i < faltam; i++) {
      this.construirCasaExtraVila(vilaId);
    }
  }

  private coletarFornosCena(): Array<{ x: number; y: number; z: number; yaw: number }> {
    const lista: Array<{ x: number; y: number; z: number; yaw: number }> = [];
    for (const f of this.fornos.listarFornos()) {
      lista.push({ x: f.x, y: f.y, z: f.z, yaw: f.yaw });
    }
    for (const fj of this.forjas.listarForjas()) {
      if (fj.tipo === 'forno_tijolos_profissional') {
        lista.push({ x: fj.x, y: fj.y, z: fj.z, yaw: fj.yaw });
      }
    }
    return lista;
  }

  /** Verifica se o jogador já construiu pelo menos um forno dentro do perímetro da vila. */
  temFornoNaVila(vilaId: string): boolean {
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa) return false;
    alvo.atualizarFornosJogadorNaVila(this.coletarFornosCena());
    return alvo.fornosVila.length > 0;
  }

  /** Retorna as estações construídas e fogueiras posicionadas e acesas dentro do perímetro da vila. */
  obterEstacoesPresentesNaVila(vilaId = 'principal'): Set<TipoItemId> {
    const presentes = new Set<TipoItemId>();
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa) return presentes;
    const raioAceito = Math.max(
      RAIO_PLANO_VILA + 6,
      alvo.raio + 2,
      alvo.raioMureta,
      RAIO_VILA_CONSTRUCAO_MISSAO,
    );
    const raioSq = raioAceito * raioAceito;

    for (const f of this.fornos.listarFornos()) {
      const dx = f.x - alvo.centroX;
      const dz = f.z - alvo.centroZ;
      if (dx * dx + dz * dz <= raioSq) {
        presentes.add('forno_tijolos');
      }
    }
    for (const fj of this.forjas.listarForjas()) {
      const dx = fj.x - alvo.centroX;
      const dz = fj.z - alvo.centroZ;
      if (dx * dx + dz * dz <= raioSq) {
        presentes.add(fj.tipo as TipoItemId);
        if (fj.tipo === 'forno_tijolos_profissional') {
          presentes.add('forno_tijolos');
        }
      }
    }
    for (const fc of this.acampamento.listarFogueirasColocadas()) {
      const dx = fc.x - alvo.centroX;
      const dz = fc.z - alvo.centroZ;
      if (dx * dx + dz * dz <= raioSq) {
        const est = this.fogueirasColocadasEstado.get(fc.id);
        if (est?.acesa) {
          presentes.add('fogueira');
        }
      }
    }
    for (const s of this.acampamento.listarSacosColocados()) {
      const dx = s.x - alvo.centroX;
      const dz = s.z - alvo.centroZ;
      if (dx * dx + dz * dz <= raioSq) {
        presentes.add('saco_dormir');
      }
    }
    for (const b of this.acampamento.listarBausColocados()) {
      const dx = b.x - alvo.centroX;
      const dz = b.z - alvo.centroZ;
      if (dx * dx + dz * dz <= raioSq) {
        presentes.add('bau_madeira');
      }
    }
    for (const c of this.acampamento.listarCasasColocadas()) {
      const dx = c.x - alvo.centroX;
      const dz = c.z - alvo.centroZ;
      if (dx * dx + dz * dz <= raioSq) {
        presentes.add('casa_pequena_madeira');
      }
    }
    for (const t of this.acampamento.listarTendasColocadas()) {
      const dx = t.x - alvo.centroX;
      const dz = t.z - alvo.centroZ;
      if (dx * dx + dz * dz <= raioSq) {
        presentes.add('tenda_grande');
      }
    }
    for (const g of this.gaiolasEstado.values()) {
      const dx = g.x - alvo.centroX;
      const dz = g.z - alvo.centroZ;
      if (dx * dx + dz * dz <= raioSq) {
        presentes.add('gaiola_grande');
      }
    }
    return presentes;
  }

  /** Sincroniza estruturas de nível (muralha Nível 8), fornos do jogador, guardas e ajudantes de uma vila. */
  sincronizarNivelVila(
    vilaId: string,
    nivel: number,
    ajudantes: readonly EstadoAjudanteVila[],
    mortosNpcChaves: ReadonlySet<string>,
    hora: number,
  ): void {
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa) return;
    alvo.atualizarFornosJogadorNaVila(this.coletarFornosCena());
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const adicionouEstruturas = alvo.garantirEstruturasNivel(
      nivel,
      (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? alvo.alturaBase,
      usarSombras,
      (x, z) => Boolean(this.amostrarMundoCriatura(x, z)?.ehAgua),
    );
    if (adicionouEstruturas) {
      this.colisaoProps.registrarCilindros(this.obterChaveColisaoVila(vilaId), alvo.obterCilindrosColisao());
      this.registrarZonasConstrucao(alvo.obterZonasConstrucao());
    }
    this.criaturas.sincronizarNivelVila(
      vilaId,
      alvo,
      nivel,
      ajudantes,
      mortosNpcChaves,
      hora,
      (x, z) => this.amostrarMundoCriatura(x, z),
      usarSombras,
    );
  }

  /** Sincroniza os NPCs ajudantes desbloqueados nos níveis 3, 4, 6 e 7 de uma vila. */
  sincronizarAjudantesVila(
    vilaId: string,
    ajudantes: readonly EstadoAjudanteVila[],
    hora: number,
  ): void {
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa || ajudantes.length === 0) return;
    alvo.atualizarFornosJogadorNaVila(this.coletarFornosCena());
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    this.criaturas.sincronizarAjudantesVila(
      vilaId,
      alvo,
      ajudantes,
      hora,
      (x, z) => this.amostrarMundoCriatura(x, z),
      usarSombras,
    );
  }

  /** Garante e aplana o terreno para a 2ª plantação quando a vila atinge Nível 2+. */
  garantirSegundaHortaVila(vilaId: string): boolean {
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa || alvo.temSegundaHorta()) return false;
    const local = alvo.planejarSegundaHorta((x, z) => Boolean(this.amostrarMundoCriatura(x, z)?.ehAgua));
    if (!local) return false;
    const mundoX = local.x - this.offsetCenaX;
    const mundoZ = local.z - this.offsetCenaZ;
    const alturaAlvo = this.amostrarMundoCriatura(local.x, local.z)?.altura ?? alvo.alturaBase;
    this.aplicarZonaAplanamentoGlobal({
      mundoX,
      mundoZ,
      alturaAlvo,
      raioPlano: 6.5,
      raioTransicao: 4.5,
    });
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    alvo.construirSegundaHorta(local.x, local.z, alturaAlvo, usarSombras);
    this.registrarZonasConstrucao(
      alvo.obterZonasConstrucao().filter((z) => z.id === 'vila_horta_1'),
    );
    return true;
  }

  /** Sincroniza os modelos 3D das plantações (estágios 0, 1 e 2) de uma vila. */
  sincronizarPlantacoesVila(vilaId: string, plantacoes: readonly EstadoPlantacaoVila[]): void {
    const alvo = this.obterVilaPorId(vilaId);
    if (!alvo || !alvo.ativa) return;
    alvo.sincronizarCulturas3D(vilaId, plantacoes);
  }

  /** Liga ou desliga o '!' e o posicionamento do agricultor ao lado da horta pronta para colheita. */
  definirPlantacaoProntaAgricultorVila(vilaId: string, plantacaoId: string | null): void {
    this.criaturas.definirPlantacaoProntaAgricultorVila(vilaId, plantacaoId);
  }

  /** Registra o furto de um vegetal na horta da vila para acionar raiva/ataque dos aldeões e guarda. */
  registrarFurtoVegetalVila(
    vilaId: string,
    furtosAtuais: number,
  ): { viu: boolean; modoCombate: boolean; nomeAtacante?: string } {
    return this.criaturas.registrarFurtoVegetalVila(
      vilaId,
      this.cameraFP.posicao.x,
      this.cameraFP.posicao.z,
      furtosAtuais,
    );
  }

  /** Encerra manualmente o modo combate da vila (ex.: ao renascer). */
  encerrarCombateVila(): void {
    this.criaturas.encerrarCombateVila();
  }

  private removerCulturaSelvagem(key: string, marcarColhida: boolean): void {
    const entry = this.culturasSelvagens.get(key);
    if (!entry) return;
    this.grupoCulturasSelvagens.remove(entry.grupo);
    this.grupoCulturasSelvagens.remove(entry.hit);
    descartarGeometriasCultura(entry.grupo);
    this.culturasSelvagens.delete(key);
    if (marcarColhida) {
      this.culturasSelvagensColhidas.add(key);
    }
  }

  private sincronizarCulturasSelvagens(): void {
    if (this.otimizacaoVooAtiva || this.cameraFP.estaVoando()) return;
    const m = this.mapaAtual;
    if (!m) return;
    const px = this.cameraFP.posicao.x;
    const pz = this.cameraFP.posicao.z;
    const passo = 8;
    const cx = Math.floor((px - this.offsetCenaX) / passo);
    const cz = Math.floor((pz - this.offsetCenaZ) / passo);
    const celulaKey = `${m.parametros.seed}:${cx}:${cz}`;
    if (celulaKey === this.ultimaCelulaSelvagem) return;
    this.ultimaCelulaSelvagem = celulaKey;

    const raioMetadeBlocos =
      calcularRaioPequenosEColetaveisChunks(this.raioRenderAtual, this.otimizacaoVooAtiva) * TAMANHO_CHUNK;
    const raioCells = Math.max(2, Math.min(7, Math.floor(raioMetadeBlocos / passo)));
    const seedStr = String(m.parametros.seed);
    const ativos = new Set<string>();

    for (let dz = -raioCells; dz <= raioCells; dz++) {
      for (let dx = -raioCells; dx <= raioCells; dx++) {
        const gx = (cx + dx) * passo + passo * 0.5;
        const gz = (cz + dz) * passo + passo * 0.5;
        const key = `${seedStr}:${gx}:${gz}`;
        ativos.add(key);
        if (this.culturasSelvagens.has(key) || this.culturasSelvagensColhidas.has(key)) continue;

        const sx = gx + this.offsetCenaX;
        const sz = gz + this.offsetCenaZ;
        if (this.vila.ativa && Math.hypot(sx - this.vila.centroX, sz - this.vila.centroZ) < 28) continue;
        let pertoOutraVila = false;
        for (const entry of this.vilasRemotas.values()) {
          if (entry.vila.ativa && Math.hypot(sx - entry.vila.centroX, sz - entry.vila.centroZ) < 28) {
            pertoOutraVila = true;
            break;
          }
        }
        if (pertoOutraVila) continue;
        if (!this.vilasRemotas.has('outra') && this.outraVila.ativa && Math.hypot(sx - this.outraVila.centroX, sz - this.outraVila.centroZ) < 28) continue;
        if (this.acampamento.ativo && Math.hypot(sx - this.acampamento.centroX, sz - this.acampamento.centroZ) < 12) continue;
        if (pontoEmZonasConstrucao(this.zonasConstrucao, sx, sz)) continue;

        const am = this.amostrarMundoCriatura(sx, sz);
        if (!am || am.ehAgua) continue;
        const cultura = escolherVegetalSelvagemPorBioma(am.biomaId, seedStr, gx, gz);
        if (!cultura) continue;

        const grupo = construirMalhaCulturaHex(cultura, true);
        grupo.position.set(sx, am.altura, sz);
        grupo.scale.setScalar(1.0);
        grupo.rotation.y = ((gx * 37 + gz * 91) & 255) * (Math.PI / 128);
        this.grupoCulturasSelvagens.add(grupo);

        const hit = new THREE.Mesh(this.geoHitCulturaSelvagem, this.matHitCulturaSelvagem);
        hit.position.set(sx, am.altura + 0.45, sz);
        hit.userData = { interacao: 'cultura_selvagem', key, cultura };
        this.grupoCulturasSelvagens.add(hit);

        this.culturasSelvagens.set(key, { grupo, hit, cultura, x: sx, z: sz });
      }
    }

    for (const [key] of this.culturasSelvagens) {
      if (!ativos.has(key)) {
        this.removerCulturaSelvagem(key, false);
      }
    }
  }

  /**
   * Sincroniza o estado visual/mundial da Missão de Evento ativa:
   * - Área laranja no minimapa e spawn garantido dos inimigos solicitados;
   * - Objeto 3D brilhante do Item Perdido no ponto distante;
   * - Geração real da Segunda Vila distante seguindo as mesmas regras de aplanamento e VilaHexagonal.
   */
  sincronizarAlvoMissaoEvento(
    missao: MissaoEvento | null,
    status: StatusMissaoEvento,
    outraVila?: DadosOutraVila | null,
  ): void {
    const ativa = status === 'ativa' && missao !== null;
    this.areaMissaoAtiva = ativa && missao.areaMapa ? missao.areaMapa : null;
    this.criaturas.definirExclamacaoOutraVila(
      Boolean(ativa && missao.tipo === 'mensagem_outra_vila'),
    );

    if (outraVila) {
      const entryOutra = this.vilasRemotas.get('outra');
      if (entryOutra) {
        if (!entryOutra.construida) {
          entryOutra.info.mundoX = outraVila.mundoX;
          entryOutra.info.mundoZ = outraVila.mundoZ;
          entryOutra.info.alturaBase = outraVila.alturaBase;
          entryOutra.info.nome = outraVila.nome;
          this.aplicarZonaAplanamentoGlobal({
            mundoX: outraVila.mundoX,
            mundoZ: outraVila.mundoZ,
            alturaAlvo: outraVila.alturaBase,
            raioPlano: RAIO_PLANO_VILA,
            raioTransicao: 7.0,
          });
          this.construirVilaRemota('outra');
        }
        this.outraVilaInfo = {
          mundoX: entryOutra.info.mundoX,
          mundoZ: entryOutra.info.mundoZ,
          nome: entryOutra.info.nome,
        };
      } else {
        this.outraVilaInfo = {
          mundoX: outraVila.mundoX,
          mundoZ: outraVila.mundoZ,
          nome: outraVila.nome,
        };
        if (!this.outraVilaConstruida && this.mapaAtual) {
          this.construirOutraVilaDistante(outraVila);
        }
      }
    }

    // Spawn pendente de monstros/chefes/caça nas missões de Nível 1, 2 e 3
    if (
      ativa &&
      missao.criaturaAlvo &&
      missao.areaMapa &&
      (missao.tipo === 'eliminar_goblins' ||
        missao.tipo === 'eliminar_lobos' ||
        missao.tipo === 'eliminar_monstros_fortes' ||
        missao.tipo === 'rastros_trilha' ||
        missao.tipo === 'ninho_monstros' ||
        missao.tipo === 'caverna_que_respira' ||
        missao.tipo === 'chefe_expedicao' ||
        missao.tipo === 'trazer_carne')
    ) {
      const qtdRestante =
        missao.tipo === 'trazer_carne'
          ? Math.max(4, missao.alvo + 1)
          : Math.max(0, missao.alvo - missao.progresso);
      if (!this.spawnMissaoPendente || this.spawnMissaoPendente.missaoId !== missao.id) {
        this.spawnMissaoPendente = {
          missaoId: missao.id,
          tipo: missao.criaturaAlvo,
          quantidade: qtdRestante,
          mundoX: missao.areaMapa.mundoX,
          mundoZ: missao.areaMapa.mundoZ,
          spawnado: false,
          timerRespawnSeg: 0,
          buffChefe: missao.buffChefe,
          acompanhante: missao.acompanhanteCriatura,
        };
      } else {
        this.spawnMissaoPendente.quantidade = qtdRestante;
      }
    } else {
      this.spawnMissaoPendente = null;
    }

    // Item perdido 3D brilhante
    if (ativa && missao.tipo === 'item_perdido' && missao.areaMapa) {
      const sx = missao.areaMapa.mundoX + this.offsetCenaX;
      const sz = missao.areaMapa.mundoZ + this.offsetCenaZ;
      const am = this.amostrarMundoCriatura(sx, sz);
      const y = am ? am.altura : 1.5;
      this.garantirMalhaItemPerdido();
      this.itemPerdidoAtivo = {
        sx,
        y,
        sz,
        nome: missao.nomeItemPerdido ?? 'Item Perdido',
      };
      this.ultimoItemPerdidoYMs = -1;
      this.ultimoItemPerdidoYBase = y;
      this.grupoItemPerdido.position.set(sx, y + 0.55, sz);
      this.grupoItemPerdido.visible = true;
    } else {
      this.itemPerdidoAtivo = null;
      this.ultimoItemPerdidoYMs = -1;
      this.grupoItemPerdido.visible = false;
    }
  }

  /** Sincroniza todos os NPCs de resgate/escolta ativos (todas as vilas aceitas pelo jogador). */
  sincronizarEscoltasAtivas(
    escoltas: ReadonlyArray<{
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
    }>,
  ): void {
    const idsAtivos = new Set<string>();
    const prox: typeof this.escoltasMissaoPendentes = [];
    for (let i = 0; i < escoltas.length; i++) {
      const e = escoltas[i];
      if (e.estado !== 'esperando' && e.estado !== 'seguindo') continue;
      idsAtivos.add(e.missaoId);
      prox.push({ ...e });
    }
    for (let i = 0; i < this.escoltasMissaoPendentes.length; i++) {
      const ant = this.escoltasMissaoPendentes[i];
      if (!idsAtivos.has(ant.missaoId)) {
        this.criaturas.removerNpcEscoltaPorMissao(ant.missaoId);
      }
    }
    this.escoltasMissaoPendentes = prox;
  }

  private garantirMalhaItemPerdido(): void {
    if (this.grupoItemPerdido.children.length > 0) return;
    // Baú/fardo reluzente + feixe vertical âmbar para fácil visualização à distância
    const matOuro = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.65,
      roughness: 0.35,
      metalness: 0.6,
    });
    const caixa = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), matOuro);
    this.grupoItemPerdido.add(caixa);

    const anel = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.06, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 }),
    );
    anel.rotation.x = Math.PI * 0.5;
    this.grupoItemPerdido.add(anel);

    const feixe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.32, 9.0, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    feixe.position.y = 4.5;
    this.grupoItemPerdido.add(feixe);
  }

  private construirOutraVilaDistante(outraVila: DadosOutraVila): void {
    this.outraVilaConstruida = true;
    const zonaOutra = {
      mundoX: outraVila.mundoX,
      mundoZ: outraVila.mundoZ,
      alturaAlvo: outraVila.alturaBase,
      raioPlano: RAIO_PLANO_VILA,
      raioTransicao: 7.0,
    };
    this.aplicarZonaAplanamentoGlobal(zonaOutra);

    const cenaX = outraVila.mundoX + this.offsetCenaX;
    const cenaZ = outraVila.mundoZ + this.offsetCenaZ;
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const biomaOutra = this.amostrarMundoCriatura(cenaX, cenaZ)?.biomaId ?? 'planicie';
    this.outraVila.construir(
      cenaX,
      cenaZ,
      (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? outraVila.alturaBase,
      usarSombras,
      (x, z) => Boolean(this.amostrarMundoCriatura(x, z)?.ehAgua),
      outraVila.alturaBase,
      biomaOutra,
    );
    this.colisaoProps.registrarCilindros('outra_vila_estruturas', this.outraVila.obterCilindrosColisao());
    this.registrarZonasConstrucao(this.outraVila.obterZonasConstrucao());
    this.criaturas.popularOutraVila(
      this.outraVila,
      (x, z) => this.amostrarMundoCriatura(x, z),
      usarSombras,
    );
  }

  private posicionarVilaPertoSpawn(
    spawnGx: number,
    spawnGz: number,
    campGx = spawnGx,
    campGz = spawnGz,
  ): void {
    const m = this.mapaAtual;
    if (!m) return;
    const metade = m.tamanho * 0.5;
    const spawnSX = spawnGx - metade + 0.5;
    const spawnSZ = spawnGz - metade + 0.5;

    const vilaSalva = this.vilaPrincipalSavePendente;
    this.vilaPrincipalSavePendente = null;

    let melhorX: number;
    let melhorZ: number;
    let altVila: number;

    if (vilaSalva) {
      melhorX = vilaSalva.mundoX + this.offsetCenaX;
      melhorZ = vilaSalva.mundoZ + this.offsetCenaZ;
      altVila = alturaNaLaje(Math.max(0.5, vilaSalva.alturaBase));
    } else {
      // Escolhe terreno 100% seco e suave em todo o raio da vila + horta (27 tiles), longe do acampamento e da cidade costeira
      const costaAncora = m.parametros.iniciarPertoCidadeCosteira
        ? obterCandidatosCidadeCosteiraMundo(
            obterOuCriarContextoMundo(m.parametros.seed, m.parametros),
            m.parametros,
          ).melhor
        : null;
      const zonasEvitar: Array<{ gx: number; gz: number; raioMin: number }> = [];
      if (costaAncora) {
        zonasEvitar.push({
          gx: costaAncora.x - this.origemJanelaX - 0.5,
          gz: costaAncora.z - this.origemJanelaZ - 0.5,
          raioMin: 108,
        });
      }
      const cavEvitar = this.streaming.obterPlanoCavernas()?.cavernaPrincipal;
      if (cavEvitar) {
        zonasEvitar.push({
          gx: (cavEvitar.minGx + cavEvitar.maxGx) * 0.5 - this.origemJanelaX,
          gz: (cavEvitar.minGz + cavEvitar.maxGz) * 0.5 - this.origemJanelaZ,
          raioMin: 46,
        });
        zonasEvitar.push({
          gx: cavEvitar.entradaGx - this.origemJanelaX,
          gz: cavEvitar.entradaGz - this.origemJanelaZ,
          raioMin: 36,
        });
      }
      const localVila = escolherLocalVila(
        m,
        campGx,
        campGz,
        zonasEvitar.length > 0 ? zonasEvitar : undefined,
      );
      melhorX = localVila.cenaX;
      melhorZ = localVila.cenaZ;
      altVila = localVila.alturaBase;
    }

    // Aplana o terreno da vila (casas, praça, loja e horta 4×7) no streaming E no mapa inicial
    const zonaVila = {
      mundoX: melhorX - this.offsetCenaX,
      mundoZ: melhorZ - this.offsetCenaZ,
      alturaAlvo: altVila,
      // Cobre praça, poço, as 5 casas (incl. Loja) e a horta 4×7 inteira com margem generosa
      raioPlano: RAIO_PLANO_VILA,
      raioTransicao: 7.0,
    };
    this.aplicarZonaAplanamentoGlobal(zonaVila);

    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const biomaPrincipal = this.amostrarMundoCriatura(melhorX, melhorZ)?.biomaId ?? 'floresta_temperada';
    // Todas as 5 casas (incl. Loja), o poço central e a horta 4×7 são gerados na mesma altura exata altVila
    // com paredes e telhados combinando com o bioma onde a vila está.
    this.vila.construir(
      melhorX,
      melhorZ,
      (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? altVila,
      usarSombras,
      (x, z) => Boolean(this.amostrarMundoCriatura(x, z)?.ehAgua),
      altVila,
      biomaPrincipal,
    );
    this.colisaoProps.registrarCilindros('vila_estruturas', this.vila.obterCilindrosColisao());
    this.registrarZonasConstrucao(this.vila.obterZonasConstrucao());

    const principalMundoX = melhorX - this.offsetCenaX;
    const principalMundoZ = melhorZ - this.offsetCenaZ;
    this.infoVilaPrincipal = {
      vilaId: 'principal',
      nome: gerarNomeVilaPorBioma(biomaPrincipal, 0),
      mundoX: principalMundoX,
      mundoZ: principalMundoZ,
      alturaBase: altVila,
      biomaId: biomaPrincipal,
      ehPrincipal: true,
      corMapa: corHexTelhadoVilaBioma(biomaPrincipal),
    };

    // Planeja as demais 9 vilas distribuídas pelo mundo (~8.000×8.000 de terra) e registra
    // imediatamente seus platôs de aplanamento; a malha 3D e NPCs são construídos sob demanda ao se aproximar.
    this.limparVilasRemotas();
    const planejadas = planejarVilasDistribuidasNoMundo(
      m.parametros,
      principalMundoX,
      principalMundoZ,
      biomaPrincipal,
      TOTAL_VILAS_MUNDO - 1,
    );
    for (const info of planejadas) {
      this.aplicarZonaAplanamentoGlobal({
        mundoX: info.mundoX,
        mundoZ: info.mundoZ,
        alturaAlvo: info.alturaBase,
        raioPlano: RAIO_PLANO_VILA,
        raioTransicao: 7.0,
      });
      let instanciaVila: VilaHexagonal;
      if (info.vilaId === 'outra') {
        instanciaVila = this.outraVila;
        this.outraVilaInfo = {
          mundoX: info.mundoX,
          mundoZ: info.mundoZ,
          nome: info.nome,
        };
      } else {
        instanciaVila = new VilaHexagonal();
        this.scene.add(instanciaVila.grupo);
      }
      this.vilasRemotas.set(info.vilaId, {
        info,
        vila: instanciaVila,
        construida: false,
      });
    }

    // Planeja as 5 cidades muradas únicas (floresta plana / rio / montanha / desabitada / costeira) em locais distantes das vilas.
    // Nenhum platô gigante é aplicado agora: cada casa/prédio recebe apenas seu pequeno disco local
    // quando o jogador se aproxima e o terreno real é amostrado.
    this.limparCidadesMuradas();
    const pontosEvitarVilas = [
      { x: principalMundoX, z: principalMundoZ, distMin: 260 },
      ...planejadas.map((v) => ({ x: v.mundoX, z: v.mundoZ, distMin: 240 })),
    ];
    const cidadesPlanejadas = planejarCidadesNoMundo(
      m.parametros,
      spawnSX - this.offsetCenaX,
      spawnSZ - this.offsetCenaZ,
      pontosEvitarVilas,
    ).slice(0, TOTAL_CIDADES_MUNDO);
    for (const infoCidade of cidadesPlanejadas) {
      const instanciaCidade = new CidadeMurada();
      this.scene.add(instanciaCidade.grupo);
      this.cidadesMuradas.set(infoCidade.cidadeId, {
        info: infoCidade,
        cidade: instanciaCidade,
        construida: false,
      });
    }
    if (m.parametros.iniciarPertoCidadeCosteira && this.cidadesMuradas.has('cidade_costeira')) {
      this.construirCidadeMurada('cidade_costeira', true);
    }

    // Planeja no máximo 3 Casas do Necromante (1 sempre na Floresta Sombria + 2 aleatórias)
    this.limparCasasNecromante();
    const pontosEvitarNecromante = [
      { x: spawnSX - this.offsetCenaX, z: spawnSZ - this.offsetCenaZ },
      ...pontosEvitarVilas.map((p) => ({ x: p.x, z: p.z })),
      ...cidadesPlanejadas.map((c) => ({ x: c.mundoX, z: c.mundoZ })),
    ];
    const casasPlanejadas = planejarCasasNecromanteNoMundo(
      m.parametros,
      pontosEvitarNecromante,
    );
    for (const infoCasa of casasPlanejadas) {
      this.casasNecromante.set(infoCasa.casaId, {
        info: infoCasa,
        casa: null,
        construida: false,
      });
    }

    // Planeja Acampamentos de Bandidos (4 barracas, 3 gaiolas sendo 1 com animal preso, 6 bandidos)
    this.limparAcampamentosBandidos();
    const spawnMundoX = spawnSX - this.offsetCenaX;
    const spawnMundoZ = spawnSZ - this.offsetCenaZ;
    const pontosEvitarBandidos = [
      ...pontosEvitarNecromante,
      ...casasPlanejadas.map((c) => ({ x: c.mundoX, z: c.mundoZ })),
    ];
    const acampamentosPlanejados = planejarAcampamentosBandidosNoMundo(
      m.parametros,
      pontosEvitarBandidos,
      { x: spawnMundoX, z: spawnMundoZ },
    );
    for (const infoCamp of acampamentosPlanejados) {
      this.acampamentosBandidos.set(infoCamp.acampamentoId, {
        info: infoCamp,
        estrutura: null,
        construida: false,
      });
    }

    // Planeja ~100 Vilarejos em Ruínas pelo mundo (cada um com 4 casas, baú escondido e guardas variados)
    this.limparVilarejoRuinas();
    const pontosEvitarRuinas = [
      ...pontosEvitarBandidos.map((p) => ({ x: p.x, z: p.z, distMin: 120 })),
      ...acampamentosPlanejados.map((a) => ({ x: a.mundoX, z: a.mundoZ, distMin: 80 })),
    ];
    const ruinasPlanejadas = planejarVilarejosRuinasNoMundo(m.parametros, pontosEvitarRuinas);
    for (const r of ruinasPlanejadas) {
      this.vilarejosRuinas.set(r.ruinasId, {
        info: r,
        estrutura: null,
        construida: false,
      });
      this.bauRuinaParaRuinaId.set(r.bau.bauId, r.ruinasId);
    }

    // Proteções usadas ao posicionar as zonas de perigo nas estradas (Etapa 5, fora da thread principal)
    const vilasProtegidas = [
      { x: principalMundoX, z: principalMundoZ, raio: 45 },
      ...planejadas.map((v) => ({ x: v.mundoX, z: v.mundoZ, raio: 45 })),
    ];
    const estruturasProtegidas = [
      ...cidadesPlanejadas.map((c) => ({ x: c.mundoX, z: c.mundoZ, raio: 45 })),
      ...casasPlanejadas.map((c) => ({ x: c.mundoX, z: c.mundoZ, raio: 25 })),
      ...acampamentosPlanejados.map((a) => ({ x: a.mundoX, z: a.mundoZ, raio: 28 })),
      ...ruinasPlanejadas.map((r) => ({ x: r.mundoX, z: r.mundoZ, raio: 28 })),
    ];

    const amostrar = (x: number, z: number) => this.amostrarMundoCriatura(x, z);
    const resolverColisao = (x: number, z: number, footY: number, alt: number, raio: number) =>
      this.colisaoProps.resolverColisaoHorizontal(x, z, footY, alt, raio);
    this.criaturas.popularAldeia(this.vila, amostrar, usarSombras);
    const cavPop = this.streaming.obterPlanoCavernas()?.cavernaPrincipal;
    if (cavPop) {
      this.cavernasPopuladas.add(cavPop.id);
      this.criaturas.popularCaverna(cavPop, this.offsetCenaX, this.offsetCenaZ, usarSombras);
    }
    this.criaturas.prePopularArredores({
      dt: 0.016,
      tempo: this.tempoAcumulado,
      hora: this.hora,
      jogadorX: spawnSX,
      jogadorY: this.cameraFP.posicao.y,
      jogadorZ: spawnSZ,
      jogadorMorto: this.jogadorMorto,
      modoAtivo: true,
      isSoftwareGl: this.isSoftwareGl,
      usarSombras,
      vila: this.vila,
      amostrarMundo: amostrar,
      resolverColisao,
      onDanoJogador: (d, f) => this.aplicarDanoJogadorSeNaoImune(d, f),
    });

    // Planeja estradas, pontes e zonas de perigo nas estradas (Etapas 1-5) fora da thread principal (Web Worker)
    const sessaoSnap = ++this.sessaoEstradasId;
    const seedSnap = m.parametros.seed;
    const obstaculosEstrada: Array<{ x: number; z: number; raio: number }> = [
      ...casasPlanejadas.map((c) => ({ x: c.mundoX, z: c.mundoZ, raio: 18 })),
      ...acampamentosPlanejados.map((a) => ({ x: a.mundoX, z: a.mundoZ, raio: 26 })),
      ...ruinasPlanejadas.map((r) => ({ x: r.mundoX, z: r.mundoZ, raio: 32 })),
    ];
    this.streaming.planejarEstradasOffMainThread(
      {
        parametros: m.parametros,
        vilas: [this.infoVilaPrincipal, ...planejadas],
        cidades: cidadesPlanejadas,
        obstaculos: obstaculosEstrada,
        zonasPerigo: {
          spawnX: spawnMundoX,
          spawnZ: spawnMundoZ,
          vilas: vilasProtegidas,
          estruturas: estruturasProtegidas,
        },
      },
      (plano, chunksRegenerados, relatorioZonasPerigo) => {
        if (
          this.destruido ||
          sessaoSnap !== this.sessaoEstradasId ||
          this.mapaAtual?.parametros.seed !== seedSnap
        ) {
          return;
        }
        this.planoEstradasAtual = plano;
        this.pontesEstrada.configurar(
          plano.pontes,
          this.colisaoProps,
          (id) => this.removerZonaConstrucao(id),
        );
        this.sincronizarChunksRegeneradosJanelaInicial(chunksRegenerados);
        this.pontesEstrada.atualizarProximidade(
          performance.now(),
          this.cameraFP.posicao.x,
          this.cameraFP.posicao.z,
          this.offsetCenaX,
          this.offsetCenaZ,
          (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? 0,
          !this.isSoftwareGl && this.qualidade !== 'baixa',
          this.colisaoProps,
          (zonas) => this.registrarZonasConstrucao(zonas),
          (id) => this.removerZonaConstrucao(id),
        );

        const relZonas =
          relatorioZonasPerigo ??
          gerarZonasPerigoComRelatorio({
            parametros: m.parametros,
            spawnX: spawnMundoX,
            spawnZ: spawnMundoZ,
            vilas: vilasProtegidas,
            estruturas: estruturasProtegidas,
            estradas: plano.estradas,
          });
        const indiceZonasPerigo = criarIndiceZonasPerigo(relZonas.zonas);
        this.criaturas.definirZonasPerigo(indiceZonasPerigo, this.offsetCenaX, this.offsetCenaZ);
        this.placasPerigo.configurar(indiceZonasPerigo, this.placasPerigo.obterIdsColetados());
        this.placasPerigo.atualizarProximidade(
          performance.now(),
          this.cameraFP.posicao.x,
          this.cameraFP.posicao.z,
          this.offsetCenaX,
          this.offsetCenaZ,
          (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? 0,
          !this.isSoftwareGl && this.qualidade !== 'baixa',
        );
        if (!relZonas.couberamTodas && relZonas.aviso) {
          console.info('[ZonasPerigo]', relZonas.aviso);
        }

        if (this.testeFrentePlacaPendente && this.modoJogo) {
          this.testeFrentePlacaPendente = false;
          this.posicionarTesteFrentePlacaPerigo();
        }

        this.callbacks.onEstradasProntas?.();
      },
    );
  }

  private resetarEstadoMergulho(): void {
    this.estadoMergulho = criarEstadoMergulhoInicial();
    if (this.fogSubmersoAtivo && this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = this.fogNearAntesSubmerso;
      this.scene.fog.far = this.fogFarAntesSubmerso;
    }
    this.fogSubmersoAtivo = false;
    const cheioDecimos = Math.round(AR_MAX_SUBMERSO_SEG * 10);
    if (this.ultimoEmitSubmerso || this.ultimoEmitArDecimos !== cheioDecimos) {
      this.ultimoEmitSubmerso = false;
      this.ultimoEmitArDecimos = cheioDecimos;
      this.callbacks.onMergulhoChange?.(false, AR_MAX_SUBMERSO_SEG);
    }
  }

  definirJogadorMorto(morto: boolean): void {
    this.jogadorMorto = morto;
    if (morto) {
      this.resetarEstadoMergulho();
      this.ataquesCorpoACorpoPendentes = [];
      this.cameraFP.sairPointerLock();
      this.cameraFP.definirAtivo(false);
    } else if (this.modoJogo) {
      this.cameraFP.definirAtivo(true);
    }
  }

  renascerJogador(): void {
    this.jogadorMorto = false;
    this.resetarEstadoMergulho();
    this.combatePorAcertoAteMs = 0;
    this.cameraFP.cancelarGancho();
    this.grupoCordaGancho.visible = false;
    if (this.ultimoSpawnTile) {
      this.cameraFP.posicionarNoTile(this.ultimoSpawnTile[0], this.ultimoSpawnTile[1]);
    }
    if (this.modoJogo) {
      this.cameraFP.definirAtivo(true);
    }
    if (this.petEquipadoAtual) {
      this.sincronizarPetEquipado(this.petEquipadoAtual);
    }
  }

  private restaurarAcampamentoSalvo(saved: EstadoAcampamentoSave): [number, number] {
    const campX = saved.centroX + this.offsetCenaX;
    const campZ = saved.centroZ + this.offsetCenaZ;
    const yaw = saved.yaw;
    const am = this.amostrarMundoCriatura(campX, campZ);
    const altCamp =
      typeof saved.alturaBase === 'number' &&
      Number.isFinite(saved.alturaBase) &&
      saved.alturaBase >= 0.25
        ? alturaNaLaje(saved.alturaBase)
        : alturaNaLaje(Math.max(0.5, am?.altura ?? 1.0));

    this.aplicarZonaAplanamentoGlobal({
      mundoX: saved.centroX,
      mundoZ: saved.centroZ,
      alturaAlvo: altCamp,
      raioPlano: RAIO_PLANO_ACAMPAMENTO,
      raioTransicao: 5.0,
    });

    this.acampamento.construir(campX, campZ, yaw, () => altCamp);
    this.acampamento.definirSacoInicialVisivel(saved.sacoInicialVisivel !== false);
    this.acampamento.definirBauInicialVisivel(saved.bauInicialVisivel !== false);
    this.estadoFogueira = {
      acesa: Boolean(saved.fogueiraAcesa) && (saved.fogueiraHorasRestantes ?? 0) > 0,
      horasRestantes: Math.max(0, Math.min(DURACAO_FOGUEIRA_HORAS, saved.fogueiraHorasRestantes ?? 0)),
    };
    this.acampamento.definirFogueiraAcesa(this.estadoFogueira.acesa);
    this.callbacks.onEstadoFogueiraChange?.('inicial', { ...this.estadoFogueira });

    if (Array.isArray(saved.sacosColocados)) {
      for (const s of saved.sacosColocados) {
        this.acampamento.adicionarSacoColocado(
          s.id,
          s.mundoX + this.offsetCenaX,
          s.y,
          s.mundoZ + this.offsetCenaZ,
          s.yaw,
        );
      }
    }

    this.fogueirasColocadasEstado.clear();
    if (Array.isArray(saved.fogueirasColocadas)) {
      for (const f of saved.fogueirasColocadas) {
        const fx = f.mundoX + this.offsetCenaX;
        const fz = f.mundoZ + this.offsetCenaZ;
        const acesaF = Boolean(f.acesa) && (f.horasRestantes ?? 0) > 0;
        const horasF = Math.max(0, Math.min(DURACAO_FOGUEIRA_HORAS, f.horasRestantes ?? 0));
        this.acampamento.adicionarFogueiraColocada(f.id, fx, f.y, fz, f.yaw, acesaF);
        this.fogueirasColocadasEstado.set(f.id, { acesa: acesaF, horasRestantes: horasF });
        this.colisaoProps.registrarCilindros(`fogueira_${f.id}`, [
          { x: fx, z: fz, yBase: f.y - 0.1, altura: 0.85, raio: 0.52 },
        ]);
      }
    }

    if (Array.isArray(saved.bausColocados)) {
      for (const b of saved.bausColocados) {
        const bx = b.mundoX + this.offsetCenaX;
        const bz = b.mundoZ + this.offsetCenaZ;
        this.acampamento.adicionarBauColocado(b.id, bx, b.y, bz, b.yaw);
        this.colisaoProps.registrarCilindros(`bau_${b.id}`, [
          { x: bx, z: bz, yBase: b.y, altura: 0.72, raio: 0.56 },
        ]);
      }
    }

    if (Array.isArray(saved.casasColocadas)) {
      for (const c of saved.casasColocadas) {
        const cx = c.mundoX + this.offsetCenaX;
        const cz = c.mundoZ + this.offsetCenaZ;
        this.acampamento.adicionarCasaColocada(c.id, cx, c.y, cz, c.yaw);
        this.colisaoProps.registrarCilindros(`casa_${c.id}`, [
          { x: cx, z: cz, yBase: c.y - 1.2, altura: 5.5, raio: 2.38 },
        ]);
      }
    }

    if (Array.isArray(saved.tendasColocadas)) {
      for (const t of saved.tendasColocadas) {
        const tx = t.mundoX + this.offsetCenaX;
        const tz = t.mundoZ + this.offsetCenaZ;
        this.acampamento.adicionarTendaColocada(t.id, tx, t.y, tz, t.yaw);
      }
    }

    this.gaiolasEstado.clear();
    this.gaiolasCooldownOffscreenMs.clear();
    this.gaiolasEstavamDentroRaio.clear();
    if (Array.isArray(saved.gaiolasColocadas)) {
      for (const g of saved.gaiolasColocadas) {
        const gx = g.mundoX + this.offsetCenaX;
        const gz = g.mundoZ + this.offsetCenaZ;
        const estG: EstadoGaiolaDados = {
          id: g.id,
          x: gx,
          y: g.y,
          z: gz,
          yaw: g.yaw,
          estado: g.estado === 'capturada' && g.animalTipo ? 'capturada' : 'aberta',
          animalTipo: g.estado === 'capturada' ? (g.animalTipo ?? null) : null,
          diasAlimentado: Math.max(0, Math.min(3, g.diasAlimentado ?? 0)),
          ultimoDiaAlimentado: g.ultimoDiaAlimentado ?? null,
          domado: Boolean(g.domado),
        };
        this.gaiolasEstado.set(estG.id, estG);
        this.acampamento.adicionarGaiolaColocada(
          estG.id,
          estG.x,
          estG.y,
          estG.z,
          estG.yaw,
          estG.estado === 'aberta',
          estG.animalTipo,
        );
      }
    }

    if (Array.isArray(saved.cavalosPersistidos) && saved.cavalosPersistidos.length > 0) {
      const usarSombrasCav = !this.isSoftwareGl && this.qualidade !== 'baixa';
      this.criaturas.restaurarCavalosPersistidos(
        saved.cavalosPersistidos,
        this.offsetCenaX,
        this.offsetCenaZ,
        (sx, sz) => this.amostrarMundoCriatura(sx, sz),
        usarSombrasCav,
      );
    }

    const posBau = this.acampamento.obterPosicaoBau();
    this.colisaoProps.registrarCilindros('acampamento_fogueira', [
      { x: campX, z: campZ, yBase: altCamp - 0.1, altura: 0.85, raio: 0.52 },
    ]);
    if (this.acampamento.estaBauInicialVisivel()) {
      this.colisaoProps.registrarCilindros('acampamento_bau', [
        { x: posBau.x, z: posBau.z, yBase: posBau.y, altura: 0.72, raio: 0.56 },
      ]);
    } else {
      this.colisaoProps.removerGrupo('acampamento_bau');
    }
    this.registrarZonasAcampamento(campX, campZ, yaw);

    return [
      Math.round(saved.centroX - this.origemJanelaX - 0.5),
      Math.round(saved.centroZ - this.origemJanelaZ - 0.5),
    ];
  }

  private registrarZonasAcampamento(campX: number, campZ: number, yaw: number): void {
    const posBau = this.acampamento.obterPosicaoBau();
    const zonas: ZonaExclusaoConstrucao[] = [
      criarZonaCirculo(campX, campZ, 1.4, 'camp_fogueira'),
    ];
    if (this.acampamento.estaBauInicialVisivel()) {
      zonas.push(criarZonaCaixaRotacionada(posBau.x, posBau.z, 0.68, 0.52, yaw + 0.45, 'camp_bau'));
    }
    if (this.acampamento.estaSacoInicialVisivel()) {
      const posSaco = this.acampamento.obterPosicaoSaco();
      zonas.push(
        criarZonaCaixaRotacionada(
          posSaco.x,
          posSaco.z,
          0.62,
          1.08,
          yaw - 0.6,
          'camp_saco_inicial',
        ),
      );
    }
    for (const s of this.acampamento.listarSacosColocados()) {
      zonas.push(criarZonaEstacaoConstrucao('saco_dormir', s.id, s.x, s.z, s.yaw));
    }
    for (const f of this.acampamento.listarFogueirasColocadas()) {
      zonas.push(criarZonaEstacaoConstrucao('fogueira', f.id, f.x, f.z, f.yaw));
    }
    for (const b of this.acampamento.listarBausColocados()) {
      zonas.push(criarZonaEstacaoConstrucao('bau_madeira', b.id, b.x, b.z, b.yaw));
    }
    for (const c of this.acampamento.listarCasasColocadas()) {
      zonas.push(criarZonaEstacaoConstrucao('casa_pequena_madeira', c.id, c.x, c.z, c.yaw));
    }
    for (const t of this.acampamento.listarTendasColocadas()) {
      zonas.push(criarZonaEstacaoConstrucao('tenda_grande', t.id, t.x, t.z, t.yaw));
    }
    for (const g of this.acampamento.listarGaiolasColocadas()) {
      zonas.push(criarZonaEstacaoConstrucao('gaiola_grande', g.id, g.x, g.z, g.yaw));
    }
    this.registrarZonasConstrucao(zonas);
  }

  private posicionarAcampamentoNoSpawn(spawnGx: number, spawnGz: number): [number, number] {
    const m = this.mapaAtual;
    if (!m) return [spawnGx, spawnGz];
    const yaw = this.cameraFP.yaw;

    const cavIni = this.streaming.obterPlanoCavernas()?.cavernaPrincipal;
    let baseGx = spawnGx;
    let baseGz = spawnGz;
    let yawCamp = yaw;
    if (cavIni) {
      const entLx = cavIni.entradaGx - this.origemJanelaX;
      const entLz = cavIni.entradaGz - this.origemJanelaZ;
      if (Math.hypot(baseGx - entLx, baseGz - entLz) < 18) {
        // Desloca o ponto de busca do acampamento para fora/lateral da entrada da caverna
        baseGx = Math.max(
          14,
          Math.min(m.tamanho - 15, Math.round(entLx - cavIni.dirX * 22 + cavIni.perpX * 16)),
        );
        baseGz = Math.max(
          14,
          Math.min(m.tamanho - 15, Math.round(entLz - cavIni.dirZ * 22 + cavIni.perpZ * 16)),
        );
        yawCamp = yaw + Math.PI;
      }
    }

    // Escolhe local 100% seco e suave em todo o raio do acampamento (13 tiles) antes de aplanar
    const localCamp = escolherLocalAcampamento(m, baseGx, baseGz, yawCamp);
    const campX = localCamp.cenaX;
    const campZ = localCamp.cenaZ;
    const altCamp = Math.max(0.5, localCamp.alturaBase);

    // Aplana o terreno do acampamento inicial (spawn + fogueira + baú) no streaming E no mapa inicial
    this.aplicarZonaAplanamentoGlobal({
      mundoX: campX - this.offsetCenaX,
      mundoZ: campZ - this.offsetCenaZ,
      alturaAlvo: altCamp,
      // Cobre fogueira, terra batida, baú, cama/saco de dormir e margem plana ao redor
      raioPlano: RAIO_PLANO_ACAMPAMENTO,
      raioTransicao: 5.0,
    });

    this.acampamento.construir(
      campX,
      campZ,
      yaw,
      () => altCamp,
    );
    this.estadoFogueira = criarEstadoFogueiraInicial();
    this.acampamento.definirFogueiraAcesa(this.estadoFogueira.acesa);
    this.callbacks.onEstadoFogueiraChange?.('inicial', { ...this.estadoFogueira });
    const posBau = this.acampamento.obterPosicaoBau();
    this.colisaoProps.registrarCilindros('acampamento_fogueira', [
      { x: campX, z: campZ, yBase: altCamp - 0.1, altura: 0.85, raio: 0.52 },
    ]);
    this.colisaoProps.registrarCilindros('acampamento_bau', [
      { x: posBau.x, z: posBau.z, yBase: posBau.y, altura: 0.72, raio: 0.56 },
    ]);
    this.registrarZonasAcampamento(campX, campZ, yaw);
    return [localCamp.gx, localCamp.gz];
  }

  sincronizarPosicaoPrimeiraPessoa(gx: number, gz: number, yawOpcional?: number): void {
    this.ultimoSpawnTile = [gx, gz];
    this.jogadorMorto = false;
    let yawAlvo = yawOpcional;
    let pitchAlvo: number | undefined;
    if (
      yawAlvo === undefined &&
      this.modoJogo &&
      !this.acampamento.ativo &&
      !this.acampamentoSavePendente &&
      this.mapaAtual?.parametros.iniciarPertoCidadeCosteira
    ) {
      const costa = obterCandidatosCidadeCosteiraMundo(
        obterOuCriarContextoMundo(this.mapaAtual.parametros.seed, this.mapaAtual.parametros),
        this.mapaAtual.parametros,
      ).melhor;
      if (costa) {
        const spawnMundoX = gx + this.origemJanelaX + 0.5;
        const spawnMundoZ = gz + this.origemJanelaZ + 0.5;
        yawAlvo = Math.atan2(-(costa.x - spawnMundoX), -(costa.z - spawnMundoZ));
      }
    } else if (
      this.modoJogo &&
      this.mapaAtual?.parametros.iniciarNaEntradaCaverna
    ) {
      const cavSpawn = this.streaming.obterPlanoCavernas()?.cavernaPrincipal;
      if (cavSpawn) {
        if (yawAlvo === undefined) {
          yawAlvo = Math.atan2(-cavSpawn.dirX, -cavSpawn.dirZ);
        }
        const entLx = cavSpawn.entradaGx - this.origemJanelaX;
        const entLz = cavSpawn.entradaGz - this.origemJanelaZ;
        if (Math.hypot(gx - entLx, gz - entLz) <= 14) {
          pitchAlvo = 0.04;
        }
      }
    }
    this.cameraFP.posicionarNoTile(gx, gz, yawAlvo, pitchAlvo);
    let campGx = this.fallbackSpawnAcampamento?.gx ?? gx;
    let campGz = this.fallbackSpawnAcampamento?.gz ?? gz;
    let aplanou = false;
    if (this.modoJogo && !this.acampamento.ativo) {
      if (this.acampamentoSavePendente) {
        const salvo = this.acampamentoSavePendente;
        this.acampamentoSavePendente = null;
        this.fallbackSpawnAcampamento = null;
        [campGx, campGz] = this.restaurarAcampamentoSalvo(salvo);
      } else {
        const baseGx = this.fallbackSpawnAcampamento?.gx ?? gx;
        const baseGz = this.fallbackSpawnAcampamento?.gz ?? gz;
        this.fallbackSpawnAcampamento = null;
        [campGx, campGz] = this.posicionarAcampamentoNoSpawn(baseGx, baseGz);
      }
      aplanou = true;
    }
    if (this.modoJogo && !this.vila.ativa) {
      this.posicionarVilaPertoSpawn(campGx, campGz, campGx, campGz);
      aplanou = true;
    }
    // Re-sincroniza os pés do jogador após o aplanamento do acampamento/vila para a altura exata do platô
    if (aplanou) {
      this.cameraFP.posicionarNoTile(gx, gz, this.cameraFP.yaw);
    }
    if (this.modoJogo && this.petEquipadoAtual) {
      this.sincronizarPetEquipado(this.petEquipadoAtual);
    }
  }

  sincronizarPosicaoMundo(mundoX: number, mundoZ: number, yawOpcional?: number): void {
    const cenaX = mundoX + this.offsetCenaX;
    const cenaZ = mundoZ + this.offsetCenaZ;
    const tam = this.mapaAtual?.tamanho ?? 256;
    const metade = tam * 0.5;
    const gx = Math.floor(cenaX + metade);
    const gz = Math.floor(cenaZ + metade);
    this.ultimoSpawnTile = [gx, gz];
    this.jogadorMorto = false;
    this.cameraFP.posicionarNoMundo(cenaX, cenaZ, yawOpcional);
    let campGx = gx;
    let campGz = gz;
    let aplanou = false;
    if (this.modoJogo && !this.acampamento.ativo) {
      if (this.acampamentoSavePendente) {
        const salvo = this.acampamentoSavePendente;
        this.acampamentoSavePendente = null;
        this.fallbackSpawnAcampamento = null;
        [campGx, campGz] = this.restaurarAcampamentoSalvo(salvo);
      } else {
        this.fallbackSpawnAcampamento = null;
        [campGx, campGz] = this.posicionarAcampamentoNoSpawn(gx, gz);
      }
      aplanou = true;
    }
    if (this.modoJogo && !this.vila.ativa) {
      this.posicionarVilaPertoSpawn(campGx, campGz, campGx, campGz);
      aplanou = true;
    }
    if (aplanou) {
      this.cameraFP.posicionarNoMundo(cenaX, cenaZ, this.cameraFP.yaw);
    }
    if (this.modoJogo && this.petEquipadoAtual) {
      this.sincronizarPetEquipado(this.petEquipadoAtual);
    }
  }

  definirEnergiaTravadaSobrevivencia(travada: boolean): void {
    this.cameraFP.definirEnergiaTravadaSobrevivencia(travada);
  }

  solicitarPointerLock(): void {
    this.cameraFP.solicitarPointerLock();
  }

  definirModoJogo(ativo: boolean): void {
    this.modoJogo = ativo;
    this.cameraCtrl.modoJogo = ativo;
    this.cameraCtrl.ativo = !ativo;
    this.cameraFP.definirAtivo(ativo);

    const tam = this.mapaAtual?.tamanho ?? 256;
    const cameraAtiva = ativo ? this.cameraFP.camera : this.cameraCtrl.camera;
    this.posProc?.definirCamera(cameraAtiva);
    this.ceu.definirModoPrimeiraPessoa(ativo, tam);

    if (ativo) {
      this.uniformsAgua.uFogNear.value = 90.0;
      this.uniformsAgua.uFogFar.value = TAMANHO_CHUNK * Math.max(6, this.raioRenderAtual + 2);
      this.framesJanela = 0;
      this.inicioJanelaFps = performance.now();
      this.tileFixo = null;
      this.destaqueFixo.visible = false;
      if (this.ultimoSpawnTile && !this.acampamento.ativo) {
        this.posicionarAcampamentoNoSpawn(this.ultimoSpawnTile[0], this.ultimoSpawnTile[1]);
      }
    } else {
      this.resetarEstadoMergulho();
      this.cameraFP.cancelarGancho();
      this.grupoCordaGancho.visible = false;
      this.uniformsAgua.uFogNear.value = 1900.0;
      this.uniformsAgua.uFogFar.value = 4200.0;
      this.cameraFP.sairPointerLock();
      this.aplicarOtimizacaoVoo(false);
    }
  }

  definirZonasChuva(zonas: ZonaChuva[]): void {
    const tam = this.mapaAtual?.tamanho ?? 256;
    const metade = tam * 0.5;
    const n = Math.min(MAX_ZONAS_CHUVA, zonas.length);
    this.uniformsTerreno.uNumZonasChuva.value = n;
    for (let i = 0; i < MAX_ZONAS_CHUVA; i++) {
      if (i < n) {
        const z = zonas[i];
        this.uniformsTerreno.uZonasChuva.value[i].set(
          z.x - metade + 0.5,
          z.y - metade + 0.5,
          z.raio,
          z.intensidade,
        );
      } else {
        this.uniformsTerreno.uZonasChuva.value[i].set(0, 0, 0, 0);
      }
    }
    this.chuva.definirZonas(zonas, tam);
  }

  redimensionar(): void {
    if (this.destruido) return;
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.cameraCtrl.redimensionar(w, h);
    this.cameraFP.redimensionar(w, h);
    this.armaFP.redimensionar(w, h);
    this.renderer.setSize(w, h);
    this.posProc?.redimensionar(w, h, this.renderer.getPixelRatio());
  }

  private iniciarLoop(): void {
    this.agendarProximoFrame();
  }

  private agendarProximoFrame(): void {
    if (this.destruido || this.contextoPerdido) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  /**
   * Em software WebGL (SwiftShader/llvmpipe), aguarda a conclusão real dos comandos GL
   * via fenceSync antes de pausar 80 ms para não travar a thread principal.
   */
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 85);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destruido) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.destruido || this.contextoPerdido) return;
    if (this.renderer.getContext().isContextLost()) {
      this.contextoPerdido = true;
      this.callbacks.onContextoPerdido(true);
      return;
    }
    if (!this.mapaAtual) {
      this.agendarProximoFrame();
      return;
    }

    const agora = performance.now();
    const dtBruto = Math.min(0.1, Math.max(0.001, (agora - this.tempoAnteriorMs) / 1000));
    this.tempoAnteriorMs = agora;

    const pausado = this.mundoPausado;
    const dt = pausado ? 0 : dtBruto;
    const animar = !this.reduzMovimento && !pausado;
    if (animar) {
      this.tempoAcumulado += dt;
    }

    // Efeito especial da 4ª cidade desabitada: ao entrar pelos portões salva a hora atual,
    // acelera o tempo até meia-noite (00:00) e mantém lá; ao sair restaura a hora exata anterior.
    if (!pausado) {
      let naCidadeDesabitadaAgora = false;
      if (this.modoJogo && this.cidadesMuradas.size > 0) {
        const jogMundoX = this.cameraFP.posicao.x - this.offsetCenaX;
        const jogMundoZ = this.cameraFP.posicao.z - this.offsetCenaZ;
        for (const entry of this.cidadesMuradas.values()) {
          if (!entry.info.ehDesabitada) continue;
          // Histerese leve: entra ao passar da linha da muralha (-1.5), sai ao passar para fora (+2.0)
          const folga = this.dentroCidadeAmaldicoada ? 2.0 : -1.5;
          if (estaDentroPoligonoCidade(entry.info, jogMundoX, jogMundoZ, folga)) {
            naCidadeDesabitadaAgora = true;
            break;
          }
        }
      }
      if (naCidadeDesabitadaAgora) {
        if (!this.dentroCidadeAmaldicoada) {
          this.dentroCidadeAmaldicoada = true;
          this.horaAntesCidadeAmaldicoada = this.hora;
        }
        this.hora = avancarRelogioParaMeiaNoite(this.hora, dt, 14);
        if (agora - this.ultimoSyncHoraAmaldicoadaMs > 80) {
          this.ultimoSyncHoraAmaldicoadaMs = agora;
          this.callbacks.onHoraAuto?.(this.hora);
        }
      } else if (this.dentroCidadeAmaldicoada) {
        this.dentroCidadeAmaldicoada = false;
        if (this.horaAntesCidadeAmaldicoada !== null) {
          this.hora = this.horaAntesCidadeAmaldicoada;
          this.horaAntesCidadeAmaldicoada = null;
          this.callbacks.onHoraAuto?.(this.hora);
        }
      }
    }

    // Ciclo automático contínuo de dia e noite (10 min de dia / 10 min de noite)
    if (!pausado && this.cicloAutomatico && !this.dentroCidadeAmaldicoada) {
      const horaAntes = this.hora;
      this.hora = avancarHoraCiclo(this.hora, dt);
      const deltaHoras = (this.hora - horaAntes + 24) % 24;
      this.horaTotalJogo += deltaHoras;
      this.horasDecorridasMundo += deltaHoras;
      const emitirFogueiras = agora - this.ultimoEmitFogueiraMs > 1500;
      let emitiuAlguma = false;
      if (this.estadoFogueira.acesa) {
        const antesAcesa = this.estadoFogueira.acesa;
        this.estadoFogueira = avancarFogueira(this.estadoFogueira, deltaHoras);
        this.acampamento.definirFogueiraAcesa(this.estadoFogueira.acesa);
        if (antesAcesa !== this.estadoFogueira.acesa || emitirFogueiras) {
          this.callbacks.onEstadoFogueiraChange?.('inicial', { ...this.estadoFogueira });
          emitiuAlguma = true;
        }
      }
      for (const [fid, estF] of this.fogueirasColocadasEstado.entries()) {
        if (!estF.acesa) continue;
        const antes = estF.acesa;
        const prox = avancarFogueira(estF, deltaHoras);
        this.fogueirasColocadasEstado.set(fid, prox);
        if (antes !== prox.acesa) {
          this.acampamento.definirFogueiraColocadaAcesa(fid, prox.acesa);
        }
        if (antes !== prox.acesa || emitirFogueiras) {
          this.callbacks.onEstadoFogueiraChange?.(fid, { ...prox });
          emitiuAlguma = true;
        }
      }
      if (emitiuAlguma) {
        this.ultimoEmitFogueiraMs = agora;
      }
      if (agora - this.ultimoSyncHoraMs > 1000) {
        this.ultimoSyncHoraMs = agora;
        this.callbacks.onHoraAuto?.(this.hora);
      }
    }

    // Atualiza câmera ativa (primeira pessoa em tempo real no jogo; isométrica na preparação)
    const emFP = this.modoJogo;
    if (emFP) {
      if (!this.jogadorMorto && !pausado) {
        this.cameraFP.atualizar(dt, this.isSoftwareGl);
      }
      this.atualizarVisualCordaGancho();
    } else {
      this.grupoCordaGancho.visible = false;
      if (!pausado) {
        this.cameraCtrl.atualizar(dt, this.isSoftwareGl);
      }
    }
    const emVooAgora = emFP && this.cameraFP.estaVoando();
    if (emVooAgora !== this.otimizacaoVooAtiva) {
      this.aplicarOtimizacaoVoo(emVooAgora);
    }
    const zoom = emFP ? 4.6 : this.cameraCtrl.zoomAtual;
    const alvoX = emFP ? this.cameraFP.posicao.x : this.cameraCtrl.alvo.x;
    const alvoZ = emFP ? this.cameraFP.posicao.z : this.cameraCtrl.alvo.z;
    const dirVisao = emFP ? this.cameraFP.dirParaCamera : this.cameraCtrl.dirParaCamera;
    const modoNormal = this.modo === ModoVisualizacao.TilesFinais;

    // Atualiza iluminação e neblina (mantém frustum de sombra nítido perto do jogador em FP)
    let sombraX = alvoX;
    let sombraZ = alvoZ;
    let raioSombra = (FRUSTUM_BASE / Math.max(0.25, zoom)) * 1.15;
    if (emFP) {
      this.cameraFP.obterFrenteHorizontal(this.frenteFPTemp);
      sombraX = alvoX + this.frenteFPTemp.x * 16;
      sombraZ = alvoZ + this.frenteFPTemp.z * 16;
      raioSombra = 42;
    }
    this.ceu.atualizarHora(this.hora, sombraX, sombraZ, raioSombra);
    const ehNoiteAgora = this.hora < 6 || this.hora >= 18;
    if (ehNoiteAgora !== this.ultimoEhNoiteCriaturas) {
      this.ultimoEhNoiteCriaturas = ehNoiteAgora;
      this.criaturas.definirBonusCombateHabilidades({ ehNoite: ehNoiteAgora });
    }
    if (emFP && this.habVelForaCombateMult !== 1) {
      const emCombateAgora = this.estaEmCombateComInimigoProximo();
      if (emCombateAgora !== this.estavaEmCombatePassoLeve) {
        this.atualizarMultiplicadorVelocidadeTotal();
      }
    }
    const camCeu = emFP ? this.cameraFP.camera : this.cameraCtrl.camera;
    this.ceu.atualizarVisual(this.tempoAcumulado, camCeu.position, emFP && modoNormal);
    if (this.eventoNoturno) {
      const noiteEv = ehNoiteEvento(this.hora);
      const sangueAtivo = this.eventoNoturno.evento === 'lua_sangrenta' && noiteEv;
      this.ceu.definirLuaSangrenta(sangueAtivo);
      this.criaturas.definirLuaSangrenta(sangueAtivo);
      this.sinalCeu?.atualizar(
        this.tempoAcumulado,
        camCeu.position,
        (cx, cz) => {
          const am = this.amostrarMundoCriatura(cx, cz);
          return am ? am.altura : null;
        },
        !this.isSoftwareGl && this.qualidade !== 'baixa',
        emFP && modoNormal && noiteEv && this.eventoNoturno.evento === 'sinal_ceu' && !this.eventoNoturno.anjoReclamado,
      );
    }
    this.renderer.toneMappingExposure = this.ceu.estado.exposicao;

    // Sistema de mergulho: filtro azul subaquático + 10s de ar + afogamento
    // Nunca aciona mergulho/afogamento dentro da caverna coberta (mesmo sob rios/lagos da montanha)
    let dentroCavernaCoberta = false;
    let footYCavFrame = 0;
    if (emFP) {
      footYCavFrame = this.cameraFP.posicao.y - 1.65;
      const camPosCavCheck = this.cameraFP.camera.position;
      const resCavCheck = this.streaming.consultarCavernaGlobal(
        camPosCavCheck.x - this.offsetCenaX,
        footYCavFrame,
        camPosCavCheck.z - this.offsetCenaZ,
      );
      dentroCavernaCoberta = Boolean(
        resCavCheck?.emCaverna && resCavCheck.temTeto && !resCavCheck.ehAcessoExterior,
      );
    }
    if (!pausado) {
      if (emFP && !this.jogadorMorto && !dentroCavernaCoberta) {
        const camPos = this.cameraFP.camera.position;
        const amCam = this.amostrarMundoCriatura(camPos.x, camPos.z, footYCavFrame);
        const ehGeloCam = amCam?.tileId === 'rio_congelado';
        const ehLavaCam = Boolean(amCam?.tileId?.includes('lava'));
        const voandoAgora = this.cameraFP.estaVoando();
        const naAguaCam = Boolean(
          amCam?.ehAgua &&
            !ehGeloCam &&
            !ehLavaCam &&
            (this.cameraFP.estaNaAgua() ||
              (typeof amCam.alturaAgua === 'number' && camPos.y < amCam.alturaAgua && !voandoAgora)),
        );
        const submerso = estaCameraSubmersa({
          naAgua: naAguaCam,
          ehGelo: ehGeloCam,
          voando: voandoAgora,
          eyeY: camPos.y,
          nivelAgua: amCam?.alturaAgua,
          jaSubmerso: this.estadoMergulho.submerso,
        });
        const resMergulho = atualizarEstadoMergulho(this.estadoMergulho, submerso, dt);
        this.estadoMergulho = resMergulho.estado;
        if (resMergulho.danoAfogamento > 0) {
          this.callbacks.onDanoJogador?.(resMergulho.danoAfogamento, 'Afogamento');
        }
        const arDecimos = Math.round(this.estadoMergulho.arSeg * 10);
        if (
          this.estadoMergulho.submerso !== this.ultimoEmitSubmerso ||
          arDecimos !== this.ultimoEmitArDecimos
        ) {
          this.ultimoEmitSubmerso = this.estadoMergulho.submerso;
          this.ultimoEmitArDecimos = arDecimos;
          this.callbacks.onMergulhoChange?.(this.estadoMergulho.submerso, this.estadoMergulho.arSeg);
        }
      } else if (this.estadoMergulho.submerso || this.estadoMergulho.arSeg < AR_MAX_SUBMERSO_SEG) {
        this.resetarEstadoMergulho();
      }
    }

    if (this.scene.fog instanceof THREE.Fog) {
      if (emFP && this.estadoMergulho.submerso) {
        if (this.fogCavernaAtivo) {
          this.scene.fog.near = this.fogNearAntesCaverna;
          this.scene.fog.far = this.fogFarAntesCaverna;
          this.fogCavernaAtivo = false;
        }
        if (!this.fogSubmersoAtivo) {
          this.fogNearAntesSubmerso = this.scene.fog.near;
          this.fogFarAntesSubmerso = this.scene.fog.far;
          this.fogSubmersoAtivo = true;
        }
        this.scene.fog.color.copy(this.corNeblinaSubmerso);
        this.scene.fog.near = 1.5;
        this.scene.fog.far = 24;
      } else if (this.fogSubmersoAtivo) {
        this.scene.fog.near = this.fogNearAntesSubmerso;
        this.scene.fog.far = this.fogFarAntesSubmerso;
        this.fogSubmersoAtivo = false;
      }
    }

    // Escuridão noturna total dentro da caverna (contínua pela posição estável do corpo — zero piscada na boca)
    if (!pausado) {
      let alvoEscuridaoCav = 0;
      if (emFP) {
        const planoCavLuz = this.streaming.obterPlanoCavernas();
        const footYCav = this.cameraFP.posicao.y - 1.65;
        alvoEscuridaoCav = calcularFatorEscuridaoCavernaPosicao(
          planoCavLuz,
          this.cameraFP.posicao.x - this.offsetCenaX,
          footYCav,
          this.cameraFP.posicao.z - this.offsetCenaZ,
        );
      }
      const taxaCav = 1 - Math.exp(-Math.max(0.01, dt) * 4.2);
      this.escuridaoCavernaAtual += (alvoEscuridaoCav - this.escuridaoCavernaAtual) * taxaCav;
      if (this.escuridaoCavernaAtual < 0.002 && alvoEscuridaoCav === 0) {
        this.escuridaoCavernaAtual = 0;
      }
    }
    const eCav = this.escuridaoCavernaAtual;
    if (eCav > 0) {
      // Corta sol, luar e rim direcionais completamente dentro da montanha
      const fatorSolCav = eCav > 0.995 ? 0 : 1 - eCav;
      this.ceu.sol.intensity *= fatorSolCav;
      this.ceu.rim.intensity *= fatorSolCav;
      // Iluminação residual alinhada com a noite real do jogo (ceuLogica.ts): escura, mas legível
      this.ceu.hemisferio.intensity = lerp(this.ceu.hemisferio.intensity, 0.24, eCav);
      this.ceu.hemisferio.color.lerp(this.corHemiCeuCaverna, eCav);
      this.ceu.hemisferio.groundColor.lerp(this.corHemiSoloCaverna, eCav);
      this.ceu.ambiente.intensity = lerp(this.ceu.ambiente.intensity, 0.18, eCav);
      this.ceu.ambiente.color.lerp(this.corAmbCaverna, eCav);
      this.scene.environmentIntensity = lerp(this.scene.environmentIntensity, 0.06, eCav);
      this.renderer.toneMappingExposure = lerp(this.renderer.toneMappingExposure, 0.88, eCav);
      if (this.scene.background instanceof THREE.Color) {
        this.scene.background.lerp(this.corFundoCaverna, eCav);
      }
      if (this.scene.fog instanceof THREE.Fog && !this.fogSubmersoAtivo) {
        if (!this.fogCavernaAtivo) {
          this.fogNearAntesCaverna = this.scene.fog.near;
          this.fogFarAntesCaverna = this.scene.fog.far;
          this.fogCavernaAtivo = true;
        }
        this.scene.fog.color.lerp(this.corNeblinaCaverna, eCav);
        this.scene.fog.near = lerp(this.fogNearAntesCaverna, 4.5, eCav);
        this.scene.fog.far = lerp(this.fogFarAntesCaverna, 34, eCav);
      }
    } else if (this.fogCavernaAtivo && this.scene.fog instanceof THREE.Fog && !this.fogSubmersoAtivo) {
      this.scene.fog.near = this.fogNearAntesCaverna;
      this.scene.fog.far = this.fogFarAntesCaverna;
      this.fogCavernaAtivo = false;
    }

    // Sincroniza uniforms de água e terreno
    this.uniformsAgua.uTempo.value = this.tempoAcumulado;
    this.uniformsAgua.uAnimar.value = animar ? 1 : 0;
    this.uniformsAgua.uDirSol.value.copy(this.ceu.dirSol);
    this.uniformsAgua.uDirVisao.value.copy(dirVisao);
    this.uniformsAgua.uCorSol.value.copy(this.ceu.estado.corSol);
    this.uniformsAgua.uCorCeu.value.copy(this.ceu.estado.corCeu);
    this.uniformsAgua.uCorNeblina.value.copy(
      this.fogSubmersoAtivo
        ? this.corNeblinaSubmerso
        : this.scene.fog instanceof THREE.Fog
          ? this.scene.fog.color
          : this.ceu.estado.corNeblina,
    );
    this.uniformsAgua.uBrilhoSol.value = this.ceu.estado.brilhoAgua;

    // LOD distante no terreno (nunca ativado em primeira pessoa)
    this.uniformsTerreno.uLodDistante.value = emFP ? 0 : clamp((0.18 - zoom) / 0.08, 0, 1);

    // Atualiza vento, cristais e LOD dos props
    this.props.atualizar(
      this.tempoAcumulado,
      this.ventoX,
      this.ventoZ,
      this.ceu.estado.fatorNoite,
      zoom,
      modoNormal,
      animar,
      alvoX,
      alvoZ,
    );

    // Atualiza streaming infinito de chunks 16×16 + horizonte macro com prioridade na frente da câmera
    const cameraParaFwd = emFP ? this.cameraFP.camera : this.cameraCtrl.camera;
    cameraParaFwd.getWorldDirection(this.fwdTempStreaming);
    this.streaming.atualizar(alvoX, alvoZ, this.fwdTempStreaming.x, this.fwdTempStreaming.z);
    // Mantém o plano do oceano infinito sempre centralizado sob a câmera (encaixe de 32 tiles evita cintilação)
    this.oceanoInfinito.position.set(Math.floor(alvoX / 32) * 32, 0, Math.floor(alvoZ / 32) * 32);

    // LOD e carregamento por proximidade dos chunks 16×16 (recalcula apenas quando câmera se desloca > 2 tiles ou muda modo)
    const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
    const dVisX = alvoX - this.ultimoVisChunkX;
    const dVisZ = alvoZ - this.ultimoVisChunkZ;
    if (emFP !== this.ultimoVisChunkEmFP || Number.isNaN(dVisX) || dVisX * dVisX + dVisZ * dVisZ > 4) {
      this.ultimoVisChunkX = alvoX;
      this.ultimoVisChunkZ = alvoZ;
      this.ultimoVisChunkEmFP = emFP;
      const raioPertoSq = (TAMANHO_CHUNK * 4.5) ** 2;
      const raioVisChunks = this.otimizacaoVooAtiva
        ? Math.max(calcularRaioRenderEfetivo(this.raioRenderAtual, true) + 2.5, 32)
        : Math.max(this.raioRenderAtual + 2.5, 6.5);
      const raioMedioSq = (TAMANHO_CHUNK * raioVisChunks) ** 2;
      for (let i = 0; i < this.grupoTerreno.children.length; i++) {
        const m = this.grupoTerreno.children[i] as THREE.Mesh;
        const dx = (m.userData.cx as number) - alvoX;
        const dz = (m.userData.cz as number) - alvoZ;
        const d2 = dx * dx + dz * dz;
        if (emFP) {
          m.visible = d2 <= raioMedioSq;
          m.castShadow = usarSombras && d2 <= raioPertoSq;
        } else {
          m.visible = true;
          m.castShadow = usarSombras && d2 <= (TAMANHO_CHUNK * 9) ** 2;
        }
      }
      for (let i = 0; i < this.grupoAgua.children.length; i++) {
        const m = this.grupoAgua.children[i] as THREE.Mesh;
        if (emFP) {
          const dx = (m.userData.cx as number) - alvoX;
          const dz = (m.userData.cz as number) - alvoZ;
          m.visible = dx * dx + dz * dz <= raioMedioSq;
        } else {
          m.visible = true;
        }
      }
    }

    if (!this.otimizacaoVooAtiva) {
      const raioBlocosGrama =
        calcularDistanciasVisibilidadeObjetos(this.raioRenderAtual, false, this.raioPreModeloAtual).grama * TAMANHO_CHUNK;
      this.coberturaGrama.atualizar(
        this.tempoAcumulado,
        this.ventoX,
        this.ventoZ,
        modoNormal && (emFP || zoom >= 0.56),
        animar,
        alvoX,
        alvoZ,
        emFP,
        Math.min(TAMANHO_CHUNK * 6.0, raioBlocosGrama),
      );
    }

    const camXFrame = this.cameraFP.posicao.x;
    const camZFrame = this.cameraFP.posicao.z;
    this.vila.atualizarNoite(this.ceu.estado.fatorNoite, this.tempoAcumulado);
    this.vila.atualizarVentoCulturas(this.tempoAcumulado, camXFrame, camZFrame);
    if (emFP) {
      this.atualizarConstrucaoVilasRemotas(camXFrame, camZFrame);
      this.atualizarConstrucaoCidadesMuradas(camXFrame, camZFrame);
      this.atualizarConstrucaoCasasNecromante(camXFrame, camZFrame);
      this.atualizarConstrucaoAcampamentosBandidos(camXFrame, camZFrame);
      this.atualizarConstrucaoVilarejosRuinas(camXFrame, camZFrame);
      this.atualizarCavernasProximas(camXFrame, camZFrame);
    }
    for (const entry of this.vilasRemotas.values()) {
      if (entry.vila.ativa) {
        entry.vila.atualizarNoite(this.ceu.estado.fatorNoite, this.tempoAcumulado);
        entry.vila.atualizarVentoCulturas(this.tempoAcumulado, camXFrame, camZFrame);
      }
    }
    for (const entry of this.cidadesMuradas.values()) {
      if (entry.cidade.ativa) {
        entry.cidade.atualizarNoite(
          this.ceu.estado.fatorNoite,
          this.tempoAcumulado,
          camXFrame,
          camZFrame,
          animar,
        );
      }
    }
    for (const entry of this.casasNecromante.values()) {
      if (entry.construida && entry.casa) {
        entry.casa.atualizarDistancia(camXFrame, camZFrame);
        entry.casa.atualizarNoite(this.ceu.estado.fatorNoite, this.tempoAcumulado);
      }
    }
    for (const entry of this.acampamentosBandidos.values()) {
      if (entry.construida && entry.estrutura) {
        entry.estrutura.atualizarDistancia(camXFrame, camZFrame);
        entry.estrutura.atualizarNoite(
          this.ceu.estado.fatorNoite,
          this.tempoAcumulado,
          camXFrame,
          camZFrame,
        );
      }
    }
    for (const entry of this.vilarejosRuinas.values()) {
      if (entry.construida && entry.estrutura) {
        entry.estrutura.atualizarDistancia(camXFrame, camZFrame);
        entry.estrutura.atualizarAnimacao(camXFrame, camZFrame);
      }
    }
    if (!pausado) {
      for (const b of this.bausCavernas3D.values()) {
        const dx = b.cenaX - camXFrame;
        const dz = b.cenaZ - camZFrame;
        if (dx * dx + dz * dz <= 16 * 16) {
          const alvo = b.aberto ? -1.15 : 0;
          if (Math.abs(alvo - b.anguloTampa) > 0.002) {
            b.anguloTampa += (alvo - b.anguloTampa) * 0.16;
            b.tampa.rotation.x = b.anguloTampa;
          }
        }
      }
    }
    if (!this.vilasRemotas.has('outra') && this.outraVila.ativa) {
      this.outraVila.atualizarNoite(this.ceu.estado.fatorNoite, this.tempoAcumulado);
      this.outraVila.atualizarVentoCulturas(this.tempoAcumulado, camXFrame, camZFrame);
    }
    this.acampamento.atualizar(
      this.tempoAcumulado,
      this.ceu.estado.fatorNoite,
      animar,
      camXFrame,
      camZFrame,
    );
    // Atualiza o pool fixo de 4 PointLights sem recompilar shaders
    this.fontesLuzPool.length = 0;
    const fAcamp = this.acampamento.obterFonteLuzFogueira();
    if (fAcamp) this.fontesLuzPool.push(fAcamp);
    const fVila = this.vila.obterFonteLuzNoite(this.tempoAcumulado);
    if (fVila) {
      this.fontesLuzPool.push({
        x: fVila.x,
        y: fVila.y,
        z: fVila.z,
        cor: fVila.cor,
        intensidade: fVila.intensidade,
        distancia: fVila.distancia,
        decay: 1.3,
      });
    }
    if (!this.vilasRemotas.has('outra') && this.outraVila.ativa) {
      const fOutra = this.outraVila.obterFonteLuzNoite(this.tempoAcumulado);
      if (fOutra) {
        this.fontesLuzPool.push({
          x: fOutra.x,
          y: fOutra.y,
          z: fOutra.z,
          cor: fOutra.cor,
          intensidade: fOutra.intensidade,
          distancia: fOutra.distancia,
          decay: 1.3,
        });
      }
    }
    for (const entry of this.vilasRemotas.values()) {
      if (!entry.vila.ativa) continue;
      const f = entry.vila.obterFonteLuzNoite(this.tempoAcumulado);
      if (f) {
        this.fontesLuzPool.push({
          x: f.x,
          y: f.y,
          z: f.z,
          cor: f.cor,
          intensidade: f.intensidade,
          distancia: f.distancia,
          decay: 1.3,
        });
      }
    }
    for (const entry of this.cidadesMuradas.values()) {
      if (!entry.cidade.ativa) continue;
      entry.cidade.coletarFontesLuzNoite(this.fontesLuzPool, 24);
    }
    for (const entry of this.casasNecromante.values()) {
      if (!entry.construida || !entry.casa) continue;
      const f = entry.casa.obterFonteLuzArcana();
      if (f) this.fontesLuzPool.push(f);
    }
    for (const entry of this.acampamentosBandidos.values()) {
      if (!entry.construida || !entry.estrutura) continue;
      const f = entry.estrutura.obterFonteLuzFogueira();
      if (f) this.fontesLuzPool.push(f);
    }
    // O Sacrifício: no máximo 2 luzes reais compartilhadas reaproveitando o pool existente (zero PointLight por tocha)
    const stSac = this.criaturas.obterEstadoSacrificio();
    if (stSac && stSac.ativo) {
      const pulsoFog = 0.92 + Math.sin(this.tempoAcumulado * 9.5) * 0.08;
      this.fontesLuzPool.push({
        x: stSac.ritualX,
        y: stSac.ritualY + 1.15,
        z: stSac.ritualZ,
        cor: 0xff8a2b,
        intensidade: 5.5 * pulsoFog,
        distancia: 22,
        decay: 1.4,
      });
      if (stSac.fase === 'procissao' && stSac.vivosCount > 0) {
        this.fontesLuzPool.push({
          x: stSac.procissaoX,
          y: stSac.procissaoY,
          z: stSac.procissaoZ,
          cor: 0xffa838,
          intensidade: 3.4 * pulsoFog,
          distancia: 15,
          decay: 1.5,
        });
      }
      if (animar && this.fogueiraSacrificio) {
        for (let ci = 0; ci < this.fogueiraSacrificio.chamas.length; ci++) {
          const ch = this.fogueiraSacrificio.chamas[ci];
          ch.scale.y = 0.85 + Math.sin(this.tempoAcumulado * 11 + ci * 2.1) * 0.22;
        }
      }
    }
    // Atualiza fonte de luz do jogador ANTES do pool para eliminar atraso de 1 frame e piscadas ao cruzar a boca da caverna
    const arcoAtivoPool =
      this.armaEquipadaAtual === 'arco_simples' || this.armaEquipadaAtual === 'arco_ferro';
    const alvoLuzCavernaFallback =
      emFP &&
      !this.jogadorMorto &&
      !this.tochaMaoEsquerdaAtiva &&
      !(this.adornoEfeitos.luzSuaveAoRedor || this.luzGuiaAtiva || this.encantoArmaAtiva === 'encantamento_luminoso') &&
      (eCav > 0.01 || dentroCavernaCoberta)
        ? 1.95 * clamp(Math.max(eCav, dentroCavernaCoberta ? 0.35 : 0) * 1.45, 0, 1)
        : 0;
    if (!pausado) {
      const taxaLuzCav = 1 - Math.exp(-Math.max(0.01, dt) * 6.5);
      this.intensidadeLuzCavernaSuave += (alvoLuzCavernaFallback - this.intensidadeLuzCavernaSuave) * taxaLuzCav;
      if (this.intensidadeLuzCavernaSuave < 0.005 && alvoLuzCavernaFallback === 0) {
        this.intensidadeLuzCavernaSuave = 0;
      }
    }

    if (emFP && !this.jogadorMorto) {
      if (this.tochaMaoEsquerdaAtiva && !arcoAtivoPool) {
        this.cameraFP.camera.getWorldPosition(this.tmpPosLuzJogador);
        this.fonteLuzJogador.x = this.tmpPosLuzJogador.x;
        this.fonteLuzJogador.y = this.tmpPosLuzJogador.y - 0.12;
        this.fonteLuzJogador.z = this.tmpPosLuzJogador.z;
        this.fonteLuzJogador.cor = 0xffa248;
        this.fonteLuzJogador.intensidade = INTENSIDADE_LUZ_TOCHA_MUNDO * this.tremulacaoTochaAtual;
        this.fonteLuzJogador.distancia = ALCANCE_LUZ_TOCHA_MUNDO;
        this.fonteLuzJogador.decay = DECAIMENTO_LUZ_TOCHA_MUNDO;
      } else if (
        this.adornoEfeitos.luzSuaveAoRedor ||
        this.luzGuiaAtiva ||
        this.encantoArmaAtiva === 'encantamento_luminoso'
      ) {
        this.cameraFP.camera.getWorldPosition(this.tmpPosLuzJogador);
        this.fonteLuzJogador.x = this.tmpPosLuzJogador.x;
        this.fonteLuzJogador.y = this.tmpPosLuzJogador.y - 0.05;
        this.fonteLuzJogador.z = this.tmpPosLuzJogador.z;
        this.fonteLuzJogador.cor = this.luzGuiaAtiva
          ? 0xfde047
          : this.encantoArmaAtiva === 'encantamento_luminoso'
            ? 0xffb347
            : 0xfef08a;
        this.fonteLuzJogador.intensidade =
          INTENSIDADE_LUZ_TOCHA_MUNDO * (this.luzGuiaAtiva ? 0.95 : 0.72);
        this.fonteLuzJogador.distancia = ALCANCE_LUZ_TOCHA_MUNDO;
        this.fonteLuzJogador.decay = DECAIMENTO_LUZ_TOCHA_MUNDO;
      } else if (this.intensidadeLuzCavernaSuave > 0.01) {
        this.cameraFP.camera.getWorldPosition(this.tmpPosLuzJogador);
        this.fonteLuzJogador.x = this.tmpPosLuzJogador.x;
        this.fonteLuzJogador.y = this.tmpPosLuzJogador.y + 0.25;
        this.fonteLuzJogador.z = this.tmpPosLuzJogador.z;
        this.fonteLuzJogador.cor = 0xbcd4f0;
        this.fonteLuzJogador.intensidade = this.intensidadeLuzCavernaSuave;
        this.fonteLuzJogador.distancia = ALCANCE_LUZ_TOCHA_MUNDO;
        this.fonteLuzJogador.decay = DECAIMENTO_LUZ_TOCHA_MUNDO;
      } else {
        this.fonteLuzJogador.intensidade = 0;
      }
    } else {
      this.fonteLuzJogador.intensidade = 0;
    }

    aplicarPoolPointLights(
      this.poolPointLights,
      this.fontesLuzPool,
      this.fontesLuzPool.length,
      camXFrame,
      this.cameraFP.posicao.y,
      camZFrame,
      this.fonteLuzJogador.intensidade > 0.01 ? this.fonteLuzJogador : null,
    );
    this.fornos.atualizar(this.tempoAcumulado, animar);
    if (animar) this.forjas.atualizar(this.tempoAcumulado, this.cameraFP.posicao);
    if (!pausado && this.golpesPendentes.length > 0) {
      for (let i = this.golpesPendentes.length - 1; i >= 0; i--) {
        const g = this.golpesPendentes[i];
        g.decorrido += dt;

        // 1. Momento exato do impacto: dano, rachadura e som de batida
        if (!g.impactoFeito && g.decorrido >= g.tempoImpacto) {
          g.impactoFeito = true;
          const resHit = this.nodosColeta.atingirNodo(g.nodoId, g.danoAoNodo, this.horaTotalJogo, {
            adiarOcultacao: true,
          });
          g.esgotou = resHit.esgotou;
          if (resHit.nodo) {
            const info = obterInfoNodoColeta(g.tipo);
            if (info?.categoria === 'arvore' || info?.categoria === 'arvore_nobre') {
              tocarSomBatidaMadeira(resHit.esgotou);
            } else if (
              info?.categoria === 'rocha' ||
              info?.categoria === 'carvao' ||
              info?.categoria === 'cobre' ||
              info?.categoria === 'ferro' ||
              info?.categoria === 'prata' ||
              info?.categoria === 'ouro'
            ) {
              const matRocha =
                info.categoria === 'rocha' ? 'pedra' : info.categoria;
              tocarSomBatidaRocha(matRocha, resHit.esgotou);
            }
          }
        }

        // 2. Faíscas de impacto logo após a colisão da ferramenta com a rocha/minério
        if (!g.faiscaFeita && g.decorrido >= g.tempoFaisca) {
          g.faiscaFeita = true;
          this.projeteis.emitirImpacto(g.x, g.y, g.z, g.corPart, g.esgotou ? 14 : 7);
          if (g.ehMetal) {
            // Faíscas quentes branco-douradas para ressaltar o impacto metálico no minério
            this.projeteis.emitirImpacto(g.x, g.y + 0.08, g.z, 0xfff3b0, g.esgotou ? 10 : 5);
          }
        }

        // 3. Final da animação: oculta o nodo esgotado e entrega os recursos coletados
        if (g.decorrido >= g.tempoFim) {
          this.golpesPendentes.splice(i, 1);
          if (g.esgotou) {
            const finalizado = this.nodosColeta.finalizarEsgotamento(g.nodoId, this.horaTotalJogo);
            if (finalizado) {
              this.colisaoProps.removerPorIds([finalizado.id]);
              this.colisaoProps.removerCilindroProximo(finalizado.x, finalizado.z, 0.9);
              const extrasArv = obterExtrasVisuaisArvore(
                finalizado.tipo,
                finalizado.x - finalizado.offsetX,
                finalizado.z - finalizado.offsetZ,
              );
              const drops = calcularDropsColetaNodo(finalizado.tipo, g.arma, Math.random(), extrasArv);
              const infoNodo = obterInfoNodoColeta(finalizado.tipo);
              this.callbacks.onColetarDropsNodo?.(drops, infoNodo?.nome ?? 'Recurso');
              if (finalizado.tipo === 'cristal_sombrio') {
                this.callbacks.onCristalSombrioDestruido?.(finalizado.id);
              }
              this.ultimoCheckMiraMs = 0;
            }
          }
        }
      }
    }
    if (emFP && modoNormal && !pausado) {
      this.verificarEspinhosAoAtravessar(agora);
    }
    if (emFP && !pausado) {
      this.atualizarAlvoMira(agora);
    }
    if (
      emFP &&
      modoNormal &&
      !pausado &&
      this.mapaAtual &&
      ehPa(this.armaEquipadaAtual) &&
      !this.construcao.ativo
    ) {
      const mapaPa = this.mapaAtual;
      this.cameraFP.camera.getWorldDirection(this.dirForwardPa);
      this.indicadorPa.atualizar({
        tempo: this.tempoAcumulado,
        jogadorX: this.cameraFP.posicao.x,
        jogadorZ: this.cameraFP.posicao.z,
        forwardX: this.dirForwardPa.x,
        forwardZ: this.dirForwardPa.z,
        tamanhoMapa: mapaPa.tamanho,
        obterTileId: (gx, gz) => {
          const i = gz * mapaPa.tamanho + gx;
          if (mapaPa.tipoAgua[i] !== 0) return null;
          const tDef = LISTA_TILES[mapaPa.tile[i]];
          if (!tDef || tDef.ehAgua) return null;
          return tDef.id;
        },
        obterAltura: (sx, sz) => this.amostrarMundoCriatura(sx, sz)?.altura ?? 0,
      });
    } else {
      this.indicadorPa.ocultar();
    }
    if (emFP && this.construcao.ativo && this.mapaAtual) {
      if (this.itemModoConstrucao === null || ehEstacaoPosicionavel(this.itemModoConstrucao)) {
        this.atualizarPreviewEstacao();
      } else if (this.construcao.tipoAtual === 'escada_madeira_amarrada') {
        this.atualizarPreviewEscadaNaTela(0, 0, true);
      } else {
        const metade = this.mapaAtual.tamanho * 0.5;
        // Posiciona o marcador acompanhando tanto o movimento (WASD) quanto o giro da câmera sobre o terreno
        const [gx, gz] = this.obterTileConstrucao(0, 0, true);
        this.construcao.atualizarPreview(
          gx,
          gz,
          metade,
          (sx, sz) => this.amostrarMundoCriatura(sx, sz)?.altura ?? 0,
        );
        const comp = this.construcao.obterComprimentoAtual();
        const ancorado = this.construcao.ancora !== null;
        const modo = this.construcao.modo;
        const custo = this.construcao.obterCustoAtual();
        const disp =
          ancorado && this.callbacks.onVerificarDisponivelConstrucao
            ? this.callbacks.onVerificarDisponivelConstrucao(this.construcao.tipoAtual, custo)
            : true;
        this.construcao.definirPreviewInsuficiente(ancorado && !disp);
        if (
          comp !== this.ultimoCompConstrucao ||
          ancorado !== this.ultimaAncoraConstrucao ||
          modo !== this.ultimoModoConstrucao ||
          custo !== this.ultimoCustoConstrucao
        ) {
          this.emitirEstadoConstrucao();
        }
      }
    }
    if (emFP && animar) {
      this.placasPerigo.atualizarProximidade(
        agora,
        this.cameraFP.posicao.x,
        this.cameraFP.posicao.z,
        this.offsetCenaX,
        this.offsetCenaZ,
        (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? 0,
        usarSombras,
      );
      this.pontesEstrada.atualizarProximidade(
        agora,
        this.cameraFP.posicao.x,
        this.cameraFP.posicao.z,
        this.offsetCenaX,
        this.offsetCenaZ,
        (x, z) => this.amostrarMundoCriatura(x, z)?.altura ?? 0,
        usarSombras,
        this.colisaoProps,
        (zonas) => this.registrarZonasConstrucao(zonas),
        (id) => this.removerZonaConstrucao(id),
      );
      this.vilasExtrasTemp.length = 0;
      for (const [id, entry] of this.vilasRemotas.entries()) {
        if (entry.vila.ativa) {
          this.vilasExtrasTemp.push({ id, vila: entry.vila });
        }
      }
      this.criaturas.atualizar({
        dt,
        tempo: this.tempoAcumulado,
        hora: this.hora,
        horasNoMundo: this.horasDecorridasMundo,
        jogadorX: this.cameraFP.posicao.x,
        jogadorY: this.cameraFP.posicao.y - 1.65,
        jogadorZ: this.cameraFP.posicao.z,
        jogadorYaw: this.cameraFP.yaw,
        jogadorMorto: this.jogadorMorto,
        furtividadeJogador: this.adornoEfeitos.furtividade || this.invisivelJogador,
        modoAtivo: true,
        isSoftwareGl: this.isSoftwareGl,
        usarSombras,
        vila: this.vila,
        outraVila: this.outraVila,
        vilasExtras: this.vilasExtrasTemp,
        acampamento: {
          ativo: this.acampamento.ativo,
          centroX: this.acampamento.centroX,
          centroZ: this.acampamento.centroZ,
        },
        amostrarMundo: (x, z, yRef) => this.amostrarMundoCriatura(x, z, yRef),
        estaBloqueadoCaverna: (sx, sz, yRef) => {
          const cav = this.streaming.consultarCavernaGlobal(
            sx - this.offsetCenaX,
            yRef,
            sz - this.offsetCenaZ,
          );
          if (!cav) return false;
          // Dentro do volume vertical da caverna, células ROCHA são intransponíveis
          return !cav.andavel && yRef < cav.tetoY - 0.15;
        },
        resolverColisao: (x, z, footY, alt, raio) =>
          this.colisaoProps.resolverColisaoHorizontal(x, z, footY, alt, raio),
        onDanoJogador: (d, f) => this.aplicarDanoJogadorSeNaoImune(d, f),
        onAcertoAliado: (r) => {
          if (r.dano > 0) this.callbacks.onAcertoCriatura?.([r]);
        },
        buscarGramaNaVila: (cx, cz, raio) => this.coberturaGrama.buscarTufoProximo(cx, cz, raio),
        arrancarGramaNaVila: (id) => this.coberturaGrama.coletarGrama(id),
        listarGramaNaVila: (cx, cz, raio) => this.coberturaGrama.listarTufosVivos(cx, cz, raio),
        obterGramaPorId: (id) => this.coberturaGrama.obterTufoVivoPorId(id),
        buscarRecursoChaoProximo: (cx, cz, raio, subtipo) =>
          this.recursosChao.buscarRecursoProximo(cx, cz, raio, subtipo),
        ocultarRecursoChaoVisual: (id) => this.recursosChao.ocultarRecursoVisual(id),
        emitirParticulasSementes: (x, y, z) => this.projeteis.emitirImpacto(x, y, z, 0xd8c36a, 8),
        onFimCombateVila: () => this.callbacks.onFimCombateVila?.(),
        onAldeaoMortoVila: (ev) => this.callbacks.onAldeaoMortoVila?.(ev),
        onEscoltaNpcMorreu: (ev) => {
          this.callbacks.onAtualizarEscoltaMissao?.({
            vilaId: ev.vilaId,
            missaoId: ev.missaoId,
            mundoX: ev.x - this.offsetCenaX,
            mundoZ: ev.z - this.offsetCenaZ,
            vida: 0,
          });
        },
        onSacrificioVitoria: (vilaId) => {
          this.removerFogueiraSacrificio();
          this.callbacks.onSacrificioVitoria?.(vilaId);
        },
        onSacrificioFim: (ev) => {
          this.removerFogueiraSacrificio();
          this.callbacks.onSacrificioFim?.(ev);
        },
        onCacadorAmaldicoadoDerrotado: () => {
          this.callbacks.onCacadorAmaldicoadoDerrotado?.();
        },
        onLobisomemEventoDerrotado: () => {
          this.limparPistasLobisomem();
          this.callbacks.onLobisomemEventoDerrotado?.();
        },
        onAldeaoMortoLobisomem: () => {
          this.callbacks.onAldeaoMortoLobisomem?.();
        },
        onInimigoAtaqueVilaDerrotado: (ev) => {
          this.callbacks.onInimigoAtaqueVilaDerrotado?.(ev);
        },
        cristaisSombrios: this.nodosColeta.listarCristaisSombriosAtivos(),
        onSomCriatura: (ev) => this.callbacks.onSomCriatura?.(ev),
        onExplosaoMorte: (ev) => {
          this.projeteis.emitirExplosao(ev.x, ev.y + 0.15, ev.z, ev.escala);
          if (ev.mortoPeloJogador) {
            const drops = obterDropsCriatura(ev.tipo);
            const yRefMorte = ev.ySolo ?? ev.y;
            const cavMorte = this.streaming.consultarCavernaGlobal(
              ev.x - this.offsetCenaX,
              yRefMorte + 0.35,
              ev.z - this.offsetCenaZ,
            );
            const emCavernaMorte = Boolean(ev.ehCriaturaCaverna || cavMorte?.emCaverna);
            const yBaseCav = cavMorte?.emCaverna ? cavMorte.pisoY : yRefMorte;
            for (let d = 0; d < drops.length; d++) {
              const drop = drops[d];
              const ang = (d / Math.max(1, drops.length)) * Math.PI * 2 + Math.random() * 0.6;
              const dist = drops.length > 1 ? 0.45 + Math.random() * 0.35 : 0;
              let dx = ev.x + Math.cos(ang) * dist;
              let dz = ev.z + Math.sin(ang) * dist;
              let ySolo: number;
              if (emCavernaMorte) {
                const cavDrop = this.streaming.consultarCavernaGlobal(
                  dx - this.offsetCenaX,
                  yBaseCav + 0.35,
                  dz - this.offsetCenaZ,
                );
                if (cavDrop?.emCaverna) {
                  ySolo = cavDrop.pisoY;
                } else {
                  dx = ev.x;
                  dz = ev.z;
                  ySolo = yBaseCav;
                }
              } else {
                ySolo = this.amostrarMundoCriatura(dx, dz, yRefMorte + 0.35)?.altura ?? yRefMorte;
              }
              this.recursosChao.adicionarDrop(drop.itemId, drop.quantidade, dx, ySolo, dz);
            }
          }
        },
        onDisparoMagiaNecromante: (ev) => {
          this.necromanteOrigTemp.set(ev.origemX, ev.origemY, ev.origemZ);
          this.necromanteDirTemp.set(
            ev.alvoX - ev.origemX,
            ev.alvoY - ev.origemY,
            ev.alvoZ - ev.origemZ,
          );
          if (this.necromanteDirTemp.lengthSq() > 1e-4) {
            this.projeteis.dispararMagia(this.necromanteOrigTemp, this.necromanteDirTemp, 13.5, ev.dano, 'Necromante');
            this.projeteis.emitirImpacto(ev.origemX, ev.origemY, ev.origemZ, 0xa855f7, 6);
          }
        },
        onDisparoProjetilMonstro: (ev) => {
          this.necromanteOrigTemp.set(ev.origemX, ev.origemY, ev.origemZ);
          const dx = ev.alvoX - ev.origemX;
          const dy = ev.alvoY - ev.origemY;
          const dz = ev.alvoZ - ev.origemZ;
          const dHoriz = Math.hypot(dx, dz);
          if (dHoriz < 1e-3 && Math.abs(dy) < 1e-3) return;

          if (ev.tipo === 'energia_roxa') {
            this.necromanteDirTemp.set(dx, dy, dz).normalize().multiplyScalar(13.5);
            this.projeteis.emitirImpacto(ev.origemX, ev.origemY, ev.origemZ, 0xa855f7, 6);
          } else {
            const velH = ev.tipo === 'pedra_troll' ? 11.5 : ev.tipo === 'espinho_cacto' ? 15.5 : 12.0;
            const grav = ev.tipo === 'pedra_troll' ? 11.5 : ev.tipo === 'espinho_cacto' ? 1.6 : 5.5;
            const tVoo = Math.max(0.08, dHoriz / velH);
            const vy = (dy + 0.5 * grav * tVoo * tVoo) / tVoo;
            const invH = dHoriz > 1e-3 ? velH / dHoriz : 0;
            this.necromanteDirTemp.set(dx * invH, vy, dz * invH);
            const corPart = ev.tipo === 'pedra_troll' ? 0x8c877c : ev.tipo === 'espinho_cacto' ? 0xecdfa8 : 0x84cc16;
            this.projeteis.emitirImpacto(ev.origemX, ev.origemY, ev.origemZ, corPart, 6);
          }
          this.projeteis.dispararProjetilMonstro({
            tipo: ev.tipo,
            origem: this.necromanteOrigTemp,
            velocidadeVec: this.necromanteDirTemp,
            dano: ev.dano,
            origemNome: ev.origemNome,
          });
        },
        onParticulasCriatura: (x, y, z, corHex, quantidade = 10) => {
          this.projeteis.emitirImpacto(x, y, z, corHex, quantidade);
        },
        onInvocacaoNecromante: (x, y, z) => {
          this.projeteis.emitirImpacto(x, y, z, 0x9333ea, 10);
        },
        onNecromanteHostil: (casaId) => {
          this.callbacks.onNecromanteHostil?.(casaId);
        },
      });
      this.criaturas.atualizarBarrasVida(
        this.cameraFP.posicao.x,
        this.cameraFP.posicao.z,
        this.cameraFP.camera.quaternion,
      );
      this.sincronizarCulturasSelvagens();
      if (!pausado) {
        const jogadorNaAgua = this.jogadorEstaNaAgua();
        this.peixes.atualizar(
          dt,
          this.tempoAcumulado,
          this.cameraFP.posicao.x,
          this.cameraFP.posicao.z,
          (x, z) => this.amostrarMundoCriatura(x, z),
          jogadorNaAgua,
          (sx, syMin, syMax, sz, r) => this.colisaoProps.temObstaculoNoPonto(sx, syMin, syMax, sz, r),
        );
        if (this.pescaAtiva) {
          const p = this.pescaAtiva;
          const moveu = Math.hypot(this.cameraFP.posicao.x - p.origemX, this.cameraFP.posicao.z - p.origemZ) > 0.12;
          if (
            this.armaEquipadaAtual !== 'vara_pesca_simples' ||
            this.inputBloqueadoUI ||
            this.jogadorMorto ||
            this.construcao.ativo ||
            !this.mapaAtual
          ) {
            this.cancelarPesca();
          } else if (moveu) {
            this.cancelarPesca('Você se mexeu e cancelou a pesca.');
          } else {
            const metade = this.mapaAtual.tamanho * 0.5;
            this.peixes.atrairPeixeParaBoia(p.gx, p.gz, metade);
            this.cameraFP.camera.getWorldPosition(this.tmpOrigCombate);
            this.cameraFP.camera.getWorldDirection(this.tmpDirCombate);
            // Calcula posição aproximada da ponta da vara à frente/direita da câmera
            const dirX = this.tmpDirCombate.x;
            const dirZ = this.tmpDirCombate.z;
            const rightX = -dirZ;
            const rightZ = dirX;
            const rLen = Math.hypot(rightX, rightZ) || 1;
            this.tmpPontaVara.set(
              this.tmpOrigCombate.x + dirX * 1.15 + (rightX / rLen) * 0.36,
              this.tmpOrigCombate.y + this.tmpDirCombate.y * 0.85 + 0.12,
              this.tmpOrigCombate.z + dirZ * 1.15 + (rightZ / rLen) * 0.36,
            );
            this.boiaPesca.atualizar(this.tempoAcumulado, this.tmpPontaVara);

            p.timerSeg += dt;
            if (p.timerSeg >= INTERVALO_TENTATIVA_PESCA_SEG) {
              p.timerSeg -= INTERVALO_TENTATIVA_PESCA_SEG;
              if (Math.random() * 100 < p.chance) {
                const capturado = this.peixes.capturarPeixePorPesca(p.gx, p.gz, metade);
                const qtd = capturado?.quantidadePeixe ?? 1;
                tocarSomFisgadaPeixe();
                this.projeteis.emitirImpacto(p.cx, p.nivelAgua + 0.05, p.cz, 0x9bdaf5, 16);
                this.callbacks.onAtaqueArma?.();
                this.callbacks.onPeixePescado?.(qtd);
                this.cancelarPesca();
              } else {
                p.chance = avancarChancePesca(p.chance);
                this.callbacks.onEstadoPescaChange?.({
                  ativo: true,
                  chance: p.chance,
                  comMinhoca: p.comMinhoca,
                });
              }
            }
          }
        }
        this.processarAtaquesCorpoACorpoPendentes(dt, emFP);
        this.atualizarProjeteis(dt);
        this.atualizarArmadilhasGaiola(agora);
        const raioBlocosDrops =
          calcularDistanciasVisibilidadeObjetos(
            this.raioRenderAtual,
            this.otimizacaoVooAtiva,
            this.raioPreModeloAtual,
          ).recursoPequeno *
          TAMANHO_CHUNK;
        this.recursosChao.atualizarDrops(
          this.tempoAcumulado,
          camXFrame,
          camZFrame,
          Math.min(55, raioBlocosDrops),
        );
      }
      this.construcao.atualizarVisibilidadeDistancia(camXFrame, camZFrame);
    }

    // Névoa baixa do pântano, partículas e chuva localizada (desligadas na qualidade Baixa ou modos 2–8)
    const mostrarEfeitos = modoNormal && this.qualidade !== 'baixa';
    this.neblinaPantano.atualizar(
      this.tempoAcumulado,
      this.ventoX,
      this.ventoZ,
      this.ceu.estado.fatorNoite,
      mostrarEfeitos,
    );
    if (!pausado || !mostrarEfeitos || this.reduzMovimento) {
      this.particulas.atualizar(
        this.tempoAcumulado,
        alvoX,
        alvoZ,
        this.ventoX,
        this.ventoZ,
        dirVisao,
        this.ceu.estado.fatorNoite,
        zoom,
        this.renderer.getPixelRatio(),
        mostrarEfeitos && !this.reduzMovimento,
      );
    }
    let intensidadeChuvaFrame = 0;
    const nZonasFrame = this.uniformsTerreno.uNumZonasChuva.value;
    const zonasVecFrame = this.uniformsTerreno.uZonasChuva.value;
    for (let zi = 0; zi < nZonasFrame; zi++) {
      const z = zonasVecFrame[zi];
      if (z.z <= 0.5 || z.w <= 0.01) continue;
      const d = Math.hypot(alvoX - z.x, alvoZ - z.y);
      if (d < z.z + 8) {
        const borda = Math.min(1, (z.z + 8 - d) / (z.z * 0.28 + 8));
        intensidadeChuvaFrame = Math.max(intensidadeChuvaFrame, borda * z.w);
      }
    }
    // Não chove dentro da caverna coberta
    if (dentroCavernaCoberta || this.escuridaoCavernaAtual > 0.35) {
      intensidadeChuvaFrame *= Math.max(0, 1 - this.escuridaoCavernaAtual * 2.2);
    }
    const alvoYChuva = emFP ? this.cameraFP.posicao.y : 4.0;
    if (!pausado || !modoNormal || this.reduzMovimento) {
      this.chuva.atualizar(
        this.tempoAcumulado,
        this.ventoX,
        this.ventoZ,
        zoom,
        this.renderer.getPixelRatio(),
        modoNormal && !this.reduzMovimento,
        alvoX,
        alvoYChuva,
        alvoZ,
        intensidadeChuvaFrame,
      );
    }

    if (this.callbacks.onAmbienteAudio && agora - this.ultimoSyncAudioMs > 450) {
      this.ultimoSyncAudioMs = agora;
      const amostraAudio = this.amostrarMundoCriatura(alvoX, alvoZ);
      let intensidadeChuva = 0;
      const nZonas = this.uniformsTerreno.uNumZonasChuva.value;
      const zonasVec = this.uniformsTerreno.uZonasChuva.value;
      for (let zi = 0; zi < nZonas; zi++) {
        const z = zonasVec[zi];
        if (z.z <= 0.5 || z.w <= 0.01) continue;
        const d = Math.hypot(alvoX - z.x, alvoZ - z.y);
        if (d < z.z) {
          const borda = Math.min(1, (z.z - d) / (z.z * 0.25));
          intensidadeChuva = Math.max(intensidadeChuva, borda * z.w);
        }
      }
      this.callbacks.onAmbienteAudio({
        biomaId: amostraAudio?.biomaId ?? 'planicie',
        tileId: amostraAudio?.tileId,
        ehAgua: Boolean(amostraAudio?.ehAgua),
        intensidadeChuva,
        intensidadeChuvaVisual: Math.max(intensidadeChuva, intensidadeChuvaFrame),
      });
    }

    if (this.callbacks.onAmeacaAudio && agora - this.ultimoSyncAmeacaMs > 240) {
      this.ultimoSyncAmeacaMs = agora;
      const jx = this.cameraFP.posicao.x;
      const jz = this.cameraFP.posicao.z;
      const resumo = emFP
        ? this.criaturas.obterResumoAmeacaHostil(jx, jz)
        : { distMaisProximo: Infinity, temMonstroPerseguindo: false };
      const eMat = this.cameraFP.camera.matrixWorld.elements;
      this.callbacks.onAmeacaAudio({
        distMonstroMaisProximo: resumo.distMaisProximo,
        temMonstroPerseguindo: resumo.temMonstroPerseguindo,
        combateRecenteAtivo: agora < this.combatePorAcertoAteMs,
        pausado: this.inputBloqueadoUI || pausado || !emFP || !animar,
        camX: jx,
        camZ: jz,
        rightX: eMat[0] ?? 1,
        rightZ: eMat[2] ?? 0,
      });
    }

    // Correção de cor sutil pelo bioma no centro da câmera (usa chunks em streaming fora da janela inicial)
    let tintBioma: [number, number, number] = this.tintBranco;
    const infoCentroStream = this.streaming.obterInfoTileGlobal(Math.floor(alvoX), Math.floor(alvoZ));
    if (infoCentroStream) {
      if (infoCentroStream.tipoAgua !== 1) {
        const defBiomaCentro = BIOMAS[infoCentroStream.biomaId];
        if (defBiomaCentro) tintBioma = defBiomaCentro.corCorrecao;
      }
    } else if (this.mapaAtual) {
      const m = this.mapaAtual;
      const cx = clamp(Math.floor(alvoX + m.tamanho * 0.5), 0, m.tamanho - 1);
      const cz = clamp(Math.floor(alvoZ + m.tamanho * 0.5), 0, m.tamanho - 1);
      const idx = cz * m.tamanho + cx;
      if (m.tipoAgua[idx] !== 1) {
        tintBioma = LISTA_BIOMAS[m.bioma[idx]].corCorrecao;
      }
    }
    if (this.mapaAtual) {
      // Spawn e respawn silencioso a cada 1 minuto dos monstros na área da missão ativa (sem UI)
      if (!pausado && emFP && this.spawnMissaoPendente && this.spawnMissaoPendente.quantidade > 0) {
        const sp = this.spawnMissaoPendente;
        if (sp.spawnado) {
          sp.timerRespawnSeg += dt;
        }
        const jMx = this.cameraFP.posicao.x - this.offsetCenaX;
        const jMz = this.cameraFP.posicao.z - this.offsetCenaZ;
        const distArea = Math.hypot(jMx - sp.mundoX, jMz - sp.mundoZ);
        const horaRespawn = sp.spawnado && sp.timerRespawnSeg >= INTERVALO_RESPAWN_MISSAO_COMBATE_SEG;
        if ((!sp.spawnado && distArea <= 108) || (horaRespawn && distArea <= 116)) {
          const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
          const sx = sp.mundoX + this.offsetCenaX;
          const sz = sp.mundoZ + this.offsetCenaZ;
          const resSpawn = this.criaturas.spawnarGrupoMissao(
            sp.tipo,
            sp.quantidade,
            sx,
            sz,
            (x, z) => this.amostrarMundoCriatura(x, z),
            usarSombras,
            sp.missaoId,
            sp.buffChefe,
            sp.acompanhante,
          );
          if (resSpawn.terrenoCarregado || resSpawn.criados > 0) {
            sp.spawnado = true;
            sp.timerRespawnSeg = 0;
          }
        }
      }
      if (!pausado && emFP && this.escoltasMissaoPendentes.length > 0) {
        const usarSombras = !this.isSoftwareGl && this.qualidade !== 'baixa';
        const jMx = this.cameraFP.posicao.x - this.offsetCenaX;
        const jMz = this.cameraFP.posicao.z - this.offsetCenaZ;
        const planoCav = this.streaming.obterPlanoCavernas();

        for (let i = 0; i < this.escoltasMissaoPendentes.length; i++) {
          const esc = this.escoltasMissaoPendentes[i];
          if (this.criaturas.temNpcEscoltaAtivo(esc.missaoId)) continue;
          const distEsc = Math.hypot(jMx - esc.mundoX, jMz - esc.mundoZ);
          if (esc.estado === 'esperando' && distEsc > 116) continue;

          let alvoMundoX = esc.mundoX;
          let alvoMundoZ = esc.mundoZ;
          let yInicial: number | undefined;
          let ehCaverna = false;
          let cavernaId: string | undefined;

          const ehLocalSuperficie =
            Boolean(esc.localEspecialId) && !esc.localEspecialId!.startsWith('caverna_');
          if (esc.estado === 'seguindo' && distEsc > 26) {
            const [atrasX, atrasZ] = calcularPosicaoAtrasJogador(jMx, jMz, this.cameraFP.yaw, 0, 2.4);
            alvoMundoX = atrasX;
            alvoMundoZ = atrasZ;
            yInicial = this.cameraFP.posicao.y - 1.65;
          } else if (
            esc.estado === 'esperando' &&
            planoCav &&
            !ehLocalSuperficie &&
            (esc.localEspecialId?.startsWith('caverna_') || distEsc <= 116)
          ) {
            const cavsProx = obterCavernasProximas(planoCav, esc.mundoX, esc.mundoZ, 78);
            const cavAlvo = esc.localEspecialId?.startsWith('caverna_')
              ? cavsProx.find((c) => c.id === esc.localEspecialId) ?? cavsProx[0]
              : cavsProx.find(
                  (c) =>
                    Math.hypot(esc.mundoX - c.origemGx, esc.mundoZ - c.origemGz) <= 8 ||
                    Math.hypot(esc.mundoX - c.salaCentroGx, esc.mundoZ - c.salaCentroGz) <= 12,
                );
            if (
              cavAlvo &&
              (esc.localEspecialId === cavAlvo.id ||
                Math.hypot(esc.mundoX - cavAlvo.origemGx, esc.mundoZ - cavAlvo.origemGz) <= 8 ||
                Math.hypot(esc.mundoX - cavAlvo.salaCentroGx, esc.mundoZ - cavAlvo.salaCentroGz) <= 12)
            ) {
              alvoMundoX = cavAlvo.salaCentroGx + 0.5;
              alvoMundoZ = cavAlvo.salaCentroGz + 0.5;
              yInicial = cavAlvo.salaPisoY;
              ehCaverna = true;
              cavernaId = cavAlvo.id;
            }
          } else if (esc.estado === 'seguindo' && this.streaming.consultarCavernaGlobal(esc.mundoX, this.cameraFP.posicao.y - 1.65, esc.mundoZ)?.emCaverna) {
            const cavAtual = this.streaming.consultarCavernaGlobal(
              esc.mundoX,
              this.cameraFP.posicao.y - 1.65,
              esc.mundoZ,
            );
            yInicial = cavAtual?.pisoY ?? (this.cameraFP.posicao.y - 1.65);
            ehCaverna = true;
          }

          const sx = alvoMundoX + this.offsetCenaX;
          const sz = alvoMundoZ + this.offsetCenaZ;
          this.criaturas.spawnarNpcEscolta({
            vilaId: esc.vilaId,
            missaoId: esc.missaoId,
            nome: esc.nome,
            sx,
            sz,
            yInicial,
            vida: esc.vida,
            vidaMax: esc.vidaMax,
            estado: esc.estado,
            destinoNome: esc.destinoNome,
            ehCaverna,
            cavernaId,
            amostrarMundo: (x, z, yRef) => this.amostrarMundoCriatura(x, z, yRef),
            deslocarForaColisao: (x, y, z) =>
              this.colisaoProps.resolverColisaoHorizontal(x, z, y, 1.8, 0.55),
            usarSombras,
          });
        }

        if (agora - this.ultimoSyncEscoltaMs >= 250) {
          this.ultimoSyncEscoltaMs = agora;
          this.criaturas.emitirEstadoNpcEscolta((item) => {
            this.callbacks.onAtualizarEscoltaMissao?.({
              vilaId: item.vilaId,
              missaoId: item.missaoId,
              mundoX: item.sx - this.offsetCenaX,
              mundoZ: item.sz - this.offsetCenaZ,
              vida: item.vida,
            });
          });
        }
      }
      if (!pausado && this.itemPerdidoAtivo && this.grupoItemPerdido.visible) {
        this.grupoItemPerdido.rotation.y = this.tempoAcumulado * 1.3;
        if (this.ultimoItemPerdidoYMs < 0 || agora - this.ultimoItemPerdidoYMs >= 500) {
          this.ultimoItemPerdidoYMs = agora;
          const amIp = this.amostrarMundoCriatura(this.itemPerdidoAtivo.sx, this.itemPerdidoAtivo.sz);
          this.ultimoItemPerdidoYBase = amIp ? amIp.altura : this.itemPerdidoAtivo.y;
        }
        this.grupoItemPerdido.position.set(
          this.itemPerdidoAtivo.sx,
          this.ultimoItemPerdidoYBase + 0.55 + Math.sin(this.tempoAcumulado * 3.0) * 0.14,
          this.itemPerdidoAtivo.sz,
        );
      }

      // Atualiza quadrilátero / cone de visão no minimapa (limitado a ~13 Hz ou movimento/rotação real)
      if (emFP && this.callbacks.onViewportMinimap) {
        const mx = this.cameraFP.posicao.x - this.offsetCenaX;
        const mz = this.cameraFP.posicao.z - this.offsetCenaZ;
        const yaw = this.cameraFP.yaw;
        const versaoChunks = this.streaming.obterVersaoChunks();
        const dmmX = mx - this.ultimoMinimapX;
        const dmmZ = mz - this.ultimoMinimapZ;
        if (
          agora - this.ultimoMinimapMs >= 75 ||
          versaoChunks !== this.ultimoMinimapVersao ||
          Number.isNaN(dmmX) ||
          dmmX * dmmX + dmmZ * dmmZ > 0.12 ||
          Math.abs(yaw - this.ultimoMinimapYaw) > 0.04
        ) {
          this.ultimoMinimapMs = agora;
          this.ultimoMinimapX = mx;
          this.ultimoMinimapZ = mz;
          this.ultimoMinimapVersao = versaoChunks;
          this.ultimoMinimapYaw = yaw;
          const cantosCena = this.cameraFP.obterCantosVisiveisCena();
          for (let k = 0; k < 4; k++) {
            this.cantosMundoTemp[k][0] = cantosCena[k][0] - this.offsetCenaX;
            this.cantosMundoTemp[k][1] = cantosCena[k][1] - this.offsetCenaZ;
          }
          this.callbacks.onViewportMinimap({
            mundoX: mx,
            mundoZ: mz,
            yaw,
            cantosMundo: this.cantosMundoTemp,
            versaoChunks,
            seedKey: `${this.mapaAtual.parametros.seed}#${this.mapaVersao}`,
            acampamento: this.acampamento.ativo
              ? {
                  mundoX: this.acampamento.centroX - this.offsetCenaX,
                  mundoZ: this.acampamento.centroZ - this.offsetCenaZ,
                }
              : null,
            areaMissao: this.areaMissaoAtiva,
            outraVila: this.outraVilaInfo,
            vilas: this.obterTodasVilasMapa(),
            cidades: this.obterTodasCidadesMapa(),
            acampamentosBandidos: this.obterTodosAcampamentosBandidosMapa(),
            vilarejoRuinas: null,
            monstros: (() => {
              const raioRadar = this.calcularRaioRadarMonstros();
              return raioRadar > 0
                ? this.criaturas.listarMonstrosProximos(
                    mx,
                    mz,
                    raioRadar,
                    this.offsetCenaX,
                    this.offsetCenaZ,
                  )
                : undefined;
            })(),
          });
        }
      } else if (agora - this.ultimoMinimapMs >= 75) {
        this.ultimoMinimapMs = agora;
        this.callbacks.onCantosMinimap(
          emFP ? this.cameraFP.obterCantosVisiveis() : this.cameraCtrl.obterCantosVisiveis(),
        );
      }
    }

    // Atualiza primeiro a mão coletando: quando ativa, oculta imediatamente ferramenta e itens da mão esquerda
    const mostrarMaoColetando =
      emFP &&
      !this.jogadorMorto &&
      !this.inputBloqueadoUI &&
      (this.maoColetandoFP?.atualizar(dt, this.armaFP.camera.aspect) ?? false);

    // Atualiza arma/mão em primeira pessoa (não renderiza quando em modo construção, coleta com a mão ou UI/morte)
    const mostrarArmaFP =
      emFP &&
      !this.jogadorMorto &&
      !this.inputBloqueadoUI &&
      !this.construcao.ativo &&
      !mostrarMaoColetando &&
      (this.armaEquipadaAtual !== null || this.armaFP.emAnimacaoColetaMao());
    const arcoAtivoFP =
      this.armaEquipadaAtual === 'arco_simples' || this.armaEquipadaAtual === 'arco_ferro';
    const mostrarTochaFP =
      emFP &&
      !this.jogadorMorto &&
      !this.inputBloqueadoUI &&
      !this.construcao.ativo &&
      !mostrarMaoColetando &&
      !arcoAtivoFP &&
      this.tochaMaoEsquerdaAtiva;
    const mostrarEscudoFP =
      emFP &&
      !this.jogadorMorto &&
      !this.inputBloqueadoUI &&
      !this.construcao.ativo &&
      !mostrarMaoColetando &&
      !arcoAtivoFP &&
      this.escudoMaoEsquerdaAtivo &&
      !mostrarTochaFP;
    if (emFP && (this.tochaFP || this.escudoFP)) {
      const pxT = this.cameraFP.posicao.x;
      const pzT = this.cameraFP.posicao.z;
      const dxT = Number.isNaN(this.ultimaPosFPTochaX) ? 0 : pxT - this.ultimaPosFPTochaX;
      const dzT = Number.isNaN(this.ultimaPosFPTochaZ) ? 0 : pzT - this.ultimaPosFPTochaZ;
      this.ultimaPosFPTochaX = pxT;
      this.ultimaPosFPTochaZ = pzT;
      const andandoT = dxT * dxT + dzT * dzT > 0.00012;
      if (this.tochaFP) {
        const tremulacao = this.tochaFP.atualizar(dt, andandoT, mostrarTochaFP, this.armaFP.camera.aspect);
        this.tremulacaoTochaAtual = tremulacao;
        if (this.tochaMaoEsquerdaAtiva && !arcoAtivoFP && this.fonteLuzJogador.intensidade > 0.01) {
          this.fonteLuzJogador.intensidade = INTENSIDADE_LUZ_TOCHA_MUNDO * tremulacao;
          this.poolPointLights[0].intensity = this.fonteLuzJogador.intensidade;
        }
      }
      if (this.escudoFP) {
        this.escudoFP.atualizar(dt, andandoT, mostrarEscudoFP, this.armaFP.camera.aspect);
      }
    }
    if (emFP) {
      const px = this.cameraFP.posicao.x;
      const pz = this.cameraFP.posicao.z;
      const movDx = Number.isNaN(this.ultimaPosFPArmaX) ? 0 : px - this.ultimaPosFPArmaX;
      const movDz = Number.isNaN(this.ultimaPosFPArmaZ) ? 0 : pz - this.ultimaPosFPArmaZ;
      this.ultimaPosFPArmaX = px;
      this.ultimaPosFPArmaZ = pz;
      const andando = movDx * movDx + movDz * movDz > 0.00012;
      if (this.estadoArco.puxando) {
        if (!this.cameraFP.pointerLockAtivo || this.inputBloqueadoUI) {
          this.cancelarArcoAtivo();
        } else {
          this.estadoArco = atualizarPuxadaArco(
            this.estadoArco,
            dt,
            this.bonusHabilidades?.arcoCargaVelMult ?? 1,
          );
          this.armaFP.definirTensaoArco(this.estadoArco.tensao);
          if (Math.abs(this.estadoArco.tensao - this.ultimaTensaoArcoEmitida) >= 0.02) {
            this.ultimaTensaoArcoEmitida = this.estadoArco.tensao;
            this.callbacks.onTensaoArcoChange?.(this.estadoArco.tensao);
          }
        }
      }
      this.armaFP.atualizar(dt, andando, mostrarArmaFP);
    }
    const mostrarCavaloFP =
      emFP &&
      !this.jogadorMorto &&
      this.cameraFP.estaEmMontaria();
    this.cavaloFP?.atualizar(
      dt,
      mostrarCavaloFP,
      this.cameraFP.posicao.x,
      this.cameraFP.obterFootY(),
      this.cameraFP.posicao.z,
      this.cameraFP.obterCavaloYaw(),
      this.cameraFP.estaEmMovimentoMontaria(),
      this.cameraFP.estaCorrendoMontaria(),
      this.cameraFP.obterVelocidadeVertical(),
    );

    // Renderização (pós-processamento apenas em GPU real e qualidade Alta)
    const gl = this.renderer.getContext();
    if (this.contextoPerdido || gl.isContextLost()) {
      this.contextoPerdido = true;
      this.callbacks.onContextoPerdido(true);
      return;
    }
    const cameraAtiva = emFP ? this.cameraFP.camera : this.cameraCtrl.camera;
    const cfgAdapt = obterConfigAdaptativaRender(
      this.adaptadorGpu.nivel,
      this.qualidade,
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      this.isSoftwareGl,
    );
    if (this.renderer.shadowMap.enabled && eCav < 0.98) {
      const moveuSombra =
        Number.isNaN(this.ultimaSombraX) ||
        Math.hypot(sombraX - this.ultimaSombraX, sombraZ - this.ultimaSombraZ) > 0.35 ||
        Math.abs(this.hora - this.ultimaHoraSombra) > 0.008;
      if (
        deveAtualizarShadowMap(
          agora,
          this.ultimaShadowUpdateMs,
          moveuSombra,
          cfgAdapt.intervaloSombraMovMs,
          cfgAdapt.intervaloSombraParadoMs,
        )
      ) {
        this.renderer.shadowMap.needsUpdate = true;
        this.ultimaShadowUpdateMs = agora;
        this.ultimaSombraX = sombraX;
        this.ultimaSombraZ = sombraZ;
        this.ultimaHoraSombra = this.hora;
      }
    }
    if (cfgAdapt.usarComposer) {
      const posProc = this.garantirPosProc(cameraAtiva);
      posProc.definirFxaaAtivo(cfgAdapt.usarFxaa);
      posProc.atualizarTintBioma(tintBioma, dt, this.ceu.estado.fatorNoite, modoNormal);
      posProc.render();
    } else {
      this.renderer.render(this.scene, cameraAtiva);
    }
    if ((mostrarArmaFP || mostrarTochaFP || mostrarEscudoFP || mostrarMaoColetando) && !this.contextoPerdido && !gl.isContextLost()) {
      const autoClearAntes = this.renderer.autoClear;
      this.renderer.autoClear = false;
      this.renderer.clearDepth();
      this.renderer.render(this.armaFP.cena, this.armaFP.camera);
      this.renderer.autoClear = autoClearAntes;
    }

    // Telemetria (FPS e coordenadas da câmera atualizados a cada 350 ms)
    this.framesJanela++;
    const janelaMs = agora - this.inicioJanelaFps;
    if (janelaMs >= 350) {
      const fps = Math.round((this.framesJanela * 1000) / janelaMs);
      this.streaming.informarFps(fps);
      this.atualizarAdaptacaoGpuPorFps(fps, agora, janelaMs);
      const metade = this.mapaAtual ? this.mapaAtual.tamanho * 0.5 : 128;
      this.callbacks.onTelemetria(
        fps,
        Math.round(alvoX + metade),
        Math.round(alvoZ + metade),
        zoom,
      );
      this.framesJanela = 0;
      this.inicioJanelaFps = agora;
    }

    void this.tileFixo;
    this.agendarProximoFrame();
  }

  /** Remove itens soltos no chão ao dormir para manter o mundo leve em partidas longas. */
  limparDropsAoDormir(): number {
    return this.recursosChao.limparDropsAoDormir();
  }

  dispose(): void {
    if (this.destruido) return;
    this.destruido = true;
    this.resetarEstadoMergulho();
    this.cameraFP.sairPointerLock();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.cameraCtrl.dispose();
    this.cameraFP.dispose();
    this.limparGrupo(this.grupoTerreno);
    this.limparGrupo(this.grupoAgua);
    this.streaming.dispose();
    this.colisaoProps.limparTudo();
    this.oceanoInfinito.geometry.dispose();
    this.props.dispose();
    this.coberturaGrama.dispose();
    this.recursosChao.dispose();
    this.vila.dispose();
    this.limparVilasRemotas();
    this.limparCidadesMuradas();
    this.limparCasasNecromante();
    this.limparAcampamentosBandidos();
    this.limparVilarejoRuinas();
    this.limparCavernas3D();
    this.recursosBauCaverna?.dispose();
    this.recursosBauCaverna = null;
    this.outraVila.dispose();
    this.acampamento.dispose();
    this.construcao.dispose();
    this.fornos.dispose();
    this.forjas.dispose();
    this.placasPerigo.dispose();
    this.sinalCeu?.dispose();
    this.indicadorPa?.dispose();
    this.removerFogueiraSacrificio();
    this.encerrarLobisomemDisfarcado();
    this.recursosFogueiraSacrificio?.dispose();
    this.recursosFogueiraSacrificio = null;
    this.pontesEstrada.dispose(this.colisaoProps, (id) => this.removerZonaConstrucao(id));
    this.nodosColeta.dispose();
    this.scene.remove(this.grupoCordaGancho);
    for (const g of this.geosGanchoDisposables) g.dispose();
    this.matCordaGancho?.dispose();
    this.matPontaGancho?.dispose();
    this.golpesPendentes = [];
    this.ataquesCorpoACorpoPendentes = [];
    this.tochaFP?.dispose();
    this.escudoFP?.dispose();
    this.maoColetandoFP?.dispose();
    this.cavaloFP?.dispose();
    for (const [k] of Array.from(this.culturasSelvagens.entries())) {
      this.removerCulturaSelvagem(k, false);
    }
    this.geoHitCulturaSelvagem.dispose();
    this.matHitCulturaSelvagem.dispose();
    this.armaFP.dispose();
    this.criaturas.dispose();
    this.peixes.dispose();
    this.boiaPesca.dispose();
    this.projeteis.dispose();
    this.particulas.dispose();
    this.chuva.dispose();
    this.neblinaPantano.dispose();
    if (this.previewEstacaoGrupo) {
      this.scene.remove(this.previewEstacaoGrupo);
      this.descartarGrupoRecursivo(this.previewEstacaoGrupo);
      this.previewEstacaoGrupo = null;
    }
    this.descartarGrupoRecursivo(this.grupoItemPerdido);
    this.posProc?.dispose();
    this.posProc = null;
    this.destaqueHover.geometry.dispose();
    (this.destaqueHover.material as THREE.Material).dispose();
    this.destaqueFixo.geometry.dispose();
    (this.destaqueFixo.material as THREE.Material).dispose();
    this.atlas.dispose();
    this.atlasBump.dispose();
    this.mapaDebugTex.dispose();
    this.mapaMetaTex.dispose();
    this.matTerreno.dispose();
    this.matAgua.dispose();
    this.envRT?.dispose();
    this.envRT = null;
    this.ceu.dispose();
    const gl = this.renderer.getContext();
    this.renderer.dispose();
    liberarContextoWebGL(gl);

    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
