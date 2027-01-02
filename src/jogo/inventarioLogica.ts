import { aplicarComidaSobrevivencia, calcularEnergiaMaximaSobrevivencia } from './sobrevivenciaLogica';
/**
 * Sistema de inventário, equipamentos, atributos do jogador, baú e itens de construção.
 *
 * Limites por slot:
 *   - consumivel: até 20 por slot
 *   - recurso / construcao: até 99 por slot
 *   - equipamento: apenas 1 por slot
 * Peso total = soma de (peso * quantidade) de cada slot + equipamentos equipados.
 */

import { obterEfeitosAdorno } from './adornosLogica';
import { calcularVidaTotal, type EstadoVida } from './vidaLogica';

export type CategoriaItem = 'consumivel' | 'recurso' | 'equipamento' | 'construcao';

export type CategoriaEconomia =
  | 'madeira'
  | 'pedra'
  | 'minerio'
  | 'alimento'
  | 'couro_fibra'
  | 'ferramenta'
  | 'arma'
  | 'equipamento'
  | 'construcao';

export const LABEL_CATEGORIA_ECONOMIA: Record<CategoriaEconomia, string> = {
  madeira: 'Madeira',
  pedra: 'Pedra',
  minerio: 'Minério',
  alimento: 'Alimento',
  couro_fibra: 'Couro & Fibra',
  ferramenta: 'Ferramenta',
  arma: 'Arma',
  equipamento: 'Equipamento',
  construcao: 'Construção',
};

export type TipoFerramentaColeta = 'machado' | 'picareta' | 'martelo' | 'foice' | 'pa' | 'tesoura';

export type SlotEquipamentoId =
  | 'elmo'
  | 'adorno'
  | 'armadura'
  | 'botas'
  | 'arma'
  | 'escudo'
  | 'mochila'
  | 'pet';

export type AplicacaoId =
  | 'ataque'
  | 'coleta_madeira'
  | 'coleta_minerio'
  | 'coleta_fibra'
  | 'coleta_terra'
  | 'fogo'
  | 'forja'
  | 'alcance';

export const LABEL_APLICACAO: Record<AplicacaoId, string> = {
  ataque: 'Ataque',
  coleta_madeira: 'Coleta de madeira',
  coleta_minerio: 'Coleta de minério',
  coleta_fibra: 'Coleta de fibra',
  coleta_terra: 'Coleta de terra',
  fogo: 'Acender fogo',
  forja: 'Forja',
  alcance: 'Alcance',
};

export interface AplicacaoItem {
  tipo: AplicacaoId;
  nivel: number;
}

export type TipoItemId =
  | 'pao'
  | 'semente'
  | 'fibra_grama'
  | 'terra_seca'
  | 'areia'
  | 'pedra'
  | 'madeira'
  | 'carne_crua'
  | 'couro'
  | 'pena'
  | 'osso'
  | 'osso_amaldicoado'
  | 'essencia_sombria'
  | 'fragmento_sombrio'
  | 'esqueleto_ajudante'
  | 'cajado_nivel_2'
  | 'adaga'
  | 'adaga_ferro'
  | 'espada'
  | 'espada_ferro'
  | 'machado_pedra'
  | 'pa_madeira'
  | 'pederneira_pedra'
  | 'martelo_pedra'
  | 'martelo_ferro'
  | 'foice_ferro'
  | 'lanca_madeira'
  | 'lanca_militar'
  | 'arco_simples'
  | 'arco_ferro'
  | 'elmo_couro'
  | 'armadura_couro'
  | 'botas_couro'
  | 'escudo_madeira'
  | 'escudo_cobre'
  | 'escudo_ferro'
  | 'cinto_equipamentos'
  | 'amuleto'
  | 'mochila_simples'
  | 'forno_tijolos'
  | 'tijolo_argila'
  | 'tijolo_barro'
  | 'bloco_pedra'
  | 'tabua_madeira'
  | 'escada_madeira_amarrada'
  | 'madeira_nobre'
  | 'resina'
  | 'silex'
  | 'carvao'
  | 'minerio_cobre'
  | 'barra_cobre'
  | 'minerio_ferro'
  | 'barra_ferro'
  | 'erva_medicinal'
  | 'picareta_cobre'
  | 'picareta_ferro'
  | 'machado_cobre'
  | 'machado_ferro'
  | 'martelo_cobre'
  | 'foice_pedra'
  | 'foice_cobre'
  | 'espada_cobre'
  | 'lanca_cobre'
  | 'forja_cobre'
  | 'forja_ferro'
  | 'minerio_prata'
  | 'barra_prata'
  | 'minerio_ouro'
  | 'barra_ouro'
  | 'mesa_artesanato'
  | 'bolsa_fibra'
  | 'bolsa_couro'
  | 'mochila_aventureiro'
  | 'mochila_expedicao'
  | 'flecha'
  | 'moeda'
  | 'bolsa_mercador_15'
  | 'cogumelo'
  | 'amora_roxa'
  | 'amora_vermelha'
  | 'tigela_madeira'
  | 'odre_couro'
  | 'bancada_culinaria'
  | 'sopa_cogumelo_roxa'
  | 'geleia_amora'
  | 'forno_tijolos_profissional'
  | 'tocha_improvisada'
  | 'cenoura'
  | 'batata'
  | 'beterraba'
  | 'abobora'
  | 'pepino'
  | 'tomate'
  | 'brocolis'
  | 'arroz'
  | 'feijao'
  | 'trigo'
  | 'tesoura_la'
  | 'la'
  | 'saco_dormir'
  | 'carne_assada'
  | 'carne_ave_crua'
  | 'carne_ave_assada'
  | 'peixe_cru'
  | 'peixe_assado'
  | 'corda'
  | 'vara_pesca_simples'
  | 'minhoca'
  | 'fogueira'
  | 'bau_madeira'
  | 'casa_pequena_madeira'
  | 'anel_prata'
  | 'colar_lunar_prata'
  | 'brincos_prata'
  | 'bracelete_prata'
  | 'anel_ouro'
  | 'colar_solar_ouro'
  | 'tiara_ouro'
  | 'bracelete_ouro'
  | 'encantamento_igneo'
  | 'encantamento_vital'
  | 'encantamento_sereno'
  | 'encantamento_gelido'
  | 'encantamento_venenoso'
  | 'encantamento_veloz'
  | 'encantamento_luminoso'
  | 'encantamento_guardiao'
  | 'encantamento_sombrio'
  | 'pedra_lua'
  | 'fragmento_lua_sangue'
  | 'olho_vidro'
  | 'escama'
  | 'amora_dourada'
  | 'flor_lunar'
  | 'garra_fera'
  | 'nucleo_viscoso'
  | 'sangue_troll'
  | 'pelo_lunar'
  | 'coracao_gelo'
  | 'amora_azul'
  | 'glandula'
  | 'pluma_dourada'
  | 'cogumelo_luminoso'
  | 'gel_azul'
  | 'presa_ancestral'
  | 'mesa_encantamento'
  // === Ingredientes / recipientes novos (Alquimia, Magia, Exploração) ===
  | 'frasco_vidro'
  | 'amora_branca'
  | 'amora_negra'
  | 'mel_silvestre'
  | 'presa_lobo'
  | 'quitina'
  | 'pagina'
  | 'musgo'
  // === Alquimia (poções e bomba) ===
  | 'pocao_vida'
  | 'pocao_energia'
  | 'pocao_regeneracao'
  | 'antidoto'
  | 'pocao_visao_noturna'
  | 'pocao_invisibilidade'
  | 'pocao_forca'
  | 'pocao_pele_pedra'
  | 'pocao_purificadora'
  | 'bomba_fogo'
  // === Magia: Cajados ===
  | 'cajado_aprendiz'
  | 'cajado_lunar'
  | 'cajado_cristal'
  // === Magia: Feitiços ===
  | 'feitico_bola_fogo'
  | 'feitico_lanca_gelo'
  | 'feitico_cura'
  | 'feitico_luz_guia'
  | 'feitico_raizes'
  | 'feitico_passo_sombrio'
  | 'feitico_escudo_arcano'
  | 'feitico_erguer_pedra'
  // === Armaduras: Cobre, Ferro e Prata ===
  | 'elmo_cobre'
  | 'armadura_cobre'
  | 'botas_cobre'
  | 'elmo_ferro'
  | 'armadura_ferro'
  | 'botas_ferro'
  | 'elmo_prata'
  | 'armadura_prata'
  | 'botas_prata'
  // === Exploração ===
  | 'bussola'
  | 'luneta'
  | 'corda_gancho'
  | 'barco'
  | 'sela'
  // Culinária Nova: 8 ingredientes novos + estação Barril de Fermentação
  | 'maca_silvestre'
  | 'banana_selvagem'
  | 'coco'
  | 'noz'
  | 'fruta_cacto'
  | 'hortela'
  | 'ovo'
  | 'leite'
  | 'barril_fermentacao'
  // Culinária Nova: 33 pratos e bebidas
  | 'ensopado_viajante'
  | 'caldo_ossos'
  | 'peixe_folha_hortela'
  | 'carne_defumada_trilha'
  | 'cha_amora_azul'
  | 'pao_nozes'
  | 'espetinho_cacador'
  | 'omelete_explorador'
  | 'arroz_coco'
  | 'feijoada_javali'
  | 'nectar_pescador'
  | 'geleia_dourada'
  | 'sopa_lumina'
  | 'cha_lua'
  | 'torta_veu_sombrio'
  | 'elixir_fragmento'
  | 'antidoto_amora_branca'
  | 'vitamina_construtor'
  | 'pure_abobora'
  | 'salada_minerador'
  | 'torta_maca_noz'
  | 'vinho_amora'
  | 'vinho_amora_azul'
  | 'vinho_dourado'
  | 'vinho_sombrio'
  | 'vinho_lua'
  | 'hidromel'
  | 'sidra_maca'
  | 'suco_coco_banana'
  | 'refresco_cacto_hortela'
  | 'compota_maca'
  | 'banana_assada_mel'
  | 'torta_tres_amoras'
  // === DROPS DE MONSTROS ===
  | 'mandibula'
  | 'nucleo_azul'
  | 'presa_javali'
  | 'banha'
  | 'sucata_goblin'
  | 'amuleto_congelado'
  | 'dente_crocodilo'
  | 'espinho_gigante'
  | 'flor_cacto'
  | 'garra_harpia'
  | 'pelagem_branca'
  | 'pele_troll'
  | 'chave_enferrujada'
  | 'cranio'
  | 'pele_lobo'
  | 'fragmento_mapa'
  | 'gazua'
  | 'lodo_negro'
  // === FABRICAÇÃO MONSTROS ===
  | 'armadura_quitina'
  | 'foice_mandibula'
  | 'cola_slime'
  | 'lanterna_azul'
  | 'lanca_presas'
  | 'tocha_banha'
  | 'amuleto_inverno'
  | 'escudo_escamas'
  | 'adaga_dentes'
  | 'flecha_perfurante'
  | 'perfume_deserto'
  | 'arco_harpia'
  | 'botas_vento'
  | 'caixa_fria'
  | 'manto_neve'
  | 'flecha_envenenada'
  | 'curativo_musgo'
  | 'mochila_troll'
  | 'chave_restaurada'
  | 'totem_ossos'
  | 'colar_cacador'
  | 'cama_peles'
  | 'mapa_tesouro'
  | 'kit_arrombamento'
  | 'lanterna_sombria'
  | 'armadilha_pegajosa'
  | 'grimorio_sombrio'
  | 'bola_cristal'
  | 'capa_lunar'
  | 'manoplas_garras'
  | 'espada_lunar'
  | 'talisma_ancestral'
  // === CONSTRUÇÕES ===
  | 'bancada_alquimia'
  | 'bancada_magia'
  | 'coletor_agua'
  | 'colmeia'
  | 'galinheiro'
  | 'cerca_espinhos'
  | 'torre_vigia'
  | 'braseiro'
  | 'altar_lunar'
  | 'obelisco_retorno'
  | 'mesa_cartografia'
  | 'tenda_grande'
  | 'gaiola_grande'
  | 'pet_lobo'
  | 'pet_javali'
  | 'pet_crocodilo'
  | 'pet_raposa';

export const ITENS_LEGUMES: readonly TipoItemId[] = [
  'cenoura',
  'batata',
  'beterraba',
  'abobora',
  'pepino',
  'tomate',
  'brocolis',
  'arroz',
  'feijao',
  'trigo',
] as const;

export type TipoBlocoConstrucao =
  | 'tijolo_argila'
  | 'tijolo_barro'
  | 'bloco_pedra'
  | 'tabua_madeira'
  | 'escada_madeira_amarrada';

/** Estações/bancadas que precisam ser posicionadas no mundo pelo modo construção. */
export type TipoEstacaoPosicionavel =
  | 'forno_tijolos'
  | 'forja_cobre'
  | 'forja_ferro'
  | 'mesa_artesanato'
  | 'mesa_encantamento'
  | 'bancada_culinaria'
  | 'forno_tijolos_profissional'
  | 'saco_dormir'
  | 'fogueira'
  | 'bau_madeira'
  | 'casa_pequena_madeira'
  | 'tenda_grande'
  | 'gaiola_grande'
  | 'barril_fermentacao'
  | 'bancada_alquimia'
  | 'bancada_magia'
  | 'coletor_agua'
  | 'colmeia'
  | 'galinheiro'
  | 'cerca_espinhos'
  | 'torre_vigia'
  | 'braseiro'
  | 'altar_lunar'
  | 'mesa_cartografia'
  | 'caixa_fria'
  | 'totem_ossos'
  | 'cama_peles'
  | 'armadilha_pegajosa';

/** Qualquer item que pode ser equipado no atalho de construção e posicionado pelo modo construção (tecla C). */
export type TipoItemConstrucao = TipoBlocoConstrucao | TipoEstacaoPosicionavel;

export const ITENS_POSICIONAVEIS_CONSTRUCAO: readonly TipoItemConstrucao[] = [
  'tijolo_argila',
  'tijolo_barro',
  'bloco_pedra',
  'tabua_madeira',
  'escada_madeira_amarrada',
  'forno_tijolos',
  'forja_cobre',
  'forja_ferro',
  'mesa_artesanato',
  'mesa_encantamento',
  'bancada_culinaria',
  'forno_tijolos_profissional',
  'saco_dormir',
  'fogueira',
  'bau_madeira',
  'casa_pequena_madeira',
  'tenda_grande',
  'gaiola_grande',
  'barril_fermentacao',
  'bancada_alquimia',
  'bancada_magia',
  'coletor_agua',
  'colmeia',
  'galinheiro',
  'cerca_espinhos',
  'torre_vigia',
  'braseiro',
  'altar_lunar',
  'mesa_cartografia',
  'caixa_fria',
  'totem_ossos',
  'cama_peles',
  'armadilha_pegajosa',
];

export const ESTACOES_POSICIONAVEIS_CONSTRUCAO: readonly TipoEstacaoPosicionavel[] = [
  'forno_tijolos',
  'forja_cobre',
  'forja_ferro',
  'mesa_artesanato',
  'mesa_encantamento',
  'bancada_culinaria',
  'forno_tijolos_profissional',
  'saco_dormir',
  'fogueira',
  'bau_madeira',
  'casa_pequena_madeira',
  'tenda_grande',
  'gaiola_grande',
  'barril_fermentacao',
  'bancada_alquimia',
  'bancada_magia',
  'coletor_agua',
  'colmeia',
  'galinheiro',
  'cerca_espinhos',
  'torre_vigia',
  'braseiro',
  'altar_lunar',
  'mesa_cartografia',
  'caixa_fria',
  'totem_ossos',
  'cama_peles',
  'armadilha_pegajosa',
];

export function ehItemPosicionavelConstrucao(id: TipoItemId | null | undefined): id is TipoItemConstrucao {
  return !!id && (ITENS_POSICIONAVEIS_CONSTRUCAO as readonly string[]).includes(id);
}

export function ehEstacaoPosicionavel(id: TipoItemId | null | undefined): id is TipoEstacaoPosicionavel {
  return !!id && (ESTACOES_POSICIONAVEIS_CONSTRUCAO as readonly string[]).includes(id);
}

export type BarraConstrucao = [
  TipoItemConstrucao | null,
  TipoItemConstrucao | null,
  TipoItemConstrucao | null,
  TipoItemConstrucao | null,
  TipoItemConstrucao | null,
];
export type IndiceConstrucao = 0 | 1 | 2 | 3 | 4;

export interface DefinicaoItem {
  id: TipoItemId;
  nome: string;
  categoria: CategoriaItem;
  categoriaEconomia: CategoriaEconomia;
  valorBase: number;
  tipoFerramenta?: TipoFerramentaColeta;
  tierFerramenta?: 1 | 2 | 3;
  multiplicadorColeta?: number;
  peso: number;
  maxStack: number;
  cor: string;
  descricao: string;
  material?: string;
  durabilidadeMax?: number;
  aplicacoes?: AplicacaoItem[];
  /** Controle interno de coleta (nunca exibir ao jogador). 1 = coletável com as mãos vazias. */
  nivelColeta?: number;
  slotEquip?: SlotEquipamentoId;
  danoBonus?: number;
  protecaoBonus?: number;
  slotsBonus?: number;
  /** Capacidade TOTAL de slots da mochila com esta bolsa equipada (ex.: 15 = até 15 slots, não +15). */
  slotsTotal?: number;
  cargaBonus?: number;
  fomeAlivio?: number;
  energiaRestaura?: number;
  vidaRestaura?: number;
}

export interface SlotInventario {
  itemId: TipoItemId;
  quantidade: number;
  durabilidade?: number;
}

export type IndiceSlotArma = 0 | 1 | 2 | 3;

export interface EstadoInventario {
  mochila: Array<SlotInventario | null>;
  equipados: Record<SlotEquipamentoId, TipoItemId | null>;
  durabilidadesEquip: Record<SlotEquipamentoId, number | null>;
  armasAB: Array<TipoItemId | null>;
  armasABDur: Array<number | null>;
  armaAtivaIdx: IndiceSlotArma;
  consumiveisBarra: [TipoItemId | null, TipoItemId | null, TipoItemId | null, TipoItemId | null];
  consumiveisBarraQtd?: [number, number, number, number];
  consumivelAtivoIdx: 0 | 1 | 2 | 3;
  /** Atalhos do modo construção (tecla C): só itens equipados pelo jogador; começa vazio. */
  construcaoBarra: BarraConstrucao;
  construcaoBarraQtd?: [number, number, number, number, number];
  construcaoAtivaIdx: IndiceConstrucao;
  /** Barra fixa de 3 feitiços quando um cajado está equipado (ignora cinto). */
  feiticosBarra?: [TipoItemId | null, TipoItemId | null, TipoItemId | null];
  feiticoAtivoIdx?: 0 | 1 | 2;
  /** Encantamento aplicado em cada slot de arma/ferramenta (A..D), inclusive arcos e cajados. */
  encantosArmas?: Array<TipoItemId | null>;
  /** Usos restantes do encantamento em cada slot (A..D), afetado por Mestre da Forja. */
  encantosArmasUsos?: Array<number | null>;
  fome: number;
  sono: number;
}

export interface AtributosJogador {
  vidaTotal: number;
  vidaMax: number;
  dano: number;
  estaminaBase: number;
  estaminaMax: number;
  fome: number;
  sono: number;
  protecao: number;
  slotsUsados: number;
  slotsMax: number;
}

export const SLOTS_MOCHILA_PADRAO = 10;
export const SLOTS_MOCHILA_MAX = 28;
export const SLOTS_BAU_TESTE = 24;
export const SLOTS_FERRAMENTAS_PADRAO = 2;
export const SLOTS_FERRAMENTAS_COM_CINTO = 4;

