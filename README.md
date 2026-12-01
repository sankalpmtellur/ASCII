# Sankalp M. Tellur · ASCII Portrait

A single-screen portrait drawn in white and grey monospace characters. Open the rendering control in the upper-right corner to change the print or adjust its exposure and density. Move over the portrait to displace the letters. Click or tap to send a wave through them.

## Run locally

Use Node.js 22 and npm. From the `website` directory run `npm ci` and `npm run dev`, then open the local URL printed by Next.js. For a production preview, stop the dev server, run `npm run build`, then `npm start`.

## Rendering

- **Sampling.** `lib/ascii-image.ts` reads the source into an offscreen 2D canvas. It averages alpha-weighted Rec. 709 luminance within each grid cell and sharpens local contrast. The crop's physical aspect ratio and the monospace character proportions determine the row count.
- **Framing.** The supplied photograph includes a bright sky. A head-and-shoulders crop, a source-specific foreground outline, and a soft fade across the lower shirt keep the facial features legible. Every interior tone comes from the photograph.
- **Prints.** Classic uses a shorter character ramp. High-detail samples a finer grid with a longer ramp. Binary chooses between zero and one with spatial dithering. Dot matrix uses progressively denser dot glyphs. Glyph opacity carries shading in all four modes.
- **Animation.** `lib/portrait-renderer.ts` assembles scattered glyphs at startup, draws radial displacement and tap waves, and caches a raster of the settled glyphs. Only a sparse set of highlights fluctuates at rest. `lib/portrait-input.ts` handles pointer coordinates, capture, release, and cancellation.
- **Performance.** The component caches the eight most recent sampling configurations, caps the backing resolution at 2×, and scales grid density for smaller screens and low-core devices. Hidden pages suspend animation. Reduced-motion mode draws a static print and still allows all controls.

## Replace the photograph

1. Put a replacement image in `public/me.png` or update the source in `app/page.tsx`.
2. In `lib/portrait-config.ts`, set `SUBJECT_MATTE` to `null`. This removes the supplied photograph’s outline and sky treatment. Transparent images use their own alpha channel.
3. Set `PORTRAIT_CROP` to `{ x: 0, y: 0, width: 1, height: 1 }` for the full image, then adjust the normalized bounds to frame the face.

## Customize

The settings panel provides live brightness, contrast, resolution, and glyph density adjustments. “Reset adjustments” restores the selected mode's defaults. Change `RENDER_PRESETS` in `lib/portrait-config.ts` to tune the initial values, glyph ramps, or sampling density permanently. The assembly and wave durations are defined at the top of `lib/portrait-renderer.ts`.

## Verify

Run `npm run lint`, `npm run typecheck`, and `npm run build` from this directory. For browser tests, install Chromium once with `npx playwright install chromium`, then run `npm test`. To use an installed Google Chrome, run `PLAYWRIGHT_CHANNEL=chrome npm test`.

The browser suite starts or reuses a local dev server on port 4317. It checks the canvas output for all modes and adjustments, keyboard operation, reset, animation and return, reduced motion, console errors, and touch layouts. Desktop and mobile screenshots are saved under `test-results/`.

## Deploy to Vercel

Import the project in Vercel and select **Next.js**. Set **Root Directory** to `website` if the repository contains the parent folder. Use the default build command and output settings, then deploy. All assets are served locally by Next.js. No environment variables or external services are required.
