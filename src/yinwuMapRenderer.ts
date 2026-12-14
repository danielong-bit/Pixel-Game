import {
  MAP_DATA,
  ZONE_THEME_STYLES,
  getConnectionBadgeCenter,
  isDoorLocked,
  isZoneLocked,
  resolvePlayerMarkerZoneInLayer,
  type MapCanvasHit,
  type MapLayerConfig,
  type MapState,
} from './yinwuMapData';

const bgImageCache = new Map<string, HTMLImageElement>();

function getCachedBgImage(url: string, onLoad?: () => void): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = bgImageCache.get(url);
  if (!img) {
    img = new Image();
    img.crossOrigin = 'anonymous';
    if (onLoad) img.onload = onLoad;
    img.src = url;
    bgImageCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawRoundedRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.lineTo(x + w - rr, y);
  g.quadraticCurveTo(x + w, y, x + w, y + rr);
  g.lineTo(x + w, y + h - rr);
  g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  g.lineTo(x + rr, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - rr);
  g.lineTo(x, y + rr);
  g.quadraticCurveTo(x, y, x + rr, y);
  g.closePath();
}

function drawCompassRose(g: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  g.save();
  g.translate(cx, cy);
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fillStyle = 'rgba(10, 17, 28, 0.86)';
  g.fill();
  g.strokeStyle = 'rgba(200, 164, 93, 0.78)';
  g.lineWidth = 1.2;
  g.stroke();

  g.strokeStyle = 'rgba(200, 164, 93, 0.35)';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, -r + 3);
  g.lineTo(0, r - 3);
  g.moveTo(-r + 3, 0);
  g.lineTo(r - 3, 0);
  g.stroke();

  g.beginPath();
  g.moveTo(0, -r + 2);
  g.lineTo(3.5, -2);
  g.lineTo(0, -4.5);
  g.lineTo(-3.5, -2);
  g.closePath();
  g.fillStyle = '#fde68a';
  g.fill();

  g.font = 'bold 8px "Noto Serif SC", serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#fde68a';
  g.fillText('北', 0, -r - 6);
  g.fillStyle = '#94a3b8';
  g.fillText('南', 0, r + 6);
  g.fillText('西', -r - 6, 0);
  g.fillText('东', r + 6, 0);
  g.restore();
}

