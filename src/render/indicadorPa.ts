import * as THREE from 'three';
import { classificarTipoColetaPa, type TipoColetaPa } from '../jogo/inventarioLogica';
import { bloquearSeObjetoPesado } from './guardaPesoObjetos';

export const ALCANCE_SCAN_PA_BLOCOS = 15;
const LARGURA_LATERAL_SCAN_PA = 8.5;
const INTERVALO_SCAN_PA_SEG = 0.2;
const ALTURA_BASE_SETA = 0.95;

export interface AlvoTilePa {
  gx: number;
  gz: number;
  sx: number;
  sz: number;
  tipo: TipoColetaPa;
  dist2: number;
}

export interface ResultadoScanPa {
  terra_seca: AlvoTilePa | null;
  areia: AlvoTilePa | null;
}

export interface ParamsScanPa {
  jogadorX: number;
  jogadorZ: number;
  forwardX: number;
  forwardZ: number;
  tamanhoMapa: number;
  obterTileId: (gx: number, gz: number) => string | null;
  alcance?: number;
}

/**
 * Escaneia o campo de até `alcance` blocos (padrão 15) à frente do jogador e
 * retorna no máximo 1 tile (o mais próximo) para cada tipo coletável com a pá.
 */
export function selecionarAlvosColetaPa(params: ParamsScanPa): ResultadoScanPa {
  const {
    jogadorX,
    jogadorZ,
    tamanhoMapa,
    obterTileId,
    alcance = ALCANCE_SCAN_PA_BLOCOS,
  } = params;

  const norm = Math.hypot(params.forwardX, params.forwardZ);
  if (norm < 1e-4 || tamanhoMapa <= 0) {
    return { terra_seca: null, areia: null };
  }
  const fx = params.forwardX / norm;
  const fz = params.forwardZ / norm;
  const rx = -fz;
  const rz = fx;
  const metade = tamanhoMapa * 0.5;
  const pGx = Math.floor(jogadorX + metade);
  const pGz = Math.floor(jogadorZ + metade);
  const alcanceMax = Math.max(1, alcance);
  const limiteDist2 = (alcanceMax + 0.5) * (alcanceMax + 0.5);

  let melhorTerra: AlvoTilePa | null = null;
  let melhorAreia: AlvoTilePa | null = null;

  const minGx = Math.max(0, pGx - alcanceMax);
  const maxGx = Math.min(tamanhoMapa - 1, pGx + alcanceMax);
  const minGz = Math.max(0, pGz - alcanceMax);
  const maxGz = Math.min(tamanhoMapa - 1, pGz + alcanceMax);

  for (let gz = minGz; gz <= maxGz; gz++) {
    const sz = gz - metade + 0.5;
    const vz = sz - jogadorZ;
    for (let gx = minGx; gx <= maxGx; gx++) {
      const sx = gx - metade + 0.5;
      const vx = sx - jogadorX;
      const dist2 = vx * vx + vz * vz;
      if (dist2 < 0.25 || dist2 > limiteDist2) continue;

      const fwd = vx * fx + vz * fz;
      if (fwd < 0 || fwd > alcanceMax + 0.5) continue;

      const lat = Math.abs(vx * rx + vz * rz);
      if (lat > LARGURA_LATERAL_SCAN_PA) continue;

      const tileId = obterTileId(gx, gz);
      if (!tileId) continue;

      const tipo = classificarTipoColetaPa(tileId);
      if (!tipo) continue;

      if (tipo === 'terra_seca') {
        if (!melhorTerra || dist2 < melhorTerra.dist2) {
          melhorTerra = { gx, gz, sx, sz, tipo, dist2 };
        }
      } else if (!melhorAreia || dist2 < melhorAreia.dist2) {
        melhorAreia = { gx, gz, sx, sz, tipo, dist2 };
      }
    }
  }

  return { terra_seca: melhorTerra, areia: melhorAreia };
}

