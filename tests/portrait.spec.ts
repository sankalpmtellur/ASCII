import { expect, test, type Page } from "@playwright/test";

async function pixels(page: Page) {
  return page.locator("canvas").evaluate(canvas => {
    if (!(canvas instanceof HTMLCanvasElement)) throw new Error("Expected the portrait canvas");
    const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    let ink = 0, hash = 1;
    for (let i = 3; i < data.length; i += 4) {
      ink += data[i];
      hash = Math.imul(hash ^ data[i], 16777619);
    }
    return { ink, hash };
  });
}
async function ready(page: Page) {
  await page.goto("/");
  await expect.poll(async () => (await pixels(page)).ink).toBeGreaterThan(5000);
}

test("all four prints, four adjustments, keyboard and reduced motion", async ({page}, info) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  await page.emulateMedia({reducedMotion: "reduce"});
  await ready(page);
  const original = await pixels(page);
  await page.screenshot({path: info.outputPath("desktop.png")});
  const settings = page.getByRole("button", { name: /Render settings/ });
  await settings.click();
  const prints = new Set<number>();
  for (const name of ["Classic ASCII", "Binary", "Dot matrix", "High-detail ASCII"]) {
    await page.getByRole("radio", {name, exact:true}).check();
    await expect(settings).toHaveAccessibleName("Render settings, " + name);
    await page.evaluate(() => new Promise<void>(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));
    prints.add((await pixels(page)).hash);
  }
  expect(prints.size).toBe(4);
  for (const name of ["brightness","contrast","resolution","density"]) {
    const baseline = await pixels(page);
    await page.getByRole("slider", {name: new RegExp(name,"i")}).press("End");
    await expect.poll(async () => (await pixels(page)).hash).not.toBe(baseline.hash);
  }
  await page.getByRole("button", { name: "Reset adjustments" }).click();
  await expect.poll(async () => (await pixels(page)).hash).toBe(original.hash);
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await page.locator("canvas").click();
  expect((await pixels(page)).hash).toBe(original.hash);
  expect(errors).toEqual([]);
});

test("entrance, living tones, radial displacement and ripple", async ({page}) => {
  // Control animation time so comparisons use the same living-glyph phase.
  await page.clock.install();
  await ready(page);
  const entering = await pixels(page);
  await page.clock.runFor(1700);
  const settled = await pixels(page);
  expect(settled.hash).not.toEqual(entering.hash);
  await page.clock.runFor(400);
  expect((await pixels(page)).hash).not.toEqual(settled.hash);
  const box = (await page.locator("canvas").boundingBox())!;
  const x = box.x + box.width * .48, y = box.y + box.height * .38;
  await page.mouse.move(x, y);
  await page.clock.runFor(200);
  const hover = await pixels(page);
  expect(hover.hash).not.toEqual(settled.hash);
  await page.mouse.click(x,y);
  await page.mouse.move(0,0);
  await page.clock.runFor(260);
  const wave = await pixels(page);
  expect(wave.hash).not.toEqual(hover.hash);
  await page.clock.runFor(1700);
  expect(Math.abs((await pixels(page)).ink - settled.ink) / settled.ink).toBeLessThan(0.01);
});

for (const [width, height] of [[390,844],[768,1024],[844,390],[320,568]]) {
  test.describe(width + " × " + height, () => {
    test.use({viewport: {width,height}, hasTouch:true, isMobile:true, deviceScaleFactor:2});
    test("touch layout, panel and tap response", async ({page}, info) => {
      await ready(page);
      await expect(page.getByText("TAP THE PORTRAIT TO EXPLORE")).toBeVisible();
      await page.waitForTimeout(1650);
      const box = (await page.locator("canvas").boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.screenshot({path:info.outputPath("portrait.png")});
      const before = await pixels(page);
      await page.touchscreen.tap(box.x + box.width * .48, box.y + box.height * .38);
      await expect.poll(async () => (await pixels(page)).hash).not.toBe(before.hash);
      await page.getByRole("button",{name:/Render settings/}).tap();
      await page.getByRole("radio",{name:"Binary",exact:true}).check();
      await expect(page.getByRole("button",{name:"Render settings, Binary"})).toBeVisible();
    });
  });
}