export const CATALOGO_ITENS: Record<TipoItemId, DefinicaoItem> = {
  pao: {
    id: 'pao',
    nome: 'Pão',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 6,
    peso: 0.3,
    maxStack: 20,
    cor: '#d89b48',
    descricao: 'Alivia a fome (-35), recupera energia (+20) e 3 px de vida.',
    fomeAlivio: 35,
    energiaRestaura: 20,
    vidaRestaura: 3,
  },
  semente: {
    id: 'semente',
    nome: 'Sementes',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 1,
    peso: 0.1,
    maxStack: 99,
    cor: '#9fb85f',
    descricao: 'Pequenas sementes silvestres. Vale 1 moeda na loja e 5 moedas com agricultores.',
    nivelColeta: 1,
  },
  fibra_grama: {
    id: 'fibra_grama',
    nome: 'Fibra de grama',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 1,
    peso: 0.2,
    maxStack: 99,
    cor: '#6fa44c',
    descricao: 'Fibras vegetais usadas para trançar corda.',
    nivelColeta: 1,
  },

  terra_seca: {
    id: 'terra_seca',
    nome: 'Argila',
    categoria: 'recurso',
    categoriaEconomia: 'pedra',
    valorBase: 1,
    peso: 0.5,
    maxStack: 99,
    cor: '#9c714a',
    descricao: 'Argila natural extraída na beira do rio. 4 un. são usadas para fabricar 1 tijolo de argila no forno simples.',
  },
  areia: {
    id: 'areia',
    nome: 'Areia',
    categoria: 'recurso',
    categoriaEconomia: 'pedra',
    valorBase: 1,
    peso: 0.4,
    maxStack: 99,
    cor: '#e6cb8a',
    descricao: 'Areia fina e dourada coletada com a pá sobre terreno árido ou desértico.',
  },
  pedra: {
    id: 'pedra',
    nome: 'Pedra',
    categoria: 'recurso',
    categoriaEconomia: 'pedra',
    valorBase: 2,
    peso: 0.2,
    maxStack: 99,
    cor: '#8c9096',
    descricao: 'Pedras e pedregulhos coletados do chão. Usada em ferramentas e fornos.',
    nivelColeta: 1,
  },
  madeira: {
    id: 'madeira',
    nome: 'Madeira',
    categoria: 'recurso',
    categoriaEconomia: 'madeira',
    valorBase: 3,
    peso: 0.2,
    maxStack: 99,
    cor: '#8c5f38',
    descricao: 'Madeira e gravetos coletados do chão. Usada em ferramentas, construções e combustível do forno.',
    nivelColeta: 1,
  },
  carne_crua: {
    id: 'carne_crua',
    nome: 'Carne vermelha crua',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 8,
    peso: 0.4,
    maxStack: 99,
    cor: '#c85a4c',
    descricao: 'Carne vermelha obtida ao caçar animais. Pode ser assada na fogueira.',
  },
  couro: {
    id: 'couro',
    nome: 'Couro',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 9,
    peso: 0.3,
    maxStack: 99,
    cor: '#8b5a34',
    descricao: 'Couro resistente obtido de animais e feras.',
  },
  pena: {
    id: 'pena',
    nome: 'Pena',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 4,
    peso: 0.05,
    maxStack: 99,
    cor: '#e8e4da',
    descricao: 'Pena leve obtida de aves.',
  },
  osso: {
    id: 'osso',
    nome: 'Osso',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 5,
    peso: 0.25,
    maxStack: 99,
    cor: '#dfd9c8',
    descricao: 'Osso obtido de monstros e feras.',
  },
  essencia_sombria: {
    id: 'essencia_sombria',
    nome: 'Essência sombria',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 35,
    peso: 0.2,
    maxStack: 99,
    cor: '#6f58b8',
    descricao: 'Material místico deixado por monstros derrotados.',
  },
  fragmento_sombrio: {
    id: 'fragmento_sombrio',
    nome: 'Fragmento Sombrio',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 65,
    peso: 0.35,
    maxStack: 99,
    cor: '#9d4edd',
    descricao: 'Lasca brilhante obtida ao destruir um Cristal Sombrio com picareta de ferro.',
  },
  adaga: {
    id: 'adaga',
    nome: 'Adaga',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 18,
    peso: 1.0,
    maxStack: 1,
    cor: '#b6c2cf',
    material: 'Ferro',
    durabilidadeMax: 160,
    aplicacoes: [{ tipo: 'ataque', nivel: 5 }],
    descricao: 'Arma leve de corte rápido.',
    slotEquip: 'arma',
    danoBonus: 4,
  },
  adaga_ferro: {
    id: 'adaga_ferro',
    nome: 'Adaga de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 68,
    peso: 1.0,
    maxStack: 1,
    cor: '#b8c3d0',
    material: 'Ferro',
    durabilidadeMax: 180,
    aplicacoes: [
      { tipo: 'ataque', nivel: 7 },
      { tipo: 'coleta_fibra', nivel: 3 },
    ],
    descricao: 'Adaga simples de ferro com guarda e cabo de couro.',
    slotEquip: 'arma',
    danoBonus: 6,
  },
  espada: {
    id: 'espada',
    nome: 'Espada',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 24,
    peso: 3.0,
    maxStack: 1,
    cor: '#dce4ec',
    material: 'Ferro',
    durabilidadeMax: 180,
    aplicacoes: [{ tipo: 'ataque', nivel: 9 }],
    descricao: 'Arma medieval (+8 dano).',
    slotEquip: 'arma',
    danoBonus: 8,
  },
  espada_ferro: {
    id: 'espada_ferro',
    nome: 'Espada de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 110,
    peso: 5.0,
    maxStack: 1,
    cor: '#d5dde7',
    material: 'Ferro',
    durabilidadeMax: 200,
    aplicacoes: [
      { tipo: 'ataque', nivel: 15 },
      { tipo: 'coleta_madeira', nivel: 4 },
    ],
    descricao: 'Lâmina longa de dois gumes forjada em ferro.',
    slotEquip: 'arma',
    danoBonus: 14,
  },
  machado_pedra: {
    id: 'machado_pedra',
    nome: 'Machado de pedra',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 16,
    tipoFerramenta: 'machado',
    tierFerramenta: 1,
    multiplicadorColeta: 1,
    peso: 3.0,
    maxStack: 1,
    cor: '#8e908c',
    material: 'Pedra',
    durabilidadeMax: 100,
    aplicacoes: [
      { tipo: 'ataque', nivel: 4 },
      { tipo: 'coleta_madeira', nivel: 4 },
    ],
    descricao: 'Machado lascado amarrado com corda.',
    slotEquip: 'arma',
    danoBonus: 3,
  },
  pa_madeira: {
    id: 'pa_madeira',
    nome: 'Pá de madeira',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 12,
    tipoFerramenta: 'pa',
    tierFerramenta: 1,
    multiplicadorColeta: 1,
    peso: 1.5,
    maxStack: 1,
    cor: '#a87c4a',
    material: 'Madeira',
    durabilidadeMax: 45,
    aplicacoes: [
      { tipo: 'coleta_terra', nivel: 4 },
      { tipo: 'ataque', nivel: 2 },
    ],
    descricao: 'Pá simples de madeira. Aponte para um chão de terra e clique para coletar terra seca (chance de achar minhocas).',
    slotEquip: 'arma',
    danoBonus: 2,
  },
  pederneira_pedra: {
    id: 'pederneira_pedra',
    nome: 'Pederneira de pedra',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 10,
    peso: 0.5,
    maxStack: 1,
    cor: '#6e737b',
    material: 'Pedra',
    durabilidadeMax: 60,
    aplicacoes: [{ tipo: 'fogo', nivel: 3 }],
    descricao: 'Produz faíscas para acender fogueiras e o forno de tijolos simples.',
    slotEquip: 'arma',
    danoBonus: 1,
  },
  martelo_pedra: {
    id: 'martelo_pedra',
    nome: 'Martelo simples',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 18,
    tipoFerramenta: 'martelo',
    tierFerramenta: 1,
    multiplicadorColeta: 1,
    peso: 3.0,
    maxStack: 1,
    cor: '#7f8389',
    material: 'Pedra rústica',
    durabilidadeMax: 100,
    aplicacoes: [
      { tipo: 'ataque', nivel: 3 },
      { tipo: 'coleta_minerio', nivel: 4 },
      { tipo: 'forja', nivel: 1 },
    ],
    descricao: 'Martelo de pedra rústico para mineração e forja inicial.',
    slotEquip: 'arma',
    danoBonus: 2,
  },
  martelo_ferro: {
    id: 'martelo_ferro',
    nome: 'Martelo de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 96,
    tipoFerramenta: 'martelo',
    tierFerramenta: 3,
    multiplicadorColeta: 3,
    peso: 4.0,
    maxStack: 1,
    cor: '#a7b0bb',
    material: 'Ferro',
    durabilidadeMax: 200,
    aplicacoes: [
      { tipo: 'ataque', nivel: 8 },
      { tipo: 'coleta_minerio', nivel: 10 },
      { tipo: 'forja', nivel: 10 },
    ],
    descricao: 'Martelo de ferro pesado, ideal para mineração e forja.',
    slotEquip: 'arma',
    danoBonus: 7,
  },
  foice_ferro: {
    id: 'foice_ferro',
    nome: 'Foice de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 88,
    tipoFerramenta: 'foice',
    tierFerramenta: 3,
    multiplicadorColeta: 3,
    peso: 2.5,
    maxStack: 1,
    cor: '#9fa8b4',
    material: 'Ferro',
    durabilidadeMax: 180,
    aplicacoes: [
      { tipo: 'ataque', nivel: 9 },
      { tipo: 'coleta_fibra', nivel: 10 },
    ],
    descricao: 'Lâmina curva de ferro para ceifar fibras e combater.',
    slotEquip: 'arma',
    danoBonus: 8,
  },
  lanca_madeira: {
    id: 'lanca_madeira',
    nome: 'Lança de madeira',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 16,
    peso: 2.0,
    maxStack: 1,
    cor: '#9c7144',
    material: 'Madeira',
    durabilidadeMax: 45,
    aplicacoes: [
      { tipo: 'ataque', nivel: 7 },
      { tipo: 'alcance', nivel: 3 },
    ],
    descricao: 'Haste simples com ponta endurecida no fogo.',
    slotEquip: 'arma',
    danoBonus: 6,
  },
  lanca_militar: {
    id: 'lanca_militar',
    nome: 'Lança militar',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 115,
    peso: 4.5,
    maxStack: 1,
    cor: '#c63b34',
    material: 'Ferro',
    durabilidadeMax: 220,
    aplicacoes: [
      { tipo: 'ataque', nivel: 16 },
      { tipo: 'alcance', nivel: 4 },
    ],
    descricao: 'Lança de guarda com ponta de aço e anel vermelho.',
    slotEquip: 'arma',
    danoBonus: 15,
  },
  arco_simples: {
    id: 'arco_simples',
    nome: 'Arco simples',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 20,
    peso: 1.5,
    maxStack: 1,
    cor: '#9e6b38',
    material: 'Madeira',
    durabilidadeMax: 50,
    aplicacoes: [
      { tipo: 'ataque', nivel: 6 },
      { tipo: 'alcance', nivel: 6 },
    ],
    descricao: 'Arco leve de madeira com flechas simples.',
    slotEquip: 'arma',
    danoBonus: 5,
  },
  arco_ferro: {
    id: 'arco_ferro',
    nome: 'Arco reforçado',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 98,
    peso: 2.2,
    maxStack: 1,
    cor: '#7d502d',
    material: 'Madeira e ferro',
    durabilidadeMax: 140,
    aplicacoes: [
      { tipo: 'ataque', nivel: 12 },
      { tipo: 'alcance', nivel: 10 },
    ],
    descricao: 'Arco com empunhadura de couro e flechas de ferro.',
    slotEquip: 'arma',
    danoBonus: 11,
  },
  elmo_couro: {
    id: 'elmo_couro',
    nome: 'Elmo de couro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 28,
    peso: 1.2,
    maxStack: 1,
    cor: '#9c683f',
    material: 'Couro',
    durabilidadeMax: 80,
    descricao: 'Protege a cabeça (+3 proteção).',
    slotEquip: 'elmo',
    protecaoBonus: 3,
  },
  armadura_couro: {
    id: 'armadura_couro',
    nome: 'Armadura de couro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 45,
    peso: 4.0,
    maxStack: 1,
    cor: '#805130',
    material: 'Couro',
    durabilidadeMax: 100,
    descricao: 'Protege o tronco (+6 proteção).',
    slotEquip: 'armadura',
    protecaoBonus: 6,
  },
  botas_couro: {
    id: 'botas_couro',
    nome: 'Botas de couro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 24,
    peso: 1.5,
    maxStack: 1,
    cor: '#6e4324',
    material: 'Couro',
    durabilidadeMax: 90,
    descricao: 'Protege os pés (+2 proteção).',
    slotEquip: 'botas',
    protecaoBonus: 2,
  },
  escudo_madeira: {
    id: 'escudo_madeira',
    nome: 'Escudo de madeira',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 26,
    peso: 2.5,
    maxStack: 1,
    cor: '#a87c4b',
    material: 'Madeira',
    durabilidadeMax: 70,
    descricao: 'Escudo simples de tábuas de madeira (+5 proteção).',
    slotEquip: 'escudo',
    protecaoBonus: 5,
  },
  escudo_cobre: {
    id: 'escudo_cobre',
    nome: 'Escudo de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 52,
    peso: 3.4,
    maxStack: 1,
    cor: '#c8723d',
    material: 'Cobre',
    durabilidadeMax: 120,
    descricao: 'Escudo metálico em brasão de cobre (+9 proteção).',
    slotEquip: 'escudo',
    protecaoBonus: 9,
  },
  escudo_ferro: {
    id: 'escudo_ferro',
    nome: 'Escudo de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 86,
    peso: 4.5,
    maxStack: 1,
    cor: '#8e96a4',
    material: 'Ferro',
    durabilidadeMax: 180,
    descricao: 'Escudo pesado em brasão de ferro forjado (+14 proteção).',
    slotEquip: 'escudo',
    protecaoBonus: 14,
  },
  cinto_equipamentos: {
    id: 'cinto_equipamentos',
    nome: 'Cinto de equipamentos',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 48,
    peso: 1.2,
    maxStack: 1,
    cor: '#7a4b2a',
    material: 'Couro',
    durabilidadeMax: 150,
    descricao: 'Equipado no slot de adorno (fica na cintura). Amplia os slots de ferramentas de 2 para 4.',
    slotEquip: 'adorno',
  },
  amuleto: {
    id: 'amuleto',
    nome: 'Adorno',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 55,
    peso: 0.2,
    maxStack: 1,
    cor: '#f4c668',
    material: 'Bronze',
    durabilidadeMax: 120,
    descricao: 'Amuleto simples de viagem.',
    slotEquip: 'adorno',
    protecaoBonus: 1,
  },
  osso_amaldicoado: {
    id: 'osso_amaldicoado',
    nome: 'Osso amaldiçoado',
    categoria: 'recurso',
    categoriaEconomia: 'equipamento',
    valorBase: 14,
    peso: 0.25,
    maxStack: 99,
    cor: '#9c78c8',
    material: 'Osso',
    descricao: 'Osso antigo envolto em energia sombria que cai de esqueletos. Leve 10 ao necromante para criar um ajudante.',
  },
  esqueleto_ajudante: {
    id: 'esqueleto_ajudante',
    nome: 'Ajudante esqueleto',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 180,
    peso: 0.6,
    maxStack: 1,
    cor: '#b388eb',
    material: 'Osso',
    durabilidadeMax: 250,
    descricao: 'Pet necromântico. Quando equipado no slot de Pet, invoca um esqueleto aliado que segue você e ajuda em combate.',
    slotEquip: 'pet',
    protecaoBonus: 2,
  },
  cajado_nivel_2: {
    id: 'cajado_nivel_2',
    nome: 'Cajado nível 2',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 260,
    peso: 2.2,
    maxStack: 1,
    cor: '#9333ea',
    material: 'Madeira',
    durabilidadeMax: 240,
    aplicacoes: [{ tipo: 'ataque', nivel: 12 }],
    descricao: 'Cajado mágico nível 2 tomado do necromante. Em breve poderá canalizar feitiços no sistema de magia.',
    slotEquip: 'arma',
    danoBonus: 6,
  },
  // === Adornos de prata (Forja de Ferro) ===
  anel_prata: {
    id: 'anel_prata',
    nome: 'Anel de prata',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 75,
    peso: 0.1,
    maxStack: 1,
    cor: '#cbd5e1',
    material: 'Prata',
    durabilidadeMax: 160,
    descricao: 'Adorno de prata forjado na Forja de Ferro. Feitiços gastam 10% menos energia (pronto para o sistema de magia).',
    slotEquip: 'adorno',
  },
  colar_lunar_prata: {
    id: 'colar_lunar_prata',
    nome: 'Colar lunar de prata',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 145,
    peso: 0.2,
    maxStack: 1,
    cor: '#93c5fd',
    material: 'Prata',
    durabilidadeMax: 180,
    descricao: 'Adorno de prata forjado na Forja de Ferro. Concede +20% de dano à noite.',
    slotEquip: 'adorno',
  },
  brincos_prata: {
    id: 'brincos_prata',
    nome: 'Brincos de prata',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 110,
    peso: 0.1,
    maxStack: 1,
    cor: '#e2e8f0',
    material: 'Prata',
    durabilidadeMax: 160,
    descricao: 'Adorno de prata forjado na Forja de Ferro. Mostra monstros próximos no minimapa e no mapa expandido.',
    slotEquip: 'adorno',
  },
  bracelete_prata: {
    id: 'bracelete_prata',
    nome: 'Bracelete de prata',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 160,
    peso: 0.35,
    maxStack: 1,
    cor: '#94a3b8',
    material: 'Prata',
    durabilidadeMax: 200,
    descricao: 'Adorno de prata forjado na Forja de Ferro. Concede +4 de proteção.',
    slotEquip: 'adorno',
    protecaoBonus: 4,
  },
  // === Adornos de ouro (Forja de Ferro) ===
  anel_ouro: {
    id: 'anel_ouro',
    nome: 'Anel de ouro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 120,
    peso: 0.12,
    maxStack: 1,
    cor: '#f59e0b',
    material: 'Ouro',
    durabilidadeMax: 180,
    descricao: 'Adorno de ouro forjado na Forja de Ferro. Concede +15% de moedas ganhas em vendas e missões.',
    slotEquip: 'adorno',
  },
  colar_solar_ouro: {
    id: 'colar_solar_ouro',
    nome: 'Colar solar de ouro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 210,
    peso: 0.25,
    maxStack: 1,
    cor: '#fbbf24',
    material: 'Ouro',
    durabilidadeMax: 200,
    descricao: 'Adorno de ouro forjado na Forja de Ferro. Concede +20 de energia máxima.',
    slotEquip: 'adorno',
  },
  tiara_ouro: {
    id: 'tiara_ouro',
    nome: 'Tiara de ouro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 290,
    peso: 0.4,
    maxStack: 1,
    cor: '#fcd34d',
    material: 'Ouro',
    durabilidadeMax: 220,
    descricao: 'Adorno de ouro forjado na Forja de Ferro. Concede +20 de vida máxima.',
    slotEquip: 'adorno',
  },
  bracelete_ouro: {
    id: 'bracelete_ouro',
    nome: 'Bracelete de ouro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 230,
    peso: 0.4,
    maxStack: 1,
    cor: '#eab308',
    material: 'Ouro',
    durabilidadeMax: 220,
    descricao: 'Adorno de ouro forjado na Forja de Ferro. Concede +3 de dano em ataques corpo a corpo e arco.',
    slotEquip: 'adorno',
    danoBonus: 3,
  },
  // === Encantamentos de adorno (Mesa de Encantamento) ===
  encantamento_igneo: {
    id: 'encantamento_igneo',
    nome: 'Ígneo',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 140,
    peso: 0.15,
    maxStack: 1,
    cor: '#f97316',
    material: 'Arcano',
    durabilidadeMax: 180,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Aquece: protege do frio (pronto para o sistema de temperatura).',
    slotEquip: 'adorno',
  },
  encantamento_vital: {
    id: 'encantamento_vital',
    nome: 'Vital',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 160,
    peso: 0.15,
    maxStack: 1,
    cor: '#22c55e',
    material: 'Arcano',
    durabilidadeMax: 180,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Regenera vida lentamente enquanto equipado.',
    slotEquip: 'adorno',
  },
  encantamento_sereno: {
    id: 'encantamento_sereno',
    nome: 'Sereno',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 155,
    peso: 0.15,
    maxStack: 1,
    cor: '#38bdf8',
    material: 'Arcano',
    durabilidadeMax: 180,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Regenera energia 25% mais rápido.',
    slotEquip: 'adorno',
  },
  encantamento_gelido: {
    id: 'encantamento_gelido',
    nome: 'Gélido',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 145,
    peso: 0.15,
    maxStack: 1,
    cor: '#67e8f9',
    material: 'Arcano',
    durabilidadeMax: 180,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Protege do calor (pronto para o sistema de temperatura).',
    slotEquip: 'adorno',
  },
  encantamento_venenoso: {
    id: 'encantamento_venenoso',
    nome: 'Venenoso',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 170,
    peso: 0.15,
    maxStack: 1,
    cor: '#84cc16',
    material: 'Arcano',
    durabilidadeMax: 180,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Imunidade a veneno (pronto para o sistema de veneno).',
    slotEquip: 'adorno',
  },
  encantamento_veloz: {
    id: 'encantamento_veloz',
    nome: 'Veloz',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 175,
    peso: 0.15,
    maxStack: 1,
    cor: '#facc15',
    material: 'Arcano',
    durabilidadeMax: 180,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Concede +10% de velocidade de movimento.',
    slotEquip: 'adorno',
  },
  encantamento_luminoso: {
    id: 'encantamento_luminoso',
    nome: 'Luminoso',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 150,
    peso: 0.15,
    maxStack: 1,
    cor: '#fef08a',
    material: 'Arcano',
    durabilidadeMax: 180,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Emite luz suave ao redor do jogador.',
    slotEquip: 'adorno',
  },
  encantamento_guardiao: {
    id: 'encantamento_guardiao',
    nome: 'Guardião',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 165,
    peso: 0.15,
    maxStack: 1,
    cor: '#a8a29e',
    material: 'Arcano',
    durabilidadeMax: 200,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Concede +3 de proteção.',
    slotEquip: 'adorno',
    protecaoBonus: 3,
  },
  encantamento_sombrio: {
    id: 'encantamento_sombrio',
    nome: 'Sombrio',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 220,
    peso: 0.15,
    maxStack: 1,
    cor: '#7e22ce',
    material: 'Arcano',
    durabilidadeMax: 200,
    descricao: 'Encantamento de adorno (Mesa de Encantamento). Furtividade (reduz detecção inimiga pela metade), mas -10 de vida máxima.',
    slotEquip: 'adorno',
  },
  // === Ingredientes do catálogo de adornos e encantamentos ===
  pedra_lua: {
    id: 'pedra_lua',
    nome: 'Pedra da lua',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 32,
    peso: 0.3,
    maxStack: 99,
    cor: '#cbd5e1',
    material: 'Cristal',
    descricao: 'Gema prateada de brilho noturno usada para forjar o Colar lunar de prata.',
  },
  fragmento_lua_sangue: {
    id: 'fragmento_lua_sangue',
    nome: 'Fragmento da Lua de Sangue',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 65,
    peso: 0.25,
    maxStack: 99,
    cor: '#dc2626',
    material: 'Cristal',
    descricao: 'Fragmento carmesim deixado por diabretes na Lua Sangrenta. Usado na fabricação do portal para o submundo.',
  },
  olho_vidro: {
    id: 'olho_vidro',
    nome: 'Olho de vidro',
    categoria: 'recurso',
    categoriaEconomia: 'equipamento',
    valorBase: 26,
    peso: 0.15,
    maxStack: 99,
    cor: '#38bdf8',
    material: 'Vidro',
    descricao: 'Lente cristalina usada para forjar os Brincos de prata.',
  },
  escama: {
    id: 'escama',
    nome: 'Escama',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 14,
    peso: 0.2,
    maxStack: 99,
    cor: '#64748b',
    material: 'Couro',
    descricao: 'Escama resistente usada em braceletes de prata e no encantamento Guardião.',
  },
  amora_dourada: {
    id: 'amora_dourada',
    nome: 'Amora dourada',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 28,
    peso: 0.1,
    maxStack: 99,
    cor: '#fbbf24',
    material: 'Planta',
    descricao: 'Fruto raro dourado usado no Colar solar de ouro e no encantamento Vital.',
  },
  flor_lunar: {
    id: 'flor_lunar',
    nome: 'Flor lunar',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 30,
    peso: 0.1,
    maxStack: 99,
    cor: '#e0e7ff',
    material: 'Planta',
    descricao: 'Flor delicada que desabrocha sob a lua. Usada na Tiara de ouro e no encantamento Sereno.',
  },
  garra_fera: {
    id: 'garra_fera',
    nome: 'Garra de fera',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 24,
    peso: 0.25,
    maxStack: 99,
    cor: '#a8a29e',
    material: 'Osso',
    descricao: 'Garra afiada de predador usada para forjar o Bracelete de ouro.',
  },
  nucleo_viscoso: {
    id: 'nucleo_viscoso',
    nome: 'Núcleo viscoso',
    categoria: 'recurso',
    categoriaEconomia: 'equipamento',
    valorBase: 22,
    peso: 0.25,
    maxStack: 99,
    cor: '#f97316',
    material: 'Alquimia',
    descricao: 'Núcleo quente e gelatinoso usado no encantamento Ígneo.',
  },
  sangue_troll: {
    id: 'sangue_troll',
    nome: 'Sangue de troll',
    categoria: 'recurso',
    categoriaEconomia: 'equipamento',
    valorBase: 36,
    peso: 0.3,
    maxStack: 99,
    cor: '#dc2626',
    material: 'Alquimia',
    descricao: 'Essência regenerativa retirada de trolls. Usada no encantamento Vital.',
  },
  pelo_lunar: {
    id: 'pelo_lunar',
    nome: 'Pelo lunar',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 24,
    peso: 0.15,
    maxStack: 99,
    cor: '#bfdbfe',
    material: 'Couro',
    descricao: 'Pelagem macia prateada usada no encantamento Sereno.',
  },
  coracao_gelo: {
    id: 'coracao_gelo',
    nome: 'Coração de gelo',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 38,
    peso: 0.4,
    maxStack: 99,
    cor: '#67e8f9',
    material: 'Cristal',
    descricao: 'Cristal gélido usado no encantamento Gélido.',
  },
  amora_azul: {
    id: 'amora_azul',
    nome: 'Amora azul',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 16,
    peso: 0.1,
    maxStack: 99,
    cor: '#3b82f6',
    material: 'Planta',
    descricao: 'Fruto refrescante usado no encantamento Gélido.',
  },
  glandula: {
    id: 'glandula',
    nome: 'Glândula',
    categoria: 'recurso',
    categoriaEconomia: 'equipamento',
    valorBase: 24,
    peso: 0.2,
    maxStack: 99,
    cor: '#84cc16',
    material: 'Alquimia',
    descricao: 'Glândula venenosa extraída de criaturas peçonhentas. Usada no encantamento Venenoso.',
  },
  pluma_dourada: {
    id: 'pluma_dourada',
    nome: 'Pluma dourada',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 26,
    peso: 0.08,
    maxStack: 99,
    cor: '#facc15',
    material: 'Pena',
    descricao: 'Pena levíssima dourada usada no encantamento Veloz.',
  },
  cogumelo_luminoso: {
    id: 'cogumelo_luminoso',
    nome: 'Cogumelo luminoso',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 20,
    peso: 0.12,
    maxStack: 99,
    cor: '#fef08a',
    material: 'Planta',
    descricao: 'Cogumelo fosforescente usado no encantamento Luminoso.',
  },
  gel_azul: {
    id: 'gel_azul',
    nome: 'Gel azul',
    categoria: 'recurso',
    categoriaEconomia: 'equipamento',
    valorBase: 18,
    peso: 0.2,
    maxStack: 99,
    cor: '#60a5fa',
    material: 'Alquimia',
    descricao: 'Substância translúcida usada no encantamento Luminoso.',
  },
  presa_ancestral: {
    id: 'presa_ancestral',
    nome: 'Presa ancestral',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 48,
    peso: 0.35,
    maxStack: 99,
    cor: '#7e22ce',
    material: 'Osso',
    descricao: 'Presa antiga imbuída em trevas usada no encantamento Sombrio.',
  },
  mochila_simples: {
    id: 'mochila_simples',
    nome: 'Mochila simples',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 36,
    peso: 0.8,
    maxStack: 1,
    cor: '#8a6642',
    material: 'Couro',
    durabilidadeMax: 100,
    descricao: 'Mochila de 10 slots.',
    slotEquip: 'mochila',
    slotsBonus: 4,
    cargaBonus: 10,
  },
  forno_tijolos: {
    id: 'forno_tijolos',
    nome: 'Forno de tijolos simples',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 45,
    peso: 10.0,
    maxStack: 5,
    cor: '#7d7a74',
    descricao: 'Usado para fabricar tijolos de argila. Coloque no chão e clique para usar.',
  },
  tijolo_argila: {
    id: 'tijolo_argila',
    nome: 'Tijolo de argila',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 5,
    peso: 1.0,
    maxStack: 99,
    cor: '#c86f49',
    descricao: 'Item de construção fabricado no forno. Pode ser posicionado no modo construção.',
  },
  tijolo_barro: {
    id: 'tijolo_barro',
    nome: 'Tijolo de barro',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 4,
    peso: 1.0,
    maxStack: 99,
    cor: '#b65e41',
    descricao: 'Tijolo de barro cozido no forno para construções (até 8×10).',
  },
  bloco_pedra: {
    id: 'bloco_pedra',
    nome: 'Tijolo de pedra',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 4,
    peso: 1.5,
    maxStack: 99,
    cor: '#8e9399',
    descricao: 'Tijolo de pedra moldado no forno para construções resistentes (até 8×10).',
  },
  tabua_madeira: {
    id: 'tabua_madeira',
    nome: 'Tábua de madeira',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 4,
    peso: 0.8,
    maxStack: 99,
    cor: '#a47243',
    descricao: 'Tábua de madeira serrada na mesa de artesanato para cercas, pisos e paredes (até 8×10).',
  },
  escada_madeira_amarrada: {
    id: 'escada_madeira_amarrada',
    nome: 'Escada de madeira amarrada',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 7,
    peso: 1.5,
    maxStack: 99,
    cor: '#9c6e3f',
    descricao: 'Pode ser fixada em paredes verticais e empilhada. Segure W andando em direção à escada para subir.',
  },
  madeira_nobre: {
    id: 'madeira_nobre',
    nome: 'Madeira nobre',
    categoria: 'recurso',
    categoriaEconomia: 'madeira',
    valorBase: 8,
    peso: 0.35,
    maxStack: 99,
    cor: '#6e3f23',
    descricao: 'Tora densa de árvores grandes. Exige machado de cobre ou ferro.',
    material: 'Madeira nobre',
  },
  resina: {
    id: 'resina',
    nome: 'Resina de árvore',
    categoria: 'recurso',
    categoriaEconomia: 'madeira',
    valorBase: 6,
    peso: 0.15,
    maxStack: 99,
    cor: '#d98a2b',
    descricao: 'Seiva âmbar extraída ao derrubar árvores. Útil em amarrações e tochas.',
    material: 'Resina',
  },
  silex: {
    id: 'silex',
    nome: 'Sílex',
    categoria: 'recurso',
    categoriaEconomia: 'pedra',
    valorBase: 5,
    peso: 0.2,
    maxStack: 99,
    cor: '#4b5563',
    descricao: 'Lasca mineral afiada obtida ao quebrar grandes rochas.',
    material: 'Mineral',
  },
  carvao: {
    id: 'carvao',
    nome: 'Carvão mineral',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 7,
    peso: 0.25,
    maxStack: 99,
    cor: '#262930',
    descricao: 'Combustível de alta caloria indispensável para fundir cobre e ferro.',
    material: 'Carvão',
  },
  minerio_cobre: {
    id: 'minerio_cobre',
    nome: 'Minério de cobre',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 10,
    peso: 0.45,
    maxStack: 99,
    cor: '#c96f3a',
    descricao: 'Rocha com veios alaranjados de cobre bruto. Fundida na Forja de Cobre.',
    material: 'Minério bruto',
  },
  barra_cobre: {
    id: 'barra_cobre',
    nome: 'Barra de cobre',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 22,
    peso: 0.55,
    maxStack: 99,
    cor: '#d9783c',
    descricao: 'Lingote de cobre purificado pronto para forjar ferramentas de Tier 2.',
    material: 'Cobre',
  },
  minerio_ferro: {
    id: 'minerio_ferro',
    nome: 'Minério de ferro',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 18,
    peso: 0.6,
    maxStack: 99,
    cor: '#7d8590',
    descricao: 'Minério pesado de encostas e montanhas. Exige ferramenta de cobre ou ferro.',
    material: 'Minério bruto',
  },
  barra_ferro: {
    id: 'barra_ferro',
    nome: 'Barra de ferro',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 40,
    peso: 0.75,
    maxStack: 99,
    cor: '#b6c2cf',
    descricao: 'Lingote de ferro forjado em alta temperatura para equipamentos de Tier 3.',
    material: 'Ferro',
  },
  erva_medicinal: {
    id: 'erva_medicinal',
    nome: 'Erva medicinal',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 9,
    peso: 0.1,
    maxStack: 20,
    cor: '#34a853',
    descricao: 'Folhas aromáticas colhidas de arbustos com foice. Restaura vida e energia.',
    vidaRestaura: 8,
    energiaRestaura: 14,
  },
  picareta_cobre: {
    id: 'picareta_cobre',
    nome: 'Picareta de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 48,
    tipoFerramenta: 'picareta',
    tierFerramenta: 2,
    multiplicadorColeta: 2,
    peso: 1.7,
    maxStack: 1,
    cor: '#d9783c',
    descricao: 'Tier 2 (×2). Dobra a coleta mineral e extrai veios de ferro.',
    material: 'Cobre e madeira',
    durabilidadeMax: 160,
    slotEquip: 'arma',
    danoBonus: 5,
    aplicacoes: [
      { tipo: 'coleta_minerio', nivel: 2 },
      { tipo: 'ataque', nivel: 2 },
    ],
  },
  picareta_ferro: {
    id: 'picareta_ferro',
    nome: 'Picareta de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 95,
    tipoFerramenta: 'picareta',
    tierFerramenta: 3,
    multiplicadorColeta: 3,
    peso: 2.0,
    maxStack: 1,
    cor: '#c3cedb',
    descricao: 'Tier 3 (×3). Triplica a extração em rochas e veios metálicos.',
    material: 'Ferro forjado',
    durabilidadeMax: 280,
    slotEquip: 'arma',
    danoBonus: 7,
    aplicacoes: [
      { tipo: 'coleta_minerio', nivel: 3 },
      { tipo: 'ataque', nivel: 2 },
    ],
  },
  machado_cobre: {
    id: 'machado_cobre',
    nome: 'Machado de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 46,
    tipoFerramenta: 'machado',
    tierFerramenta: 2,
    multiplicadorColeta: 2,
    peso: 1.6,
    maxStack: 1,
    cor: '#d9783c',
    descricao: 'Tier 2 (×2). Dobra a madeira coletada e derruba árvores nobres.',
    material: 'Cobre e madeira',
    durabilidadeMax: 155,
    slotEquip: 'arma',
    danoBonus: 6,
    aplicacoes: [
      { tipo: 'coleta_madeira', nivel: 2 },
      { tipo: 'ataque', nivel: 2 },
    ],
  },
  machado_ferro: {
    id: 'machado_ferro',
    nome: 'Machado de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 92,
    tipoFerramenta: 'machado',
    tierFerramenta: 3,
    multiplicadorColeta: 3,
    peso: 1.9,
    maxStack: 1,
    cor: '#c3cedb',
    descricao: 'Tier 3 (×3). Derruba rapidamente qualquer árvore com alto rendimento.',
    material: 'Ferro forjado',
    durabilidadeMax: 270,
    slotEquip: 'arma',
    danoBonus: 9,
    aplicacoes: [
      { tipo: 'coleta_madeira', nivel: 3 },
      { tipo: 'ataque', nivel: 3 },
    ],
  },
  martelo_cobre: {
    id: 'martelo_cobre',
    nome: 'Martelo de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 50,
    tipoFerramenta: 'martelo',
    tierFerramenta: 2,
    multiplicadorColeta: 2,
    peso: 2.0,
    maxStack: 1,
    cor: '#d9783c',
    descricao: 'Tier 2 (×2). Minera cobre/ferro e forja equipamentos nas forjas.',
    material: 'Cobre e madeira',
    durabilidadeMax: 170,
    slotEquip: 'arma',
    danoBonus: 5,
    aplicacoes: [
      { tipo: 'forja', nivel: 2 },
      { tipo: 'coleta_minerio', nivel: 2 },
    ],
  },
  foice_pedra: {
    id: 'foice_pedra',
    nome: 'Foice de pedra',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 16,
    tipoFerramenta: 'foice',
    tierFerramenta: 1,
    multiplicadorColeta: 1,
    peso: 1.0,
    maxStack: 1,
    cor: '#95999e',
    descricao: 'Tier 1 (×1). Colhe arbustos com espinhos sem sofrer dano.',
    material: 'Pedra e madeira',
    durabilidadeMax: 80,
    slotEquip: 'arma',
    danoBonus: 3,
    aplicacoes: [{ tipo: 'coleta_fibra', nivel: 1 }],
  },
  foice_cobre: {
    id: 'foice_cobre',
    nome: 'Foice de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 44,
    tipoFerramenta: 'foice',
    tierFerramenta: 2,
    multiplicadorColeta: 2,
    peso: 1.15,
    maxStack: 1,
    cor: '#d9783c',
    descricao: 'Tier 2 (×2). Colhe fibras, ervas e sementes em dobro sem se ferir nos espinhos.',
    material: 'Cobre e madeira',
    durabilidadeMax: 150,
    slotEquip: 'arma',
    danoBonus: 5,
    aplicacoes: [{ tipo: 'coleta_fibra', nivel: 2 }],
  },
  espada_cobre: {
    id: 'espada_cobre',
    nome: 'Espada de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 58,
    peso: 1.65,
    maxStack: 1,
    cor: '#d9783c',
    descricao: 'Lâmina forjada em cobre balanceada para combate intermediário.',
    material: 'Cobre',
    durabilidadeMax: 175,
    slotEquip: 'arma',
    danoBonus: 10,
    aplicacoes: [{ tipo: 'ataque', nivel: 2 }],
  },
  lanca_cobre: {
    id: 'lanca_cobre',
    nome: 'Lança de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 56,
    peso: 1.75,
    maxStack: 1,
    cor: '#d9783c',
    descricao: 'Lança com ponta de cobre de bom alcance e perfuração.',
    material: 'Cobre e madeira',
    durabilidadeMax: 170,
    slotEquip: 'arma',
    danoBonus: 11,
    aplicacoes: [
      { tipo: 'ataque', nivel: 2 },
      { tipo: 'alcance', nivel: 2 },
    ],
  },
  forja_cobre: {
    id: 'forja_cobre',
    nome: 'Forja de cobre',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 65,
    peso: 8.5,
    maxStack: 5,
    cor: '#c86a34',
    descricao: 'Forja de média temperatura para fundir cobre e forjar itens de cobre (requer martelo).',
    material: 'Pedra e argila',
  },
  forja_ferro: {
    id: 'forja_ferro',
    nome: 'Forja de ferro',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 145,
    peso: 12.0,
    maxStack: 5,
    cor: '#525b66',
    descricao: 'Alto-forno de alta temperatura para fundir ferro com carvão e forjar itens de ferro (requer martelo).',
    material: 'Tijolo, pedra e cobre',
  },
  minerio_prata: {
    id: 'minerio_prata',
    nome: 'Minério de prata',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 16,
    peso: 0.75,
    maxStack: 99,
    cor: '#d7e2f0',
    descricao: 'Rocha com veios metálicos de prata pura. Funde em barra de prata nas forjas.',
    material: 'Prata bruta',
  },
  barra_prata: {
    id: 'barra_prata',
    nome: 'Barra de prata',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 38,
    peso: 0.65,
    maxStack: 99,
    cor: '#eef4fc',
    descricao: 'Lingote de prata refinada para comércio, adornos e equipamentos especiais.',
    material: 'Prata',
  },
  minerio_ouro: {
    id: 'minerio_ouro',
    nome: 'Minério de ouro',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 26,
    peso: 0.9,
    maxStack: 99,
    cor: '#f5c542',
    descricao: 'Pepitas e veios de ouro encravados em quartzo. Muito valioso após fundição.',
    material: 'Ouro bruto',
  },
  barra_ouro: {
    id: 'barra_ouro',
    nome: 'Barra de ouro',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 68,
    peso: 0.85,
    maxStack: 99,
    cor: '#ffd84d',
    descricao: 'Lingote de ouro puro forjado em alta temperatura.',
    material: 'Ouro',
  },
  mesa_artesanato: {
    id: 'mesa_artesanato',
    nome: 'Mesa de artesanato',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 32,
    peso: 5.5,
    maxStack: 5,
    cor: '#9c6638',
    descricao: 'Bancada de trabalho para fabricar bolsas maiores, arcos, flechas, equipamentos de couro e estações.',
    material: 'Madeira, corda e pedra',
  },
  mesa_encantamento: {
    id: 'mesa_encantamento',
    nome: 'Mesa de Encantamento',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 180,
    peso: 4.0,
    maxStack: 10,
    cor: '#7c3aed',
    material: 'Pedra, madeira e prata',
    descricao: 'Mesa arcana posicionável para criar todos os 9 encantamentos de adorno.',
  },
  bolsa_fibra: {
    id: 'bolsa_fibra',
    nome: 'Bolsa de fibra',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 12,
    peso: 0.5,
    maxStack: 1,
    cor: '#9aa85c',
    material: 'Fibra trançada',
    durabilidadeMax: 120,
    descricao: 'Bolsa leve trançada: permite até 13 slots na mochila.',
    slotEquip: 'mochila',
    slotsBonus: 3,
    slotsTotal: 13,
    cargaBonus: 15,
  },
  bolsa_couro: {
    id: 'bolsa_couro',
    nome: 'Bolsa de couro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 36,
    peso: 0.9,
    maxStack: 1,
    cor: '#8c5128',
    material: 'Couro curtido',
    durabilidadeMax: 180,
    descricao: 'Bolsa de couro costurada com 3 couros de animal: permite até 15 slots na mochila.',
    slotEquip: 'mochila',
    slotsBonus: 5,
    slotsTotal: 15,
    cargaBonus: 30,
  },
  mochila_aventureiro: {
    id: 'mochila_aventureiro',
    nome: 'Mochila de aventureiro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 115,
    peso: 1.2,
    maxStack: 1,
    cor: '#614228',
    material: 'Couro e cobre',
    durabilidadeMax: 240,
    descricao: 'Mochila ampla com fivelas de cobre (+21 espaços na mochila).',
    slotEquip: 'mochila',
    slotsBonus: 11,
    slotsTotal: 21,
    cargaBonus: 45,
  },
  mochila_expedicao: {
    id: 'mochila_expedicao',
    nome: 'Mochila de expedição',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 195,
    peso: 1.5,
    maxStack: 1,
    cor: '#3f5163',
    material: 'Couro, ferro e prata',
    durabilidadeMax: 320,
    descricao: 'Mochila de grande porte reforçada (+28 espaços na mochila).',
    slotEquip: 'mochila',
    slotsBonus: 18,
    slotsTotal: 28,
    cargaBonus: 65,
  },
  flecha: {
    id: 'flecha',
    nome: 'Flecha',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 1,
    peso: 0.06,
    maxStack: 99,
    cor: '#c9a66b',
    descricao: 'Flecha simples feita só de madeira. Munição para arco simples e arco de ferro.',
    material: 'Madeira',
  },
  moeda: {
    id: 'moeda',
    nome: 'Moeda',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 1,
    peso: 0,
    maxStack: 999,
    cor: '#f5c542',
    descricao: 'Moeda de ouro usada para comprar e vender itens na Loja da vila.',
  },
  bolsa_mercador_15: {
    id: 'bolsa_mercador_15',
    nome: 'Bolsa de couro grande',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 85,
    peso: 0.7,
    maxStack: 1,
    cor: '#a86b32',
    material: 'Couro reforçado',
    durabilidadeMax: 220,
    descricao: 'Bolsa espaçosa de couro reforçado: permite até 18 slots na mochila.',
    slotEquip: 'mochila',
    slotsBonus: 8,
    slotsTotal: 18,
    cargaBonus: 35,
  },
  cogumelo: {
    id: 'cogumelo',
    nome: 'Cogumelo',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 4,
    peso: 0.1,
    maxStack: 20,
    cor: '#c95c48',
    descricao: 'Cogumelo silvestre de florestas, pântanos e clareiras sombreadas. Alivia a fome (-8). Ingrediente da Sopa de Cogumelo Roxa.',
    fomeAlivio: 8,
    nivelColeta: 1,
  },
  amora_roxa: {
    id: 'amora_roxa',
    nome: 'Amora roxa',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 5,
    peso: 0.1,
    maxStack: 20,
    cor: '#7b3fbf',
    descricao: 'Fruta silvestre roxa colhida de arbustos com espinhos usando foice. Alivia a fome (-12) e recupera energia (+6).',
    fomeAlivio: 12,
    energiaRestaura: 6,
  },
  amora_vermelha: {
    id: 'amora_vermelha',
    nome: 'Amora vermelha',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 4,
    peso: 0.1,
    maxStack: 20,
    cor: '#d62828',
    descricao: 'Fruta silvestre vermelha colhida com a mão em arbustos sem espinhos. Alivia a fome (-10) e recupera energia (+5).',
    fomeAlivio: 10,
    energiaRestaura: 5,
  },
  tigela_madeira: {
    id: 'tigela_madeira',
    nome: 'Tigela de madeira',
    categoria: 'recurso',
    categoriaEconomia: 'madeira',
    valorBase: 6,
    peso: 0.3,
    maxStack: 20,
    cor: '#a86b32',
    descricao: 'Tigela entalhada em madeira. Recipiente para sopas na Bancada Culinária.',
    material: 'Madeira',
  },
  odre_couro: {
    id: 'odre_couro',
    nome: 'Odre de couro',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 14,
    peso: 0.4,
    maxStack: 10,
    cor: '#8a5a32',
    descricao: 'Bolsa de couro costurada para carregar líquidos.',
    material: 'Couro e corda',
  },
  bancada_culinaria: {
    id: 'bancada_culinaria',
    nome: 'Bancada Culinária',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 36,
    peso: 5.0,
    maxStack: 5,
    cor: '#b87640',
    descricao: 'Bancada de cozinha com fogão a lenha e panela. Coloque no chão para preparar sopas e receitas culinárias.',
    material: 'Madeira e pedra',
  },
  sopa_cogumelo_roxa: {
    id: 'sopa_cogumelo_roxa',
    nome: 'Sopa de Cogumelo Roxa',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 24,
    peso: 0.5,
    maxStack: 20,
    cor: '#8e4fc4',
    descricao: 'Sopa feita na Bancada Culinária (tigela de madeira + cogumelo + amora roxa). Alivia a fome (-40), recupera energia (+25), restaura +6 de vida e reduz em 50% o consumo de energia em trabalhos de madeira e pedra por 5 minutos.',
    fomeAlivio: 40,
    energiaRestaura: 25,
    vidaRestaura: 6,
  },
  geleia_amora: {
    id: 'geleia_amora',
    nome: 'Geleia de amora',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 16,
    peso: 0.4,
    maxStack: 20,
    cor: '#b82545',
    descricao: 'Geleia feita na Bancada Culinária (frasco de vidro + amora vermelha). Alivia a fome (-25) e regenera energia 2× mais rápido por 1 minuto.',
    fomeAlivio: 25,
  },
  tocha_improvisada: {
    id: 'tocha_improvisada',
    nome: 'Tocha Improvisada',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 8,
    peso: 0.4,
    maxStack: 10,
    cor: '#e08a2a',
    material: 'Madeira, seiva e corda',
    descricao: 'Tocha de madeira com a ponta enrolada em corda e seiva. Equipe na mão esquerda: fica acesa no lado esquerdo da tela e ilumina ao redor por 5 minutos. Requer uma Pederneira na mochila para acender (não é consumida).',
  },
  forno_tijolos_profissional: {
    id: 'forno_tijolos_profissional',
    nome: 'Forno de Tijolos Profissional',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 90,
    peso: 12.0,
    maxStack: 5,
    cor: '#b4553a',
    descricao: 'Forno de tijolos de barro com cúpula e chaminé. Coloque no chão e clique para queimar tijolos de argila com mais eficiência e produzir carvão vegetal a partir de madeira.',
    material: 'Tijolo de argila e pedra',
  },
  cenoura: {
    id: 'cenoura',
    nome: 'Cenoura',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 6,
    peso: 0.15,
    maxStack: 20,
    cor: '#e87822',
    descricao: 'Cenoura fresca da fazenda. Alivia a fome (-14) e recupera energia (+5).',
    fomeAlivio: 14,
    energiaRestaura: 5,
  },
  batata: {
    id: 'batata',
    nome: 'Batata',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 6,
    peso: 0.2,
    maxStack: 20,
    cor: '#c89b54',
    descricao: 'Batata cultivada na horta. Alivia a fome (-16) e recupera energia (+4).',
    fomeAlivio: 16,
    energiaRestaura: 4,
  },
  beterraba: {
    id: 'beterraba',
    nome: 'Beterraba',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 7,
    peso: 0.2,
    maxStack: 20,
    cor: '#a8225a',
    descricao: 'Beterraba doce e nutritiva. Alivia a fome (-14) e recupera energia (+7).',
    fomeAlivio: 14,
    energiaRestaura: 7,
  },
  abobora: {
    id: 'abobora',
    nome: 'Abóbora',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 12,
    peso: 0.6,
    maxStack: 20,
    cor: '#e56f18',
    descricao: 'Abóbora madura da colheita. Alivia bastante a fome (-26).',
    fomeAlivio: 26,
  },
  pepino: {
    id: 'pepino',
    nome: 'Pepino',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 5,
    peso: 0.15,
    maxStack: 20,
    cor: '#4d9e41',
    descricao: 'Pepino crocante e refrescante. Alivia a fome (-11) e recupera energia (+6).',
    fomeAlivio: 11,
    energiaRestaura: 6,
  },
  tomate: {
    id: 'tomate',
    nome: 'Tomate',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 6,
    peso: 0.15,
    maxStack: 20,
    cor: '#d93228',
    descricao: 'Tomate vermelho suculento. Alivia a fome (-12) e recupera energia (+5).',
    fomeAlivio: 12,
    energiaRestaura: 5,
  },
  brocolis: {
    id: 'brocolis',
    nome: 'Brócolis',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 8,
    peso: 0.2,
    maxStack: 20,
    cor: '#3f8a36',
    descricao: 'Brócolis fresco rico em nutrientes. Alivia a fome (-15) e recupera energia (+8).',
    fomeAlivio: 15,
    energiaRestaura: 8,
  },
  arroz: {
    id: 'arroz',
    nome: 'Arroz',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 7,
    peso: 0.15,
    maxStack: 20,
    cor: '#ece8dc',
    descricao: 'Grãos de arroz colhidos na fazenda. Alivia a fome (-18).',
    fomeAlivio: 18,
  },
  feijao: {
    id: 'feijao',
    nome: 'Feijão',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 7,
    peso: 0.15,
    maxStack: 20,
    cor: '#7d4427',
    descricao: 'Grãos de feijão nutritivos. Alivia a fome (-18) e recupera energia (+6).',
    fomeAlivio: 18,
    energiaRestaura: 6,
  },
  trigo: {
    id: 'trigo',
    nome: 'Trigo',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 5,
    peso: 0.15,
    maxStack: 20,
    cor: '#e0b84b',
    descricao: 'Feixe de trigo dourado pronto para preparo e receitas. Alivia um pouco a fome (-6).',
    fomeAlivio: 6,
  },
  tesoura_la: {
    id: 'tesoura_la',
    nome: 'Tesoura de lã',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 36,
    tipoFerramenta: 'tesoura',
    tierFerramenta: 2,
    multiplicadorColeta: 1,
    peso: 0.65,
    maxStack: 1,
    cor: '#d6783a',
    material: 'Cobre e couro',
    durabilidadeMax: 100,
    descricao: 'Ferramenta de cobre forjada na Forja de Cobre. Use para podar a lã de ovelhas vivas sem machucá-las.',
    slotEquip: 'arma',
    danoBonus: 1,
    aplicacoes: [{ tipo: 'ataque', nivel: 1 }],
  },
  la: {
    id: 'la',
    nome: 'Lã',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 7,
    peso: 0.2,
    maxStack: 99,
    cor: '#ede6d6',
    descricao: 'Lã macia obtida ao podar ovelhas com uma tesoura de lã. Usada na Mesa de Artesanato para fabricar sacos de dormir.',
  },
  saco_dormir: {
    id: 'saco_dormir',
    nome: 'Saco de dormir',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 42,
    peso: 1.5,
    maxStack: 5,
    cor: '#9c342e',
    material: 'Lã e couro',
    descricao: 'Objeto posicionável feito com 4 lãs e 4 couros na Mesa de Artesanato. Permite dormir ou ser guardado na bolsa.',
  },
  fogueira: {
    id: 'fogueira',
    nome: 'Fogueira',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 14,
    peso: 1.8,
    maxStack: 5,
    cor: '#d97126',
    material: 'Madeira e pedra',
    descricao: 'Item de construção feito apenas com madeira e pedra. Acenda com pederneira para aquecer o sono e assar alimentos.',
  },
  bau_madeira: {
    id: 'bau_madeira',
    nome: 'Baú',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 48,
    peso: 2.5,
    maxStack: 5,
    cor: '#8c5b32',
    material: 'Madeira e ferro',
    descricao: 'Baú posicionável fabricado na Bancada de Artesanato com madeira e ferro. Quando vazio, pode ser recolhido e reposicionado.',
  },
  casa_pequena_madeira: {
    id: 'casa_pequena_madeira',
    nome: 'Casa pequena de madeira',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 145,
    peso: 8.0,
    maxStack: 1,
    cor: '#9c6638',
    material: 'Tábuas, pedra e cobre',
    descricao: 'Pequena casa hexagonal de madeira posicionável. Interaja com a porta para dormir e recuperar forças.',
  },
  tenda_grande: {
    id: 'tenda_grande',
    nome: 'Tenda grande',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 115,
    peso: 4.5,
    maxStack: 3,
    cor: '#d6bd8b',
    material: 'Madeira, lã e couro',
    descricao: 'Tenda posicionável fabricada na Mesa de Artesanato. Mantém você aquecido sem precisar de fogueira.',
  },
  gaiola_grande: {
    id: 'gaiola_grande',
    nome: 'Gaiola grande',
    categoria: 'construcao',
    categoriaEconomia: 'construcao',
    valorBase: 95,
    peso: 5.5,
    maxStack: 3,
    cor: '#7a8494',
    material: 'Madeira e ferro',
    descricao: 'Gaiola de madeira e ferro posicionada aberta no chão em cruz 3×3. Captura animais de médio porte; lobos, javalis, crocodilos e raposas podem ser alimentados com carne por 3 dias para virar pet.',
  },
  pet_lobo: {
    id: 'pet_lobo',
    nome: 'Lobo companheiro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 160,
    peso: 0.6,
    maxStack: 1,
    cor: '#8c949e',
    material: 'Pet domesticado',
    durabilidadeMax: 300,
    descricao: 'Lobo selvagem domesticado na gaiola após 3 dias de alimento. Equipado no slot de Pet, segue você e ataca inimigos.',
    slotEquip: 'pet',
    protecaoBonus: 1,
  },
  pet_javali: {
    id: 'pet_javali',
    nome: 'Javali companheiro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 165,
    peso: 0.7,
    maxStack: 1,
    cor: '#7a4f38',
    material: 'Pet domesticado',
    durabilidadeMax: 300,
    descricao: 'Javali selvagem domesticado na gaiola após 3 dias de alimento. Equipado no slot de Pet, segue você e ataca inimigos.',
    slotEquip: 'pet',
    protecaoBonus: 2,
  },
  pet_crocodilo: {
    id: 'pet_crocodilo',
    nome: 'Crocodilo companheiro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 190,
    peso: 0.8,
    maxStack: 1,
    cor: '#3d6e44',
    material: 'Pet domesticado',
    durabilidadeMax: 320,
    descricao: 'Crocodilo domesticado na gaiola após 3 dias de alimento. Equipado no slot de Pet, segue você e ataca inimigos.',
    slotEquip: 'pet',
    protecaoBonus: 2,
  },
  pet_raposa: {
    id: 'pet_raposa',
    nome: 'Raposa companheira',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 145,
    peso: 0.5,
    maxStack: 1,
    cor: '#e07a2f',
    material: 'Pet domesticado',
    durabilidadeMax: 280,
    descricao: 'Raposa domesticada na gaiola após 3 dias de alimento. Equipada no slot de Pet, segue você e ataca inimigos.',
    slotEquip: 'pet',
    protecaoBonus: 1,
  },
  carne_assada: {
    id: 'carne_assada',
    nome: 'Carne vermelha assada',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 16,
    peso: 0.35,
    maxStack: 20,
    cor: '#8c3f26',
    descricao: 'Carne vermelha assada na fogueira. Alivia bastante a fome (-38) e recupera energia (+24).',
    fomeAlivio: 38,
    energiaRestaura: 24,
  },
  carne_ave_crua: {
    id: 'carne_ave_crua',
    nome: 'Carne de ave crua',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 7,
    peso: 0.3,
    maxStack: 99,
    cor: '#e39d8f',
    descricao: 'Carne fresca obtida de galinhas e pombos. Pode ser assada na fogueira.',
  },
  carne_ave_assada: {
    id: 'carne_ave_assada',
    nome: 'Carne de ave assada',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 14,
    peso: 0.25,
    maxStack: 20,
    cor: '#c47b3a',
    descricao: 'Carne de ave assada na fogueira. Alivia a fome (-30) e recupera energia (+20).',
    fomeAlivio: 30,
    energiaRestaura: 20,
  },
  peixe_cru: {
    id: 'peixe_cru',
    nome: 'Peixe cru',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 8,
    peso: 0.35,
    maxStack: 99,
    cor: '#5a99b8',
    descricao: 'Peixe fresco pronto para ser assado na fogueira.',
  },
  peixe_assado: {
    id: 'peixe_assado',
    nome: 'Peixe assado',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 16,
    peso: 0.3,
    maxStack: 20,
    cor: '#c98842',
    descricao: 'Peixe assado na brasa da fogueira. Alivia a fome (-34) e recupera energia (+22).',
    fomeAlivio: 34,
    energiaRestaura: 22,
  },
  corda: {
    id: 'corda',
    nome: 'Corda',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 1,
    peso: 0.15,
    maxStack: 99,
    cor: '#c8a66a',
    material: 'Fibra trançada',
    descricao: 'Corda firme trançada com fibra de grama. Usada em amarrações, ferramentas, arcos, equipamentos e varas de pesca.',
  },
  vara_pesca_simples: {
    id: 'vara_pesca_simples',
    nome: 'Vara de pesca simples',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    valorBase: 10,
    peso: 1.2,
    maxStack: 1,
    cor: '#a87642',
    material: 'Madeira e corda',
    durabilidadeMax: 60,
    aplicacoes: [{ tipo: 'alcance', nivel: 3 }],
    descricao: 'Aponte para um tile de água com peixe (até 3 tiles) para lançar a boia. A pesca é automática; mover-se cancela.',
    slotEquip: 'arma',
    danoBonus: 1,
  },
  minhoca: {
    id: 'minhoca',
    nome: 'Minhoca',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 3,
    peso: 0.05,
    maxStack: 20,
    cor: '#c97b84',
    descricao: 'Encontrada ao cavar terra com a pá. Ao usar, as chances de pesca começam em 20% por 1 minuto.',
  },
  // === Ingredientes e recipiente novos ===
  frasco_vidro: {
    id: 'frasco_vidro',
    nome: 'Frasco de vidro',
    categoria: 'recurso',
    categoriaEconomia: 'pedra',
    valorBase: 8,
    peso: 0.15,
    maxStack: 99,
    cor: '#b8e4f0',
    material: 'Vidro fundido',
    descricao: 'Recipiente transparente feito no forno (2 terra seca + 1 carvão). Base para poções e luneta.',
  },
  amora_branca: {
    id: 'amora_branca',
    nome: 'Amora branca',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 5,
    peso: 0.1,
    maxStack: 20,
    cor: '#f3f1e8',
    fomeAlivio: 6,
    vidaRestaura: 2,
    descricao: 'Fruto delicado encontrado em moitas de frutas. Usado em Poção de Vida e Antídoto.',
  },
  amora_negra: {
    id: 'amora_negra',
    nome: 'Amora negra',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 6,
    peso: 0.1,
    maxStack: 20,
    cor: '#2f2238',
    fomeAlivio: 6,
    descricao: 'Fruto silvestre escuro encontrado em arbustos com espinhos. Usado na Poção de Força.',
  },
  mel_silvestre: {
    id: 'mel_silvestre',
    nome: 'Mel silvestre',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 9,
    peso: 0.2,
    maxStack: 20,
    cor: '#e7b139',
    fomeAlivio: 10,
    energiaRestaura: 10,
    descricao: 'Mel dourado encontrado em árvores antigas. Usado na Poção de Energia.',
  },
  presa_lobo: {
    id: 'presa_lobo',
    nome: 'Presa de lobo',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 14,
    peso: 0.15,
    maxStack: 99,
    cor: '#e9e2d2',
    material: 'Marfim animal',
    descricao: 'Dente afiado obtido de lobos e lobisomens. Ingrediente da Poção de Força.',
  },
  quitina: {
    id: 'quitina',
    nome: 'Quitina',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 11,
    peso: 0.2,
    maxStack: 99,
    cor: '#524959',
    material: 'Carapaça',
    descricao: 'Placa rígida obtida de formigas gigantes e criaturas viscosas. Usada em Pele de Pedra e Escudo Arcano.',
  },
  pagina: {
    id: 'pagina',
    nome: 'Página antiga',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 15,
    peso: 0.05,
    maxStack: 99,
    cor: '#e8d7b3',
    material: 'Pergaminho',
    descricao: 'Folha arcana obtida de bruxas, esqueletos e ladras. Base para inscrever feitiços na Mesa de Encantamento.',
  },
  musgo: {
    id: 'musgo',
    nome: 'Musgo',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 4,
    peso: 0.1,
    maxStack: 99,
    cor: '#5b8a4e',
    material: 'Vegetal',
    descricao: 'Musgo úmido encontrado em moitas e monstros do pântano. Usado no feitiço Raízes.',
  },
  // === Alquimia ===
  pocao_vida: {
    id: 'pocao_vida',
    nome: 'Poção de Vida',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 26,
    peso: 0.25,
    maxStack: 20,
    cor: '#d64550',
    vidaRestaura: 45,
    descricao: 'Restaura +45 de vida imediatamente.',
  },
  pocao_energia: {
    id: 'pocao_energia',
    nome: 'Poção de Energia',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 28,
    peso: 0.25,
    maxStack: 20,
    cor: '#3da9fc',
    energiaRestaura: 75,
    descricao: 'Restaura +75 de energia imediatamente.',
  },
  pocao_regeneracao: {
    id: 'pocao_regeneracao',
    nome: 'Poção de Regeneração',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 42,
    peso: 0.25,
    maxStack: 20,
    cor: '#e06ca8',
    descricao: 'Regenera vida continuamente por 1 minuto.',
  },
  antidoto: {
    id: 'antidoto',
    nome: 'Antídoto',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 26,
    peso: 0.25,
    maxStack: 20,
    cor: '#5cb874',
    vidaRestaura: 15,
    descricao: 'Cura veneno imediatamente e restaura +15 de vida.',
  },
  pocao_visao_noturna: {
    id: 'pocao_visao_noturna',
    nome: 'Poção de Visão Noturna',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 28,
    peso: 0.25,
    maxStack: 20,
    cor: '#7ed9e8',
    descricao: 'Ilumina a visão no escuro por 5 minutos.',
  },
  pocao_invisibilidade: {
    id: 'pocao_invisibilidade',
    nome: 'Poção de Invisibilidade',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 65,
    peso: 0.25,
    maxStack: 20,
    cor: '#9fa8da',
    descricao: 'Monstros não veem você por 1 minuto. Atacar cancela o efeito.',
  },
  pocao_forca: {
    id: 'pocao_forca',
    nome: 'Poção de Força',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 44,
    peso: 0.25,
    maxStack: 20,
    cor: '#d97a29',
    descricao: 'Concede +8 de dano por 5 minutos.',
  },
  pocao_pele_pedra: {
    id: 'pocao_pele_pedra',
    nome: 'Poção de Pele de Pedra',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 48,
    peso: 0.3,
    maxStack: 20,
    cor: '#8d969e',
    descricao: 'Concede +12 de proteção por 5 minutos.',
  },
  pocao_purificadora: {
    id: 'pocao_purificadora',
    nome: 'Poção Purificadora',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 68,
    peso: 0.25,
    maxStack: 20,
    cor: '#d8b4fe',
    vidaRestaura: 20,
    descricao: 'Remove a corrupção do Cristal Sombrio em raio amplo e restaura +20 de vida.',
  },
  bomba_fogo: {
    id: 'bomba_fogo',
    nome: 'Bomba de Fogo',
    categoria: 'consumivel',
    categoriaEconomia: 'arma',
    valorBase: 36,
    peso: 0.4,
    maxStack: 20,
    cor: '#f97316',
    descricao: 'Arremesso explosivo que causa dano de fogo em área (28 de dano).',
  },
  // === Magia: Cajados ===
  cajado_aprendiz: {
    id: 'cajado_aprendiz',
    nome: 'Cajado de Aprendiz',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 48,
    peso: 2.2,
    maxStack: 1,
    cor: '#9c6b43',
    material: 'Madeira nobre',
    durabilidadeMax: 120,
    slotEquip: 'arma',
    danoBonus: 4,
    aplicacoes: [{ tipo: 'ataque', nivel: 2 }],
    descricao: 'Cajado de duas mãos (bloqueia a mão esquerda). +4 de dano mágico e 3 slots de feitiço.',
  },
  cajado_lunar: {
    id: 'cajado_lunar',
    nome: 'Cajado Lunar',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 95,
    peso: 2.3,
    maxStack: 1,
    cor: '#93c5fd',
    material: 'Madeira nobre e pedra da lua',
    durabilidadeMax: 160,
    slotEquip: 'arma',
    danoBonus: 8,
    aplicacoes: [{ tipo: 'ataque', nivel: 3 }],
    descricao: 'Cajado de duas mãos (bloqueia a mão esquerda). +8 de dano mágico e 3 slots de feitiço.',
  },
  cajado_cristal: {
    id: 'cajado_cristal',
    nome: 'Cajado do Cristal',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    valorBase: 165,
    peso: 2.5,
    maxStack: 1,
    cor: '#a855f7',
    material: 'Ouro e cristal sombrio',
    durabilidadeMax: 220,
    slotEquip: 'arma',
    danoBonus: 12,
    aplicacoes: [{ tipo: 'ataque', nivel: 4 }],
    descricao: 'Cajado de duas mãos (bloqueia a mão esquerda). +12 de dano mágico e 3 slots de feitiço.',
  },
  // === Magia: Feitiços (equipáveis nos 3 slots do cajado) ===
  feitico_bola_fogo: {
    id: 'feitico_bola_fogo',
    nome: 'Feitiço: Bola de Fogo',
    categoria: 'recurso',
    categoriaEconomia: 'arma',
    valorBase: 45,
    peso: 0.1,
    maxStack: 1,
    cor: '#f97316',
    descricao: 'Feitiço de cajado · 20 energia · 4s recarga. Dano 14 (+dano mágico) em área.',
  },
  feitico_lanca_gelo: {
    id: 'feitico_lanca_gelo',
    nome: 'Feitiço: Lança de Gelo',
    categoria: 'recurso',
    categoriaEconomia: 'arma',
    valorBase: 42,
    peso: 0.1,
    maxStack: 1,
    cor: '#38bdf8',
    descricao: 'Feitiço de cajado · 18 energia · 3s recarga. Dano 10 (+dano mágico) e lentidão por 4s.',
  },
  feitico_cura: {
    id: 'feitico_cura',
    nome: 'Feitiço: Cura',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 40,
    peso: 0.1,
    maxStack: 1,
    cor: '#4ade80',
    descricao: 'Feitiço de cajado · 30 energia · 15s recarga. Restaura +20 de vida.',
  },
  feitico_luz_guia: {
    id: 'feitico_luz_guia',
    nome: 'Feitiço: Luz Guia',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 30,
    peso: 0.1,
    maxStack: 1,
    cor: '#fde047',
    descricao: 'Feitiço de cajado · 8 energia · 2s recarga. Ilumina e revela monstros no mapa por 45s.',
  },
  feitico_raizes: {
    id: 'feitico_raizes',
    nome: 'Feitiço: Raízes',
    categoria: 'recurso',
    categoriaEconomia: 'arma',
    valorBase: 36,
    peso: 0.1,
    maxStack: 1,
    cor: '#4d7c0f',
    descricao: 'Feitiço de cajado · 22 energia · 12s recarga. Prende inimigos próximos por 3s.',
  },
  feitico_passo_sombrio: {
    id: 'feitico_passo_sombrio',
    nome: 'Feitiço: Passo Sombrio',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 50,
    peso: 0.1,
    maxStack: 1,
    cor: '#6366f1',
    descricao: 'Feitiço de cajado · 25 energia · 8s recarga. Teleporte curto para frente (7m).',
  },
  feitico_escudo_arcano: {
    id: 'feitico_escudo_arcano',
    nome: 'Feitiço: Escudo Arcano',
    categoria: 'recurso',
    categoriaEconomia: 'equipamento',
    valorBase: 48,
    peso: 0.1,
    maxStack: 1,
    cor: '#818cf8',
    descricao: 'Feitiço de cajado · 25 energia · 20s recarga. +12 de proteção por 8s.',
  },
  feitico_erguer_pedra: {
    id: 'feitico_erguer_pedra',
    nome: 'Feitiço: Erguer Pedra',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 34,
    peso: 0.1,
    maxStack: 1,
    cor: '#94a3b8',
    descricao: 'Feitiço de cajado · 15 energia · 5s recarga. Conjura 1 bloco de pedra na mochila.',
  },
  // === Armaduras: Cobre ===
  elmo_cobre: {
    id: 'elmo_cobre',
    nome: 'Elmo de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 42,
    peso: 2.0,
    maxStack: 1,
    cor: '#c87137',
    material: 'Cobre e couro',
    durabilidadeMax: 110,
    slotEquip: 'elmo',
    protecaoBonus: 4,
    descricao: 'Elmo forjado em cobre. Concede +4 de proteção.',
  },
  armadura_cobre: {
    id: 'armadura_cobre',
    nome: 'Armadura de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 76,
    peso: 4.5,
    maxStack: 1,
    cor: '#c87137',
    material: 'Cobre e couro',
    durabilidadeMax: 140,
    slotEquip: 'armadura',
    protecaoBonus: 9,
    descricao: 'Peitoral resistente em cobre. Concede +9 de proteção.',
  },
  botas_cobre: {
    id: 'botas_cobre',
    nome: 'Botas de cobre',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 40,
    peso: 1.8,
    maxStack: 1,
    cor: '#c87137',
    material: 'Cobre e couro',
    durabilidadeMax: 110,
    slotEquip: 'botas',
    protecaoBonus: 3,
    descricao: 'Botas reforçadas em cobre. Concede +3 de proteção.',
  },
  // === Armaduras: Ferro ===
  elmo_ferro: {
    id: 'elmo_ferro',
    nome: 'Elmo de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 68,
    peso: 2.6,
    maxStack: 1,
    cor: '#7f8c99',
    material: 'Ferro e couro',
    durabilidadeMax: 160,
    slotEquip: 'elmo',
    protecaoBonus: 6,
    descricao: 'Elmo pesado forjado em ferro. Concede +6 de proteção.',
  },
  armadura_ferro: {
    id: 'armadura_ferro',
    nome: 'Armadura de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 128,
    peso: 6.0,
    maxStack: 1,
    cor: '#7f8c99',
    material: 'Ferro e couro',
    durabilidadeMax: 200,
    slotEquip: 'armadura',
    protecaoBonus: 13,
    descricao: 'Armadura completa de placas de ferro. Concede +13 de proteção.',
  },
  botas_ferro: {
    id: 'botas_ferro',
    nome: 'Botas de ferro',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 64,
    peso: 2.4,
    maxStack: 1,
    cor: '#7f8c99',
    material: 'Ferro e couro',
    durabilidadeMax: 160,
    slotEquip: 'botas',
    protecaoBonus: 4,
    descricao: 'Botas pesadas de ferro. Concede +4 de proteção.',
  },
  // === Armaduras: Prata ===
  elmo_prata: {
    id: 'elmo_prata',
    nome: 'Elmo de prata',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 86,
    peso: 2.3,
    maxStack: 1,
    cor: '#d1d5db',
    material: 'Prata e couro',
    durabilidadeMax: 170,
    slotEquip: 'elmo',
    protecaoBonus: 5,
    descricao: 'Elmo de prata abençoado. +5 proteção e -10% de dano de monstros da noite.',
  },
  armadura_prata: {
    id: 'armadura_prata',
    nome: 'Armadura de prata',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 158,
    peso: 5.2,
    maxStack: 1,
    cor: '#d1d5db',
    material: 'Prata e couro',
    durabilidadeMax: 210,
    slotEquip: 'armadura',
    protecaoBonus: 11,
    descricao: 'Armadura de prata contra a escuridão. +11 proteção e -15% de dano de monstros da noite.',
  },
  botas_prata: {
    id: 'botas_prata',
    nome: 'Botas de prata',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    valorBase: 82,
    peso: 2.1,
    maxStack: 1,
    cor: '#d1d5db',
    material: 'Prata e couro',
    durabilidadeMax: 170,
    slotEquip: 'botas',
    protecaoBonus: 4,
    descricao: 'Botas de prata polida. +4 proteção e -5% de dano de monstros da noite.',
  },
  // === Exploração ===
  bussola: {
    id: 'bussola',
    nome: 'Bússola',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 48,
    peso: 0.4,
    maxStack: 1,
    cor: '#d9a441',
    material: 'Cobre e ferro',
    descricao: 'Ao usar, aponta direção e distância até a base (vila/acampamento) ou marcador.',
  },
  luneta: {
    id: 'luneta',
    nome: 'Luneta',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 54,
    peso: 0.7,
    maxStack: 1,
    cor: '#c87137',
    material: 'Cobre, vidro e couro',
    descricao: 'Ao usar, observa longe e revela uma grande área do mapa à frente.',
  },
  corda_gancho: {
    id: 'corda_gancho',
    nome: 'Corda com gancho',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 52,
    peso: 1.6,
    maxStack: 1,
    cor: '#94a3b8',
    material: 'Corda e ferro',
    descricao: 'Lança o gancho até 10 tiles à frente e trava no tile para subir segurando W (consome ao chegar ao topo).',
  },
  barco: {
    id: 'barco',
    nome: 'Barco',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 110,
    peso: 6.5,
    maxStack: 1,
    cor: '#8c5a32',
    material: 'Tábuas, corda e resina',
    descricao: 'Ao usar, entra/sai do modo navegação: desloca rápido na água e melhora a pesca em água funda.',
  },
  sela: {
    id: 'sela',
    nome: 'Sela',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 68,
    peso: 2.5,
    maxStack: 1,
    cor: '#7c4d2b',
    material: 'Couro e cobre',
    descricao: 'Coloque em um cavalo amarrado e alimentado com maçãs por 3 dias para torná-lo sua montaria (+45% velocidade e corrida sem gastar energia, mas não sobe escadas em barrancos).',
  },
  // === INGREDIENTES NOVOS (8 ausentes) ===
  maca_silvestre: {
    id: 'maca_silvestre',
    nome: 'Maçã silvestre',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 5,
    peso: 0.2,
    maxStack: 20,
    cor: '#dc2626',
    fomeAlivio: 14,
    descricao: 'Fruta ácida de árvores frutíferas da floresta e planície. Fome -14.',
  },
  banana_selvagem: {
    id: 'banana_selvagem',
    nome: 'Banana selvagem',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 6,
    peso: 0.2,
    maxStack: 20,
    cor: '#facc15',
    fomeAlivio: 15,
    energiaRestaura: 6,
    descricao: 'Fruta doce de regiões tropicais e bambu. Fome -15; Energia +6.',
  },
  coco: {
    id: 'coco',
    nome: 'Coco',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 8,
    peso: 0.8,
    maxStack: 20,
    cor: '#854d0e',
    fomeAlivio: 12,
    energiaRestaura: 10,
    descricao: 'Fruto de palmeiras tropicais cheio de água refrescante. Fome -12; Energia +10.',
  },
  noz: {
    id: 'noz',
    nome: 'Noz',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 5,
    peso: 0.1,
    maxStack: 20,
    cor: '#92400e',
    fomeAlivio: 8,
    energiaRestaura: 4,
    descricao: 'Semente oleaginosa obtida ao derrubar árvores comuns. Fome -8; Energia +4.',
  },
  fruta_cacto: {
    id: 'fruta_cacto',
    nome: 'Fruta de cacto',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 7,
    peso: 0.2,
    maxStack: 20,
    cor: '#ec4899',
    fomeAlivio: 8,
    energiaRestaura: 8,
    descricao: 'Polpa suculenta colhida de cactos do deserto. Fome -8; Energia +8.',
  },
  hortela: {
    id: 'hortela',
    nome: 'Hortelã',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 4,
    peso: 0.05,
    maxStack: 20,
    cor: '#22c55e',
    energiaRestaura: 6,
    descricao: 'Erva aromática encontrada nas margens de água. Energia +6.',
  },
  ovo: {
    id: 'ovo',
    nome: 'Ovo',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 5,
    peso: 0.1,
    maxStack: 20,
    cor: '#fef3c7',
    descricao: 'Obtido de pombos e galinhas. Precisa ser cozinhado.',
  },
  leite: {
    id: 'leite',
    nome: 'Leite',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 8,
    peso: 0.5,
    maxStack: 20,
    cor: '#f8fafc',
    fomeAlivio: 10,
    vidaRestaura: 3,
    descricao: 'Leite fresco obtido de vacas com tigela de madeira. Fome -10; Vida +3.',
  },
  // === ESTAÇÃO: BARRIL DE FERMENTAÇÃO ===
  barril_fermentacao: {
    id: 'barril_fermentacao',
    nome: 'Barril de Fermentação',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 65,
    peso: 4,
    maxStack: 10,
    cor: '#7c4d2b',
    descricao: 'Estação para fermentar vinhos, hidromel e sidra. Desbloqueia a aba Fermentação na Bancada Culinária.',
  },
  // === CULINÁRIA NOVA (33 pratos e bebidas) ===
  ensopado_viajante: {
    id: 'ensopado_viajante',
    nome: 'Ensopado do Viajante',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 32,
    peso: 0.5,
    maxStack: 20,
    cor: '#b45309',
    fomeAlivio: 70,
    energiaRestaura: 40,
    vidaRestaura: 14,
    descricao: 'Fome -70; Energia +40; Vida +14. Fome cai 30% mais devagar por 10 min.',
  },
  caldo_ossos: {
    id: 'caldo_ossos',
    nome: 'Caldo de Ossos',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 32,
    peso: 0.45,
    maxStack: 20,
    cor: '#d6d3d1',
    fomeAlivio: 40,
    energiaRestaura: 20,
    vidaRestaura: 18,
    descricao: 'Fome -40; Energia +20; Vida +18. Regenera 1 de vida a cada 10s por 4 min.',
  },
  peixe_folha_hortela: {
    id: 'peixe_folha_hortela',
    nome: 'Peixe na Folha com Hortelã',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 24,
    peso: 0.35,
    maxStack: 20,
    cor: '#14b8a6',
    fomeAlivio: 40,
    energiaRestaura: 30,
    vidaRestaura: 4,
    descricao: 'Fome -40; Energia +30; Vida +4. 2× regeneração de energia por 1 min.',
  },
  carne_defumada_trilha: {
    id: 'carne_defumada_trilha',
    nome: 'Carne Defumada de Trilha',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 22,
    peso: 0.15,
    maxStack: 20,
    cor: '#7f1d1d',
    fomeAlivio: 45,
    energiaRestaura: 15,
    descricao: 'Fome -45; Energia +15. Ração nutritiva ideal para viagens longas.',
  },
  cha_amora_azul: {
    id: 'cha_amora_azul',
    nome: 'Chá Quente de Amora Azul',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 24,
    peso: 0.35,
    maxStack: 20,
    cor: '#3b82f6',
    fomeAlivio: 20,
    energiaRestaura: 35,
    vidaRestaura: 8,
    descricao: 'Fome -20; Energia +35; Vida +8. Proteção contra o frio por 7 min.',
  },
  pao_nozes: {
    id: 'pao_nozes',
    nome: 'Pão de Nozes',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 28,
    peso: 0.35,
    maxStack: 20,
    cor: '#a16207',
    fomeAlivio: 45,
    energiaRestaura: 25,
    vidaRestaura: 4,
    descricao: 'Fome -45; Energia +25; Vida +4. Pão nutritivo e revigorante.',
  },
  espetinho_cacador: {
    id: 'espetinho_cacador',
    nome: 'Espetinho do Caçador',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 26,
    peso: 0.35,
    maxStack: 20,
    cor: '#c2410c',
    fomeAlivio: 40,
    energiaRestaura: 28,
    vidaRestaura: 3,
    descricao: 'Fome -40; Energia +28; Vida +3. +2 de dano por 3 min.',
  },
  omelete_explorador: {
    id: 'omelete_explorador',
    nome: 'Omelete do Explorador',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 24,
    peso: 0.3,
    maxStack: 20,
    cor: '#eab308',
    fomeAlivio: 35,
    energiaRestaura: 30,
    vidaRestaura: 5,
    descricao: 'Fome -35; Energia +30; Vida +5. +15% velocidade ao andar por 3 min.',
  },
  arroz_coco: {
    id: 'arroz_coco',
    nome: 'Arroz no Coco',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 28,
    peso: 0.5,
    maxStack: 20,
    cor: '#fef9c3',
    fomeAlivio: 55,
    energiaRestaura: 50,
    vidaRestaura: 8,
    descricao: 'Fome -55; Energia +50; Vida +8. -30% energia ao atacar por 6 min.',
  },
  feijoada_javali: {
    id: 'feijoada_javali',
    nome: 'Feijoada de Javali',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 44,
    peso: 0.6,
    maxStack: 20,
    cor: '#44403c',
    fomeAlivio: 85,
    energiaRestaura: 25,
    vidaRestaura: 16,
    descricao: 'Fome -85; Energia +25; Vida +16. +5 de proteção por 8 min.',
  },
  nectar_pescador: {
    id: 'nectar_pescador',
    nome: 'Néctar do Pescador',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 36,
    peso: 0.4,
    maxStack: 20,
    cor: '#f59e0b',
    fomeAlivio: 25,
    energiaRestaura: 45,
    vidaRestaura: 8,
    descricao: 'Fome -25; Energia +45; Vida +8. Chance inicial de pesca 25% por 4 min.',
  },
  geleia_dourada: {
    id: 'geleia_dourada',
    nome: 'Geleia Dourada',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 58,
    peso: 0.4,
    maxStack: 20,
    cor: '#fbbf24',
    fomeAlivio: 40,
    energiaRestaura: 70,
    vidaRestaura: 15,
    descricao: 'Fome -40; Energia +70; Vida +15. Energia não é gasta por 45s.',
  },
  sopa_lumina: {
    id: 'sopa_lumina',
    nome: 'Sopa Lumina',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 38,
    peso: 0.45,
    maxStack: 20,
    cor: '#67e8f9',
    fomeAlivio: 40,
    energiaRestaura: 30,
    vidaRestaura: 8,
    descricao: 'Fome -40; Energia +30; Vida +8. Seu personagem emite luz por 7 min.',
  },
  cha_lua: {
    id: 'cha_lua',
    nome: 'Chá da Lua',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 40,
    peso: 0.35,
    maxStack: 20,
    cor: '#c4b5fd',
    fomeAlivio: 15,
    energiaRestaura: 35,
    vidaRestaura: 12,
    descricao: 'Fome -15; Energia +35; Vida +12. Revela segredos e rastros ocultos por 5 min.',
  },
  torta_veu_sombrio: {
    id: 'torta_veu_sombrio',
    nome: 'Torta do Véu Sombrio',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 42,
    peso: 0.4,
    maxStack: 20,
    cor: '#581c87',
    fomeAlivio: 40,
    energiaRestaura: 20,
    descricao: 'Fome -40; Energia +20; Vida -5. Monstros demoram a notar você por 2 min.',
  },
  elixir_fragmento: {
    id: 'elixir_fragmento',
    nome: 'Elixir do Fragmento',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 85,
    peso: 0.4,
    maxStack: 20,
    cor: '#7e22ce',
    energiaRestaura: 65,
    descricao: 'Energia +65; Vida -10. 2× dano por 1:30; depois zera a energia.',
  },
  antidoto_amora_branca: {
    id: 'antidoto_amora_branca',
    nome: 'Antídoto de Amora Branca',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 38,
    peso: 0.35,
    maxStack: 20,
    cor: '#e2e8f0',
    fomeAlivio: 20,
    energiaRestaura: 20,
    vidaRestaura: 25,
    descricao: 'Fome -20; Energia +20; Vida +25. Remove a corrupção do Cristal e o veneno.',
  },
  vitamina_construtor: {
    id: 'vitamina_construtor',
    nome: 'Vitamina do Construtor',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 36,
    peso: 0.45,
    maxStack: 20,
    cor: '#fde047',
    fomeAlivio: 50,
    energiaRestaura: 60,
    vidaRestaura: 10,
    descricao: 'Fome -50; Energia +60; Vida +10. -50% energia ao construir e cortar madeira por 7 min.',
  },
  pure_abobora: {
    id: 'pure_abobora',
    nome: 'Purê de Abóbora',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 36,
    peso: 0.5,
    maxStack: 20,
    cor: '#f97316',
    fomeAlivio: 65,
    energiaRestaura: 30,
    vidaRestaura: 12,
    descricao: 'Fome -65; Energia +30; Vida +12. Purê cremoso e nutritivo.',
  },
  salada_minerador: {
    id: 'salada_minerador',
    nome: 'Salada do Minerador',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 34,
    peso: 0.4,
    maxStack: 20,
    cor: '#be123c',
    fomeAlivio: 40,
    energiaRestaura: 45,
    vidaRestaura: 8,
    descricao: 'Fome -40; Energia +45; Vida +8. 20% de chance de minério extra por 6 min.',
  },
  torta_maca_noz: {
    id: 'torta_maca_noz',
    nome: 'Torta de Maçã e Noz',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 34,
    peso: 0.45,
    maxStack: 20,
    cor: '#b45309',
    fomeAlivio: 50,
    energiaRestaura: 35,
    vidaRestaura: 5,
    descricao: 'Fome -50; Energia +35; Vida +5. Ferramentas gastam 25% menos durabilidade por 5 min.',
  },
  vinho_amora: {
    id: 'vinho_amora',
    nome: 'Vinho de Amora',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 34,
    peso: 0.45,
    maxStack: 20,
    cor: '#9f1239',
    fomeAlivio: 5,
    energiaRestaura: 35,
    descricao: 'Fome -5; Energia +35. +2 de proteção por 4 min.',
  },
  vinho_amora_azul: {
    id: 'vinho_amora_azul',
    nome: 'Vinho de Amora Azul',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 38,
    peso: 0.45,
    maxStack: 20,
    cor: '#1d4ed8',
    fomeAlivio: 5,
    energiaRestaura: 30,
    descricao: 'Fome -5; Energia +30. Proteção contra o frio por 8 min.',
  },
  vinho_dourado: {
    id: 'vinho_dourado',
    nome: 'Vinho Dourado',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 112,
    peso: 0.45,
    maxStack: 20,
    cor: '#f59e0b',
    fomeAlivio: 20,
    energiaRestaura: 80,
    vidaRestaura: 15,
    descricao: 'Fome -20; Energia +80; Vida +15. 20% chance de item raro na coleta por 8 min.',
  },
  vinho_sombrio: {
    id: 'vinho_sombrio',
    nome: 'Vinho Sombrio',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 72,
    peso: 0.45,
    maxStack: 20,
    cor: '#4c1d95',
    fomeAlivio: 15,
    energiaRestaura: 50,
    descricao: 'Fome -15; Energia +50; Vida -6. +6 de dano por 4 min.',
  },
  vinho_lua: {
    id: 'vinho_lua',
    nome: 'Vinho da Lua',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 64,
    peso: 0.45,
    maxStack: 20,
    cor: '#a78bfa',
    fomeAlivio: 15,
    energiaRestaura: 45,
    vidaRestaura: 12,
    descricao: 'Fome -15; Energia +45; Vida +12. Visão noturna aprimorada por 8 min.',
  },
  hidromel: {
    id: 'hidromel',
    nome: 'Hidromel',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 40,
    peso: 0.45,
    maxStack: 20,
    cor: '#d97706',
    fomeAlivio: 10,
    energiaRestaura: 40,
    vidaRestaura: 5,
    descricao: 'Fome -10; Energia +40; Vida +5. 2× regeneração de energia por 2 min.',
  },
  sidra_maca: {
    id: 'sidra_maca',
    nome: 'Sidra de Maçã',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 32,
    peso: 0.45,
    maxStack: 20,
    cor: '#ea580c',
    fomeAlivio: 15,
    energiaRestaura: 35,
    vidaRestaura: 2,
    descricao: 'Fome -15; Energia +35; Vida +2. +15% velocidade ao andar por 3 min.',
  },
  suco_coco_banana: {
    id: 'suco_coco_banana',
    nome: 'Suco de Coco e Banana',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 26,
    peso: 0.4,
    maxStack: 20,
    cor: '#fef08a',
    fomeAlivio: 45,
    energiaRestaura: 55,
    vidaRestaura: 8,
    descricao: 'Fome -45; Energia +55; Vida +8. -30% energia ao correr e coletar por 5 min.',
  },
  refresco_cacto_hortela: {
    id: 'refresco_cacto_hortela',
    nome: 'Refresco de Cacto com Hortelã',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 36,
    peso: 0.4,
    maxStack: 20,
    cor: '#34d399',
    fomeAlivio: 25,
    energiaRestaura: 50,
    vidaRestaura: 8,
    descricao: 'Fome -25; Energia +50; Vida +8. Proteção contra o calor por 10 min.',
  },
  compota_maca: {
    id: 'compota_maca',
    nome: 'Compota de Maçã',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 38,
    peso: 0.4,
    maxStack: 20,
    cor: '#fb7185',
    fomeAlivio: 55,
    energiaRestaura: 40,
    vidaRestaura: 12,
    descricao: 'Fome -55; Energia +40; Vida +12. Regenera 1 de vida a cada 10s por 4 min.',
  },
  banana_assada_mel: {
    id: 'banana_assada_mel',
    nome: 'Banana Assada com Mel',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 24,
    peso: 0.25,
    maxStack: 20,
    cor: '#f59e0b',
    fomeAlivio: 30,
    energiaRestaura: 30,
    vidaRestaura: 2,
    descricao: 'Fome -30; Energia +30; Vida +2.',
  },
  torta_tres_amoras: {
    id: 'torta_tres_amoras',
    nome: 'Torta de Três Amoras',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 36,
    peso: 0.45,
    maxStack: 20,
    cor: '#a855f7',
    fomeAlivio: 55,
    energiaRestaura: 35,
    vidaRestaura: 6,
    descricao: 'Fome -55; Energia +35; Vida +6. +10 de energia máxima por 6 min.',
  },
  // === DROPS DE MONSTROS (18 novos) ===
  mandibula: {
    id: 'mandibula',
    nome: 'Mandíbula de Formiga',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 14,
    peso: 0.2,
    maxStack: 99,
    cor: '#92400e',
    descricao: 'Drop de Formiga Gigante. Usada para fabricar a Foice de Mandíbula.',
  },
  nucleo_azul: {
    id: 'nucleo_azul',
    nome: 'Núcleo Azul',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 30,
    peso: 0.2,
    maxStack: 99,
    cor: '#38bdf8',
    descricao: 'Núcleo luminescente de Slime Azul. Usado na Lanterna Azul.',
  },
  presa_javali: {
    id: 'presa_javali',
    nome: 'Presa de Javali',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 16,
    peso: 0.25,
    maxStack: 99,
    cor: '#fef3c7',
    descricao: 'Drop de Javali. Usada na Lança de Presas.',
  },
  banha: {
    id: 'banha',
    nome: 'Banha',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 8,
    peso: 0.2,
    maxStack: 99,
    cor: '#fde68a',
    descricao: 'Gordura de Javali. Usada para fabricar Tocha de Banha.',
  },
  sucata_goblin: {
    id: 'sucata_goblin',
    nome: 'Sucata Goblin',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 6,
    peso: 0.3,
    maxStack: 99,
    cor: '#78716c',
    descricao: 'Metal enferrujado de Goblin. Recicle 4 + carvão na Forja de Cobre.',
  },
  amuleto_congelado: {
    id: 'amuleto_congelado',
    nome: 'Amuleto Congelado',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 28,
    peso: 0.15,
    maxStack: 20,
    cor: '#7dd3fc',
    descricao: 'Relíquia gelada de Goblin da Neve. Usada no Amuleto do Inverno.',
  },
  dente_crocodilo: {
    id: 'dente_crocodilo',
    nome: 'Dente de Crocodilo',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 18,
    peso: 0.15,
    maxStack: 99,
    cor: '#f5f5f4',
    descricao: 'Drop de Crocodilo. Usado na Adaga de Dentes.',
  },
  espinho_gigante: {
    id: 'espinho_gigante',
    nome: 'Espinho Gigante',
    categoria: 'recurso',
    categoriaEconomia: 'madeira',
    valorBase: 10,
    peso: 0.15,
    maxStack: 99,
    cor: '#65a30d',
    descricao: 'Drop de Cacto Corcunda. Usado em Flechas Perfurantes e Cercas de Espinhos.',
  },
  flor_cacto: {
    id: 'flor_cacto',
    nome: 'Flor do Cacto',
    categoria: 'recurso',
    categoriaEconomia: 'alimento',
    valorBase: 20,
    peso: 0.1,
    maxStack: 99,
    cor: '#f472b6',
    descricao: 'Flor rara de Cacto Corcunda. Usada no Perfume do Deserto.',
  },
  garra_harpia: {
    id: 'garra_harpia',
    nome: 'Garra de Harpia',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 22,
    peso: 0.2,
    maxStack: 99,
    cor: '#a8a29e',
    descricao: 'Drop de Harpia. Usada no Arco de Harpia.',
  },
  pelagem_branca: {
    id: 'pelagem_branca',
    nome: 'Pelagem Branca',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 18,
    peso: 0.35,
    maxStack: 99,
    cor: '#e2e8f0',
    descricao: 'Drop de Monstro das Neves. Usada no Manto de Neve.',
  },
  pele_troll: {
    id: 'pele_troll',
    nome: 'Pele de Troll',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 26,
    peso: 0.6,
    maxStack: 99,
    cor: '#4d7c0f',
    descricao: 'Pele grossa de Troll. Usada na Mochila de Troll.',
  },
  chave_enferrujada: {
    id: 'chave_enferrujada',
    nome: 'Chave Enferrujada',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 24,
    peso: 0.1,
    maxStack: 20,
    cor: '#78350f',
    descricao: 'Drop raro de Esqueleto. Restaure na Forja de Cobre.',
  },
  cranio: {
    id: 'cranio',
    nome: 'Crânio',
    categoria: 'recurso',
    categoriaEconomia: 'pedra',
    valorBase: 18,
    peso: 0.5,
    maxStack: 20,
    cor: '#e7e5e4',
    descricao: 'Drop de Esqueleto. Usado no Totem de Ossos.',
  },
  pele_lobo: {
    id: 'pele_lobo',
    nome: 'Pele de Lobo',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 16,
    peso: 0.4,
    maxStack: 99,
    cor: '#64748b',
    descricao: 'Drop de Lobo. Usada na Cama de Peles.',
  },
  fragmento_mapa: {
    id: 'fragmento_mapa',
    nome: 'Fragmento de Mapa',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 20,
    peso: 0.05,
    maxStack: 20,
    cor: '#d6c39c',
    descricao: 'Drop de Ladra. Junte 4 manualmente para formar o Mapa do Tesouro.',
  },
  gazua: {
    id: 'gazua',
    nome: 'Gazua',
    categoria: 'recurso',
    categoriaEconomia: 'minerio',
    valorBase: 14,
    peso: 0.1,
    maxStack: 20,
    cor: '#94a3b8',
    descricao: 'Drop de Ladra. Usada no Kit de Arrombamento.',
  },
  lodo_negro: {
    id: 'lodo_negro',
    nome: 'Lodo Negro',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 12,
    peso: 0.25,
    maxStack: 99,
    cor: '#1e1b4b',
    descricao: 'Drop de Gosma Sombria. Usado na Armadilha Pegajosa.',
  },
  // === FABRICAÇÃO MONSTROS (32 novos) ===
  armadura_quitina: {
    id: 'armadura_quitina',
    nome: 'Armadura de Quitina',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'armadura',
    valorBase: 95,
    peso: 1.8,
    maxStack: 1,
    cor: '#92400e',
    protecaoBonus: 8,
    durabilidadeMax: 160,
    descricao: 'Armadura leve de carapaça (+8 proteção).',
  },
  foice_mandibula: {
    id: 'foice_mandibula',
    nome: 'Foice de Mandíbula',
    categoria: 'equipamento',
    categoriaEconomia: 'ferramenta',
    slotEquip: 'arma',
    tipoFerramenta: 'foice',
    tierFerramenta: 2,
    multiplicadorColeta: 2,
    valorBase: 72,
    peso: 0.9,
    maxStack: 1,
    cor: '#b45309',
    danoBonus: 6,
    durabilidadeMax: 140,
    descricao: 'Foice orgânica: colheita 2× e +6 de dano.',
  },
  cola_slime: {
    id: 'cola_slime',
    nome: 'Cola de Slime',
    categoria: 'recurso',
    categoriaEconomia: 'couro_fibra',
    valorBase: 22,
    peso: 0.25,
    maxStack: 99,
    cor: '#0ea5e9',
    descricao: 'Adesivo potente para construções reforçadas.',
  },
  lanterna_azul: {
    id: 'lanterna_azul',
    nome: 'Lanterna Azul',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'adorno',
    valorBase: 72,
    peso: 0.6,
    maxStack: 1,
    cor: '#38bdf8',
    descricao: 'Adorno luminoso: emite luz permanente ao redor.',
  },
  lanca_presas: {
    id: 'lanca_presas',
    nome: 'Lança de Presas',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    slotEquip: 'arma',
    valorBase: 64,
    peso: 1.5,
    maxStack: 1,
    cor: '#fde68a',
    danoBonus: 9,
    durabilidadeMax: 140,
    descricao: 'Lança longa feita com presas de javali (+9 dano).',
  },
  tocha_banha: {
    id: 'tocha_banha',
    nome: 'Tocha de Banha',
    categoria: 'consumivel',
    categoriaEconomia: 'ferramenta',
    valorBase: 18,
    peso: 0.3,
    maxStack: 20,
    cor: '#f59e0b',
    descricao: 'Use para acender uma luz forte que dura 10 minutos.',
  },
  amuleto_inverno: {
    id: 'amuleto_inverno',
    nome: 'Amuleto do Inverno',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'adorno',
    valorBase: 40,
    peso: 0.2,
    maxStack: 1,
    cor: '#7dd3fc',
    descricao: 'Adorno gélido: protege contra frio intenso.',
  },
  escudo_escamas: {
    id: 'escudo_escamas',
    nome: 'Escudo de Escamas',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'escudo',
    valorBase: 118,
    peso: 2.2,
    maxStack: 1,
    cor: '#15803d',
    protecaoBonus: 11,
    durabilidadeMax: 180,
    descricao: 'Escudo reforçado com escamas de crocodilo (+11 proteção).',
  },
  adaga_dentes: {
    id: 'adaga_dentes',
    nome: 'Adaga de Dentes',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    slotEquip: 'arma',
    valorBase: 90,
    peso: 0.6,
    maxStack: 1,
    cor: '#f5f5f4',
    danoBonus: 7,
    durabilidadeMax: 140,
    descricao: 'Adaga leve e rápida (+7 dano).',
  },
  flecha_perfurante: {
    id: 'flecha_perfurante',
    nome: 'Flecha Perfurante',
    categoria: 'recurso',
    categoriaEconomia: 'arma',
    valorBase: 3,
    peso: 0.05,
    maxStack: 99,
    cor: '#84cc16',
    descricao: 'Munição reforçada com espinho gigante (+3 dano na flecha).',
  },
  perfume_deserto: {
    id: 'perfume_deserto',
    nome: 'Perfume do Deserto',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 48,
    peso: 0.3,
    maxStack: 20,
    cor: '#f472b6',
    descricao: 'Use para obter proteção contra o calor por 8 minutos.',
  },
  arco_harpia: {
    id: 'arco_harpia',
    nome: 'Arco de Harpia',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    slotEquip: 'arma',
    valorBase: 90,
    peso: 1.1,
    maxStack: 1,
    cor: '#cbd5e1',
    danoBonus: 9,
    durabilidadeMax: 160,
    descricao: 'Arco ágil com garras de harpia (+9 dano, puxada rápida).',
  },
  botas_vento: {
    id: 'botas_vento',
    nome: 'Botas do Vento',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'botas',
    valorBase: 132,
    peso: 0.6,
    maxStack: 1,
    cor: '#fbbf24',
    protecaoBonus: 3,
    durabilidadeMax: 160,
    descricao: 'Botas emplumadas: +15% de velocidade e +3 proteção.',
  },
  caixa_fria: {
    id: 'caixa_fria',
    nome: 'Caixa Fria',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 112,
    peso: 3.5,
    maxStack: 5,
    cor: '#38bdf8',
    descricao: 'Recipiente refrigerado que conserva comida fresca.',
  },
  manto_neve: {
    id: 'manto_neve',
    nome: 'Manto de Neve',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'armadura',
    valorBase: 120,
    peso: 2.0,
    maxStack: 1,
    cor: '#f1f5f9',
    protecaoBonus: 7,
    durabilidadeMax: 160,
    descricao: 'Armadura forrada de pelagem branca (+7 proteção e protege do frio).',
  },
  flecha_envenenada: {
    id: 'flecha_envenenada',
    nome: 'Flecha Envenenada',
    categoria: 'recurso',
    categoriaEconomia: 'arma',
    valorBase: 7,
    peso: 0.05,
    maxStack: 99,
    cor: '#65a30d',
    descricao: 'Flecha banhada em glândula venenosa (veneno por 5s).',
  },
  curativo_musgo: {
    id: 'curativo_musgo',
    nome: 'Curativo de Musgo',
    categoria: 'consumivel',
    categoriaEconomia: 'alimento',
    valorBase: 32,
    peso: 0.15,
    maxStack: 20,
    cor: '#4ade80',
    vidaRestaura: 25,
    descricao: 'Restaura +25 de vida imediatamente.',
  },
  mochila_troll: {
    id: 'mochila_troll',
    nome: 'Mochila de Troll',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'mochila',
    slotsTotal: 24,
    slotsBonus: 14,
    cargaBonus: 50,
    valorBase: 160,
    peso: 1.5,
    maxStack: 1,
    cor: '#4d7c0f',
    descricao: 'Mochila ultra-resistente (+24 espaços na mochila).',
  },
  chave_restaurada: {
    id: 'chave_restaurada',
    nome: 'Chave Restaurada',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 64,
    peso: 0.15,
    maxStack: 10,
    cor: '#f59e0b',
    descricao: 'Chave forjada com cobre. Abre baús de ruínas.',
  },
  totem_ossos: {
    id: 'totem_ossos',
    nome: 'Totem de Ossos',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 76,
    peso: 2.5,
    maxStack: 5,
    cor: '#e7e5e4',
    descricao: 'Afasta lobos da base num raio de 10 tiles.',
  },
  colar_cacador: {
    id: 'colar_cacador',
    nome: 'Colar do Caçador',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'adorno',
    valorBase: 60,
    peso: 0.15,
    maxStack: 1,
    cor: '#f87171',
    descricao: 'Adorno feito com presas de lobo (+3 de dano).',
  },
  cama_peles: {
    id: 'cama_peles',
    nome: 'Cama de Peles',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 98,
    peso: 3.0,
    maxStack: 5,
    cor: '#94a3b8',
    descricao: 'Dormir com ela garante energia máxima restaurada.',
  },
  mapa_tesouro: {
    id: 'mapa_tesouro',
    nome: 'Mapa do Tesouro',
    categoria: 'consumivel',
    categoriaEconomia: 'ferramenta',
    valorBase: 100,
    peso: 0.1,
    maxStack: 5,
    cor: '#eab308',
    descricao: 'Use para revelar um tesouro escondido no mapa.',
  },
  kit_arrombamento: {
    id: 'kit_arrombamento',
    nome: 'Kit de Arrombamento',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 58,
    peso: 0.35,
    maxStack: 10,
    cor: '#64748b',
    descricao: 'Ferramentas discretas capazes de abrir baús comuns trancados.',
  },
  lanterna_sombria: {
    id: 'lanterna_sombria',
    nome: 'Lanterna Sombria',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'adorno',
    valorBase: 145,
    peso: 0.7,
    maxStack: 1,
    cor: '#6366f1',
    descricao: 'Adorno arcano: luz suave e revela inimigos/rastros no mapa.',
  },
  armadilha_pegajosa: {
    id: 'armadilha_pegajosa',
    nome: 'Armadilha Pegajosa',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 56,
    peso: 1.4,
    maxStack: 20,
    cor: '#312e81',
    descricao: 'Armadilha de lodo que desacelera inimigos.',
  },
  grimorio_sombrio: {
    id: 'grimorio_sombrio',
    nome: 'Grimório Sombrio',
    categoria: 'recurso',
    categoriaEconomia: 'ferramenta',
    valorBase: 150,
    peso: 0.8,
    maxStack: 1,
    cor: '#581c87',
    descricao: 'Reúne páginas de bruxa e libera segredos mágicos e história.',
  },
  bola_cristal: {
    id: 'bola_cristal',
    nome: 'Bola de Cristal',
    categoria: 'consumivel',
    categoriaEconomia: 'ferramenta',
    valorBase: 130,
    peso: 0.6,
    maxStack: 1,
    cor: '#c084fc',
    descricao: 'Use para localizar e marcar o Cristal Sombrio no mapa.',
  },
  capa_lunar: {
    id: 'capa_lunar',
    nome: 'Capa Lunar',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'armadura',
    valorBase: 158,
    peso: 1.2,
    maxStack: 1,
    cor: '#6366f1',
    protecaoBonus: 5,
    durabilidadeMax: 180,
    descricao: 'Concede furtividade durante a noite (+5 proteção).',
  },
  manoplas_garras: {
    id: 'manoplas_garras',
    nome: 'Manoplas de Garras',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    slotEquip: 'arma',
    valorBase: 162,
    peso: 0.9,
    maxStack: 1,
    cor: '#d1d5db',
    danoBonus: 12,
    durabilidadeMax: 180,
    descricao: 'Garras de ferro extremamente rápidas (+12 dano).',
  },
  espada_lunar: {
    id: 'espada_lunar',
    nome: 'Espada Lunar',
    categoria: 'equipamento',
    categoriaEconomia: 'arma',
    slotEquip: 'arma',
    valorBase: 260,
    peso: 1.7,
    maxStack: 1,
    cor: '#e0e7ff',
    danoBonus: 18,
    durabilidadeMax: 240,
    descricao: 'Lâmina lendária de prata (+18 dano; dobra à noite!).',
  },
  talisma_ancestral: {
    id: 'talisma_ancestral',
    nome: 'Talismã Ancestral',
    categoria: 'equipamento',
    categoriaEconomia: 'equipamento',
    slotEquip: 'adorno',
    valorBase: 220,
    peso: 0.2,
    maxStack: 1,
    cor: '#facc15',
    descricao: 'Adorno ancestral: +20 de vida máxima.',
  },
  // === CONSTRUÇÕES (11 novas) ===
  bancada_alquimia: {
    id: 'bancada_alquimia',
    nome: 'Bancada de Alquimia',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 90,
    peso: 4.5,
    maxStack: 5,
    cor: '#10b981',
    descricao: 'Estação de poções e frascos (aba Alquimia na Bancada Culinária).',
  },
  bancada_magia: {
    id: 'bancada_magia',
    nome: 'Bancada de Magia',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 135,
    peso: 5.0,
    maxStack: 5,
    cor: '#8b5cf6',
    descricao: 'Desbloqueia Altar Lunar e Obelisco de Retorno na aba Magia.',
  },
  coletor_agua: {
    id: 'coletor_agua',
    nome: 'Coletor de Água',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 48,
    peso: 3.0,
    maxStack: 5,
    cor: '#0ea5e9',
    descricao: 'Gera água diariamente para poções e receitas.',
  },
  colmeia: {
    id: 'colmeia',
    nome: 'Colmeia',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 64,
    peso: 3.0,
    maxStack: 5,
    cor: '#f59e0b',
    descricao: 'Produz 1 mel silvestre por dia automaticamente (ao amanhecer).',
  },
  galinheiro: {
    id: 'galinheiro',
    nome: 'Galinheiro',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 86,
    peso: 4.5,
    maxStack: 5,
    cor: '#d97706',
    descricao: 'Produz 1 ovo por dia automaticamente (ao amanhecer).',
  },
  cerca_espinhos: {
    id: 'cerca_espinhos',
    nome: 'Cerca de Espinhos',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 28,
    peso: 1.5,
    maxStack: 20,
    cor: '#4d7c0f',
    descricao: 'Barreira defensiva que bloqueia e fere quem encosta.',
  },
  torre_vigia: {
    id: 'torre_vigia',
    nome: 'Torre de Vigia',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 140,
    peso: 8.0,
    maxStack: 2,
    cor: '#92400e',
    descricao: 'Estrutura de defesa que amplia a visão e o mapa.',
  },
  braseiro: {
    id: 'braseiro',
    nome: 'Braseiro',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 66,
    peso: 3.5,
    maxStack: 10,
    cor: '#ea580c',
    descricao: 'Fornece luz e calor por 24 horas.',
  },
  altar_lunar: {
    id: 'altar_lunar',
    nome: 'Altar Lunar',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 165,
    peso: 6.0,
    maxStack: 2,
    cor: '#c4b5fd',
    descricao: 'À noite, recarrega todos os feitiços 2× mais rápido.',
  },
  obelisco_retorno: {
    id: 'obelisco_retorno',
    nome: 'Obelisco de Retorno',
    categoria: 'consumivel',
    categoriaEconomia: 'construcao',
    valorBase: 185,
    peso: 7.0,
    maxStack: 2,
    cor: '#38bdf8',
    descricao: 'Use para retornar rapidamente até a vila/base (1 uso por obelisco).',
  },
  mesa_cartografia: {
    id: 'mesa_cartografia',
    nome: 'Mesa de Cartografia',
    categoria: 'recurso',
    categoriaEconomia: 'construcao',
    valorBase: 74,
    peso: 3.5,
    maxStack: 5,
    cor: '#ca8a04',
    descricao: 'Junta fragmentos e auxilia a marcar locais no mapa.',
  },
};

