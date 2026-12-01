export type RenderMode = "classic" | "detail" | "binary" | "dots";

export interface PortraitCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RenderPreset {
  label: string;
  shortLabel: string;
  characters: string;
  columns: {
    mobile: number;
    compact: number;
    desktop: number;
  };
  contrast: number;
  brightness: number;
  gamma: number;
  characterAspect: number;
  threshold?: number;
}

// Frame the head and shoulders of the supplied 1149 × 1369 photograph.
export const PORTRAIT_CROP: PortraitCrop = {
  x: 245 / 1149,
  y: 270 / 1369,
  width: 585 / 1149,
  height: 610 / 1369,
};

// A photographic matte in source coordinates keeps the night sky out of the sampling pass.
// Set to null for another photograph. Images with transparency can use their own alpha.
export const SUBJECT_MATTE: string | null = [
  "M 410 401 Q 410 360 441 331 Q 463 300 503 302 Q 547 285 579 307",
  "Q 633 320 631 387 L 626 462 Q 644 449 642 475 Q 638 509 622 521",
  "L 608 525 L 602 571 Q 613 575 625 596 Q 634 611 700 633",
  "Q 754 645 778 681 Q 804 721 855 788 L 931 928 L 950 1370",
  "L 265 1370 L 321 1055 L 348 889 Q 332 859 340 836 L 340 725",
  "Q 340 683 359 666 Q 377 652 413 639 Q 446 626 459 610 L 465 585",
  "Q 441 569 433 545 L 423 513 Q 410 489 415 469 L 420 464 Z"
].join(" ");

export const DEFAULT_SETTINGS = { contrast: 1, brightness: 0, resolution: 1, density: 1 };
export type RenderSettings = typeof DEFAULT_SETTINGS;

export const RENDER_PRESETS: Record<RenderMode, RenderPreset> = {
  classic: {
    label: "Classic ASCII",
    shortLabel: "Classic",
    characters: " .,:;irsXA253hMHGS#9B&@",
    columns: { mobile: 92, compact: 110, desktop: 132 },
    contrast: 1.24,
    brightness: -0.028,
    gamma: 0.96,
    characterAspect: 0.56,
  },
  detail: {
    label: "High-detail ASCII",
    shortLabel: "Detail",
    characters: " .,'`^\":;Il!i~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    columns: { mobile: 168, compact: 208, desktop: 238 },
    contrast: 1.26,
    brightness: 0.045,
    gamma: 0.78,
    characterAspect: 0.55,
  },
  binary: {
    label: "Binary",
    shortLabel: "Binary",
    characters: "01",
    columns: { mobile: 60, compact: 80, desktop: 104 },
    contrast: 1.34,
    brightness: -0.04,
    gamma: 1,
    characterAspect: 0.56,
    threshold: 0.5,
  },
  dots: {
    label: "Dot matrix",
    shortLabel: "Dots",
    characters: " ·•●",
    columns: { mobile: 66, compact: 88, desktop: 112 },
    contrast: 1.28,
    brightness: -0.03,
    gamma: 0.94,
    characterAspect: 0.56,
  },
};

export const SCRAMBLE_CHARACTERS = ".,:;+*#?%01/\\|<>[]{}";
