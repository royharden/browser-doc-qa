import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Keyword ask plus IndexedDB reload. Caller serves the candidate and claims the port.
const origin = process.env.S11_ORIGIN;
assert.match(origin ?? '', /^http:\/\/127\.0\.0\.1:227\d\d$/);
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
assert.equal(process.env.S11_EXPECT_COMMIT, revision);
const here = dirname(fileURLToPath(import.meta.url));
const fixture = resolve(here, '../fixtures/sfconv-lantern.txt');
const quote = 'The cedar pier lantern code is amber-seven.';
const output = resolve(process.env.S11_RECEIPT_ROOT ?? '.agent-work/sfconv-journey');
await mkdir(output, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.S11_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  timeout: 30000,
});
const passes = [];
try {
  for (const pass of [1, 2]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
    const external = [];
    await context.route('**/*', async (route) => {
      const url = route.request().url();
      if (url.startsWith(`${origin}/`)) return route.continue();
      external.push(new URL(url).origin);
      await route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    await page.goto(origin, { waitUntil: 'networkidle' });
    await page.getByRole('checkbox', { name: /Save imported documents/ }).check();
    await page.getByText('browser storage (IndexedDB)').waitFor();
    await page.locator('input[type=file]').setInputFiles(fixture);
    await page.getByRole('heading', { name: 'Source: sfconv-lantern.txt' }).waitFor();
    await page.locator('#question').fill('What is the cedar pier lantern code?');
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
    const excerpt = page.locator('blockquote').first();
    await excerpt.waitFor();
    const text = (await excerpt.innerText()).trim();
    assert.equal(text, quote);
    const citation = await page.locator('button.citation').first().innerText();
    assert.match(citation, /\[1\] p\.\d+/);
    await page.screenshot({ path: resolve(output, `pass${pass}-answer.png`) });
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText('browser storage (IndexedDB)').waitFor();
    const saved = page.getByRole('button', { name: 'sfconv-lantern.txt', exact: true });
    await saved.waitFor();
    await saved.click();
    await page.getByRole('heading', { name: 'Source: sfconv-lantern.txt' }).waitFor();
    await page.getByText(quote, { exact: true }).waitFor();
    await page.screenshot({ path: resolve(output, `pass${pass}-reloaded.png`) });
    assert.deepEqual(external, []);
    passes.push({ pass, quote: text, citation, external });
    await context.close();
    console.log('PASS', pass);
  }
} finally {
  await writeFile(resolve(output, 'results.json'), JSON.stringify({
    revision, origin, browser: browser.version(), passes,
  }, null, 2));
  await browser.close();
}
assert.equal(passes.length, 2);