export function criarSlotEquipamento(itemId: TipoItemId): SlotInventario {
  const def = CATALOGO_ITENS[itemId];
  return {
    itemId,
    quantidade: 1,
    durabilidade: def.durabilidadeMax,
  };
}

/**
 * Baú inicial colocado no chão próximo ao acampamento (inicia vazio).
 */
export function criarBauTesteInicial(): Array<SlotInventario | null> {
  return Array.from({ length: SLOTS_BAU_TESTE }, () => null);
}

/** Garante que qualquer baú carregado de saves antigos tenha ao menos SLOTS_BAU_TESTE (24) espaços. */
export function normalizarSlotsBau(
  slots: ReadonlyArray<SlotInventario | null>,
): Array<SlotInventario | null> {
  if (slots.length >= SLOTS_BAU_TESTE) return slots.slice();
  return [
    ...slots,
    ...Array.from({ length: SLOTS_BAU_TESTE - slots.length }, () => null),
  ];
}

export function bauEstaVazio(bau: ReadonlyArray<SlotInventario | null>): boolean {
  for (let i = 0; i < bau.length; i++) {
    if (bau[i] !== null) return false;
  }
  return true;
}

export function normalizarConsumiveisBarraQtd(
  inv: Pick<EstadoInventario, 'consumiveisBarra' | 'consumiveisBarraQtd'>,
): [number, number, number, number] {
  return [0, 1, 2, 3].map((i) =>
    inv.consumiveisBarra[i] ? Math.max(0, Math.floor(inv.consumiveisBarraQtd?.[i] ?? 0)) : 0,
  ) as [number, number, number, number];
}

