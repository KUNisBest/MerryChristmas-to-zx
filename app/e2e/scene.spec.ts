import { test, expect, type Page } from '@playwright/test'

async function waitReady(page: Page): Promise<void> {
  await page.waitForFunction(
    () => {
      const api = (window as any).__aurora
      return Boolean(api && api.stats().backendReady)
    },
    undefined,
    { timeout: 30_000 },
  )
}

test.describe('snow night christmas tree', () => {
  test('boots without loading gesture assets', async ({ page }) => {
    const gestureRequests: string[] = []
    const consoleErrors: string[] = []

    page.on('request', (request) => {
      if (/mediapipe|hand_landmarker/i.test(request.url())) {
        gestureRequests.push(request.url())
      }
    })
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text())
    })
    page.on('pageerror', (error) => consoleErrors.push(error.message))

    await page.goto('/')
    await waitReady(page)
    await page.waitForTimeout(1_000)

    await expect(page).toHaveTitle('雪夜圣诞树 · 拖拽与手势粒子树')
    await expect(page.locator('.snow-title h1')).toContainText('雪夜')
    await expect(page.locator('#gestureEnabled')).not.toBeChecked()
    await expect(page.locator('#gestureStatus')).toContainText('拖动环绕')
    const signature = await page.evaluate(() => {
      const layer = (window as any).__aurora.debug.signature()
      const points = layer.points
      return {
        text: points.geometry.userData.text,
        count: points.geometry.attributes.position.count,
        position: { x: points.position.x, y: points.position.y, z: points.position.z },
        scale: { x: points.scale.x, y: points.scale.y, z: points.scale.z },
        backScaleX: layer.back.scale.x,
        backPositionX: layer.back.position.x,
        backPositionZ: layer.back.position.z,
        fontLoaded: document.fonts.check('16px "Ma Shan Zheng"', '曾茜天天开心'),
      }
    })
    expect(signature.text).toBe('曾茜\n天天开心')
    expect(signature.count).toBeGreaterThan(500)
    expect(signature.position.x).toBeCloseTo(3.1)
    expect(signature.position.y).toBeGreaterThan(2.8)
    expect(signature.position.y).toBeLessThan(2.9)
    expect(signature.position.z).toBeCloseTo(6.22)
    expect(signature.scale.x).toBeCloseTo(2 / 3)
    expect(signature.scale.y).toBeCloseTo(2 / 3)
    expect(signature.scale.z).toBeCloseTo(1 / 2)
    expect(signature.backScaleX).toBeCloseTo(-2 / 3)
    expect(signature.backPositionX).toBeCloseTo(-3.1)
    expect(signature.backPositionZ).toBeCloseTo(-6.18)
    expect(signature.fontLoaded).toBe(true)
    expect(gestureRequests).toHaveLength(0)
    expect(consoleErrors).toHaveLength(0)
  })

  test('drag orbits the camera around the tree', async ({ page }) => {
    await page.goto('/')
    await waitReady(page)
    await page.waitForTimeout(700)

    const before = await page.evaluate(() => {
      const state = (window as any).__aurora.debug.S
      return { rot: state.rot, pitch: state.pitch }
    })
    await page.mouse.move(640, 400)
    await page.mouse.down()
    await page.mouse.move(860, 450, { steps: 12 })
    await page.mouse.up()
    await page.waitForTimeout(250)
    const after = await page.evaluate(() => {
      const state = (window as any).__aurora.debug.S
      return { rot: state.rot, pitch: state.pitch }
    })

    expect(after.rot - before.rot).toBeLessThan(-0.5)
    expect(after.pitch - before.pitch).toBeGreaterThan(0.005)
  })

  test('signature crossfades to a readable back face', async ({ page }) => {
    await page.goto('/')
    await waitReady(page)
    await page.waitForTimeout(700)

    const front = await page.evaluate(() => {
      const layer = (window as any).__aurora.debug.signature()
      return {
        front: layer.frontMaterial.uniforms.uFaceFade.value,
        back: layer.backMaterial.uniforms.uFaceFade.value,
      }
    })
    expect(front.front).toBeGreaterThan(0.9)
    expect(front.back).toBeLessThan(0.1)

    await page.evaluate(() => {
      const state = (window as any).__aurora.debug.S
      state.rot = Math.PI
      state.rotVel = 0
    })
    await page.waitForTimeout(250)

    const back = await page.evaluate(() => {
      const layer = (window as any).__aurora.debug.signature()
      return {
        front: layer.frontMaterial.uniforms.uFaceFade.value,
        back: layer.backMaterial.uniforms.uFaceFade.value,
      }
    })
    expect(back.front).toBeLessThan(0.1)
    expect(back.back).toBeGreaterThan(0.9)
  })

  test('camera gesture mode is opt-in and releases the camera', async ({ page }) => {
    await page.context().grantPermissions(['camera'])

    const gestureRequests: string[] = []
    page.on('request', (request) => {
      if (/mediapipe|hand_landmarker/i.test(request.url())) {
        gestureRequests.push(request.url())
      }
    })

    await page.goto('/')
    await waitReady(page)
    await page.locator('.gesture-switch').click()

    await page.waitForFunction(
      () => {
        const camera = (window as any).__aurora?.camera
        return camera?.running === true && camera?.ready === true
      },
      undefined,
      { timeout: 60_000 },
    )

    await expect(page.locator('#gestureEnabled')).toBeChecked()
    await expect(page.locator('#gestureStatus')).toContainText('手势已开启')
    expect(gestureRequests.length).toBeGreaterThan(0)
    expect(gestureRequests.every((url) => url.startsWith('http://127.0.0.1:8783/'))).toBe(true)

    await page.locator('.gesture-switch').click()
    await page.waitForFunction(
      () => (window as any).__aurora?.camera.running === false,
      undefined,
      { timeout: 10_000 },
    )

    await expect(page.locator('#gestureEnabled')).not.toBeChecked()
    expect(
      await page.evaluate(() => (window as any).__aurora.debug.S.spreadT),
    ).toBe(0)
  })

  test('mobile layout stays within the viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    await waitReady(page)
    await page.waitForTimeout(800)

    const metrics = await page.evaluate(() => {
      const card = document.querySelector('.gesture-card')?.getBoundingClientRect()
      return {
        width: innerWidth,
        height: innerHeight,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        cardLeft: card?.left,
        cardRight: card?.right,
      }
    })

    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width)
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.height)
    expect(metrics.cardLeft).toBeGreaterThanOrEqual(0)
    expect(metrics.cardRight).toBeLessThanOrEqual(metrics.width)
  })

  test('WebGL backend fallback is available', async ({ page }) => {
    await page.goto('/?gpu=0')
    await waitReady(page)
    const stats = await page.evaluate(() => (window as any).__aurora.stats())
    expect(stats.backend).toBe('webgl')
  })
})
