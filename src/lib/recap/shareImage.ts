import { format, parseISO } from 'date-fns';
import { chipOf, initialsOf } from '@/lib/playerChips';
import { CHIP_FONT, CHIP_FONT_WEIGHT, CHIP_INK, CHIP_TEXT_SIZE, chipArt } from '@/lib/chipArt';
import { formatCurrency, formatProfit } from '@/lib/settlement/format';
import { listNames, type Recap } from './recap';

const W = 1080;
const H = 1350;
const DISPLAY = 'Fraunces, Georgia, serif';
const TEXT = 'Inter, system-ui, sans-serif';

async function loadChip(id: string, name: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = chipArt(chipOf(id, name).clay.name, 384);
  await img.decode();
  return img;
}

function drawChip(ctx: CanvasRenderingContext2D, art: HTMLImageElement, name: string, x: number, y: number, r: number) {
  ctx.drawImage(art, x - r, y - r, r * 2, r * 2);
  ctx.fillStyle = CHIP_INK;
  ctx.font = `${CHIP_FONT_WEIGHT} ${(r * CHIP_TEXT_SIZE) / 24}px ${CHIP_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initialsOf(name), x, y + r * 0.03);
  ctx.textBaseline = 'alphabetic';
}

/** The night as one portrait picture, sized for a group chat. */
export async function drawRecap(recap: Recap, homegameName: string, currency: string): Promise<HTMLCanvasElement> {
  await Promise.all([document.fonts?.load(`500 60px Fraunces`), document.fonts?.load(`600 40px Inter`), document.fonts?.load(`${CHIP_FONT_WEIGHT} 40px Inter`)]).catch(() => {});
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');

  ctx.fillStyle = '#0b0a09';
  ctx.fillRect(0, 0, W, H);
  const lamp = ctx.createRadialGradient(W / 2, -120, 60, W / 2, -120, 1000);
  lamp.addColorStop(0, 'rgba(208,164,78,0.34)');
  lamp.addColorStop(1, 'rgba(208,164,78,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, W, H);

  const text = (value: string, x: number, y: number, font: string, fill: string, align: CanvasTextAlign = 'left', max?: number) => {
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = align;
    ctx.fillText(value, x, y, max);
  };

  text(homegameName, W / 2, 96, `600 34px ${TEXT}`, '#d0a44e', 'center', 900);
  text(format(parseISO(recap.session.date), 'EEEE d MMMM yyyy'), W / 2, 142, `400 30px ${TEXT}`, '#aaa197', 'center');

  const { winners, results } = recap;
  const chips = new Map(await Promise.all(results.map(async ({ player }) => [player.id, await loadChip(player.id, player.name)] as const)));
  const r = winners.length > 1 ? 88 : 112;
  winners.slice(0, 4).forEach((w, i, all) => drawChip(ctx, chips.get(w.player.id)!, w.player.name, W / 2 + (i - (all.length - 1) / 2) * r * 1.6, 300, r));
  const headline = winners.length === 0 ? 'Everyone broke even' : `${listNames(winners.map((w) => w.player.name))} ${winners.length > 1 ? 'split' : 'wins'} the night`;
  text(headline, W / 2, 500, `500 66px ${DISPLAY}`, '#f1ece4', 'center', 960);
  if (winners.length > 0) text(formatProfit(winners[0].profit, currency), W / 2, 616, `500 112px ${DISPLAY}`, '#40bf80', 'center');

  // Up to nine rows share the space; a bigger table says how many were left off.
  const rows = results.slice(0, results.length > 9 ? 8 : 9);
  const top = 690;
  const rowH = Math.min(84, 530 / Math.max(rows.length + (results.length > rows.length ? 1 : 0), 1));
  const swing = Math.max(1, ...results.map((x) => Math.abs(x.profit)));
  const axis = 610;
  const reach = 190;
  ctx.fillStyle = '#352d22';
  ctx.fillRect(axis - 1, top, 2, rowH * rows.length);
  rows.forEach((row, i) => {
    const y = top + rowH * (i + 0.5);
    drawChip(ctx, chips.get(row.player.id)!, row.player.name, 122, y, Math.min(30, rowH * 0.4));
    text(row.player.name, 172, y + 12, `500 34px ${TEXT}`, '#f1ece4', 'left', 230);
    const colour = row.profit > 0 ? '#40bf80' : row.profit < 0 ? '#df5f5d' : '#aaa197';
    const w = (Math.abs(row.profit) / swing) * reach;
    ctx.fillStyle = colour;
    ctx.fillRect(row.profit >= 0 ? axis + 1 : axis - 1 - w, y - 10, w, 20);
    text(formatProfit(row.profit, currency), W - 90, y + 12, `600 34px ${TEXT}`, colour, 'right');
  });
  if (results.length > rows.length) {
    text(`and ${results.length - rows.length} more`, 172, top + rowH * (rows.length + 0.5) + 10, `400 30px ${TEXT}`, '#aaa197');
  }

  text(`${results.length} players put in ${formatCurrency(recap.pot, currency)}`, 90, H - 62, `400 28px ${TEXT}`, '#aaa197');
  text('Stack Tracker', W - 90, H - 62, `500 32px ${DISPLAY}`, '#d0a44e', 'right');
  return canvas;
}

/** Opens the share sheet with the picture, or downloads it where there isn't one. */
export async function shareRecap(recap: Recap, homegameName: string, currency: string): Promise<void> {
  const canvas = await drawRecap(recap, homegameName, currency);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No image'))), 'image/png'));
  const file = new File([blob], `${recap.session.date}-recap.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      if ((err as Error).name !== 'AbortError') throw err;
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