export function obterQtdConsumivelBarra(
  inv: Pick<EstadoInventario, 'consumiveisBarra' | 'consumiveisBarraQtd'>,
  idx: 0 | 1 | 2 | 3,
): number {
  if (!inv.consumiveisBarra[idx]) return 0;
  return Math.max(0, Math.floor(inv.consumiveisBarraQtd?.[idx] ?? 0));
}

export function normalizarConstrucaoBarraQtd(
  inv: Pick<EstadoInventario, 'construcaoBarra' | 'construcaoBarraQtd'>,
): [number, number, number, number, number] {
  return [0, 1, 2, 3, 4].map((i) =>
    inv.construcaoBarra[i] ? Math.max(0, Math.floor(inv.construcaoBarraQtd?.[i] ?? 0)) : 0,
  ) as [number, number, number, number, number];
}

export function obterQtdConstrucaoBarra(
  inv: Pick<EstadoInventario, 'construcaoBarra' | 'construcaoBarraQtd'>,
  idx: IndiceConstrucao,
): number {
  if (!inv.construcaoBarra[idx]) return 0;
  return Math.max(0, Math.floor(inv.construcaoBarraQtd?.[idx] ?? 0));
}

export function criarEstadoInventarioInicial(): EstadoInventario {
  const mochila: Array<SlotInventario | null> = Array.from(
    { length: SLOTS_MOCHILA_PADRAO },
    () => null,
  );
  // Jogador inicia com 3 pães já equipados no 1º atalho de consumíveis (sem ocupar slot da mochila)
  return {
    mochila,
    equipados: {
      elmo: null,
      adorno: null,
      armadura: null,
      botas: null,
      arma: null,
      escudo: null,
      mochila: null,
      pet: null,
    },
    durabilidadesEquip: {
      elmo: null,
      adorno: null,
      armadura: null,
      botas: null,
      arma: null,
      escudo: null,
      mochila: null,
      pet: null,
    },
    armasAB: [null, null, null, null],
    armasABDur: [null, null, null, null],
    armaAtivaIdx: 0,
    consumiveisBarra: ['pao', null, null, null],
    consumiveisBarraQtd: [3, 0, 0, 0],
    consumivelAtivoIdx: 0,
    construcaoBarra: [null, null, null, null, null],
    construcaoBarraQtd: [0, 0, 0, 0, 0],
    construcaoAtivaIdx: 0,
    fome: 100,
    sono: 100,
  };
}