/** Constrói uma única geometria mesclada (haste + ponta) apontando para baixo (-Y). */
function criarGeometriaSetaBaixoMesclada(): THREE.BufferGeometry {
  const cone = new THREE.ConeGeometry(0.28, 0.46, 8);
  cone.rotateX(Math.PI); // ponta para baixo em -Y
  cone.translate(0, 0.23, 0);
  const coneNI = cone.toNonIndexed();

  const haste = new THREE.CylinderGeometry(0.095, 0.095, 0.56, 8);
  haste.translate(0, 0.46 + 0.28, 0);
  const hasteNI = haste.toNonIndexed();

  const posA = coneNI.getAttribute('position') as THREE.BufferAttribute;
  const posB = hasteNI.getAttribute('position') as THREE.BufferAttribute;
  const normA = coneNI.getAttribute('normal') as THREE.BufferAttribute;
  const normB = hasteNI.getAttribute('normal') as THREE.BufferAttribute;

  const totalVerts = posA.count + posB.count;
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);

  positions.set(posA.array as Float32Array, 0);
  positions.set(posB.array as Float32Array, posA.count * 3);
  normals.set(normA.array as Float32Array, 0);
  normals.set(normB.array as Float32Array, normA.count * 3);

  cone.dispose();
  coneNI.dispose();
  haste.dispose();
  hasteNI.dispose();

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.computeBoundingSphere();
  return merged;
}

interface SetaInstancia {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  baseY: number;
  ativa: boolean;
}

/**
 * Controlador 3D leve (zero alocações por frame) para exibir no máximo
 * 1 seta piscante para baixo por tipo de terreno coletável à frente do jogador
 * enquanto ele segura uma pá.
 */
export class IndicadorPa3D {
  private readonly grupo = new THREE.Group();
  private readonly geometria: THREE.BufferGeometry;
  private readonly setas: Record<TipoColetaPa, SetaInstancia>;
  private ultimoScanTempo = -999;
  private ultimoGx = Number.NaN;
  private ultimoGz = Number.NaN;
  private ultimoFx = 0;
  private ultimoFz = 0;
  private visivel = false;

