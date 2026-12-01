"use client";

import { useEffect, useRef, useState } from "react";
import { buildAsciiGrid, type AsciiGrid } from "@/lib/ascii-image";
import { bindPortraitInput } from "@/lib/portrait-input";
import { ASSEMBLY_MS, preparePrint } from "@/lib/portrait-renderer";
import { PORTRAIT_CROP, RENDER_PRESETS, type RenderMode, type RenderSettings } from "@/lib/portrait-config";

interface Props { source: string; mode: RenderMode; settings: RenderSettings }

export function AsciiPortrait({ source, mode, settings }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cache = useRef(new Map<string, AsciiGrid>());
  const entrance = useRef<number | null>(null);
  const [image, setImage] = useState<HTMLImageElement>();
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    const photo = new Image();
    photo.src = source;
    photo.decode().then(() => {
      if (!current) return;
      cache.current.clear();
      entrance.current = null;
      setError(false);
      setImage(photo);
    }).catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [source]);

  useEffect(() => {
    const canvas = canvasRef.current, stage = stageRef.current;
    if (!image || !canvas || !stage) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const input = bindPortraitInput(canvas, () => media.matches);
    const crop = PORTRAIT_CROP;
    const ratio = (image.naturalWidth * crop.width) / (image.naturalHeight * crop.height);
    let render: ReturnType<typeof preparePrint> | undefined;
    let frame = 0;
    const paint = (time: number) => {
      frame = 0;
      if (document.hidden || !render) return;
      render(time, entrance.current ?? time, input.state, media.matches);
      if (!media.matches) frame = requestAnimationFrame(paint);
    };
    const wake = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(paint);
    };
    function sizePrint() {
      if (!stage || !canvas || !image) return;
      const width = Math.min(stage.clientWidth, stage.clientHeight * ratio);
      if (!width) return;
      const height = width / ratio;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      const base = RENDER_PRESETS[mode];
      const count = width < 390 ? base.columns.mobile : width < 620 ? base.columns.compact : base.columns.desktop;
      const lowPower = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
      const cols = Math.max(44, Math.round(count * settings.resolution * (lowPower ? 0.86 : 1)));
      const key = JSON.stringify([mode, cols, settings.contrast, settings.brightness, settings.density]);
      let grid = cache.current.get(key);
      if (!grid) {
        grid = buildAsciiGrid(image, mode, {
          ...base, contrast: base.contrast * settings.contrast, brightness: base.brightness + settings.brightness,
        }, cols, settings.density);
        if (cache.current.size >= 8) cache.current.delete(cache.current.keys().next().value!);
        cache.current.set(key, grid);
      }
      render = preparePrint(canvas, grid, width, height, dpr);
      entrance.current ??= performance.now() - (media.matches ? ASSEMBLY_MS : 0);
      wake();
    }
    const resize = new ResizeObserver(sizePrint);
    resize.observe(stage);
    sizePrint();
    document.addEventListener("visibilitychange", wake);
    media.addEventListener("change", wake);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      input.dispose();
      media.removeEventListener("change", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [image, mode, settings]);

  return <div ref={stageRef} className="portrait-stage">
    <canvas ref={canvasRef} role="img" aria-label="An interactive ASCII portrait of Sankalp, facing the viewer in a striped collared shirt." />
    {(!image || error) && <span className="portrait-loading" role="status">
      {error ? "Portrait could not load. Refresh to retry." : "Reading portrait…"}
    </span>}
  </div>;
}