export function contarItemNaMochila(inv: EstadoInventario, itemId: TipoItemId | null): number {
  if (!itemId) return 0;
  let total = 0;
  for (let i = 0; i < inv.mochila.length; i++) {
    const s = inv.mochila[i];
    if (s && s.itemId === itemId) total += s.quantidade;
  }
  return total;
}

export function calcularSlotsFerramentasMax(inv: Pick<EstadoInventario, 'equipados'>): 2 | 4 {
  return inv.equipados.adorno === 'cinto_equipamentos'
    ? SLOTS_FERRAMENTAS_COM_CINTO
    : SLOTS_FERRAMENTAS_PADRAO;
}

export function calcularPesoTotal(inv: EstadoInventario): number {
  let peso = 0;
  for (let i = 0; i < inv.mochila.length; i++) {
    const s = inv.mochila[i];
    if (!s) continue;
    peso += CATALOGO_ITENS[s.itemId].peso * s.quantidade;
  }
  const chaves = Object.keys(inv.equipados) as SlotEquipamentoId[];
  for (let i = 0; i < chaves.length; i++) {
    const slot = chaves[i];
    const itemId = inv.equipados[slot];
    if (itemId) peso += CATALOGO_ITENS[itemId].peso;
  }
  // Inclui armas/ferramentas reservas nos slots não-ativos da barra de ferramentas
  for (let i = 0; i < inv.armasAB.length; i++) {
    if (i === inv.armaAtivaIdx) continue;
    const armaReserva = inv.armasAB[i];
    if (armaReserva) {
      peso += CATALOGO_ITENS[armaReserva].peso;
    }
  }
  // Inclui consumíveis, construção e feitiços equipados nos menus de atalhos
  for (let i = 0; i < inv.consumiveisBarra.length; i++) {
    const id = inv.consumiveisBarra[i];
    const qtd = obterQtdConsumivelBarra(inv, i as 0 | 1 | 2 | 3);
    if (id && qtd > 0) {
      peso += CATALOGO_ITENS[id].peso * qtd;
    }
  }
  for (let i = 0; i < inv.construcaoBarra.length; i++) {
    const id = inv.construcaoBarra[i];
    const qtd = obterQtdConstrucaoBarra(inv, i as IndiceConstrucao);
    if (id && qtd > 0) {
      peso += CATALOGO_ITENS[id].peso * qtd;
    }
  }
  if (inv.feiticosBarra) {
    for (let i = 0; i < inv.feiticosBarra.length; i++) {
      const id = inv.feiticosBarra[i];
      if (id) peso += CATALOGO_ITENS[id].peso;
    }
  }
  return Math.round(peso * 100) / 100;
}

