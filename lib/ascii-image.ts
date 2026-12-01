import { PORTRAIT_CROP, SUBJECT_MATTE, type RenderMode, type RenderPreset } from "@/lib/portrait-config";

export interface AsciiCell {
  column: number;
  row: number;
  glyph: string;
  tone: number;
  opacity: number;
  seed: number;
  phase: number;
  scatterX: number;
  scatterY: number;
}

export interface AsciiGrid {
  cells: AsciiCell[];
  columns: number;
  rows: number;
  mode: RenderMode;
  characters: string[];
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

// Fast deterministic noise keeps animation stable without keeping mutable state per glyph.
const hash = (x: number, y: number, salt = 0) => {
  const value = Math.sin(x * 12.9898 + y * 78.233 + salt * 37.719) * 43758.5453;
  return value - Math.floor(value);
};

function glyphFor(
  tone: number,
  characters: string[],
  mode: RenderMode,
  column: number,
  row: number,
  threshold?: number,
) {
  if (mode === "binary") {
    const dither = (hash(column, row, 9) - 0.5) * 0.08;
    return tone + dither >= (threshold ?? 0.5) ? "1" : "0";
  }

  return characters[Math.min(characters.length - 1, Math.floor(tone * characters.length))] ?? " ";
}

/**
 * Converts the source photograph to a stable grid of actual text glyphs. The image is never
 * painted to the presentation canvas; it is only read here as pixel data.
 */
export function buildAsciiGrid(
  image: HTMLImageElement,
  mode: RenderMode,
  preset: RenderPreset,
  columns: number,
  density = 1,
): AsciiGrid {
  const crop = PORTRAIT_CROP;
  const rows = Math.max(
    24,
    Math.round(
      columns *
        ((image.naturalHeight * crop.height) / (image.naturalWidth * crop.width)) *
        preset.characterAspect,
    ),
  );
  const sampleSize = mode === "detail" ? 2 : 3;
  const sampleWidth = columns * sampleSize;
  const sampleHeight = rows * sampleSize;
  const sampler = document.createElement("canvas");
  sampler.width = sampleWidth;
  sampler.height = sampleHeight;
  const context = sampler.getContext("2d", { willReadFrequently: true });

  if (!context) {
    throw new Error("Canvas pixel sampling is unavailable in this browser.");
  }

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.clearRect(0, 0, sampleWidth, sampleHeight);
  if (SUBJECT_MATTE) {
    const sx = sampleWidth / (1149 * crop.width);
    const sy = sampleHeight / (1369 * crop.height);
    context.setTransform(sx, 0, 0, sy, -1149 * crop.x * sx, -1369 * crop.y * sy);
    context.clip(new Path2D(SUBJECT_MATTE));
    context.resetTransform();
  }
  context.drawImage(
    image,
    image.naturalWidth * crop.x,
    image.naturalHeight * crop.y,
    image.naturalWidth * crop.width,
    image.naturalHeight * crop.height,
    0,
    0,
    sampleWidth,
    sampleHeight,
  );

  const pixels = context.getImageData(0, 0, sampleWidth, sampleHeight).data;
  const characters = Array.from(preset.characters);
  const sampleCount = sampleSize * sampleSize;
  const rawTones = new Float32Array(columns * rows);
  const alphaValues = new Float32Array(columns * rows);

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      let luminance = 0;
      let alpha = 0;

      for (let sampleY = 0; sampleY < sampleSize; sampleY += 1) {
        for (let sampleX = 0; sampleX < sampleSize; sampleX += 1) {
          const x = column * sampleSize + sampleX;
          const y = row * sampleSize + sampleY;
          const pixelIndex = (y * sampleWidth + x) * 4;
          const sky = SUBJECT_MATTE && pixels[pixelIndex + 2] - pixels[pixelIndex] > 11;
          const pixelAlpha = sky ? 0 : pixels[pixelIndex + 3] / 255;
          // Rec. 709 luminance preserves facial contrast better than simple RGB averaging.
          const value =
            (pixels[pixelIndex] * 0.2126 +
              pixels[pixelIndex + 1] * 0.7152 +
              pixels[pixelIndex + 2] * 0.0722) /
            255;
          luminance += value * pixelAlpha;
          alpha += pixelAlpha;
        }
      }

      const averageAlpha = alpha / sampleCount;
      const rawTone = alpha > 0 ? luminance / alpha : 0;
      const index = row * columns + column;
      rawTones[index] = rawTone;
      alphaValues[index] = averageAlpha;
    }
  }

  const cells: AsciiCell[] = [];
  const localAverage = (column: number, row: number) => {
    let sum = 0;
    let count = 0;
    for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        const x = column + offsetX;
        const y = row + offsetY;
        if (x < 0 || x >= columns || y < 0 || y >= rows) continue;
        sum += rawTones[y * columns + x];
        count += 1;
      }
    }
    return count > 0 ? sum / count : 0;
  };

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column;
      const rawTone = rawTones[index];
      const averageAlpha = alphaValues[index];
      if (averageAlpha < 0.02) continue;
      // A restrained unsharp mask makes eyes, hair, stripes, and silhouette survive
      // conversion while uniform bright sky remains visually quieter.
      const localContrast = rawTone - localAverage(column, row);
      const detailTone = clamp(rawTone + localContrast * 0.76);
      const flatHighlightDimming =
        Math.abs(localContrast) < 0.018 && detailTone > 0.68 ? (detailTone - 0.68) * 0.18 : 0;
      const contrasted = clamp(
        (detailTone - 0.5) * preset.contrast + 0.5 + preset.brightness - flatHighlightDimming,
      );
      const tone = Math.pow(contrasted, preset.gamma);
      const seed = hash(column, row, 1);
      const glyph = glyphFor(clamp(tone * density), characters, mode, column, row, preset.threshold);
      const v = (row + 0.5) / rows, u = (column + 0.5) / columns;
      const fade = clamp((1 - v) / 0.18) * clamp((1 - u) / 0.07);
      // Burn the brightest shirt fabric gently to bring the viewer back to the eyes.
      const exposure = SUBJECT_MATTE ? 1 - clamp((v - 0.50) / 0.22) * 0.28 : 1;

      cells.push({
        column,
        row,
        glyph,
        tone,
        opacity: averageAlpha * fade * fade * exposure * (0.1 + Math.pow(tone, 1.4) * 0.9),
        seed,
        phase: hash(column, row, 2),
        scatterX: (hash(column, row, 3) - 0.5) * 0.92,
        scatterY: (hash(column, row, 4) - 0.5) * 0.92,
      });
    }
  }

  return { cells, columns, rows, mode, characters };
}
