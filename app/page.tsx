"use client";

import { useState } from "react";
import { AsciiPortrait } from "@/components/ascii-portrait";
import { RenderControls } from "@/components/render-controls";
import { DEFAULT_SETTINGS, type RenderMode } from "@/lib/portrait-config";

export default function Home() {
  const [mode, setMode] = useState<RenderMode>("detail");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  return <main className="site-shell">
    <header>
      <h1><span aria-hidden="true" className="monogram">⠎</span>SANKALP M. TELLUR</h1>
      <RenderControls mode={mode} setMode={setMode} settings={settings} setSettings={setSettings} />
    </header>
    <AsciiPortrait source="/me.png" mode={mode} settings={settings} />
    <footer>
      <p className="manifesto">BUILDING THINGS.<br />EXPLORING POSSIBILITIES.</p>
      <p className="hint"><span className="crosshair" aria-hidden="true">⌖</span>
        <span className="desktop-hint">MOVE YOUR CURSOR TO EXPLORE</span>
        <span className="touch-hint">TAP THE PORTRAIT TO EXPLORE</span>
      </p>
    </footer>
  </main>;
}
