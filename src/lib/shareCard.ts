import { formatHoursShort } from '../data/runtimes';
import type { ProgressStats } from './watchGraph';

export type ShareCardFormat = 'square' | 'story';
export type ShareCardTheme = 'light' | 'dark';

export interface ShareCardOptions {
  format: ShareCardFormat;
  theme: ShareCardTheme;
  displayName?: string;
  stats: ProgressStats;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  opts: ShareCardOptions,
): void {
  const isStory = opts.format === 'story';
  const W = 1080;
  const H = isStory ? 1920 : 1080;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dark = opts.theme === 'dark';
  const { stats } = opts;
  const accent = stats.rank.accent;

  const palette = dark
    ? {
        bgTop: '#0B0D14',
        bgBottom: '#070709',
        surface: 'rgba(24, 24, 30, 0.86)',
        surfaceBorder: 'rgba(255, 255, 255, 0.10)',
        tileBg: 'rgba(255, 255, 255, 0.04)',
        tileBorder: 'rgba(255, 255, 255, 0.08)',
        text: '#FAFAFA',
        muted: '#A1A1AA',
        faint: '#71717A',
        track: 'rgba(255, 255, 255, 0.10)',
        dotGrid: 'rgba(255, 255, 255, 0.04)',
      }
    : {
        bgTop: '#F8FAFC',
        bgBottom: '#EEF2F7',
        surface: 'rgba(255, 255, 255, 0.94)',
        surfaceBorder: 'rgba(24, 24, 27, 0.08)',
        tileBg: '#F8FAFC',
        tileBorder: 'rgba(24, 24, 27, 0.07)',
        text: '#0F172A',
        muted: '#475569',
        faint: '#94A3B8',
        track: 'rgba(15, 23, 42, 0.08)',
        dotGrid: 'rgba(15, 23, 42, 0.04)',
      };

  // Gradient canvas background
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, palette.bgTop);
  bgGrad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural dot grid
  ctx.fillStyle = palette.dotGrid;
  const gridGap = 44;
  for (let gx = gridGap; gx < W; gx += gridGap) {
    for (let gy = gridGap; gy < H; gy += gridGap) {
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Luminous radial accent aura behind the progress ring
  const auraCY = isStory ? 620 : 415;
  const aura = ctx.createRadialGradient(W / 2, auraCY, 20, W / 2, auraCY, isStory ? 460 : 380);
  aura.addColorStop(0, `${accent}${dark ? '38' : '22'}`);
  aura.addColorStop(0.55, `${accent}${dark ? '12' : '0A'}`);
  aura.addColorStop(1, 'transparent');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, W, H);

  // Main outer frame card
  const pad = 54;
  const cardY = isStory ? 96 : 54;
  const cardW = W - pad * 2;
  const cardH = H - cardY * 2;
  drawRoundedRect(ctx, pad, cardY, cardW, cardH, 34);
  ctx.fillStyle = palette.surface;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.surfaceBorder;
  ctx.stroke();

  // Top Swiss transit-map emblem + header line
  const headY = cardY + 66;
  ctx.save();
  ctx.strokeStyle = palette.muted;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pad + 54, headY - 8);
  ctx.lineTo(pad + 94, headY - 8);
  ctx.stroke();
  ctx.strokeStyle = accent;
  ctx.beginPath();
  ctx.moveTo(pad + 60, headY - 8);
  ctx.quadraticCurveTo(pad + 74, headY - 26, pad + 88, headY - 8);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(pad + 60, headY - 8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = palette.text;
  ctx.beginPath();
  ctx.arc(pad + 88, headY - 8, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = palette.muted;
  ctx.font = '700 20px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif';
  ctx.fillText('MARVEL MULTIVERSE TIMELINE', pad + 112, headY);

  const cleanName = opts.displayName?.trim();
  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = '700 20px "Manrope Variable", system-ui, sans-serif';
  ctx.fillText(cleanName ? `@${cleanName.slice(0, 22)}` : '2026 EDITION', W - pad - 54, headY);

  // Thin divider
  ctx.strokeStyle = palette.surfaceBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad + 54, headY + 32);
  ctx.lineTo(W - pad - 54, headY + 32);
  ctx.stroke();

  // Headline
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.text;
  ctx.font = `800 ${isStory ? 56 : 44}px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText(
    cleanName ? `${cleanName}'s Journey` : 'Multiverse Status',
    W / 2,
    headY + (isStory ? 128 : 96),
  );

  // Radial Progress Ring
  const ringCX = W / 2;
  const ringCY = isStory ? headY + 410 : headY + 292;
  const radius = isStory ? 196 : 142;
  const lineW = isStory ? 26 : 22;

  // Outer subtle hairline ring
  ctx.beginPath();
  ctx.arc(ringCX, ringCY, radius + 24, 0, Math.PI * 2);
  ctx.strokeStyle = palette.tileBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Track
  ctx.beginPath();
  ctx.arc(ringCX, ringCY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = palette.track;
  ctx.lineWidth = lineW;
  ctx.stroke();

  // Progress arc
  if (stats.pct > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * Math.min(100, stats.pct)) / 100;
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = dark ? 24 : 12;
    ctx.beginPath();
    ctx.arc(ringCX, ringCY, radius, startAngle, endAngle);
    ctx.strokeStyle = accent;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  // Center percentage
  ctx.fillStyle = palette.text;
  ctx.font = `800 ${isStory ? 108 : 82}px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText(`${stats.pct}%`, ringCX, ringCY + (isStory ? 26 : 20));

  ctx.fillStyle = palette.muted;
  ctx.font = `600 ${isStory ? 26 : 21}px "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText(`${stats.watchedCount} / ${stats.totalCount} titles watched`, ringCX, ringCY + (isStory ? 72 : 58));

  // Rank Badge
  const badgeY = ringCY + radius + (isStory ? 76 : 56);
  const badgeLabel = `★  ${stats.rank.label.toUpperCase()}`;
  ctx.font = '800 20px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif';
  const badgeW = Math.max(240, ctx.measureText(badgeLabel).width + 58);
  const badgeH = 48;
  drawRoundedRect(ctx, W / 2 - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 24);
  ctx.fillStyle = `${accent}${dark ? '26' : '14'}`;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.fillStyle = dark ? '#FFFFFF' : accent;
  ctx.fillText(badgeLabel, W / 2, badgeY + 7);

  ctx.fillStyle = palette.muted;
  ctx.font = `500 ${isStory ? 24 : 19}px "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText(stats.rank.subtitle, W / 2, badgeY + (isStory ? 62 : 48));

  // 3 Stat Tiles
  const tileY = badgeY + (isStory ? 106 : 74);
  const tileGap = 18;
  const innerW = cardW - 108;
  const tileW = (innerW - tileGap * 2) / 3;
  const tileH = isStory ? 140 : 104;
  const tiles = [
    { value: formatHoursShort(stats.watchedMinutes), label: 'HOURS WATCHED' },
    { value: formatHoursShort(stats.remainingMinutes), label: 'HOURS LEFT' },
    { value: `${stats.earthsCompleted}/${stats.earthsTotal}`, label: 'EARTHS 100%' },
  ];

  tiles.forEach((tile, idx) => {
    const tx = pad + 54 + idx * (tileW + tileGap);
    drawRoundedRect(ctx, tx, tileY, tileW, tileH, 20);
    ctx.fillStyle = palette.tileBg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.tileBorder;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.text;
    ctx.font = `800 ${isStory ? 42 : 34}px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif`;
    ctx.fillText(tile.value, tx + tileW / 2, tileY + (isStory ? 66 : 50));

    ctx.fillStyle = palette.faint;
    ctx.font = `700 ${isStory ? 15 : 13}px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif`;
    ctx.fillText(tile.label, tx + tileW / 2, tileY + (isStory ? 104 : 80));
  });

  // Saga Breakdown Bars
  const sagaY = tileY + tileH + (isStory ? 78 : 42);
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.faint;
  ctx.font = `700 ${isStory ? 18 : 14}px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText('SAGA PROGRESS', pad + 54, sagaY);

  const barColors = ['#2563EB', '#7C3AED', '#D97706', '#059669', '#64748B'];
  const sagaRows = stats.bySaga.slice(0, isStory ? 5 : 4);
  const stepY = isStory ? 92 : 48;

  sagaRows.forEach((g, idx) => {
    const ry = sagaY + (isStory ? 46 : 30) + idx * stepY;
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.text;
    ctx.font = `600 ${isStory ? 24 : 18}px "Manrope Variable", system-ui, sans-serif`;
    ctx.fillText(g.label, pad + 54, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.muted;
    ctx.font = `700 ${isStory ? 22 : 17}px "Space Grotesk Variable", system-ui, sans-serif`;
    ctx.fillText(`${g.watched}/${g.total} · ${g.pct}%`, W - pad - 54, ry);

    const trackY = ry + (isStory ? 18 : 10);
    const trackH = isStory ? 14 : 9;
    drawRoundedRect(ctx, pad + 54, trackY, innerW, trackH, trackH / 2);
    ctx.fillStyle = palette.track;
    ctx.fill();

    if (g.pct > 0) {
      drawRoundedRect(ctx, pad + 54, trackY, Math.max(trackH, (innerW * g.pct) / 100), trackH, trackH / 2);
      ctx.fillStyle = barColors[idx % barColors.length];
      ctx.fill();
    }
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.faint;
  ctx.font = `600 ${isStory ? 21 : 17}px "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText('mokhytonium.github.io/marvel-multiverse-timeline', W / 2, cardY + cardH - 36);
}
