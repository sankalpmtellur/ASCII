"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS, RENDER_PRESETS, type RenderMode, type RenderSettings } from "@/lib/portrait-config";

interface Props {
  mode: RenderMode;
  setMode: (value: RenderMode) => void;
  settings: RenderSettings;
  setSettings: (value: RenderSettings) => void;
}
const ranges = [
  { key: "brightness", min: -0.25, max: 0.25 },
  { key: "contrast", min: 0.6, max: 1.5 },
  { key: "resolution", min: 0.6, max: 1.35 },
  { key: "density", min: 0.65, max: 1.35 },
] as const;

export function RenderControls({ mode, setMode, settings, setSettings }: Props) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!panel.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return <div className="controls" ref={panel} onBlur={e => {
    if (e.relatedTarget && !panel.current?.contains(e.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} className="mode-trigger" type="button" aria-controls="render-panel"
      aria-expanded={open} aria-label={"Render settings, " + RENDER_PRESETS[mode].label}
      onClick={() => setOpen(!open)}>
      <span aria-hidden="true" className="mode-mark">⠿</span>
      {RENDER_PRESETS[mode].label}<span className="chevron" aria-hidden="true" />
    </button>
    <div className="panel" id="render-panel" hidden={!open}>
      <fieldset><legend>Render mode</legend>
        {(Object.keys(RENDER_PRESETS) as RenderMode[]).map(value =>
          <label className="option" key={value}>
            <input type="radio" name="render-mode" checked={mode === value} onChange={() => setMode(value)} />
            {RENDER_PRESETS[value].label}
          </label>)}
      </fieldset>
      <div className="adjustments">
        {ranges.map(({ key, min, max }) => <label className="slider" key={key}>
          <span>{key}</span><span className="slider-value" aria-hidden="true">{Math.round(settings[key] * 100)}%</span>
          <input type="range" aria-label={key} aria-valuetext={Math.round(settings[key] * 100) + "%"} min={min} max={max} step={0.01} value={settings[key]}
            onChange={e => setSettings({ ...settings, [key]: e.currentTarget.valueAsNumber })} />
        </label>)}
      </div>
      <button type="button" className="reset" onClick={() => setSettings(DEFAULT_SETTINGS)}>Reset adjustments</button>
    </div>
  </div>;
}
