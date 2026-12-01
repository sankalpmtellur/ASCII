export interface Wave { x: number; y: number; time: number }

export function bindPortraitInput(canvas: HTMLCanvasElement, reduced: () => boolean) {
  const state = { x: 0, y: 0, active: false, waves: [] as Wave[] };
  const abort = new AbortController();
  const options = { signal: abort.signal };
  const locate = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    state.x = event.clientX - rect.left;
    state.y = event.clientY - rect.top;
    state.active = !reduced();
  };
  const leave = () => { state.active = false; };
  canvas.addEventListener("pointermove", locate, options);
  canvas.addEventListener("pointerdown", (event) => {
    locate(event);
    if (event.pointerType !== "mouse") canvas.setPointerCapture(event.pointerId);
    if (!reduced()) {
      state.waves = [...state.waves.slice(-3), { x: state.x, y: state.y, time: performance.now() }];
    }
  }, options);
  canvas.addEventListener("pointerup", (event) => { if (event.pointerType !== "mouse") leave(); }, options);
  canvas.addEventListener("pointerleave", leave, options);
  canvas.addEventListener("pointercancel", leave, options);
  canvas.addEventListener("lostpointercapture", leave, options);
  return { state, dispose: () => abort.abort() };
}
export type PortraitInput = ReturnType<typeof bindPortraitInput>["state"];