export function obterArmaAtiva(inv: EstadoInventario): {
  itemId: TipoItemId | null;
  durabilidade: number | null;
} {
  const itemId = inv.armasAB[inv.armaAtivaIdx] ?? inv.equipados.arma;
  const durabilidade =
    inv.armasAB[inv.armaAtivaIdx] !== null && inv.armasAB[inv.armaAtivaIdx] !== undefined
      ? (inv.armasABDur[inv.armaAtivaIdx] ?? null)
      : inv.durabilidadesEquip.arma;
  return { itemId, durabilidade };
}

export function calcularCapacidadeMochila(inv: Pick<EstadoInventario, 'equipados'>): {
  slotsMax: number;
} {
  const bagId = inv.equipados.mochila;
  const defBag = bagId ? CATALOGO_ITENS[bagId] : null;
  const slotsBruto =
    defBag?.slotsTotal !== undefined
      ? Math.max(SLOTS_MOCHILA_PADRAO, defBag.slotsTotal)
      : SLOTS_MOCHILA_PADRAO + (defBag?.slotsBonus ?? 0);
  return {
    slotsMax: Math.min(SLOTS_MOCHILA_MAX, slotsBruto),
  };
}

export function redimensionarMochilaParaEquipados(inv: EstadoInventario): EstadoInventario {
  const { slotsMax } = calcularCapacidadeMochila(inv);
  if (inv.mochila.length === slotsMax) return inv;
  if (inv.mochila.length < slotsMax) {
    const expandida = inv.mochila.slice();
    while (expandida.length < slotsMax) expandida.push(null);
    return { ...inv, mochila: expandida };
  }
  // Ao encolher, compacta itens dos slots extras para espaços vazios nos primeiros slotsMax
  const compactada = inv.mochila.slice(0, slotsMax);
  for (let i = slotsMax; i < inv.mochila.length; i++) {
    const s = inv.mochila[i];
    if (!s) continue;
    const vazio = compactada.findIndex((x) => x === null);
    if (vazio >= 0) {
      compactada[vazio] = s;
    } else {
      // Ainda há itens ocupando os slots extras: mantém tamanho atual para nunca perder itens!
      return inv;
    }
  }
  return { ...inv, mochila: compactada };
}

export function calcularAtributosJogador(
  inv: EstadoInventario,
  vida: EstadoVida,
): AtributosJogador {
  const { itemId: armaAtiva } = obterArmaAtiva(inv);
  const danoArma = armaAtiva ? (CATALOGO_ITENS[armaAtiva].danoBonus ?? 0) : 0;

  let protecao = 0;
  const slotsProtecao: SlotEquipamentoId[] = ['elmo', 'adorno', 'armadura', 'botas', 'escudo', 'pet'];
  for (let i = 0; i < slotsProtecao.length; i++) {
    const itemId = inv.equipados[slotsProtecao[i]];
    if (itemId) protecao += CATALOGO_ITENS[itemId].protecaoBonus ?? 0;
  }
  const encantoAtivo = inv.encantosArmas?.[inv.armaAtivaIdx] ?? null;
  if (encantoAtivo === 'encantamento_guardiao') {
    protecao += 4;
  }

  let slotsUsados = 0;
  for (let i = 0; i < inv.mochila.length; i++) {
    if (inv.mochila[i] !== null) slotsUsados++;
  }

  const cap = calcularCapacidadeMochila(inv);
  const efeitosAdorno = obterEfeitosAdorno(inv.equipados.adorno);
  const estaminaMax = Math.round(
    calcularEnergiaMaximaSobrevivencia({ fome: inv.fome, sono: inv.sono }) +
      efeitosAdorno.energiaMaxBonus,
  );
  const vidaMax = Math.max(10, 40 + efeitosAdorno.vidaMaxBonus);

  return {
    vidaTotal: Math.min(calcularVidaTotal(vida), vidaMax),
    vidaMax,
    dano: 1 + danoArma + efeitosAdorno.danoBonusFixo,
    estaminaBase: 100 + efeitosAdorno.energiaMaxBonus,
    estaminaMax,
    fome: Math.round(inv.fome),
    sono: Math.round(inv.sono),
    protecao,
    slotsUsados,
    slotsMax: cap.slotsMax,
  };
}

export function consumirItemAtivo(
  inv: EstadoInventario,
  itemId: TipoItemId,
  opcoes?: { preferirSlotMochila?: number; preferirSlotBarra?: 0 | 1 | 2 | 3; multFome?: number },
): { inv: EstadoInventario; consumiu: boolean; def: DefinicaoItem | null } {
  const def = CATALOGO_ITENS[itemId];
  if (!def || def.categoria !== 'consumivel') {
    return { inv, consumiu: false, def: null };
  }
  const fomeEfetiva = def.fomeAlivio
    ? Math.max(1, Math.round(def.fomeAlivio * (opcoes?.multFome ?? 1)))
    : 0;

  const consumirDaMochila = (slotIdx: number): { inv: EstadoInventario; consumiu: boolean; def: DefinicaoItem | null } | null => {
    const slot = inv.mochila[slotIdx];
    if (!slot || slot.itemId !== itemId || slot.quantidade <= 0) return null;
    const mochila = inv.mochila.slice();
    mochila[slotIdx] = slot.quantidade <= 1 ? null : { ...slot, quantidade: slot.quantidade - 1 };
    return {
      inv: {
        ...inv,
        mochila,
        fome: fomeEfetiva > 0 ? aplicarComidaSobrevivencia({ fome: inv.fome, sono: inv.sono }, fomeEfetiva).fome : inv.fome,
      },
      consumiu: true,
      def,
    };
  };

  const consumirDaBarra = (barIdx: 0 | 1 | 2 | 3): { inv: EstadoInventario; consumiu: boolean; def: DefinicaoItem | null } | null => {
    if (inv.consumiveisBarra[barIdx] !== itemId) return null;
    const qtd = obterQtdConsumivelBarra(inv, barIdx);
    if (qtd <= 0) return null;
    const barra = [...inv.consumiveisBarra] as EstadoInventario['consumiveisBarra'];
    const qtds = normalizarConsumiveisBarraQtd(inv);
    if (qtd <= 1) {
      barra[barIdx] = null;
      qtds[barIdx] = 0;
    } else {
      qtds[barIdx] = qtd - 1;
    }
    return {
      inv: {
        ...inv,
        consumiveisBarra: barra,
        consumiveisBarraQtd: qtds,
        fome: fomeEfetiva > 0 ? aplicarComidaSobrevivencia({ fome: inv.fome, sono: inv.sono }, fomeEfetiva).fome : inv.fome,
      },
      consumiu: true,
      def,
    };
  };

  if (opcoes?.preferirSlotMochila !== undefined) {
    const resM = consumirDaMochila(opcoes.preferirSlotMochila);
    if (resM) return resM;
  }

  const slotBarraAlvo = opcoes?.preferirSlotBarra ?? inv.consumivelAtivoIdx;
  const resAtivo = consumirDaBarra(slotBarraAlvo);
  if (resAtivo) return resAtivo;

  for (let i = 0; i < 4; i++) {
    const resB = consumirDaBarra(i as 0 | 1 | 2 | 3);
    if (resB) return resB;
  }

  const idx = inv.mochila.findIndex((s) => s !== null && s.itemId === itemId && s.quantidade > 0);
  if (idx < 0) return { inv, consumiu: false, def: null };
  return consumirDaMochila(idx) ?? { inv, consumiu: false, def: null };
}

export function consumirCordaGancho(
  inv: EstadoInventario,
  preferirSlotBarra?: 0 | 1 | 2 | 3,
): { inv: EstadoInventario; consumiu: boolean } {
  const consumirBarra = (barIdx: 0 | 1 | 2 | 3): EstadoInventario | null => {
    if (inv.consumiveisBarra[barIdx] !== 'corda_gancho') return null;
    const qtd = obterQtdConsumivelBarra(inv, barIdx);
    if (qtd <= 0) return null;
    const barra = [...inv.consumiveisBarra] as EstadoInventario['consumiveisBarra'];
    const qtds = normalizarConsumiveisBarraQtd(inv);
    if (qtd <= 1) {
      barra[barIdx] = null;
      qtds[barIdx] = 0;
    } else {
      qtds[barIdx] = qtd - 1;
    }
    return {
      ...inv,
      consumiveisBarra: barra,
      consumiveisBarraQtd: qtds,
    };
  };

  if (preferirSlotBarra !== undefined) {
    const res = consumirBarra(preferirSlotBarra);
    if (res) return { inv: res, consumiu: true };
  }
  const remMochila = removerItemDaMochila(inv, 'corda_gancho', 1);
  if (remMochila.ok) return { inv: remMochila.inv, consumiu: true };

  for (let i = 0; i < 4; i++) {
    const res = consumirBarra(i as 0 | 1 | 2 | 3);
    if (res) return { inv: res, consumiu: true };
  }
  return { inv, consumiu: false };
}

/**
 * Arco e escudo não podem ficar equipados juntos (os dois ocupam as duas mãos).
 * - Equipar um arco na mão ativa guarda o escudo na mochila.
 * - Equipar o escudo guarda na mochila qualquer arco que esteja nas mãos A/B.
 * Se a mochila não tiver espaço para guardar o item conflitante, a ação é recusada
 * (nada muda), para nunca perder itens nem deixar arco + escudo equipados.
 */
export function ehArco(itemId: TipoItemId | null | undefined): boolean {
  return itemId === 'arco_simples' || itemId === 'arco_ferro';
}

export function ehEscudoFisico(itemId: TipoItemId | null | undefined): boolean {
  return itemId === 'escudo_madeira' || itemId === 'escudo_cobre' || itemId === 'escudo_ferro';
}

export function ehCajadoItem(itemId: TipoItemId | null | undefined): boolean {
  return (
    itemId === 'cajado_nivel_2' ||
    itemId === 'cajado_aprendiz' ||
    itemId === 'cajado_lunar' ||
    itemId === 'cajado_cristal'
  );
}

export function ehArmaDuasMaos(itemId: TipoItemId | null | undefined): boolean {
  return ehArco(itemId) || ehCajadoItem(itemId);
}

export function temArcoEquipado(inv: Pick<EstadoInventario, 'armasAB' | 'equipados'>): boolean {
  for (let i = 0; i < inv.armasAB.length; i++) {
    if (ehArmaDuasMaos(inv.armasAB[i])) return true;
  }
  return ehArmaDuasMaos(inv.equipados.arma);
}

export function arcoEEscudoConflitam(inv: Pick<EstadoInventario, 'armasAB' | 'equipados'>): boolean {
  return ehEscudoFisico(inv.equipados.escudo) && temArcoEquipado(inv);
}

function guardarNaMochila(
  mochila: Array<SlotInventario | null>,
  itemId: TipoItemId,
  durabilidade: number | null | undefined,
): boolean {
  const vazio = mochila.findIndex((s) => s === null);
  if (vazio < 0) return false;
  mochila[vazio] = {
    itemId,
    quantidade: 1,
    durabilidade: durabilidade ?? CATALOGO_ITENS[itemId].durabilidadeMax,
  };
  return true;
}

function normalizarArrayArmas(arr: ReadonlyArray<TipoItemId | null>): [
  TipoItemId | null,
  TipoItemId | null,
  TipoItemId | null,
  TipoItemId | null,
] {
  return [arr[0] ?? null, arr[1] ?? null, arr[2] ?? null, arr[3] ?? null];
}

function normalizarArrayArmasDur(arr: ReadonlyArray<number | null>): [
  number | null,
  number | null,
  number | null,
  number | null,
] {
  return [arr[0] ?? null, arr[1] ?? null, arr[2] ?? null, arr[3] ?? null];
}

/**
 * Quando o Cinto de Equipamentos sai do slot de adorno, devolve os itens dos slots 3 e 4
 * (índices 2 e 3) para a mochila. Retorna null se não houver espaço na mochila.
 */
function recolherSlotsFerramentasExtras(inv: EstadoInventario): EstadoInventario | null {
  const maxSlots = calcularSlotsFerramentasMax(inv);
  const armasAB = normalizarArrayArmas(inv.armasAB);
  const armasABDur = normalizarArrayArmasDur(inv.armasABDur);

  if (maxSlots >= SLOTS_FERRAMENTAS_COM_CINTO) {
    return { ...inv, armasAB, armasABDur };
  }

  const mochila = inv.mochila.slice();
  let mudouExtras = false;
  for (let i = SLOTS_FERRAMENTAS_PADRAO; i < SLOTS_FERRAMENTAS_COM_CINTO; i++) {
    const id = armasAB[i];
    if (!id) continue;
    if (!guardarNaMochila(mochila, id, armasABDur[i])) {
      return null;
    }
    armasAB[i] = null;
    armasABDur[i] = null;
    mudouExtras = true;
  }

  let armaAtivaIdx = inv.armaAtivaIdx;
  const equipados = { ...inv.equipados };
  const durabilidadesEquip = { ...inv.durabilidadesEquip };
  if (armaAtivaIdx >= maxSlots) {
    armaAtivaIdx = 0;
    equipados.arma = armasAB[0];
    durabilidadesEquip.arma = armasABDur[0];
  } else if (mudouExtras) {
    equipados.arma = armasAB[armaAtivaIdx];
    durabilidadesEquip.arma = armasABDur[armaAtivaIdx];
  }

  return {
    ...inv,
    mochila,
    armasAB,
    armasABDur,
    armaAtivaIdx,
    equipados,
    durabilidadesEquip,
  };
}

/**
 * Remove o conflito arco × escudo. 'prioridade' diz qual dos dois acabou de ser equipado
 * e portanto fica; o outro volta para a mochila. Retorna null se não houver espaço.
 */
export function resolverConflitoArcoEscudo(
  inv: EstadoInventario,
  prioridade: 'arco' | 'escudo',
): EstadoInventario | null {
  if (!arcoEEscudoConflitam(inv)) return inv;
  const mochila = inv.mochila.slice();
  const equipados = { ...inv.equipados };
  const durabilidadesEquip = { ...inv.durabilidadesEquip };
  const armasAB = normalizarArrayArmas(inv.armasAB);
  const armasABDur = normalizarArrayArmasDur(inv.armasABDur);

  if (prioridade === 'arco') {
    const escudo = equipados.escudo!;
    if (!guardarNaMochila(mochila, escudo, durabilidadesEquip.escudo)) return null;
    equipados.escudo = null;
    durabilidadesEquip.escudo = null;
  } else {
    const armaEquipAntes = equipados.arma;
    const estavaNasMaosAB = armasAB.includes(armaEquipAntes);
    for (let i = 0; i < armasAB.length; i++) {
      const a = armasAB[i];
      if (a && ehArco(a)) {
        if (!guardarNaMochila(mochila, a, armasABDur[i])) return null;
        armasAB[i] = null;
        armasABDur[i] = null;
      }
    }
    // Arco guardado só em equipados.arma (estado antigo sem A/B)
    if (ehArco(armaEquipAntes) && !estavaNasMaosAB) {
      if (!guardarNaMochila(mochila, armaEquipAntes!, durabilidadesEquip.arma)) return null;
    }
    const idxAtivo = inv.armaAtivaIdx < calcularSlotsFerramentasMax({ equipados }) ? inv.armaAtivaIdx : 0;
    equipados.arma = armasAB[idxAtivo];
    durabilidadesEquip.arma = armasAB[idxAtivo] !== null ? armasABDur[idxAtivo] : null;
  }

  return redimensionarMochilaParaEquipados({
    ...inv,
    mochila,
    equipados,
    durabilidadesEquip,
    armasAB,
    armasABDur,
  });
}

/** Normaliza um estado garantindo que arco e escudo nunca fiquem equipados juntos. */
export function normalizarArcoEscudo(inv: EstadoInventario): EstadoInventario {
  if (!arcoEEscudoConflitam(inv)) return inv;
  const ativoEhArco = ehArco(inv.armasAB[inv.armaAtivaIdx] ?? inv.equipados.arma);
  return (
    resolverConflitoArcoEscudo(inv, ativoEhArco ? 'arco' : 'escudo') ??
    resolverConflitoArcoEscudo(inv, ativoEhArco ? 'escudo' : 'arco') ??
    inv
  );
}

export function selecionarSlotArma(inv: EstadoInventario, idx: IndiceSlotArma): EstadoInventario {
  const maxSlots = calcularSlotsFerramentasMax(inv);
  if (idx < 0 || idx >= maxSlots) return inv;
  const armasAB = normalizarArrayArmas(inv.armasAB);
  const armasABDur = normalizarArrayArmasDur(inv.armasABDur);
  const proximo: EstadoInventario = {
    ...inv,
    armasAB,
    armasABDur,
    armaAtivaIdx: idx,
    equipados: {
      ...inv.equipados,
      arma: armasAB[idx],
    },
    durabilidadesEquip: {
      ...inv.durabilidadesEquip,
      arma: armasABDur[idx],
    },
  };
  if (arcoEEscudoConflitam(proximo)) {
    if (ehArco(proximo.armasAB[idx])) {
      return resolverConflitoArcoEscudo(proximo, 'arco') ?? inv;
    }
    return normalizarArcoEscudo(proximo);
  }
  return proximo;
}

export function alternarArmaAB(inv: EstadoInventario): EstadoInventario {
  const maxSlots = calcularSlotsFerramentasMax(inv);
  const proximoIdx = ((inv.armaAtivaIdx + 1) % maxSlots) as IndiceSlotArma;
  return selecionarSlotArma(inv, proximoIdx);
}

export function ehEquipavelEmArmaAB(itemId: TipoItemId | null | undefined): boolean {
  if (!itemId) return false;
  if (itemId === 'corda') return true;
  const def = CATALOGO_ITENS[itemId];
  return def.categoria === 'equipamento' && def.slotEquip === 'arma';
}

export function equiparItemDaMochila(inv: EstadoInventario, slotIdx: number): EstadoInventario {
  const slot = inv.mochila[slotIdx];
  if (!slot) return inv;
  const def = CATALOGO_ITENS[slot.itemId];
  const equipavelComoArma = slot.itemId === 'corda';
  if (!equipavelComoArma && (def.categoria !== 'equipamento' || !def.slotEquip)) return inv;

  const slotEquipDestino: SlotEquipamentoId = equipavelComoArma ? 'arma' : def.slotEquip!;

  const armaAtivaAntes = inv.armasAB[inv.armaAtivaIdx] ?? inv.equipados.arma;
  if (slotEquipDestino === 'escudo' && ehEscudoFisico(slot.itemId) && ehArmaDuasMaos(armaAtivaAntes)) {
    return inv;
  }

  const mochila = inv.mochila.slice();
  const equipados = { ...inv.equipados };
  const durabilidadesEquip = { ...inv.durabilidadesEquip };
  const armasAB = normalizarArrayArmas(inv.armasAB);
  const armasABDur = normalizarArrayArmasDur(inv.armasABDur);
  const maxSlots = calcularSlotsFerramentasMax(inv);
  let armaAtivaIdx: IndiceSlotArma = inv.armaAtivaIdx < maxSlots ? inv.armaAtivaIdx : 0;

  const durNova = equipavelComoArma ? null : (slot.durabilidade ?? def.durabilidadeMax ?? null);

  if (slotEquipDestino === 'arma') {
    let slotVazio = -1;
    for (let i = 0; i < maxSlots; i++) {
      if (armasAB[i] === null) {
        slotVazio = i;
        break;
      }
    }
    if (slotVazio >= 0) {
      armasAB[slotVazio] = slot.itemId;
      armasABDur[slotVazio] = durNova;
      armaAtivaIdx = slotVazio as IndiceSlotArma;
      mochila[slotIdx] =
        equipavelComoArma && slot.quantidade > 1
          ? { ...slot, quantidade: slot.quantidade - 1 }
          : null;
    } else {
      const anteriorId = armasAB[armaAtivaIdx]!;
      const anteriorDur = armasABDur[armaAtivaIdx] ?? CATALOGO_ITENS[anteriorId].durabilidadeMax;
      if (equipavelComoArma && anteriorId === 'corda') {
        return inv;
      }
      if (equipavelComoArma && slot.quantidade > 1) {
        const vazioRet = mochila.findIndex((s) => s === null);
        if (vazioRet < 0) return inv;
        mochila[slotIdx] = { ...slot, quantidade: slot.quantidade - 1 };
        mochila[vazioRet] = {
          itemId: anteriorId,
          quantidade: 1,
          durabilidade: anteriorDur ?? undefined,
        };
      } else {
        mochila[slotIdx] = {
          itemId: anteriorId,
          quantidade: 1,
          durabilidade: anteriorDur ?? undefined,
        };
      }
      armasAB[armaAtivaIdx] = slot.itemId;
      armasABDur[armaAtivaIdx] = durNova;
    }
    equipados.arma = armasAB[armaAtivaIdx];
    durabilidadesEquip.arma = armasABDur[armaAtivaIdx];
  } else {
    const anterior = equipados[slotEquipDestino];
    const anteriorDur = durabilidadesEquip[slotEquipDestino];
    equipados[slotEquipDestino] = slot.itemId;
    durabilidadesEquip[slotEquipDestino] = durNova;
    mochila[slotIdx] = anterior
      ? {
          itemId: anterior,
          quantidade: 1,
          durabilidade: anteriorDur ?? CATALOGO_ITENS[anterior].durabilidadeMax,
        }
      : null;
  }

  let resultado = redimensionarMochilaParaEquipados({
    ...inv,
    mochila,
    equipados,
    durabilidadesEquip,
    armasAB,
    armasABDur,
    armaAtivaIdx,
  });

  if (slotEquipDestino === 'adorno' && inv.equipados.adorno === 'cinto_equipamentos' && slot.itemId !== 'cinto_equipamentos') {
    const recolhido = recolherSlotsFerramentasExtras(resultado);
    if (!recolhido) return inv;
    resultado = recolhido;
  }

  if (slotEquipDestino === 'arma' && ehArmaDuasMaos(slot.itemId)) {
    return resolverConflitoArcoEscudo(resultado, 'arco') ?? inv;
  }
  if (slotEquipDestino === 'escudo' && ehEscudoFisico(slot.itemId)) {
    return resolverConflitoArcoEscudo(resultado, 'escudo') ?? inv;
  }
  return resultado;
}

