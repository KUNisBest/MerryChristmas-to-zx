import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const outputDir = new URL('../test-results/', import.meta.url)
await mkdir(outputDir, { recursive: true })

const browser = await chromium.launch({
  headless: true,
  channel: 'msedge',
})
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
})
const page = await context.newPage()
const consoleErrors = []

page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => consoleErrors.push(error.message))

await page.goto('http://127.0.0.1:8782', { waitUntil: 'networkidle' })
await page.waitForFunction(() => Boolean(window.__aurora))
await page.waitForTimeout(1400)

const metrics = await page.evaluate(() => {
  const card = document.querySelector('.gesture-card')?.getBoundingClientRect()
  const title = document.querySelector('.snow-title')?.getBoundingClientRect()

  return {
    viewport: { width: innerWidth, height: innerHeight },
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    card: card
      ? { left: card.left, right: card.right, top: card.top, bottom: card.bottom }
      : null,
    title: title
      ? { left: title.left, right: title.right, top: title.top, bottom: title.bottom }
      : null,
  }
})

await page.screenshot({
  path: fileURLToPath(new URL('./mobile-ui.png', outputDir)),
  fullPage: true,
})

const result = { metrics, consoleErrors }
console.log(JSON.stringify(result, null, 2))
await browser.close()

if (
  !metrics.card ||
  !metrics.title ||
  metrics.scrollWidth > metrics.viewport.width + 1 ||
  metrics.scrollHeight > metrics.viewport.height + 1 ||
  metrics.card.left < 0 ||
  metrics.card.right > metrics.viewport.width + 1 ||
  metrics.title.left < 0 ||
  metrics.title.right > metrics.viewport.width + 1 ||
  consoleErrors.length > 0
) {
  process.exitCode = 1
}
