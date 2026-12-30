/**
 * Takes the pictures of the link cards into public/cards/, in a browser, from
 * the page in this folder: `npm run link-cards`.
 */
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { HEIGHT, LINK_CARDS, WIDTH } from "./cards.ts";

const web = fileURLToPath(new URL("..", import.meta.url));
const server = await createServer({ root: web });
await server.listen();
const origin = server.resolvedUrls!.local[0];

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: WIDTH, height: HEIGHT },
});
for (const { name } of LINK_CARDS) {
  await page.goto(`${origin}link-cards/?card=${name}`);
  await page.locator(".link-card").waitFor();
  await page.screenshot({ path: `${web}public/cards/${name}.png` });
  console.log(name);
}

await browser.close();
await server.close();