export function desequiparSlot(inv: EstadoInventario, slotEquip: SlotEquipamentoId): EstadoInventario {
  const itemId = slotEquip === 'arma' ? inv.armasAB[inv.armaAtivaIdx] ?? inv.equipados.arma : inv.equipados[slotEquip];
  if (!itemId) return inv;

  let mochila = inv.mochila.slice();
  if (itemId === 'corda') {
    const add = adicionarItemNaMochila(inv, 'corda', 1);
    if (add.adicionados <= 0) return inv;
    mochila = add.inv.mochila;
  } else {
    const vazio = inv.mochila.findIndex((s) => s === null);
    if (vazio < 0) return inv;
    const dur =
      slotEquip === 'arma'
        ? inv.armasABDur[inv.armaAtivaIdx] ?? inv.durabilidadesEquip.arma
        : inv.durabilidadesEquip[slotEquip];

    mochila[vazio] = {
      itemId,
      quantidade: 1,
      durabilidade: dur ?? CATALOGO_ITENS[itemId].durabilidadeMax,
    };
  }

  const equipados = { ...inv.equipados };
  const durabilidadesEquip = { ...inv.durabilidadesEquip };
  const armasAB = normalizarArrayArmas(inv.armasAB);
  const armasABDur = normalizarArrayArmasDur(inv.armasABDur);

  if (slotEquip === 'arma') {
    armasAB[inv.armaAtivaIdx] = null;
    armasABDur[inv.armaAtivaIdx] = null;
    equipados.arma = null;
    durabilidadesEquip.arma = null;
  } else {
    equipados[slotEquip] = null;
    durabilidadesEquip[slotEquip] = null;
  }

  let proximo = redimensionarMochilaParaEquipados({
    ...inv,
    mochila,
    equipados,
    durabilidadesEquip,
    armasAB,
    armasABDur,
  });

  if (slotEquip === 'adorno' && itemId === 'cinto_equipamentos') {
    const recolhido = recolherSlotsFerramentasExtras(proximo);
    if (!recolhido) return inv;
    proximo = recolhido;
  }

  return proximo;
}

export function desequiparArmaAB(inv: EstadoInventario, idx: IndiceSlotArma): EstadoInventario {
  const itemId = inv.armasAB[idx];
  if (!itemId) return inv;

  let mochila = inv.mochila.slice();
  if (itemId === 'corda') {
    const add = adicionarItemNaMochila(inv, 'corda', 1);
    if (add.adicionados <= 0) return inv;
    mochila = add.inv.mochila;
  } else {
    const vazio = inv.mochila.findIndex((s) => s === null);
    if (vazio < 0) return inv;
    mochila[vazio] = {
      itemId,
      quantidade: 1,
      durabilidade: inv.armasABDur[idx] ?? CATALOGO_ITENS[itemId].durabilidadeMax,
    };
  }

  const armasAB = normalizarArrayArmas(inv.armasAB);
  const armasABDur = normalizarArrayArmasDur(inv.armasABDur);
  armasAB[idx] = null;
  armasABDur[idx] = null;

  const equipados = { ...inv.equipados };
  const durabilidadesEquip = { ...inv.durabilidadesEquip };
  if (inv.armaAtivaIdx === idx) {
    equipados.arma = null;
    durabilidadesEquip.arma = null;
  }

  return redimensionarMochilaParaEquipados({
    ...inv,
    mochila,
    equipados,
    durabilidadesEquip,
    armasAB,
    armasABDur,
  });
}

/** Consome a corda atualmente ativa na barra de ferramentas (ao amarrar um animal em árvore/cerca). */
export function consumirCordaEquipadaAtiva(inv: EstadoInventario): { inv: EstadoInventario; consumiu: boolean } {
  const idx = inv.armaAtivaIdx;
  const ativo = inv.armasAB[idx] ?? inv.equipados.arma;
  if (ativo !== 'corda') return { inv, consumiu: false };
  const armasAB = normalizarArrayArmas(inv.armasAB);
  const armasABDur = normalizarArrayArmasDur(inv.armasABDur);
  armasAB[idx] = null;
  armasABDur[idx] = null;
  const equipados = { ...inv.equipados, arma: null };
  const durabilidadesEquip = { ...inv.durabilidadesEquip, arma: null };
  return {
    inv: {
      ...inv,
      armasAB,
      armasABDur,
      equipados,
      durabilidadesEquip,
    },
    consumiu: true,
  };
}

export function descartarSlotMochila(inv: EstadoInventario, slotIdx: number): EstadoInventario {
  if (!inv.mochila[slotIdx]) return inv;
  const mochila = inv.mochila.slice();
  mochila[slotIdx] = null;
  return limparAtalhosConstrucaoSemEstoque({ ...inv, mochila });
}

export const USOS_BASE_ENCANTO_ARMA = 40;

export function desgastarArmaAtiva(inv: EstadoInventario, pontos = 1): EstadoInventario {
  const idx = inv.armaAtivaIdx;
  const itemId = inv.armasAB[idx] ?? inv.equipados.arma;
  if (!itemId) return inv;
  const def = CATALOGO_ITENS[itemId];
  if (!def.durabilidadeMax) return inv;

  const atual =
    inv.armasAB[idx] !== null && inv.armasAB[idx] !== undefined
      ? (inv.armasABDur[idx] ?? def.durabilidadeMax)
      : (inv.durabilidadesEquip.arma ?? def.durabilidadeMax);
  const nova = Math.max(0, atual - pontos);

  const armasAB = normalizarArrayArmas(inv.armasAB);
  const armasABDur = normalizarArrayArmasDur(inv.armasABDur);
  const equipados = { ...inv.equipados };
  const durabilidadesEquip = { ...inv.durabilidadesEquip };
  const encantosArmas = inv.encantosArmas ? inv.encantosArmas.slice() : undefined;
  const encantosArmasUsos = inv.encantosArmasUsos ? inv.encantosArmasUsos.slice() : undefined;

  if (nova <= 0) {
    armasAB[idx] = null;
    armasABDur[idx] = null;
    equipados.arma = null;
    durabilidadesEquip.arma = null;
    if (encantosArmas) encantosArmas[idx] = null;
    if (encantosArmasUsos) encantosArmasUsos[idx] = null;
  } else {
    if (armasAB[idx] !== null) {
      armasABDur[idx] = nova;
    }
    equipados.arma = itemId;
    durabilidadesEquip.arma = nova;
    if (encantosArmas?.[idx] && encantosArmasUsos) {
      const usosRest = encantosArmasUsos[idx];
      if (typeof usosRest === 'number' && Number.isFinite(usosRest)) {
        const proxUsos = Math.max(0, usosRest - Math.max(1, pontos));
        if (proxUsos <= 0) {
          encantosArmas[idx] = null;
          encantosArmasUsos[idx] = null;
        } else {
          encantosArmasUsos[idx] = proxUsos;
        }
      }
    }
  }

  return {
    ...inv,
    armasAB,
    armasABDur,
    equipados,
    durabilidadesEquip,
    ...(encantosArmas ? { encantosArmas } : {}),
    ...(encantosArmasUsos ? { encantosArmasUsos } : {}),
  };
}

/** Empilha itens em slots existentes do mesmo tipo antes de ocupar slots vazios. */
function empilharOuInserirEmSlots(
  slots: Array<SlotInventario | null>,
  itemId: TipoItemId,
  quantidade: number,
  durabilidade?: number,
): { slots: Array<SlotInventario | null>; adicionados: number } {
  const def = CATALOGO_ITENS[itemId];
  if (!def || quantidade <= 0) return { slots, adicionados: 0 };

  const copia = slots.slice();
  let restante = quantidade;

  // Empilha em slots existentes primeiro (se maxStack > 1 e não for item com durabilidade individual)
  if (def.maxStack > 1 && def.durabilidadeMax === undefined && durabilidade === undefined) {
    for (let i = 0; i < copia.length && restante > 0; i++) {
      const s = copia[i];
      if (!s || s.itemId !== itemId || s.durabilidade !== undefined) continue;
      const espaco = def.maxStack - s.quantidade;
      if (espaco <= 0) continue;
      const add = Math.min(espaco, restante);
      copia[i] = { ...s, quantidade: s.quantidade + add };
      restante -= add;
    }
  }

  // Ocupa slots vazios com o restante
  for (let i = 0; i < copia.length && restante > 0; i++) {
    if (copia[i] !== null) continue;
    const add = Math.min(def.maxStack, restante);
    copia[i] = {
      itemId,
      quantidade: add,
      durabilidade: def.categoria === 'equipamento' ? (durabilidade ?? def.durabilidadeMax) : undefined,
    };
    restante -= add;
  }

  const adicionados = quantidade - restante;
  if (adicionados <= 0) return { slots, adicionados: 0 };
  return { slots: copia, adicionados };
}

/** Mescla pilhas parciais duplicadas do mesmo item não-durável em uma grade. */
export function compactarPilhasEmSlots(
  slots: Array<SlotInventario | null>,
): Array<SlotInventario | null> {
  const copia = slots.slice();
  let mudou = false;
  for (let i = 0; i < copia.length; i++) {
    const destino = copia[i];
    if (!destino || destino.durabilidade !== undefined) continue;
    const def = CATALOGO_ITENS[destino.itemId];
    if (!def || def.maxStack <= 1 || def.durabilidadeMax !== undefined) continue;
    if (destino.quantidade >= def.maxStack) continue;

    let qtdDestino = destino.quantidade;
    for (let j = i + 1; j < copia.length && qtdDestino < def.maxStack; j++) {
      const origem = copia[j];
      if (!origem || origem.itemId !== destino.itemId || origem.durabilidade !== undefined) continue;
      const mover = Math.min(def.maxStack - qtdDestino, origem.quantidade);
      if (mover <= 0) continue;
      qtdDestino += mover;
      const sobra = origem.quantidade - mover;
      copia[j] = sobra > 0 ? { ...origem, quantidade: sobra } : null;
      mudou = true;
    }
    if (qtdDestino !== destino.quantidade) {
      copia[i] = { ...destino, quantidade: qtdDestino };
    }
  }
  return mudou ? copia : slots;
}

export function transferirDoBauParaMochila(
  inv: EstadoInventario,
  bau: Array<SlotInventario | null>,
  bauIdx: number,
): { inv: EstadoInventario; bau: Array<SlotInventario | null>; transferiu: boolean } {
  const origem = bau[bauIdx];
  if (!origem || origem.quantidade <= 0) return { inv, bau, transferiu: false };

  const res = empilharOuInserirEmSlots(
    inv.mochila,
    origem.itemId,
    origem.quantidade,
    origem.durabilidade,
  );
  if (res.adicionados <= 0) return { inv, bau, transferiu: false };

  const novoBau = bau.slice();
  const sobra = origem.quantidade - res.adicionados;
  novoBau[bauIdx] = sobra > 0 ? { ...origem, quantidade: sobra } : null;

  return {
    inv: { ...inv, mochila: res.slots },
    bau: novoBau,
    transferiu: true,
  };
}

export function transferirTodosDoBauParaMochila(
  inv: EstadoInventario,
  bau: Array<SlotInventario | null>,
): { inv: EstadoInventario; bau: Array<SlotInventario | null>; qtd: number } {
  let mochila = inv.mochila;
  const novoBau = bau.slice();
  let qtd = 0;

  for (let i = 0; i < novoBau.length; i++) {
    const origem = novoBau[i];
    if (!origem || origem.quantidade <= 0) continue;
    const res = empilharOuInserirEmSlots(
      mochila,
      origem.itemId,
      origem.quantidade,
      origem.durabilidade,
    );
    if (res.adicionados <= 0) continue;
    mochila = res.slots;
    const sobra = origem.quantidade - res.adicionados;
    novoBau[i] = sobra > 0 ? { ...origem, quantidade: sobra } : null;
    qtd++;
  }

  if (qtd === 0) return { inv, bau, qtd: 0 };
  return {
    inv: { ...inv, mochila },
    bau: novoBau,
    qtd,
  };
}

export function transferirDaMochilaParaBau(
  inv: EstadoInventario,
  bau: Array<SlotInventario | null>,
  mochilaIdx: number,
): { inv: EstadoInventario; bau: Array<SlotInventario | null>; transferiu: boolean } {
  const origem = inv.mochila[mochilaIdx];
  if (!origem || origem.quantidade <= 0) return { inv, bau, transferiu: false };

  const res = empilharOuInserirEmSlots(
    bau,
    origem.itemId,
    origem.quantidade,
    origem.durabilidade,
  );
  if (res.adicionados <= 0) return { inv, bau, transferiu: false };

  const mochila = inv.mochila.slice();
  const sobra = origem.quantidade - res.adicionados;
  mochila[mochilaIdx] = sobra > 0 ? { ...origem, quantidade: sobra } : null;

  return {
    inv: limparAtalhosConstrucaoSemEstoque({ ...inv, mochila }),
    bau: res.slots,
    transferiu: true,
  };
}

// ============================================================================
// Helpers de pilha, verificação de posse e sistema de fabricação manual/forno
// ============================================================================

export function calcularPesoItemNaMochila(inv: EstadoInventario, itemId: TipoItemId): number {
  const qtd = contarItemNaMochila(inv, itemId);
  return Math.round(qtd * CATALOGO_ITENS[itemId].peso * 100) / 100;
}

export function jogadorPossuiItem(inv: EstadoInventario, itemId: TipoItemId): boolean {
  if (contarItemNaMochila(inv, itemId) > 0) return true;
  if (inv.armasAB.includes(itemId)) return true;
  const chaves = Object.keys(inv.equipados) as SlotEquipamentoId[];
  for (let i = 0; i < chaves.length; i++) {
    if (inv.equipados[chaves[i]] === itemId) return true;
  }
  for (let i = 0; i < inv.consumiveisBarra.length; i++) {
    if (inv.consumiveisBarra[i] === itemId && obterQtdConsumivelBarra(inv, i as 0 | 1 | 2 | 3) > 0) {
      return true;
    }
  }
  for (let i = 0; i < inv.construcaoBarra.length; i++) {
    if (inv.construcaoBarra[i] === itemId && obterQtdConstrucaoBarra(inv, i as IndiceConstrucao) > 0) {
      return true;
    }
  }
  if (inv.feiticosBarra?.includes(itemId)) return true;
  return false;
}

export function adicionarItemNaMochila(
  inv: EstadoInventario,
  itemId: TipoItemId,
  quantidade: number,
  durabilidade?: number,
): { inv: EstadoInventario; adicionados: number } {
  const res = empilharOuInserirEmSlots(inv.mochila, itemId, quantidade, durabilidade);
  if (res.adicionados <= 0) return { inv, adicionados: 0 };
  return { inv: { ...inv, mochila: res.slots }, adicionados: res.adicionados };
}

export function removerItemDaMochila(
  inv: EstadoInventario,
  itemId: TipoItemId,
  quantidade: number,
): { inv: EstadoInventario; ok: boolean } {
  if (quantidade <= 0) return { inv, ok: true };
  if (contarItemNaMochila(inv, itemId) < quantidade) return { inv, ok: false };

  const mochila = inv.mochila.slice();
  let restante = quantidade;

  for (let i = mochila.length - 1; i >= 0 && restante > 0; i--) {
    const s = mochila[i];
    if (!s || s.itemId !== itemId) continue;
    if (s.quantidade <= restante) {
      restante -= s.quantidade;
      mochila[i] = null;
    } else {
      mochila[i] = { ...s, quantidade: s.quantidade - restante };
      restante = 0;
    }
  }

  return { inv: limparAtalhosConstrucaoSemEstoque({ ...inv, mochila }), ok: true };
}

export interface IngredienteReceita {
  itemId: TipoItemId;
  quantidade: number;
}

export interface ReceitaFabricacao {
  id: string;
  resultadoId: TipoItemId;
  resultadoQtd: number;
  ingredientes: IngredienteReceita[];
  equipamentoNecessario?: TipoItemId;
  tempoSegundos?: number;
  nota?: string;
}

/**
 * Lista de receitas manuais (não precisa de mesa nem fornalha).
 * Baseadas em pedra, madeira e fibra vegetal.
 */
export const RECEITAS_MANUAIS: ReceitaFabricacao[] = [
  {
    id: 'machado_pedra',
    resultadoId: 'machado_pedra',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'pedra', quantidade: 5 },
      { itemId: 'madeira', quantidade: 5 },
      { itemId: 'corda', quantidade: 3 },
    ],
    nota: 'Ferramenta para corte e coleta de madeira.',
  },
  {
    id: 'pa_madeira',
    resultadoId: 'pa_madeira',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 6 },
      { itemId: 'corda', quantidade: 2 },
    ],
    nota: 'Equipe em A ou B para cavar terra seca no chão.',
  },
  {
    id: 'corda',
    resultadoId: 'corda',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'fibra_grama', quantidade: 2 },
    ],
    nota: 'Corda trançada com fibra de grama. Necessária para amarrações, ferramentas, arcos e vara de pesca.',
  },
  {
    id: 'vara_pesca_simples',
    resultadoId: 'vara_pesca_simples',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 3 },
      { itemId: 'corda', quantidade: 2 },
    ],
    nota: 'Alcança até 3 tiles na água. Pesca automaticamente ao lançar a boia em um tile com peixe.',
  },
  {
    id: 'arco_simples',
    resultadoId: 'arco_simples',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 6 },
      { itemId: 'corda', quantidade: 2 },
    ],
    nota: 'Arma à distância leve (feita com madeira e corda).',
  },
  {
    id: 'flecha_simples',
    resultadoId: 'flecha',
    resultadoQtd: 4,
    ingredientes: [{ itemId: 'madeira', quantidade: 1 }],
    nota: 'Flecha simples: 4 flechas feitas só com 1 un. de madeira, sem mesa.',
  },
  {
    id: 'tocha_improvisada',
    resultadoId: 'tocha_improvisada',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 1 },
      { itemId: 'resina', quantidade: 1 },
      { itemId: 'corda', quantidade: 1 },
    ],
    nota: 'Equipamento da mão esquerda: ilumina ao redor por 5 minutos. Equipe para acender.',
  },
  {
    id: 'lanca_madeira',
    resultadoId: 'lanca_madeira',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 6 },
      { itemId: 'corda', quantidade: 2 },
    ],
    nota: 'Arma de bom alcance.',
  },
  {
    id: 'pederneira_pedra',
    resultadoId: 'pederneira_pedra',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'pedra', quantidade: 4 },
      { itemId: 'corda', quantidade: 1 },
    ],
    nota: 'Necessária para acender o forno de tijolos simples.',
  },
  {
    id: 'forno_tijolos',
    resultadoId: 'forno_tijolos',
    resultadoQtd: 1,
    ingredientes: [{ itemId: 'pedra', quantidade: 50 }],
    nota: 'Usado para criar tijolos de argila (custa 50 un. de pedra).'
  },
  {
    id: 'martelo_pedra',
    resultadoId: 'martelo_pedra',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'pedra', quantidade: 6 },
      { itemId: 'madeira', quantidade: 5 },
      { itemId: 'corda', quantidade: 3 },
    ],
    nota: 'Mineração e forja inicial.',
  },
  {
    id: 'escada_madeira_amarrada',
    resultadoId: 'escada_madeira_amarrada',
    resultadoQtd: 2,
    ingredientes: [
      { itemId: 'madeira', quantidade: 4 },
      { itemId: 'corda', quantidade: 3 },
    ],
    nota: 'Fixada em paredes verticais e empilhável. Segure W para subir.',
  },
  {
    id: 'foice_pedra',
    resultadoId: 'foice_pedra',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'pedra', quantidade: 4 },
      { itemId: 'madeira', quantidade: 4 },
      { itemId: 'corda', quantidade: 3 },
    ],
    nota: 'Tier 1 (×1). Colhe arbustos com espinhos sem sofrer dano.',
  },
  {
    id: 'mesa_artesanato',
    resultadoId: 'mesa_artesanato',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 6 },
      { itemId: 'corda', quantidade: 4 },
      { itemId: 'pedra', quantidade: 2 },
    ],
    nota: 'Bancada de artesanato para fabricar bolsas maiores, flechas, arcos e equipamentos de couro.',
  },
  {
    id: 'mesa_encantamento',
    resultadoId: 'mesa_encantamento',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'tabua_madeira', quantidade: 6 },
      { itemId: 'pedra', quantidade: 4 },
      { itemId: 'essencia_sombria', quantidade: 2 },
      { itemId: 'barra_prata', quantidade: 1 },
    ],
    nota: 'Mesa arcana para criar encantamentos de adorno (Ígneo, Vital, Sereno, Gélido, Venenoso, Veloz, Luminoso, Guardião e Sombrio).',
  },
  {
    id: 'forja_cobre',
    resultadoId: 'forja_cobre',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'pedra', quantidade: 15 },
      { itemId: 'tijolo_argila', quantidade: 10 },
      { itemId: 'madeira', quantidade: 10 },
    ],
    nota: 'Forja de média temperatura: funde cobre e forja ferramentas de cobre (requer martelo).',
  },
  {
    id: 'forja_ferro',
    resultadoId: 'forja_ferro',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'tijolo_argila', quantidade: 15 },
      { itemId: 'pedra', quantidade: 35 },
      { itemId: 'barra_cobre', quantidade: 6 },
    ],
    nota: 'Alto-forno de alta temperatura: funde ferro com carvão e forja itens de ferro (requer martelo).',
  },
  {
    id: 'tigela_madeira',
    resultadoId: 'tigela_madeira',
    resultadoQtd: 1,
    ingredientes: [{ itemId: 'madeira', quantidade: 3 }],
    nota: 'Recipiente de madeira para preparar sopas na Bancada Culinária.',
  },
  {
    id: 'odre_couro',
    resultadoId: 'odre_couro',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'couro', quantidade: 2 },
      { itemId: 'corda', quantidade: 3 },
    ],
    nota: 'Bolsa de couro costurada com corda para carregar líquidos.',
  },
  {
    id: 'bancada_culinaria',
    resultadoId: 'bancada_culinaria',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 8 },
      { itemId: 'pedra', quantidade: 6 },
    ],
    nota: 'Bancada de cozinha colocável no chão para preparar sopas (ex.: Sopa de Cogumelo Roxa).',
  },
  {
    id: 'forno_tijolos_profissional',
    resultadoId: 'forno_tijolos_profissional',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'tijolo_argila', quantidade: 10 },
      { itemId: 'pedra', quantidade: 10 },
    ],
    nota: 'Forno profissional: 10 un. de tijolo de argila (barro queimado) + 10 un. de pedra. Queima tijolos com mais eficiência e produz carvão vegetal.',
  },
  {
    id: 'fogueira',
    resultadoId: 'fogueira',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 4 },
      { itemId: 'pedra', quantidade: 5 },
    ],
    nota: 'Fogueira posicionável (madeira e pedra). Acenda com pederneira para assar alimentos e recuperar ferimentos ao dormir.',
  },
  {
    id: 'tocha_banha',
    resultadoId: 'tocha_banha',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'banha', quantidade: 1 },
      { itemId: 'madeira', quantidade: 1 },
    ],
    nota: 'Tocha de Banha: acende luz forte por 10 minutos ao usar.',
  },
  {
    id: 'mapa_tesouro',
    resultadoId: 'mapa_tesouro',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'fragmento_mapa', quantidade: 4 },
    ],
    nota: 'Junta 4 fragmentos de mapa para revelar um tesouro escondido.',
  },
  {
    id: 'coletor_agua',
    resultadoId: 'coletor_agua',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 8 },
      { itemId: 'tijolo_argila', quantidade: 4 },
    ],
    nota: 'Gera água diariamente para poções e receitas.',
  },
  {
    id: 'cerca_espinhos',
    resultadoId: 'cerca_espinhos',
    resultadoQtd: 1,
    ingredientes: [
      { itemId: 'madeira', quantidade: 4 },
      { itemId: 'espinho_gigante', quantidade: 1 },
    ],
    nota: 'Cerca defensiva que bloqueia e fere quem encosta.',
  },
];

/**
 * Sub-abas da aba Criação (fabricação manual) do inventário.
 */
export type SubAbaCriacao = 'equipamentos' | 'construcao' | 'fabricacao';

export const SUBABAS_CRIACAO: ReadonlyArray<{ id: SubAbaCriacao; label: string }> = [
  { id: 'equipamentos', label: 'Equipamentos' },
  { id: 'construcao', label: 'Construção' },
  { id: 'fabricacao', label: 'Fabricação' },
];

/**
 * Estações de produção/artesanato e componentes de fabricação: vão para a sub-aba Fabricação,
 * mesmo quando são posicionáveis no mundo (servem para fazer outros itens).
 */
const ESTACOES_E_COMPONENTES_FABRICACAO = new Set<TipoItemId>([
  'mesa_artesanato',
  'mesa_encantamento',
  'bancada_culinaria',
  'forja_cobre',
  'forja_ferro',
  'forno_tijolos',
  'forno_tijolos_profissional',
  'tigela_madeira',
  'odre_couro',
]);

/** Itens de equipamento que não usam a categoria "equipamento" (ex.: munição). */
const ITENS_EQUIPAMENTO_EXTRA = new Set<TipoItemId>(['flecha', 'tocha_improvisada']);

/**
 * Classifica uma receita da aba Criação em uma das 3 sub-abas:
 * - Equipamentos: ferramentas, armas, armaduras, escudos, mochilas, arcos, flechas.
 * - Construção: itens equipados na barra de construção e posicionados no mundo que NÃO produzem
 *   outros itens (escadas, peças estruturais, baús, fogueiras/camas...).
 * - Fabricação: estações de produção (mesa de artesanato, bancada culinária, forjas, fornos) e
 *   componentes/recipientes usados para fazer outros itens (tigela, odre, tábuas, barras...).
 * Toda receita cai em exatamente uma sub-aba.
 */
export function classificarReceitaCriacao(receita: Pick<ReceitaFabricacao, 'resultadoId'>): SubAbaCriacao {
  const def = CATALOGO_ITENS[receita.resultadoId];
  if (def.categoria === 'equipamento' || ITENS_EQUIPAMENTO_EXTRA.has(def.id) || def.slotEquip) {
    return 'equipamentos';
  }
  if (ESTACOES_E_COMPONENTES_FABRICACAO.has(def.id)) return 'fabricacao';
  if (def.categoria === 'construcao') return 'construcao';
  return 'fabricacao';
}

export function receitasCriacaoDaSubAba(
  subAba: SubAbaCriacao,
  receitas: readonly ReceitaFabricacao[] = RECEITAS_MANUAIS,
): ReceitaFabricacao[] {
  return receitas.filter((r) => classificarReceitaCriacao(r) === subAba);
}

/**
 * Receitas dos tijolos fabricados no forno de tijolos simples (tempo 2s, requer pederneira).
 */
export const RECEITA_TIJOLO_ARGILA: ReceitaFabricacao = {
  id: 'tijolo_argila',
  resultadoId: 'tijolo_argila',
  resultadoQtd: 1,
  ingredientes: [
    { itemId: 'terra_seca', quantidade: 4 },
    { itemId: 'madeira', quantidade: 3 },
  ],
  equipamentoNecessario: 'pederneira_pedra',
  tempoSegundos: 2,
  nota: 'Queima 4 un. de terra seca com lenha para produzir 1 tijolo de argila.',
};

