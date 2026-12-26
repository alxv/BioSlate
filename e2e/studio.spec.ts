import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("boots, draws a pathway, exports, and reloads a saved figure in a clean session", async ({
  page,
  browser,
}) => {
  await page.goto("/");
  await expect(page.getByTestId("bioslate-canvas")).toBeVisible();
  await expect(page.getByTestId("icon-sidebar")).toBeVisible();

  await page.getByTestId("icon-search").fill("mito");
  await expect(page.getByTestId("icon-bioicons-mitochondria")).toBeVisible();
  await page.getByTestId("icon-bioicons-mitochondria").click();
  await page.getByTestId("inspector-x").fill("180");

  await page.getByTestId("icon-search").fill("dna");
  await expect(page.getByTestId("icon-bioicons-dna")).toBeVisible();
  await page.getByTestId("icon-bioicons-dna").click();

  const icons = page.getByTestId("canvas-node-bio-icon");
  await expect(icons).toHaveCount(2);

  const start = await icons.nth(0).boundingBox();
  const end = await icons.nth(1).boundingBox();
  if (!start || !end) {
    throw new Error("Placed icons were not measurable on the canvas.");
  }

  await page.getByTestId("tool-connector").click();
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(page.getByTestId("canvas-node-pathway-connector")).toHaveCount(1);

  await page.getByTestId("open-export").click();
  await expect(page.getByTestId("export-modal")).toBeVisible();
  await expect(page.getByTestId("copy-credits")).toBeVisible();

  await downloadFrom(page, "export-svg", /\.svg$/);
  await downloadFrom(page, "export-png", /\.png$/);
  await downloadFrom(page, "export-pdf", /\.pdf$/);
  await page.getByRole("button", { name: "Close" }).click();

  const saved = await downloadFrom(page, "save-project", /\.bioslate\.json$/);
  const savedPath = await saved.path();
  if (!savedPath) {
    throw new Error("Saved project file was not written to disk.");
  }
  const project = JSON.parse(await readFile(savedPath, "utf8")) as { nodes: Array<{ type: string }> };
  expect(project.nodes.some((node) => node.type === "bio-icon")).toBe(true);
  expect(project.nodes.some((node) => node.type === "pathway-connector")).toBe(true);

  const clean = await browser.newContext({ baseURL: "http://127.0.0.1:4173" });
  const cleanPage = await clean.newPage();
  await cleanPage.goto("/");
  await expect(cleanPage.getByTestId("bioslate-canvas")).toBeVisible();
  await cleanPage.getByTestId("open-project-input").setInputFiles(savedPath);
  await expect(cleanPage.getByTestId("canvas-node-bio-icon")).toHaveCount(2);
  await expect(cleanPage.getByTestId("canvas-node-pathway-connector")).toHaveCount(1);
  await clean.close();
});

async function downloadFrom(page: Page, testId: string, filename: RegExp) {
  const pending = page.waitForEvent("download");
  await page.getByTestId(testId).click();
  const download = await pending;
  expect(download.suggestedFilename()).toMatch(filename);
  return download;
}