function drawCroppedIllustratedPlate(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement,
  layer: MapLayerConfig,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const crop = layer.bgCrop ?? { sx: 0, sy: 0, sw: 1, sh: 1 };
  const sx = crop.sx * img.naturalWidth;
  const sy = crop.sy * img.naturalHeight;
  const sw = crop.sw * img.naturalWidth;
  const sh = crop.sh * img.naturalHeight;
  g.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

export interface RenderYinwuMapOptions {
  canvas: HTMLCanvasElement;
  state: MapState;
  hoverHit: MapCanvasHit;
  pulseTimeSec: number;
  onAssetLoaded?: () => void;
}

export const MAP_PAD = { x: 14, y: 12, bottom: 32 };

export function canvasPointToNorm(
  canvas: HTMLCanvasElement,
  clientX: number,
  clientY: number,
): { u: number; v: number } | null {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const mx = (clientX - rect.left) * (canvas.width / rect.width);
  const my = (clientY - rect.top) * (canvas.height / rect.height);
  const mapW = canvas.width - MAP_PAD.x * 2;
  const mapH = canvas.height - MAP_PAD.y - MAP_PAD.bottom;
  return {
    u: (mx - MAP_PAD.x) / mapW,
    v: (my - MAP_PAD.y) / mapH,
  };
}

function drawPulsingPlayerBeacon(
  g: CanvasRenderingContext2D,
  px: number,
  py: number,
  pulseTimeSec: number,
  label = '林小盏所在',
): void {
  const pulse = (Math.sin(pulseTimeSec * 4.4) + 1) * 0.5;
  g.save();

  // Outer cyan radar ring
  g.beginPath();
  g.arc(px, py, 9 + pulse * 8, 0, Math.PI * 2);
  g.fillStyle = `rgba(56, 189, 248, ${0.36 - pulse * 0.24})`;
  g.fill();

  g.beginPath();
  g.arc(px, py, 5.5, 0, Math.PI * 2);
  g.fillStyle = '#38bdf8';
  g.fill();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 2;
  g.stroke();

  if (label) {
    g.font = 'bold 10.5px "Noto Serif SC", sans-serif';
    const tw = g.measureText(label).width + 14;
    const lx = px + 10;
    const ly = py - 9;
    drawRoundedRect(g, lx, ly, tw, 18, 4);
    g.fillStyle = 'rgba(7, 15, 28, 0.92)';
    g.fill();
    g.strokeStyle = 'rgba(56, 189, 248, 0.82)';
    g.lineWidth = 1.1;
    g.stroke();

    g.fillStyle = '#e0f2fe';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(label, lx + 7, py + 0.5);
  }
  g.restore();
}

/**
 * Renders the Regional World Map Preview (`九州大地图`) when the player clicks the top-left `大地图` button.
 */
function renderWorldContinentPreview(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  mapW: number,
  mapH: number,
  tx: (u: number) => number,
  ty: (v: number) => number,
  layer: MapLayerConfig,
  state: MapState,
  hoverHit: MapCanvasHit,
  pulseTimeSec: number,
  onAssetLoaded?: () => void,
): void {
  // Deep indigo ink-wash parchment ocean + mountain contours
  const bg = g.createRadialGradient(W * 0.5, H * 0.48, 40, W * 0.5, H * 0.5, W * 0.65);
  bg.addColorStop(0, '#132135');
  bg.addColorStop(0.55, '#0c1624');
  bg.addColorStop(1, '#070d16');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // Subtle illustrated town preview vignette centered inside the Yinwu Town seal
  const townImg = getCachedBgImage(layer.bgImage, onAssetLoaded);
  if (townImg) {
    g.save();
    g.beginPath();
    g.arc(tx(0.5), ty(0.48), Math.min(mapW, mapH) * 0.30, 0, Math.PI * 2);
    g.clip();
    g.globalAlpha = 0.72;
    drawCroppedIllustratedPlate(
      g,
      townImg,
      layer,
      tx(0.24),
      ty(0.14),
      mapW * 0.52,
      mapH * 0.68,
    );
    g.restore();

    // Antique gold medallion border around Yinwu Ancient Town
    g.save();
    g.beginPath();
    g.arc(tx(0.5), ty(0.48), Math.min(mapW, mapH) * 0.30, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(250, 204, 21, 0.82)';
    g.lineWidth = 2.4;
    g.stroke();
    g.beginPath();
    g.arc(tx(0.5), ty(0.48), Math.min(mapW, mapH) * 0.32, 0, Math.PI * 2);
    g.strokeStyle = 'rgba(200, 164, 93, 0.35)';
    g.setLineDash([6, 6]);
    g.lineWidth = 1.2;
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  // Subtle cartographic compass lines
  g.save();
  g.strokeStyle = 'rgba(200, 164, 93, 0.14)';
  g.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    g.beginPath();
    g.moveTo(tx(0.5), ty(0.48));
    g.lineTo(tx(0.5) + Math.cos(a) * W * 0.55, ty(0.48) + Math.sin(a) * H * 0.55);
    g.stroke();
  }
  g.restore();

  // Routes to surrounding fogged regions
  for (const conn of layer.connections) {
    const a = layer.zones.find((z) => z.id === conn.fromZoneId);
    const b = layer.zones.find((z) => z.id === conn.toZoneId);
    if (!a || !b) continue;
    g.save();
    g.strokeStyle = 'rgba(148, 163, 184, 0.42)';
    g.lineWidth = 2;
    g.setLineDash([6, 6]);
    g.beginPath();
    g.moveTo(tx(a.pinX), ty(a.pinY));
    g.lineTo(tx(b.pinX), ty(b.pinY));
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  // Draw region pins
  for (const zone of layer.zones) {
    const locked = isZoneLocked(zone, state.unlockedDoors);
    const isHov = hoverHit?.kind === 'zone' && hoverHit.zone.id === zone.id;
    const cx = tx(zone.pinX);
    const cy = ty(zone.pinY);
    const bw = locked ? 154 : 186;
    const bh = locked ? 46 : 56;

    g.save();
    drawRoundedRect(g, cx - bw * 0.5, cy - bh * 0.5, bw, bh, 8);
    g.fillStyle = locked
      ? 'rgba(15, 23, 42, 0.86)'
      : isHov
        ? 'rgba(146, 84, 18, 0.94)'
        : 'rgba(12, 22, 38, 0.92)';
    g.fill();
    g.strokeStyle = locked ? 'rgba(148, 163, 184, 0.42)' : isHov ? '#fef08a' : '#d4af37';
    g.lineWidth = locked ? 1.2 : 2.2;
    g.stroke();

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = locked ? '#94a3b8' : '#fef08a';
    g.font = locked ? 'bold 12px "Noto Serif SC", serif' : 'bold 14px "Noto Serif SC", serif';
    g.fillText(zone.name, cx, cy - 8);
    g.fillStyle = locked ? '#64748b' : '#fde68a';
    g.font = '10.5px "Noto Serif SC", sans-serif';
    g.fillText(locked ? zone.subtitle : '点击进入【阴雾古镇舆图】', cx, cy + 12);
    g.restore();
  }

  drawPulsingPlayerBeacon(g, tx(0.50) - 24, ty(0.48) + 46, pulseTimeSec, '林小盏当前在阴雾古镇');
  drawCompassRose(g, W - 52, 54, 18);
}

/**
 * Renders the Illustrated Texture Map Mode (default) — matches `image_798d8e25.png` with
 * crisp full-bleed Nano Banana map plates, antique-gold clickable location badges,
 * live pulsing cyan player pin, interactive lock gate badge, and cross-layer exits.
 */
function renderIllustratedTextureLayer(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  mapW: number,
  mapH: number,
  tx: (u: number) => number,
  ty: (v: number) => number,
  layer: MapLayerConfig,
  state: MapState,
  hoverHit: MapCanvasHit,
  pulseTimeSec: number,
  onAssetLoaded?: () => void,
): void {
  const frameX = MAP_PAD.x;
  const frameY = MAP_PAD.y;

  // Inner antique-gold framed illustrated map plate
  g.save();
  drawRoundedRect(g, frameX, frameY, mapW, mapH, 10);
  g.clip();

  const img = getCachedBgImage(layer.bgImage, onAssetLoaded);
  if (img) {
    drawCroppedIllustratedPlate(g, img, layer, frameX, frameY, mapW, mapH);
    // Subtle dark vignette at edges so gold border & interactive pins pop clearly
    const vig = g.createRadialGradient(
      frameX + mapW * 0.5,
      frameY + mapH * 0.5,
      mapW * 0.28,
      frameX + mapW * 0.5,
      frameY + mapH * 0.5,
      mapW * 0.62,
    );
    vig.addColorStop(0, 'rgba(6, 11, 20, 0.04)');
    vig.addColorStop(1, 'rgba(6, 11, 20, 0.42)');
    g.fillStyle = vig;
    g.fillRect(frameX, frameY, mapW, mapH);
  } else {
    g.fillStyle = '#0c1624';
    g.fillRect(frameX, frameY, mapW, mapH);
  }
  g.restore();

  // Antique-gold double frame around the illustrated map plate
  g.save();
  drawRoundedRect(g, frameX, frameY, mapW, mapH, 10);
  g.strokeStyle = 'rgba(212, 175, 55, 0.78)';
  g.lineWidth = 2;
  g.stroke();
  g.restore();

  // Interactive Landmark Badges ("点击直达" / "点击放大详图") positioned directly on architecture
  const playerMarkerZone = resolvePlayerMarkerZoneInLayer(layer.id, state.playerZoneId);
  for (const zone of layer.zones) {
    const isCurrent = playerMarkerZone?.id === zone.id;
    const isHovered = hoverHit?.kind === 'zone' && hoverHit.zone.id === zone.id;
    const locked = isZoneLocked(zone, state.unlockedDoors);

    const cx = tx(zone.pinX);
    const cy = ty(zone.pinY);
    const titleText = `${zone.numberBadge} ${zone.shortName}`;
    const actionText = locked
      ? '🔒 封锁中'
      : layer.id === 'overworld'
        ? '展开详图'
        : '点击直达';

    g.save();
    g.font = 'bold 12px "Noto Serif SC", serif';
    const tw1 = g.measureText(titleText).width;
    g.font = 'bold 10px "Noto Serif SC", sans-serif';
    const tw2 = g.measureText(actionText).width;
    const pillW = tw1 + tw2 + 34;
    const pillH = 28;
    const px0 = Math.max(frameX + 8, Math.min(frameX + mapW - pillW - 8, cx - pillW * 0.5));
    const py0 = Math.max(frameY + 12, Math.min(frameY + mapH - pillH - 8, cy - pillH * 0.5));

    if (isCurrent || isHovered) {
      g.shadowColor = isCurrent ? 'rgba(56, 189, 248, 0.72)' : 'rgba(250, 204, 21, 0.65)';
      g.shadowBlur = 14;
    }

    // Dark navy antique-gold tag pill
    drawRoundedRect(g, px0, py0, pillW, pillH, 6);
    g.fillStyle = locked
      ? 'rgba(42, 14, 28, 0.94)'
      : isHovered
        ? 'rgba(18, 42, 68, 0.96)'
        : isCurrent
          ? 'rgba(12, 36, 58, 0.95)'
          : 'rgba(9, 15, 26, 0.90)';
    g.fill();
    g.strokeStyle = locked
      ? '#fb7185'
      : isCurrent
        ? '#38bdf8'
        : isHovered
          ? '#fef08a'
          : 'rgba(212, 175, 55, 0.85)';
    g.lineWidth = isCurrent || isHovered ? 2.1 : 1.3;
    g.stroke();
    g.shadowBlur = 0;

    // Zone Name
    g.font = 'bold 12px "Noto Serif SC", serif';
    g.fillStyle = locked ? '#fecdd3' : isCurrent ? '#e0f2fe' : '#f8fafc';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillText(titleText, px0 + 10, py0 + pillH * 0.5 + 0.5);

    // Golden "点击直达" mini pill on right side (exact visual match to image_798d8e25.png!)
    const badgeX = px0 + tw1 + 16;
    const badgeW = tw2 + 12;
    drawRoundedRect(g, badgeX, py0 + 4, badgeW, pillH - 8, 4);
    g.fillStyle = locked
      ? 'rgba(159, 18, 57, 0.92)'
      : isHovered
        ? '#f59e0b'
        : '#d4a24c';
    g.fill();

    g.font = 'bold 10px "Noto Serif SC", sans-serif';
    g.fillStyle = locked ? '#fff1f2' : '#0b1220';
    g.textAlign = 'center';
    g.fillText(actionText, badgeX + badgeW * 0.5, py0 + pillH * 0.5 + 0.5);
    g.restore();
  }

  // Interactive Lockable Door Badges (e.g. 封锁铁门 in school map)
  for (const conn of layer.connections) {
    if (!conn.doorId || !conn.doorLabel) continue;
    const center = getConnectionBadgeCenter(layer, conn, true);
    if (!center) continue;
    const mx = tx(center[0]);
    const my = ty(center[1]);
    const locked = isDoorLocked(conn.doorId, state.unlockedDoors);
    const isHov = hoverHit?.kind === 'door' && hoverHit.connection.id === conn.id;
    const labelText = locked ? `🔒 ${conn.doorLabel}（点击解锁）` : `🔓 ${conn.doorLabel}（已开）`;

    g.save();
    g.font = 'bold 11px "Noto Serif SC", serif';
    const bw = g.measureText(labelText).width + 20;
    const bh = 25;
    drawRoundedRect(g, mx - bw * 0.5, my - bh * 0.5, bw, bh, 5);
    g.fillStyle = locked
      ? isHov
        ? 'rgba(159, 18, 57, 0.98)'
        : 'rgba(88, 12, 34, 0.95)'
      : 'rgba(12, 74, 58, 0.94)';
    g.fill();
    g.strokeStyle = locked ? '#fb7185' : '#34d399';
    g.lineWidth = isHov ? 2.2 : 1.5;
    g.stroke();

    g.fillStyle = locked ? '#ffe4e6' : '#d1fae5';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(labelText, mx, my + 0.5);
    g.restore();
  }

  // Cross-Layer Exit Portals (e.g. ← 石街 · 主要大街, ↓ 校门 · 返回大街)
  for (const ex of layer.exits) {
    const isHov = hoverHit?.kind === 'exit' && hoverHit.exit.id === ex.id;
    const exX = tx(ex.pinX);
    const exY = ty(ex.pinY);
    g.save();
    g.font = 'bold 11px "Noto Serif SC", serif';
    const ew = Math.max(122, g.measureText(ex.label).width + 24);
    const eh = 26;
    const x0 = Math.max(frameX + 8, Math.min(frameX + mapW - ew - 8, exX - ew * 0.5));
    const y0 = Math.max(frameY + 8, Math.min(frameY + mapH - eh - 8, exY - eh * 0.5));

    drawRoundedRect(g, x0, y0, ew, eh, 5);
    g.fillStyle = isHov ? 'rgba(14, 116, 144, 0.95)' : 'rgba(10, 22, 38, 0.92)';
    g.fill();
    g.strokeStyle = isHov ? '#7dd3fc' : 'rgba(200, 164, 93, 0.80)';
    g.lineWidth = isHov ? 1.8 : 1.2;
    g.stroke();

    g.fillStyle = isHov ? '#ffffff' : '#bae6fd';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(ex.label, x0 + ew * 0.5, y0 + eh * 0.5 + 0.5);
    g.restore();
  }

  // Live Pulsing Blue Player Beacon ("林小盏所在")
  if (playerMarkerZone) {
    const px = tx(playerMarkerZone.pinX) - 24;
    const py = Math.min(frameY + mapH - 18, ty(playerMarkerZone.pinY) + 27);
    drawPulsingPlayerBeacon(g, px, py, pulseTimeSec, '林小盏所在');
  }
}

/**
 * Classic schematic vector fallback (when the user explicitly toggles schematic mode).
 */
function renderSchematicLayer(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  mapW: number,
  mapH: number,
  tx: (u: number) => number,
  ty: (v: number) => number,
  layer: MapLayerConfig,
  state: MapState,
  hoverHit: MapCanvasHit,
  pulseTimeSec: number,
): void {
  g.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  g.lineWidth = 1;
  for (let x = 44; x < W; x += 56) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 36; y < H; y += 56) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }

  for (const conn of layer.connections) {
    const a = layer.zones.find((z) => z.id === conn.fromZoneId);
    const b = layer.zones.find((z) => z.id === conn.toZoneId);
    if (!a || !b) continue;
    const locked = isDoorLocked(conn.doorId, state.unlockedDoors);
    g.save();
    g.strokeStyle = locked ? 'rgba(225, 29, 72, 0.60)' : 'rgba(196, 152, 74, 0.68)';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(tx(a.rx + a.rw * 0.5), ty(a.ry + a.rh * 0.5));
    g.lineTo(tx(b.rx + b.rw * 0.5), ty(b.ry + b.rh * 0.5));
    g.stroke();
    g.restore();
  }

  const playerMarkerZone = resolvePlayerMarkerZoneInLayer(layer.id, state.playerZoneId);
  for (const zone of layer.zones) {
    const theme = ZONE_THEME_STYLES[zone.theme];
    const isCurrent = playerMarkerZone?.id === zone.id;
    const isHovered = hoverHit?.kind === 'zone' && hoverHit.zone.id === zone.id;
    const locked = isZoneLocked(zone, state.unlockedDoors);
    const zx = tx(zone.rx);
    const zy = ty(zone.ry);
    const zw = zone.rw * mapW;
    const zh = zone.rh * mapH;

    g.save();
    drawRoundedRect(g, zx, zy, zw, zh, 8);
    g.fillStyle = locked ? 'rgba(34, 22, 46, 0.88)' : isCurrent || isHovered ? theme.activeFill : theme.fill;
    g.fill();
    g.strokeStyle = locked ? '#fb7185' : isCurrent ? '#fef08a' : theme.stroke;
    g.lineWidth = isCurrent ? 2.6 : 1.5;
    g.stroke();

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = locked ? '#fda4af' : '#f8fafc';
    g.font = 'bold 13px "Noto Serif SC", serif';
    g.fillText(`${zone.numberBadge} ${zone.shortName}`, zx + zw * 0.5, zy + zh * 0.36);
    g.fillStyle = 'rgba(226, 232, 240, 0.84)';
    g.font = '10px "Noto Serif SC", sans-serif';
    g.fillText(zone.subtitle, zx + zw * 0.5, zy + zh * 0.58);
    g.restore();
  }

  if (playerMarkerZone) {
    drawPulsingPlayerBeacon(
      g,
      tx(playerMarkerZone.rx + playerMarkerZone.rw * 0.5) - 24,
      ty(playerMarkerZone.ry + playerMarkerZone.rh) - 16,
      pulseTimeSec,
      '林小盏所在',
    );
  }
}

export function renderYinwuMapCanvas(opts: RenderYinwuMapOptions): void {
  const { canvas, state, hoverHit, pulseTimeSec, onAssetLoaded } = opts;
  const g = canvas.getContext('2d');
  if (!g) return;

  const layer = MAP_DATA[state.activeLayer];
  const W = canvas.width;
  const H = canvas.height;
  const mapW = W - MAP_PAD.x * 2;
  const mapH = H - MAP_PAD.y - MAP_PAD.bottom;
  const tx = (u: number) => MAP_PAD.x + u * mapW;
  const ty = (v: number) => MAP_PAD.y + v * mapH;

  g.clearRect(0, 0, W, H);
  const bgGrad = g.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#0a111c');
  bgGrad.addColorStop(1, '#0d1520');
  g.fillStyle = bgGrad;
  g.fillRect(0, 0, W, H);

  if (layer.id === 'world') {
    renderWorldContinentPreview(g, W, H, mapW, mapH, tx, ty, layer, state, hoverHit, pulseTimeSec, onAssetLoaded);
  } else if (state.showIllustratedBg) {
    renderIllustratedTextureLayer(g, W, H, mapW, mapH, tx, ty, layer, state, hoverHit, pulseTimeSec, onAssetLoaded);
  } else {
    renderSchematicLayer(g, W, H, mapW, mapH, tx, ty, layer, state, hoverHit, pulseTimeSec);
  }

  // Bottom Hint Footer inside canvas
  g.save();
  g.fillStyle = 'rgba(203, 213, 225, 0.88)';
  g.font = '11px "Noto Serif SC", sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'bottom';
  g.fillText(layer.hintText, 18, H - 8);
  g.restore();
}

/**
 * Renders the upgraded top-right HUD minimap (`#minimapCanvas`) using the actual
 * illustrated map texture of the current layer (auto-switching for Temple / School / Home / Town!)
 * plus Lin Xiaozhan's live pulsing cyan marker!
 */
export function renderIllustratedMinimap(
  canvas: HTMLCanvasElement,
  state: MapState,
  pulseTimeSec: number,
  onAssetLoaded?: () => void,
): void {
  const g = canvas.getContext('2d');
  if (!g) return;

  const layer = MAP_DATA[state.activeLayer === 'world' ? 'overworld' : state.activeLayer];
  const W = canvas.width;
  const H = canvas.height;
  g.clearRect(0, 0, W, H);

  const img = getCachedBgImage(layer.bgImage, onAssetLoaded);
  if (img) {
    drawCroppedIllustratedPlate(g, img, layer, 0, 0, W, H);
    // Slight contrast polish
    g.fillStyle = 'rgba(8, 14, 24, 0.16)';
    g.fillRect(0, 0, W, H);
  } else {
    g.fillStyle = '#0c1624';
    g.fillRect(0, 0, W, H);
  }

  // Subtle gold inner rim
  g.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  g.lineWidth = 1.5;
  g.strokeRect(1, 1, W - 2, H - 2);

  // Small landmark dots
  const markerZone = resolvePlayerMarkerZoneInLayer(layer.id, state.playerZoneId);
  for (const zone of layer.zones) {
    const zx = zone.pinX * W;
    const zy = zone.pinY * H;
    const isCurrent = markerZone?.id === zone.id;
    g.beginPath();
    g.arc(zx, zy, isCurrent ? 3.5 : 2.2, 0, Math.PI * 2);
    g.fillStyle = isCurrent ? '#38bdf8' : 'rgba(253, 230, 138, 0.72)';
    g.fill();
  }

  // Live pulsing cyan player dot
  if (markerZone) {
    const px = markerZone.pinX * W;
    const py = markerZone.pinY * H;
    const pulse = (Math.sin(pulseTimeSec * 4.5) + 1) * 0.5;
    g.beginPath();
    g.arc(px, py, 5 + pulse * 5, 0, Math.PI * 2);
    g.fillStyle = `rgba(56, 189, 248, ${0.42 - pulse * 0.28})`;
    g.fill();

    g.beginPath();
    g.arc(px, py, 3.6, 0, Math.PI * 2);
    g.fillStyle = '#38bdf8';
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 1.4;
    g.stroke();
  }

  // Compact bottom-left layer indicator pill on minimap
  g.fillStyle = 'rgba(8, 14, 24, 0.82)';
  g.fillRect(4, H - 18, Math.min(W - 8, 92), 14);
  g.fillStyle = '#fde68a';
  g.font = 'bold 9px "Noto Serif SC", serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillText(layer.tabLabel, 8, H - 11);
}
