import { chromium } from 'playwright'

const browser = await chromium.launch({
  headless: true,
  channel: 'msedge',
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
  ],
})

const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
})
await context.grantPermissions(['camera'], {
  origin: 'http://127.0.0.1:8782',
})

const page = await context.newPage()
const gestureRequests = []
const consoleErrors = []

page.on('request', (request) => {
  if (/mediapipe|hand_landmarker/i.test(request.url())) {
    gestureRequests.push(request.url())
  }
})
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text())
})
page.on('pageerror', (error) => consoleErrors.push(error.message))

await page.goto('http://127.0.0.1:8782/?intro=0', { waitUntil: 'networkidle' })
await page.waitForFunction(() => Boolean(window.__aurora))

const checkbox = page.locator('#gestureEnabled')
const switchLabel = page.locator('.gesture-switch')
await switchLabel.click()

try {
  await page.waitForFunction(
    () => window.__aurora?.camera.running === true && window.__aurora?.camera.ready === true,
    undefined,
    { timeout: 60_000 },
  )
} catch (error) {
  const diagnostic = await page.evaluate(() => ({
    checked: document.querySelector('#gestureEnabled')?.checked,
    status: document.querySelector('#gestureStatus')?.textContent,
    running: window.__aurora?.camera.running,
    loading: window.__aurora?.camera.loading,
    ready: window.__aurora?.camera.ready,
  }))
  console.error(JSON.stringify({ diagnostic, gestureRequests, consoleErrors }, null, 2))
  throw error
}

const enabledState = await page.evaluate(() => ({
  checked: document.querySelector('#gestureEnabled')?.checked,
  running: window.__aurora?.camera.running,
  status: document.querySelector('#gestureStatus')?.textContent,
}))

await switchLabel.click()
await page.waitForFunction(
  () => window.__aurora?.camera.running === false,
  undefined,
  { timeout: 10_000 },
)

const disabledState = await page.evaluate(() => ({
  checked: document.querySelector('#gestureEnabled')?.checked,
  running: window.__aurora?.camera.running,
  status: document.querySelector('#gestureStatus')?.textContent,
  spreadTarget: window.__aurora?.debug.S.spreadT,
}))

const result = {
  enabledState,
  disabledState,
  gestureRequests,
  consoleErrors,
}
console.log(JSON.stringify(result, null, 2))

await browser.close()

if (
  enabledState.checked !== true ||
  enabledState.running !== true ||
  disabledState.checked !== false ||
  disabledState.running !== false ||
  disabledState.spreadTarget !== 0 ||
  gestureRequests.length === 0 ||
  gestureRequests.some((url) => !url.startsWith('http://127.0.0.1:8782/')) ||
  consoleErrors.length > 0
) {
  process.exitCode = 1
}
