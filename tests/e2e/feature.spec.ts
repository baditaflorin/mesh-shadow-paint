import { expect, test, type Page } from "@playwright/test";
import { openTwoPeers } from "@baditaflorin/mesh-common/testing";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as {
  name: string;
};
const storagePrefix = pkg.name;

async function closeInitiallyOpenSettings(page: Page): Promise<void> {
  const settings = page.getByRole("dialog", { name: "Settings" });
  if (!(await settings.isVisible().catch(() => false))) return;
  const close = settings.getByRole("button", { name: "close" });
  if (await close.isVisible().catch(() => false)) await close.click();
  else await page.keyboard.press("Escape");
  await expect(settings).toBeHidden();
}

test("two light panels never share a color, can choose one, and rotate together", async ({
  browser,
  baseURL,
}) => {
  const { a, b, cleanup } = await openTwoPeers(browser, baseURL ?? "", { storagePrefix });
  try {
    // Both pages share one storage: give each phone an id of its own.
    for (const [page, id] of [
      [a, "e2e-light-a"],
      [b, "e2e-light-b"],
    ] as const) {
      await closeInitiallyOpenSettings(page);
      await page.evaluate(([prefix, value]) => localStorage.setItem(`${prefix}:peerId`, value), [
        storagePrefix,
        id,
      ] as const);
      await page.reload();
      await closeInitiallyOpenSettings(page);
    }
    const colorOf = (page: Page) => page.locator(".shadow-light-readout strong");
    const swatch = (page: Page, name: string) =>
      page
        .getByRole("group", { name: "Choose your color" })
        .getByRole("button", { name: new RegExp(`^${name}`) });

    // The first phone is red, the next one gets the first free color.
    await a.getByRole("button", { name: "Arm light panel" }).click();
    await expect(colorOf(a)).toHaveText("Red");
    await b.getByRole("button", { name: "Arm light panel" }).click();
    await expect(colorOf(b)).toHaveText("Green");
    await expect(b.locator(".shadow-light-stage")).toHaveCSS("background-color", "rgb(0, 255, 0)");
    await expect(swatch(b, "Red")).toBeDisabled();

    // One tap chooses another color, and the other phone sees that it is taken.
    await swatch(b, "Blue").click();
    await expect(colorOf(b)).toHaveText("Blue");
    await expect(b.locator(".shadow-light-stage")).toHaveCSS("background-color", "rgb(0, 0, 255)");
    await expect(swatch(a, "Blue")).toBeDisabled();
    await expect(swatch(a, "Green")).toBeEnabled();

    // Rotating moves everybody on by one color.
    await a.getByRole("button", { name: "Rotate lighting palette" }).click();
    await expect(colorOf(a)).toHaveText("Green");
    await expect(colorOf(b)).toHaveText("Amber");
  } finally {
    await cleanup();
  }
});

test("the camera station sees a light panel arrive through the mesh", async ({
  browser,
  baseURL,
}) => {
  const { a, b, cleanup } = await openTwoPeers(browser, baseURL ?? "", { storagePrefix });
  try {
    await Promise.all([closeInitiallyOpenSettings(a), closeInitiallyOpenSettings(b)]);

    await a.evaluate((prefix) => localStorage.setItem(`${prefix}:role`, "camera"), storagePrefix);
    await a.reload();
    await closeInitiallyOpenSettings(a);
    await a.getByRole("button", { name: "Arm camera station" }).click();

    await b.evaluate((prefix) => localStorage.setItem(`${prefix}:role`, "lamp"), storagePrefix);
    await b.reload();
    await closeInitiallyOpenSettings(b);
    await b.getByRole("button", { name: "Arm light panel" }).click();

    // Once in the pill at the top and once in the count at the bottom.
    await expect(
      a.getByRole("status").filter({ hasText: /1 lighting panel in room/i }),
    ).toHaveCount(2);
  } finally {
    await cleanup();
  }
});

test("role selection is keyboard-accessible and the arm action remains above the fold", async ({
  page,
}) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1141, height: 602 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("./", { waitUntil: "domcontentloaded" });
    await closeInitiallyOpenSettings(page);

    const camera = page.getByRole("button", { name: /camera station/i }).first();
    await camera.focus();
    await page.keyboard.press("Enter");
    await expect(camera).toHaveAttribute("aria-pressed", "true");

    const action = page.getByRole("button", { name: "Arm camera station" });
    await expect(action).toBeVisible();
    const box = await action.boundingBox();
    expect(box, `missing arm action at ${viewport.width}×${viewport.height}`).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  }
});