  constructor(private readonly scene: THREE.Scene) {
    this.grupo.name = 'indicador_pa_grupo';
    this.grupo.visible = false;
    this.geometria = criarGeometriaSetaBaixoMesclada();

    const matArgila = new THREE.MeshStandardMaterial({
      color: 0xf08a4b,
      emissive: 0xd95f1e,
      emissiveIntensity: 0.9,
      roughness: 0.35,
      metalness: 0.05,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const meshArgila = new THREE.Mesh(this.geometria, matArgila);
    meshArgila.name = 'indicador_pa_argila';
    meshArgila.castShadow = false;
    meshArgila.receiveShadow = false;
    meshArgila.visible = false;
    meshArgila.userData.geoPropria = true;
    meshArgila.renderOrder = 6;

    const matAreia = new THREE.MeshStandardMaterial({
      color: 0xffe055,
      emissive: 0xe6ad14,
      emissiveIntensity: 0.95,
      roughness: 0.3,
      metalness: 0.05,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const meshAreia = new THREE.Mesh(this.geometria, matAreia);
    meshAreia.name = 'indicador_pa_areia';
    meshAreia.castShadow = false;
    meshAreia.receiveShadow = false;
    meshAreia.visible = false;
    meshAreia.userData.geoPropria = true;
    meshAreia.renderOrder = 6;

    if (!bloquearSeObjetoPesado(meshArgila, 'indicador_pa_seta_argila')) {
      this.grupo.add(meshArgila);
    }
    if (!bloquearSeObjetoPesado(meshAreia, 'indicador_pa_seta_areia')) {
      this.grupo.add(meshAreia);
    }

    this.setas = {
      terra_seca: { mesh: meshArgila, material: matArgila, baseY: 0, ativa: false },
      areia: { mesh: meshAreia, material: matAreia, baseY: 0, ativa: false },
    };
    this.scene.add(this.grupo);
  }

  ocultar(): void {
    if (!this.visivel) return;
    this.visivel = false;
    this.grupo.visible = false;
    this.setas.terra_seca.ativa = false;
    this.setas.terra_seca.mesh.visible = false;
    this.setas.areia.ativa = false;
    this.setas.areia.mesh.visible = false;
  }

  atualizar(params: {
    tempo: number;
    jogadorX: number;
    jogadorZ: number;
    forwardX: number;
    forwardZ: number;
    tamanhoMapa: number;
    obterTileId: (gx: number, gz: number) => string | null;
    obterAltura: (sx: number, sz: number) => number;
  }): void {
    const { tempo, jogadorX, jogadorZ, forwardX, forwardZ, tamanhoMapa, obterTileId, obterAltura } = params;
    const norm = Math.hypot(forwardX, forwardZ);
    if (norm < 1e-4 || tamanhoMapa <= 0) {
      this.ocultar();
      return;
    }
    const fx = forwardX / norm;
    const fz = forwardZ / norm;
    const metade = tamanhoMapa * 0.5;
    const pGx = Math.floor(jogadorX + metade);
    const pGz = Math.floor(jogadorZ + metade);

    const girou = fx * this.ultimoFx + fz * this.ultimoFz < 0.96;
    const mudouTile = pGx !== this.ultimoGx || pGz !== this.ultimoGz;
    const expirou = tempo - this.ultimoScanTempo >= INTERVALO_SCAN_PA_SEG;

    if (!this.visivel || girou || mudouTile || expirou) {
      this.ultimoScanTempo = tempo;
      this.ultimoGx = pGx;
      this.ultimoGz = pGz;
      this.ultimoFx = fx;
      this.ultimoFz = fz;

      const alvos = selecionarAlvosColetaPa({
        jogadorX,
        jogadorZ,
        forwardX: fx,
        forwardZ: fz,
        tamanhoMapa,
        obterTileId,
      });

      this.aplicarAlvo('terra_seca', alvos.terra_seca, obterAltura);
      this.aplicarAlvo('areia', alvos.areia, obterAltura);
      this.visivel = true;
      this.grupo.visible = this.setas.terra_seca.ativa || this.setas.areia.ativa;
    }

    // Animação piscante + bob vertical para baixo (zero alocações)
    const pulso = 0.5 + 0.5 * Math.sin(tempo * 7.5);
    const opacidade = 0.25 + 0.75 * pulso;
    const emissao = 0.35 + 1.35 * pulso;
    const bob = Math.sin(tempo * 5.2) * 0.16;

    const sArgila = this.setas.terra_seca;
    if (sArgila.ativa) {
      sArgila.mesh.position.y = sArgila.baseY + bob;
      sArgila.material.opacity = opacidade;
      sArgila.material.emissiveIntensity = emissao;
    }
    const sAreia = this.setas.areia;
    if (sAreia.ativa) {
      sAreia.mesh.position.y = sAreia.baseY + bob;
      sAreia.material.opacity = opacidade;
      sAreia.material.emissiveIntensity = emissao;
    }
  }

  private aplicarAlvo(
    tipo: TipoColetaPa,
    alvo: AlvoTilePa | null,
    obterAltura: (sx: number, sz: number) => number,
  ): void {
    const inst = this.setas[tipo];
    if (!alvo) {
      inst.ativa = false;
      inst.mesh.visible = false;
      return;
    }
    const alt = obterAltura(alvo.sx, alvo.sz);
    inst.baseY = alt + ALTURA_BASE_SETA;
    inst.mesh.position.set(alvo.sx, inst.baseY, alvo.sz);
    inst.mesh.visible = true;
    inst.ativa = true;
  }

  dispose(): void {
    this.scene.remove(this.grupo);
    this.setas.terra_seca.material.dispose();
    this.setas.areia.material.dispose();
    this.geometria.dispose();
  }
}
