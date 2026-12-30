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
  const palette = dark
    ? {
        bg: '#09090B',
        card: '#111114',
        border: '#27272A',
        text: '#FAFAFA',
        muted: '#A1A1AA',
        faint: '#52525B',
        track: '#27272A',
        chipBg: '#18181B',
      }
    : {
        bg: '#F8FAFC',
        card: '#FFFFFF',
        border: '#E4E4E7',
        text: '#18181B',
        muted: '#52525B',
        faint: '#A1A1AA',
        track: '#E4E4E7',
        chipBg: '#F4F4F5',
      };

  const { stats } = opts;
  const accent = stats.rank.accent;

  // Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top transit lines motif
  ctx.save();
  ctx.globalAlpha = dark ? 0.25 : 0.35;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#2563EB';
  ctx.beginPath();
  ctx.moveTo(0, isStory ? 160 : 90);
  ctx.bezierCurveTo(W * 0.32, isStory ? 260 : 150, W * 0.65, isStory ? 60 : 20, W, isStory ? 140 : 80);
  ctx.stroke();

  ctx.strokeStyle = '#D97706';
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(0, isStory ? 190 : 112);
  ctx.bezierCurveTo(W * 0.4, isStory ? 120 : 60, W * 0.72, isStory ? 240 : 140, W, isStory ? 175 : 102);
  ctx.stroke();
  ctx.restore();

  // Inner Card
  const pad = 64;
  const cardX = pad;
  const cardY = isStory ? 110 : 64;
  const cardW = W - pad * 2;
  const cardH = H - cardY * 2;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  // Header brand
  ctx.fillStyle = palette.muted;
  ctx.font = '700 22px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MARVEL MULTIVERSE TIMELINE', cardX + 56, cardY + 74);

  const cleanName = opts.displayName?.trim();
  if (cleanName) {
    ctx.fillStyle = accent;
    ctx.textAlign = 'right';
    ctx.font = '700 24px "Manrope Variable", system-ui, sans-serif';
    ctx.fillText(cleanName.slice(0, 26), cardX + cardW - 56, cardY + 74);
  }

  // Main headline
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.text;
  ctx.font = `700 ${isStory ? 54 : 44}px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText(
    cleanName ? `${cleanName}'s Multiverse` : 'My Multiverse Progress',
    W / 2,
    cardY + (isStory ? 175 : 146),
  );

  // Radial Progress Ring
  const ringCX = W / 2;
  const ringCY = isStory ? cardY + 465 : cardY + 355;
  const radius = isStory ? 190 : 148;
  const lineW = isStory ? 28 : 24;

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
    ctx.beginPath();
    ctx.arc(ringCX, ringCY, radius, startAngle, endAngle);
    ctx.strokeStyle = accent;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Center % label
  ctx.fillStyle = palette.text;
  ctx.font = `800 ${isStory ? 104 : 84}px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText(`${stats.pct}%`, ringCX, ringCY + (isStory ? 26 : 22));

  ctx.fillStyle = palette.muted;
  ctx.font = `600 ${isStory ? 28 : 23}px "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText(`${stats.watchedCount} of ${stats.totalCount} titles`, ringCX, ringCY + (isStory ? 72 : 60));

  // Rank Badge pill
  const badgeY = ringCY + radius + (isStory ? 62 : 42);
  const badgeText = stats.rank.label.toUpperCase();
  ctx.font = '800 22px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif';
  const badgeW = Math.max(220, ctx.measureText(badgeText).width + 58);
  const badgeH = 50;
  drawRoundedRect(ctx, W / 2 - badgeW / 2, badgeY - badgeH / 2, badgeW, badgeH, 25);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, W / 2, badgeY + 8);

  // Subtitle
  ctx.fillStyle = palette.muted;
  ctx.font = `500 ${isStory ? 25 : 20}px "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText(stats.rank.subtitle, W / 2, badgeY + (isStory ? 62 : 52));

  // 3 Stat Tiles
  const statY = badgeY + (isStory ? 108 : 84);
  const tileGap = 20;
  const tileW = (cardW - 112 - tileGap * 2) / 3;
  const tileH = isStory ? 136 : 110;
  const tiles = [
    { label: 'WATCHED', value: formatHoursShort(stats.watchedMinutes) },
    { label: 'REMAINING', value: formatHoursShort(stats.remainingMinutes) },
    { label: 'EARTHS 100%', value: `${stats.earthsCompleted}/${stats.earthsTotal}` },
  ];

  tiles.forEach((tile, idx) => {
    const tx = cardX + 56 + idx * (tileW + tileGap);
    drawRoundedRect(ctx, tx, statY, tileW, tileH, 20);
    ctx.fillStyle = palette.chipBg;
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.text;
    ctx.font = `800 ${isStory ? 38 : 32}px "Space Grotesk Variable", "Manrope Variable", system-ui, sans-serif`;
    ctx.fillText(tile.value, tx + tileW / 2, statY + (isStory ? 64 : 52));

    ctx.fillStyle = palette.muted;
    ctx.font = `700 ${isStory ? 16 : 14}px "Manrope Variable", system-ui, sans-serif`;
    ctx.fillText(tile.label, tx + tileW / 2, statY + (isStory ? 100 : 84));
  });

  // Saga Breakdown bars
  const sagaStartY = statY + tileH + (isStory ? 72 : 44);
  ctx.textAlign = 'left';
  ctx.fillStyle = palette.muted;
  ctx.font = `700 ${isStory ? 20 : 16}px "Space Grotesk Variable", system-ui, sans-serif`;
  ctx.fillText('SAGA BREAKDOWN', cardX + 56, sagaStartY);

  const sagaBars = stats.bySaga.slice(0, isStory ? 5 : 4);
  const barW = cardW - 112;
  const rowStep = isStory ? 86 : 48;
  const barColors = ['#2563EB', '#7C3AED', '#D97706', '#059669', '#64748B'];

  sagaBars.forEach((g, idx) => {
    const ry = sagaStartY + (isStory ? 44 : 30) + idx * rowStep;
    ctx.fillStyle = palette.text;
    ctx.font = `600 ${isStory ? 24 : 18}px "Manrope Variable", system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(g.label, cardX + 56, ry);

    ctx.fillStyle = palette.muted;
    ctx.textAlign = 'right';
    ctx.font = `700 ${isStory ? 22 : 17}px "Space Grotesk Variable", system-ui, sans-serif`;
    ctx.fillText(`${g.watched}/${g.total} (${g.pct}%)`, cardX + cardW - 56, ry);

    const trackY = ry + (isStory ? 16 : 10);
    const trackH = isStory ? 14 : 10;
    drawRoundedRect(ctx, cardX + 56, trackY, barW, trackH, trackH / 2);
    ctx.fillStyle = palette.track;
    ctx.fill();

    if (g.pct > 0) {
      drawRoundedRect(ctx, cardX + 56, trackY, Math.max(trackH, (barW * g.pct) / 100), trackH, trackH / 2);
      ctx.fillStyle = barColors[idx % barColors.length];
      ctx.fill();
    }
  });

  // Footer watermark
  const footerY = cardY + cardH - 42;
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.faint;
  ctx.font = `600 ${isStory ? 22 : 18}px "Manrope Variable", system-ui, sans-serif`;
  ctx.fillText('mokhytonium.github.io/marvel-multiverse-timeline', W / 2, footerY);
}