export const RECEITA_TIJOLO_BARRO: ReceitaFabricacao = {
  id: 'tijolo_barro',
  resultadoId: 'tijolo_barro',
  resultadoQtd: 1,
  ingredientes: [
    { itemId: 'terra_seca', quantidade: 2 },
    { itemId: 'madeira', quantidade: 1 },
  ],
  equipamentoNecessario: 'pederneira_pedra',
  tempoSegundos: 2,
  nota: 'Cozinha 2 un. de terra seca com lenha para fazer 1 tijolo de barro.',
};

export const RECEITA_TIJOLO_PEDRA: ReceitaFabricacao = {
  id: 'bloco_pedra',
  resultadoId: 'bloco_pedra',
  resultadoQtd: 1,
  ingredientes: [
    { itemId: 'pedra', quantidade: 2 },
    { itemId: 'madeira', quantidade: 1 },
  ],
  equipamentoNecessario: 'pederneira_pedra',
  tempoSegundos: 2,
  nota: 'Molda 2 un. de pedra com calor do forno para produzir 1 tijolo de pedra.',
};

export const RECEITA_FRASCO_VIDRO: ReceitaFabricacao = {
  id: 'frasco_vidro',
  resultadoId: 'frasco_vidro',
  resultadoQtd: 1,
  ingredientes: [
    { itemId: 'terra_seca', quantidade: 2 },
    { itemId: 'carvao', quantidade: 1 },
  ],
  equipamentoNecessario: 'pederneira_pedra',
  tempoSegundos: 2,
  nota: 'Funde terra seca com carvão para criar 1 Frasco de Vidro (base para poções).',
};

export const RECEITA_PAO_NOZES: ReceitaFabricacao = {
  id: 'pao_nozes',
  resultadoId: 'pao_nozes',
  resultadoQtd: 1,
  ingredientes: [
    { itemId: 'trigo', quantidade: 3 },
    { itemId: 'noz', quantidade: 1 },
  ],
  equipamentoNecessario: 'pederneira_pedra',
  tempoSegundos: 2,
  nota: 'Pão nutritivo e revigorante.',
};

export const RECEITA_TORTA_VEU_SOMBRIO: ReceitaFabricacao = {
  id: 'torta_veu_sombrio',
  resultadoId: 'torta_veu_sombrio',
  resultadoQtd: 1,
  ingredientes: [
    { itemId: 'trigo', quantidade: 2 },
    { itemId: 'amora_negra', quantidade: 2 },
    { itemId: 'essencia_sombria', quantidade: 1 },
  ],
  equipamentoNecessario: 'pederneira_pedra',
  tempoSegundos: 2,
  nota: 'Furtividade por 2 min (-5 vida).',
};

export const RECEITA_TORTA_MACA_NOZ: ReceitaFabricacao = {
  id: 'torta_maca_noz',
  resultadoId: 'torta_maca_noz',
  resultadoQtd: 1,
  ingredientes: [
    { itemId: 'trigo', quantidade: 2 },
    { itemId: 'maca_silvestre', quantidade: 1 },
    { itemId: 'noz', quantidade: 1 },
  ],
  equipamentoNecessario: 'pederneira_pedra',
  tempoSegundos: 2,
  nota: 'Ferramentas gastam 25% menos durabilidade por 5 min.',
};

export const RECEITA_TORTA_TRES_AMORAS: ReceitaFabricacao = {
  id: 'torta_tres_amoras',
  resultadoId: 'torta_tres_amoras',
  resultadoQtd: 1,
  ingredientes: [
    { itemId: 'trigo', quantidade: 2 },
    { itemId: 'amora_vermelha', quantidade: 1 },
    { itemId: 'amora_roxa', quantidade: 1 },
    { itemId: 'amora_azul', quantidade: 1 },
  ],
  equipamentoNecessario: 'pederneira_pedra',
  tempoSegundos: 2,
  nota: '+10 de energia máxima por 6 min.',
};

export const RECEITAS_FORNO_SIMPLES: ReceitaFabricacao[] = [
  RECEITA_TIJOLO_ARGILA,
  RECEITA_TIJOLO_BARRO,
  RECEITA_TIJOLO_PEDRA,
  RECEITA_FRASCO_VIDRO,
  RECEITA_PAO_NOZES,
  RECEITA_TORTA_VEU_SOMBRIO,
  RECEITA_TORTA_MACA_NOZ,
  RECEITA_TORTA_TRES_AMORAS,
];

export function podeFabricarReceita(
  inv: EstadoInventario,
  receita: ReceitaFabricacao,
  qtd = 1,
  opcoes?: { custoZero?: boolean },
): { pode: boolean; motivo?: string } {
  if (qtd <= 0) return { pode: false, motivo: 'Quantidade inválida' };
  if (opcoes?.custoZero) return { pode: true };
  if (
    receita.equipamentoNecessario &&
    !jogadorPossuiItem(inv, receita.equipamentoNecessario)
  ) {
    return {
      pode: false,
      motivo: `Requer ${CATALOGO_ITENS[receita.equipamentoNecessario].nome}`,
    };
  }
  for (let i = 0; i < receita.ingredientes.length; i++) {
    const ing = receita.ingredientes[i];
    if (contarItemNaMochila(inv, ing.itemId) < ing.quantidade * qtd) {
      return {
        pode: false,
        motivo: `Falta ${CATALOGO_ITENS[ing.itemId].nome}`,
      };
    }
  }
  return { pode: true };
}

export function fabricarReceitaManual(
  inv: EstadoInventario,
  receita: ReceitaFabricacao,
  opcoes?: { custoZero?: boolean },
): { inv: EstadoInventario; ok: boolean; erro?: string } {
  const check = podeFabricarReceita(inv, receita, 1, opcoes);
  if (!check.pode) {
    return { inv, ok: false, erro: check.motivo };
  }

  let temp = inv;
  if (!opcoes?.custoZero) {
    for (let i = 0; i < receita.ingredientes.length; i++) {
      const ing = receita.ingredientes[i];
      const r = removerItemDaMochila(temp, ing.itemId, ing.quantidade);
      if (!r.ok) {
        return { inv, ok: false, erro: `Falta ${CATALOGO_ITENS[ing.itemId].nome}` };
      }
      temp = r.inv;
    }
  }

  const add = adicionarItemNaMochila(temp, receita.resultadoId, receita.resultadoQtd);
  if (add.adicionados < receita.resultadoQtd) {
    return { inv, ok: false, erro: 'Mochila cheia' };
  }

  return { inv: add.inv, ok: true };
}

export function maxFabricavelReceita(
  inv: EstadoInventario,
  receita: ReceitaFabricacao,
  opcoes?: { custoZero?: boolean },
): number {
  if (opcoes?.custoZero) return 99;
  if (
    receita.equipamentoNecessario &&
    !jogadorPossuiItem(inv, receita.equipamentoNecessario)
  ) {
    return 0;
  }
  let max = Infinity;
  for (let i = 0; i < receita.ingredientes.length; i++) {
    const ing = receita.ingredientes[i];
    const disponivel = contarItemNaMochila(inv, ing.itemId);
    const possivel = Math.floor(disponivel / ing.quantidade);
    if (possivel < max) max = possivel;
  }
  return Number.isFinite(max) ? Math.max(0, max) : 0;
}

const TILES_TERRA_COLETAVEL = new Set<string>([
  'terra_fertil_escura',
  'terra_fertil',
  'terra_comum',
  'terra_arida',
  'terra_humus',
  'terra_vermelha',
  'terra_ocre',
  'terra_rachada',
  'terra_vermelha_seca',
  'terra_arada_natural',
  'terra_encharcada',
  'terra_fertil_fria',
  'terra_rochosa',
  'trilha_de_terra',
  'trilha_de_animais',
  'ilhota_de_terra',
  'argila_seca',
  'lama_umida',
  'lama_tropical',
  'lama_densa',
  'lama_com_pocas',
  'poca_de_lama',
  'margem_de_rio_lama',
  'margem_lagoa_lama',
  'turfa',
]);

const TILES_AREIA_DESERTO_COLETAVEL = new Set<string>([
  'areia_clara',
  'areia_dourada',
  'areia_vermelha',
  'areia_compactada',
  'terra_salgada',
  'duna_baixa',
  'duna_alta',
  'crista_de_duna',
  'vale_entre_dunas',
  'arbusto_seco',
  'cacto_isolado',
  'cactos_agrupados',
]);

export type TipoColetaPa = 'terra_seca' | 'areia';

export function ehTileDeTerra(tileId: string): boolean {
  return TILES_TERRA_COLETAVEL.has(tileId);
}

export function ehTileDeAreiaDeserto(tileId: string): boolean {
  return TILES_AREIA_DESERTO_COLETAVEL.has(tileId);
}

/**
 * Classifica o recurso coletável com a pá para um dado tile do terreno.
 * Areia é coletada apenas em terrenos áridos/desérticos; argila/terra em solos de terra/lama.
 */
export function classificarTipoColetaPa(tileId: string): TipoColetaPa | null {
  if (TILES_AREIA_DESERTO_COLETAVEL.has(tileId)) return 'areia';
  if (TILES_TERRA_COLETAVEL.has(tileId)) return 'terra_seca';
  return null;
}

/** Retorna verdadeiro se o item equipado for uma pá. */
export function ehPa(itemId: TipoItemId | null | undefined): boolean {
  if (!itemId) return false;
  return CATALOGO_ITENS[itemId]?.tipoFerramenta === 'pa';
}



// ---------------------------------------------------------------------------
// Atalhos do modo construção (tecla C)
// ---------------------------------------------------------------------------

export interface ResultadoEquiparConstrucao {
  inv: EstadoInventario;
  ok: boolean;
  erro?: string;
  slot?: IndiceConstrucao;
  jaEquipado?: boolean;
  substituiu?: TipoItemConstrucao | null;
}

/**
 * Remove dos atalhos de construção qualquer item cuja quantidade equipada chegou a 0.
 * Itens com 0 nunca ficam no modo construção.
 */
export function limparAtalhosConstrucaoSemEstoque(inv: EstadoInventario): EstadoInventario {
  const qtds = normalizarConstrucaoBarraQtd(inv);
  let mudou = false;
  const barra = inv.construcaoBarra.map((id, i) => {
    if (id && qtds[i]! <= 0) {
      mudou = true;
      return null;
    }
    if (!id && qtds[i]! > 0) {
      qtds[i] = 0;
      mudou = true;
    }
    return id;
  }) as BarraConstrucao;
  if (!mudou) return inv;
  let ativo = inv.construcaoAtivaIdx;
  if (!barra[ativo]) {
    const prox = barra.findIndex((id) => id !== null);
    ativo = (prox >= 0 ? prox : 0) as IndiceConstrucao;
  }
  return { ...inv, construcaoBarra: barra, construcaoBarraQtd: qtds, construcaoAtivaIdx: ativo };
}

/** Quantidade disponível do item no atalho ativo (ou em qualquer atalho de construção correspondente). */
export function obterQtdConstrucaoNoAtalho(inv: EstadoInventario, tipo: TipoItemConstrucao): number {
  const ativo = inv.construcaoBarra[inv.construcaoAtivaIdx];
  if (ativo === tipo) return obterQtdConstrucaoBarra(inv, inv.construcaoAtivaIdx);
  for (let i = 0; i < inv.construcaoBarra.length; i++) {
    if (inv.construcaoBarra[i] === tipo) {
      return obterQtdConstrucaoBarra(inv, i as IndiceConstrucao);
    }
  }
  return 0;
}

/** Consome unidades de um item equipado nos atalhos de construção e limpa o slot se zerar. */
export function consumirItemConstrucaoAtivo(
  inv: EstadoInventario,
  tipo: TipoItemConstrucao,
  quantidade: number,
): { inv: EstadoInventario; ok: boolean } {
  const base = limparAtalhosConstrucaoSemEstoque(inv);
  if (quantidade <= 0) return { inv: base, ok: true };
  let idx: number = base.construcaoBarra[base.construcaoAtivaIdx] === tipo
    ? base.construcaoAtivaIdx
    : base.construcaoBarra.findIndex((id) => id === tipo);
  if (idx < 0) return { inv: base, ok: false };
  const qtds = normalizarConstrucaoBarraQtd(base);
  const atual = qtds[idx]!;
  if (atual < quantidade) return { inv: base, ok: false };
  const barra = [...base.construcaoBarra] as BarraConstrucao;
  qtds[idx] = atual - quantidade;
  if (qtds[idx]! <= 0) {
    barra[idx] = null;
    qtds[idx] = 0;
  }
  let ativo = base.construcaoAtivaIdx;
  if (!barra[ativo]) {
    const prox = barra.findIndex((id) => id !== null);
    ativo = (prox >= 0 ? prox : 0) as IndiceConstrucao;
  }
  return {
    inv: { ...base, construcaoBarra: barra, construcaoBarraQtd: qtds, construcaoAtivaIdx: ativo },
    ok: true,
  };
}

/**
 * Equipa um item posicionável (tijolo/bloco, escada, bancada, forja, forno) movendo a pilha da mochila
 * para um atalho de construção (não ocupa mais espaço na mochila). Se já estiver equipado no atalho,
 * tenta empilhar até o máximo do stack e seleciona o atalho. Ao substituir um atalho ocupado,
 * devolve o item anterior para o mesmo slot da mochila.
 */
export function equiparConstrucaoDaMochila(
  inv: EstadoInventario,
  slotMochilaIdx: number,
  slotAlvo?: IndiceConstrucao,
): ResultadoEquiparConstrucao {
  const base = limparAtalhosConstrucaoSemEstoque(inv);
  const slot = base.mochila[slotMochilaIdx];
  if (!slot || slot.quantidade <= 0) return { inv: base, ok: false, erro: 'Slot vazio.' };
  if (!ehItemPosicionavelConstrucao(slot.itemId)) {
    return { inv: base, ok: false, erro: 'Este item não é posicionável no modo construção.' };
  }
  const mochila = base.mochila.slice();
  const barra = [...base.construcaoBarra] as BarraConstrucao;
  const qtds = normalizarConstrucaoBarraQtd(base);
  const def = CATALOGO_ITENS[slot.itemId];

  const existente = barra.findIndex((id) => id === slot.itemId);
  if (existente >= 0 && (slotAlvo === undefined || slotAlvo === existente)) {
    const espaco = Math.max(0, def.maxStack - qtds[existente]!);
    const mover = Math.min(espaco, slot.quantidade);
    if (mover > 0) {
      qtds[existente] = qtds[existente]! + mover;
      mochila[slotMochilaIdx] = mover >= slot.quantidade
        ? null
        : { ...slot, quantidade: slot.quantidade - mover };
    }
    return {
      inv: {
        ...base,
        mochila,
        construcaoBarra: barra,
        construcaoBarraQtd: qtds,
        construcaoAtivaIdx: existente as IndiceConstrucao,
      },
      ok: true,
      slot: existente as IndiceConstrucao,
      jaEquipado: true,
    };
  }

  let destino: number;
  if (slotAlvo !== undefined) destino = slotAlvo;
  else {
    const vazio = barra.findIndex((id) => id === null);
    destino = vazio >= 0 ? vazio : base.construcaoAtivaIdx;
  }

  const anterior = barra[destino];
  const anteriorQtd = qtds[destino]!;
  if (anterior && anteriorQtd > 0) {
    mochila[slotMochilaIdx] = { itemId: anterior, quantidade: anteriorQtd };
  } else {
    mochila[slotMochilaIdx] = null;
  }
  barra[destino] = slot.itemId;
  qtds[destino] = slot.quantidade;

  return {
    inv: {
      ...base,
      mochila,
      construcaoBarra: barra,
      construcaoBarraQtd: qtds,
      construcaoAtivaIdx: destino as IndiceConstrucao,
    },
    ok: true,
    slot: destino as IndiceConstrucao,
    substituiu: anterior ?? null,
  };
}

/** Devolve o item de um atalho de construção para a mochila (recusa se a mochila estiver cheia). */
export function desequiparConstrucao(inv: EstadoInventario, idx: IndiceConstrucao): EstadoInventario {
  const base = limparAtalhosConstrucaoSemEstoque(inv);
  const itemId = base.construcaoBarra[idx];
  if (itemId === null) return base;
  const qtd = obterQtdConstrucaoBarra(base, idx);
  let mochila = base.mochila;
  if (qtd > 0) {
    const add = adicionarItemNaMochila(base, itemId, qtd);
    if (add.adicionados < qtd) return base;
    mochila = add.inv.mochila;
  }
  const barra = [...base.construcaoBarra] as BarraConstrucao;
  const qtds = normalizarConstrucaoBarraQtd(base);
  barra[idx] = null;
  qtds[idx] = 0;
  let ativo = base.construcaoAtivaIdx;
  if (ativo === idx) {
    const prox = barra.findIndex((id) => id !== null);
    ativo = (prox >= 0 ? prox : 0) as IndiceConstrucao;
  }
  return { ...base, mochila, construcaoBarra: barra, construcaoBarraQtd: qtds, construcaoAtivaIdx: ativo };
}

/** Seleciona um atalho de construção (só se estiver ocupado). */
export function selecionarAtalhoConstrucao(inv: EstadoInventario, idx: IndiceConstrucao): EstadoInventario {
  const base = limparAtalhosConstrucaoSemEstoque(inv);
  if (!base.construcaoBarra[idx]) return base;
  return { ...base, construcaoAtivaIdx: idx };
}

/** Avança para o próximo atalho ocupado (tecla 3 no modo construção). */
export function proximoAtalhoConstrucao(inv: EstadoInventario): EstadoInventario {
  const base = limparAtalhosConstrucaoSemEstoque(inv);
  const n = base.construcaoBarra.length;
  for (let passo = 1; passo <= n; passo++) {
    const i = (base.construcaoAtivaIdx + passo) % n;
    if (base.construcaoBarra[i]) return { ...base, construcaoAtivaIdx: i as IndiceConstrucao };
  }
  return base;
}

/** Item atualmente selecionado no modo construção (ou null se nada estiver equipado). */
export function obterItemConstrucaoAtivo(inv: EstadoInventario): TipoItemConstrucao | null {
  const base = limparAtalhosConstrucaoSemEstoque(inv);
  return base.construcaoBarra[base.construcaoAtivaIdx] ?? null;
}

/** Aplica um item de encantamento da mochila à arma/ferramenta ativa (inclui arcos e cajados). */
export function encantarArmaAtivaDaMochila(
  inv: EstadoInventario,
  slotIdx: number,
  encantoDuracaoMult = 1,
): { ok: boolean; inv: EstadoInventario; mensagem: string } {
  const slot = inv.mochila[slotIdx];
  if (!slot || !slot.itemId.startsWith('encantamento_')) {
    return { ok: false, inv, mensagem: 'Selecione um encantamento válido.' };
  }
  const armaAtiva = obterArmaAtiva(inv).itemId;
  if (!armaAtiva) {
    return { ok: false, inv, mensagem: 'Equipe uma arma, arco ou cajado para encantar.' };
  }
  const mochila = inv.mochila.slice();
  if (slot.quantidade <= 1) {
    mochila[slotIdx] = null;
  } else {
    mochila[slotIdx] = { ...slot, quantidade: slot.quantidade - 1 };
  }
  const encantosArmas = (inv.encantosArmas ?? [null, null, null, null]).slice();
  while (encantosArmas.length < 4) encantosArmas.push(null);
  encantosArmas[inv.armaAtivaIdx] = slot.itemId;
  const encantosArmasUsos = (inv.encantosArmasUsos ?? [null, null, null, null]).slice();
  while (encantosArmasUsos.length < 4) encantosArmasUsos.push(null);
  const usosTotais = Math.max(1, Math.round(USOS_BASE_ENCANTO_ARMA * Math.max(1, encantoDuracaoMult)));
  encantosArmasUsos[inv.armaAtivaIdx] = usosTotais;
  return {
    ok: true,
    inv: { ...inv, mochila, encantosArmas, encantosArmasUsos },
    mensagem: `${CATALOGO_ITENS[armaAtiva].nome} encantado com ${CATALOGO_ITENS[slot.itemId].nome} (${usosTotais} usos)!`,
  };
}

/** Equipa um feitiço movendo-o da mochila para um dos 3 slots fixos do cajado (ignora cinto). */
export function equiparFeiticoNaBarra(
  inv: EstadoInventario,
  slotIdx: number,
): { ok: boolean; inv: EstadoInventario; mensagem: string } {
  const slot = inv.mochila[slotIdx];
  if (!slot || !slot.itemId.startsWith('feitico_')) {
    return { ok: false, inv, mensagem: 'Selecione um feitiço válido.' };
  }
  const barra: [TipoItemId | null, TipoItemId | null, TipoItemId | null] = inv.feiticosBarra
    ? [inv.feiticosBarra[0], inv.feiticosBarra[1], inv.feiticosBarra[2]]
    : [null, null, null];
  const jaTem = barra.indexOf(slot.itemId);
  if (jaTem >= 0) {
    return {
      ok: true,
      inv: { ...inv, feiticosBarra: barra, feiticoAtivoIdx: jaTem as 0 | 1 | 2 },
      mensagem: `${CATALOGO_ITENS[slot.itemId].nome} já está no slot ${jaTem + 1} do cajado.`,
    };
  }
  const mochila = inv.mochila.slice();
  const vazio = barra.findIndex((x) => x === null);
  const destino = (vazio >= 0 ? vazio : (inv.feiticoAtivoIdx ?? 0)) as 0 | 1 | 2;
  const anterior = barra[destino];
  if (anterior) {
    mochila[slotIdx] = { itemId: anterior, quantidade: 1 };
  } else {
    mochila[slotIdx] = slot.quantidade <= 1 ? null : { ...slot, quantidade: slot.quantidade - 1 };
  }
  barra[destino] = slot.itemId;
  return {
    ok: true,
    inv: { ...inv, mochila, feiticosBarra: barra, feiticoAtivoIdx: destino },
    mensagem: `${CATALOGO_ITENS[slot.itemId].nome} equipado no slot ${destino + 1} do cajado.`,
  };
}

/** Devolve o feitiço do atalho para a mochila (recusa se a mochila estiver cheia). */
export function desequiparFeiticoBarra(inv: EstadoInventario, idx: 0 | 1 | 2): EstadoInventario {
  const barra: [TipoItemId | null, TipoItemId | null, TipoItemId | null] = inv.feiticosBarra
    ? [inv.feiticosBarra[0], inv.feiticosBarra[1], inv.feiticosBarra[2]]
    : [null, null, null];
  const itemId = barra[idx];
  if (!itemId) return inv;
  const vazio = inv.mochila.findIndex((s) => s === null);
  if (vazio < 0) return inv;
  const mochila = inv.mochila.slice();
  mochila[vazio] = { itemId, quantidade: 1 };
  barra[idx] = null;
  let ativo = inv.feiticoAtivoIdx ?? 0;
  if (ativo === idx) {
    const prox = barra.findIndex((x) => x !== null);
    ativo = (prox >= 0 ? prox : 0) as 0 | 1 | 2;
  }
  return { ...inv, mochila, feiticosBarra: barra, feiticoAtivoIdx: ativo };
}

export type SelecaoAtalhoEquipado =
  | { tipo: 'equip'; slot: Exclude<SlotEquipamentoId, 'arma'> }
  | { tipo: 'arma'; idx: IndiceSlotArma }
  | { tipo: 'consumivel'; idx: 0 | 1 | 2 | 3 }
  | { tipo: 'construcao'; idx: IndiceConstrucao }
  | { tipo: 'feitico'; idx: 0 | 1 | 2 }
  | { tipo: 'tocha' };

/**
 * Verifica se há espaço no inventário para desequipar um item equipado ou atalho,
 * espelhando exatamente as regras de `desequiparSlot`, `desequiparArmaAB`,
 * `desequiparConsumivel`, `desequiparConstrucao` e `desequiparFeiticoBarra`.
 */
export function verificarPodeDesequipar(
  inv: EstadoInventario,
  sel: SelecaoAtalhoEquipado,
): { pode: boolean; motivo?: string } {
  if (sel.tipo === 'tocha') {
    return { pode: false };
  }
  if (sel.tipo === 'equip') {
    const itemId = inv.equipados[sel.slot];
    if (!itemId) return { pode: false };
    const slotsVazios = inv.mochila.filter((s) => s === null).length;
    if (slotsVazios < 1) {
      return { pode: false, motivo: 'Mochila cheia para desequipar este item.' };
    }
    if (sel.slot === 'adorno' && itemId === 'cinto_equipamentos') {
      const armas = normalizarArrayArmas(inv.armasAB);
      let extrasOcupados = 0;
      for (let i = SLOTS_FERRAMENTAS_PADRAO; i < SLOTS_FERRAMENTAS_COM_CINTO; i++) {
        if (armas[i]) extrasOcupados++;
      }
      if (slotsVazios < 1 + extrasOcupados) {
        return {
          pode: false,
          motivo: 'Espaço insuficiente na mochila para guardar o cinto e as ferramentas dos slots 3 e 4.',
        };
      }
    }
    return { pode: true };
  }
  if (sel.tipo === 'arma') {
    const armId = inv.armasAB[sel.idx];
    if (!armId) return { pode: false };
    if (armId === 'corda') {
      if (adicionarItemNaMochila(inv, 'corda', 1).adicionados < 1) {
        return { pode: false, motivo: 'Mochila cheia para guardar a corda.' };
      }
      return { pode: true };
    }
    if (inv.mochila.findIndex((s) => s === null) < 0) {
      return { pode: false, motivo: 'Mochila cheia para desequipar esta arma/ferramenta.' };
    }
    return { pode: true };
  }
  if (sel.tipo === 'feitico') {
    if (!inv.feiticosBarra?.[sel.idx]) return { pode: false };
    if (inv.mochila.findIndex((s) => s === null) < 0) {
      return { pode: false, motivo: 'Mochila cheia para desequipar este feitiço.' };
    }
    return { pode: true };
  }
  if (sel.tipo === 'consumivel') {
    const itemId = inv.consumiveisBarra[sel.idx];
    if (!itemId) return { pode: false };
    const qtd = obterQtdConsumivelBarra(inv, sel.idx);
    if (qtd > 0 && adicionarItemNaMochila(inv, itemId, qtd).adicionados < qtd) {
      return { pode: false, motivo: 'Mochila cheia para desequipar este consumível.' };
    }
    return { pode: true };
  }
  const base = limparAtalhosConstrucaoSemEstoque(inv);
  const itemId = base.construcaoBarra[sel.idx];
  if (!itemId) return { pode: false };
  const qtd = obterQtdConstrucaoBarra(base, sel.idx);
  if (qtd > 0 && adicionarItemNaMochila(base, itemId, qtd).adicionados < qtd) {
    return { pode: false, motivo: 'Mochila cheia para desequipar este item de construção.' };
  }
  return { pode: true };
}

