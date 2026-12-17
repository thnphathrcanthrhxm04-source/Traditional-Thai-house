import * as THREE from 'three';

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface FairTextureSet {
  teakAlbedo: THREE.CanvasTexture;
  teakBump: THREE.CanvasTexture;
  groundAlbedo: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  roofTileAlbedo: THREE.CanvasTexture;
  waterNormal: THREE.Texture;
  goldPattern: THREE.CanvasTexture;
  dispose: () => void;
}

export function createFairTextures(maxAnisotropy: number, highRes: boolean): FairTextureSet {
  const texSize = highRes ? 1024 : 512;

  // 1. Aged Thai Teak Wood (ไม้สักทอง)
  const teakCanvas = document.createElement('canvas');
  teakCanvas.width = texSize;
  teakCanvas.height = texSize;
  const tCtx = teakCanvas.getContext('2d')!;
  tCtx.fillStyle = '#4A2B18';
  tCtx.fillRect(0, 0, texSize, texSize);

  const plankCount = 8;
  const plankH = texSize / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    const shade = (p % 3) * 8 - 8;
    tCtx.fillStyle = `rgb(${74 + shade}, ${43 + Math.floor(shade * 0.6)}, ${24 + Math.floor(shade * 0.4)})`;
    tCtx.fillRect(0, y0, texSize, plankH - 3);

    // Organic wood grain streaks
    for (let g = 0; g < 65; g++) {
      const gy = y0 + Math.random() * (plankH - 4);
      tCtx.strokeStyle =
        g % 2 === 0 ? 'rgba(30, 15, 7, 0.28)' : 'rgba(130, 78, 42, 0.22)';
      tCtx.lineWidth = 1 + Math.random() * 2.2;
      tCtx.beginPath();
      tCtx.moveTo(0, gy);
      tCtx.bezierCurveTo(
        texSize * 0.33,
        gy + (Math.random() - 0.5) * 8,
        texSize * 0.66,
        gy + (Math.random() - 0.5) * 8,
        texSize,
        gy
      );
      tCtx.stroke();
    }

    // Plank seam
    tCtx.fillStyle = '#1E0F08';
    tCtx.fillRect(0, y0 + plankH - 3, texSize, 3);
  }

  const teakAlbedo = new THREE.CanvasTexture(teakCanvas);
  teakAlbedo.colorSpace = THREE.SRGBColorSpace;
  teakAlbedo.wrapS = THREE.RepeatWrapping;
  teakAlbedo.wrapT = THREE.RepeatWrapping;
  teakAlbedo.anisotropy = maxAnisotropy;

  // Teak bump map
  const teakBumpCanvas = document.createElement('canvas');
  teakBumpCanvas.width = texSize;
  teakBumpCanvas.height = texSize;
  const tbCtx = teakBumpCanvas.getContext('2d')!;
  tbCtx.fillStyle = '#999999';
  tbCtx.fillRect(0, 0, texSize, texSize);
  for (let p = 0; p < plankCount; p++) {
    const y0 = p * plankH;
    tbCtx.fillStyle = '#222222';
    tbCtx.fillRect(0, y0 + plankH - 3, texSize, 3);
    for (let g = 0; g < 45; g++) {
      tbCtx.fillStyle = g % 2 === 0 ? 'rgba(60,60,60,0.35)' : 'rgba(210,210,210,0.25)';
      tbCtx.fillRect(0, y0 + Math.random() * (plankH - 4), texSize, 1.5);
    }
  }
  const teakBump = new THREE.CanvasTexture(teakBumpCanvas);
  teakBump.wrapS = THREE.RepeatWrapping;
  teakBump.wrapT = THREE.RepeatWrapping;
  teakBump.anisotropy = maxAnisotropy;

  // 2. Temple Courtyard Ground (ลานดิน & ศิลาแลง)
  const gCanvas = document.createElement('canvas');
  gCanvas.width = texSize;
  gCanvas.height = texSize;
  const gCtx = gCanvas.getContext('2d')!;
  gCtx.fillStyle = '#282019';
  gCtx.fillRect(0, 0, texSize, texSize);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * texSize;
    const y = Math.random() * texSize;
    const r = 1 + Math.random() * 3.5;
    const v = 26 + Math.floor(Math.random() * 34);
    gCtx.fillStyle = `rgb(${v + 12}, ${v + 5}, ${v - 2})`;
    gCtx.beginPath();
    gCtx.arc(x, y, r, 0, Math.PI * 2);
    gCtx.fill();
  }
  // Subtle paving stone grid
  gCtx.strokeStyle = 'rgba(15, 11, 8, 0.35)';
  gCtx.lineWidth = 2;
  const gridStep = texSize / 6;
  for (let i = 0; i <= 6; i++) {
    gCtx.beginPath();
    gCtx.moveTo(i * gridStep, 0);
    gCtx.lineTo(i * gridStep, texSize);
    gCtx.stroke();
    gCtx.beginPath();
    gCtx.moveTo(0, i * gridStep);
    gCtx.lineTo(texSize, i * gridStep);
    gCtx.stroke();
  }

  const groundAlbedo = new THREE.CanvasTexture(gCanvas);
  groundAlbedo.colorSpace = THREE.SRGBColorSpace;
  groundAlbedo.wrapS = THREE.RepeatWrapping;
  groundAlbedo.wrapT = THREE.RepeatWrapping;
  groundAlbedo.repeat.set(16, 16);
  groundAlbedo.anisotropy = maxAnisotropy;

  const groundBump = new THREE.CanvasTexture(gCanvas);
  groundBump.wrapS = THREE.RepeatWrapping;
  groundBump.wrapT = THREE.RepeatWrapping;
  groundBump.repeat.set(16, 16);
  groundBump.anisotropy = maxAnisotropy;

  // 3. Thai Clay Roof Tiles (กระเบื้องเกล็ดปลาเรือนไทย)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512;
  rCanvas.height = 512;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#5E2618';
  rCtx.fillRect(0, 0, 512, 512);
  const cols = 12;
  const rows = 14;
  const cw = 512 / cols;
  const rh = 512 / rows;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = col * cw + (row % 2 === 0 ? 0 : cw * 0.5);
      const cy = row * rh;
      const tone = ((row * 7 + col * 13) % 18) - 9;
      rCtx.fillStyle = `rgb(${102 + tone}, ${44 + Math.floor(tone * 0.5)}, ${28 + Math.floor(tone * 0.3)})`;
      rCtx.beginPath();
      rCtx.arc(cx, cy, cw * 0.55, 0, Math.PI);
      rCtx.fill();
      rCtx.strokeStyle = 'rgba(25, 10, 6, 0.5)';
      rCtx.lineWidth = 1.5;
      rCtx.stroke();
    }
  }
  const roofTileAlbedo = new THREE.CanvasTexture(rCanvas);
  roofTileAlbedo.colorSpace = THREE.SRGBColorSpace;
  roofTileAlbedo.wrapS = THREE.RepeatWrapping;
  roofTileAlbedo.wrapT = THREE.RepeatWrapping;
  roofTileAlbedo.repeat.set(4, 3);
  roofTileAlbedo.anisotropy = maxAnisotropy;

  // 4. Water Normal Texture (ผิวน้ำอ่างตักไข่)
  const wSize = 256;
  const wData = new Uint8Array(wSize * wSize * 4);
  for (let y = 0; y < wSize; y++) {
    for (let x = 0; x < wSize; x++) {
      const u = (x / wSize) * Math.PI * 2;
      const v = (y / wSize) * Math.PI * 2;
      const dx = Math.cos(u * 4 + Math.sin(v * 3)) * 0.35 + Math.cos(u * 9) * 0.15;
      const dy = Math.sin(v * 4 + Math.cos(u * 3)) * 0.35 + Math.sin(v * 9) * 0.15;
      const idx = (y * wSize + x) * 4;
      wData[idx] = Math.floor((dx * 0.5 + 0.5) * 255);
      wData[idx + 1] = Math.floor((dy * 0.5 + 0.5) * 255);
      wData[idx + 2] = 240;
      wData[idx + 3] = 255;
    }
  }
  const waterNormal = new THREE.DataTexture(wData, wSize, wSize, THREE.RGBAFormat);
  waterNormal.wrapS = THREE.RepeatWrapping;
  waterNormal.wrapT = THREE.RepeatWrapping;
  waterNormal.repeat.set(3, 3);
  waterNormal.needsUpdate = true;

  // 5. Thai Gold Leaf Ornament Texture
  const goldCanvas = document.createElement('canvas');
  goldCanvas.width = 512;
  goldCanvas.height = 512;
  const goCtx = goldCanvas.getContext('2d')!;
  goCtx.fillStyle = '#D4A024';
  goCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const px = i * 64 + 32;
      const py = j * 64 + 32;
      goCtx.strokeStyle = 'rgba(255, 240, 170, 0.55)';
      goCtx.lineWidth = 2;
      goCtx.beginPath();
      goCtx.moveTo(px, py - 24);
      goCtx.quadraticCurveTo(px + 18, py, px, py + 24);
      goCtx.quadraticCurveTo(px - 18, py, px, py - 24);
      goCtx.stroke();
    }
  }
  const goldPattern = new THREE.CanvasTexture(goldCanvas);
  goldPattern.colorSpace = THREE.SRGBColorSpace;
  goldPattern.wrapS = THREE.RepeatWrapping;
  goldPattern.wrapT = THREE.RepeatWrapping;
  goldPattern.anisotropy = maxAnisotropy;

  return {
    teakAlbedo,
    teakBump,
    groundAlbedo,
    groundBump,
    roofTileAlbedo,
    waterNormal,
    goldPattern,
    dispose: () => {
      teakAlbedo.dispose();
      teakBump.dispose();
      groundAlbedo.dispose();
      groundBump.dispose();
      roofTileAlbedo.dispose();
      waterNormal.dispose();
      goldPattern.dispose();
    },
  };
}
