import type { AsciiGrid } from "./ascii-image";
import type { PortraitInput } from "./portrait-input";
import { SCRAMBLE_CHARACTERS } from "./portrait-config";

export const ASSEMBLY_MS = 1550;
export const WAVE_MS = 1050;
const unit = (n: number) => Math.max(0, Math.min(1, n));

/** Rasterize only glyphs. The settled layer is a cached print of the grid. */
export function preparePrint(canvas: HTMLCanvasElement, grid: AsciiGrid, width: number, height: number, dpr: number) {
  const plate = document.createElement("canvas");
  plate.width = canvas.width = Math.round(width * dpr);
  plate.height = canvas.height = Math.round(height * dpr);
  const surface = canvas.getContext("2d");
  const ink = plate.getContext("2d");
  if (!ink || !surface) throw new Error("Canvas 2D unavailable");
  const dx = width / grid.columns;
  const dy = height / grid.rows;
  for (const ctx of [surface, ink]) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#fff";
    ctx.font = "600 " + (dy * 1.03) + "px Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
  }
  for (const cell of grid.cells) {
    ink.globalAlpha = cell.opacity;
    ink.fillText(cell.glyph, (cell.column + 0.5) * dx, (cell.row + 0.5) * dy);
  }
  const glints = grid.cells.filter(c => c.seed > 0.98 && c.tone > 0.35 && c.row < grid.rows * 0.72);
  let strength = 0;
  let lastPaint = -Infinity;
  let resting = false;

  return (time: number, start: number, input: PortraitInput, reduced: boolean) => {
    input.waves = reduced ? [] : input.waves.filter(w => time - w.time < WAVE_MS);
    const elapsed = Math.min(80, time - lastPaint);
    const goal = input.active && !reduced ? 1 : 0;
    strength = reduced ? 0 : goal + (strength - goal) * Math.exp(-elapsed / 120);
    const progress = reduced ? 1 : unit((time - start) / ASSEMBLY_MS);
    const moving = progress < 1 || strength > 0.008 || input.waves.length > 0;
    if (!moving && resting && (reduced || time - lastPaint < 120)) return;
    lastPaint = time;
    resting = !moving;
    surface.globalAlpha = 1;
    surface.clearRect(0, 0, width, height);
    if (resting) {
      surface.drawImage(plate, 0, 0, width, height);
      if (!reduced) {
        for (const c of glints) {
          surface.globalAlpha = c.opacity * (0.08 + 0.07 * Math.sin(time / 1100 + c.phase * 13));
          surface.fillText(c.glyph, (c.column + 0.5) * dx, (c.row + 0.5) * dy);
        }
      }
      return;
    }
    const reach = Math.min(width, height) * 0.145;
    for (const c of grid.cells) {
      const px = (c.column + 0.5) * dx, py = (c.row + 0.5) * dy;
      const remaining = Math.pow(1 - unit((progress - c.phase * 0.32) / (1 - c.phase * 0.32)), 3);
      let x = px + c.scatterX * width * remaining;
      let y = py + c.scatterY * height * remaining;
      let energy = 0;
      if (strength > 0.008) {
        const vx = px - input.x, vy = py - input.y;
        const distance = Math.hypot(vx, vy) || 1;
        energy = Math.pow(unit(1 - distance / reach), 2) * strength;
        x += vx / distance * energy * dx * 4;
        y += vy / distance * energy * dx * 4;
      }
      for (const w of input.waves) {
        const age = unit((time - w.time) / WAVE_MS);
        const vx = px - w.x, vy = py - w.y;
        const distance = Math.hypot(vx, vy) || 1;
        const offset = (distance - age * Math.max(width, height) * 0.9) / (dy * 3);
        const wave = unit(1 - Math.abs(offset)) * (1 - age);
        x += vx / distance * wave * dx * 2.8;
        y += vy / distance * wave * dx * 2.8;
        energy = Math.max(energy, wave);
      }
      const flicker = Math.floor(time / 85 + c.seed * 431);
      const glyph = remaining > 0.12 ? SCRAMBLE_CHARACTERS[flicker % SCRAMBLE_CHARACTERS.length]
        : energy > 0.3 && c.seed > 0.65 ? grid.characters[flicker % grid.characters.length] : c.glyph;
      surface.globalAlpha = unit(c.opacity * (1 - 0.76 * remaining) * (1 + energy * 0.4));
      if (glyph !== " ") surface.fillText(glyph, x, y);
    }
  };
}
