import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const outputDir = new URL('../test-results/', import.meta.url)
await mkdir(outputDir, { recursive: true })
const screenshotPath = fileURLToPath(new URL('./simple-ui.png', outputDir))

const browser = await chromium.launch({
  headless: true,
  channel: 'msedge',
})

const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
})

const consoleErrors = []
const gestureRequests = []

page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => consoleErrors.push(error.message))
page.on('request', (request) => {
  if (/mediapipe|hand_landmarker/i.test(request.url())) {
    gestureRequests.push(request.url())
  }
})

await page.goto('http://127.0.0.1:8782', { waitUntil: 'networkidle' })
await page.waitForFunction(() => Boolean(window.__aurora))
await page.waitForTimeout(1400)

const initial = await page.evaluate(() => {
  const api = window.__aurora
  return {
    gestureChecked: document.querySelector('#gestureEnabled')?.checked,
    status: document.querySelector('#gestureStatus')?.textContent,
    cameraRunning: api?.camera.running,
    orbit: api?.debug.S.rot,
  }
})

await page.screenshot({
  path: fileURLToPath(new URL('./simple-ui-initial.png', outputDir)),
  fullPage: true,
})

await page.mouse.move(720, 450)
await page.mouse.down()
await page.mouse.move(940, 500, { steps: 12 })
await page.mouse.up()
await page.waitForTimeout(350)

const afterDrag = await page.evaluate(() => ({
  orbit: window.__aurora?.debug.S.rot,
  pitch: window.__aurora?.debug.S.pitch,
}))

await page.screenshot({
  path: screenshotPath,
  fullPage: true,
})

await page.evaluate(() => {
  const state = window.__aurora?.debug.S
  if (!state) return
  state.rot = Math.PI
  state.rotVel = 0
})
await page.waitForTimeout(300)
await page.screenshot({
  path: fileURLToPath(new URL('./simple-ui-back.png', outputDir)),
  fullPage: true,
})

const result = {
  title: await page.locator('.snow-title h1').innerText(),
  initial,
  afterDrag,
  gestureRequests,
  consoleErrors,
}

console.log(JSON.stringify(result, null, 2))
await browser.close()

if (
  initial.gestureChecked !== false ||
  initial.cameraRunning !== false ||
  gestureRequests.length !== 0 ||
  Math.abs(afterDrag.orbit - initial.orbit) < 0.1 ||
  consoleErrors.length > 0
) {
  process.exitCode = 1
}
