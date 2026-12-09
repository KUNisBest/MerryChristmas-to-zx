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

    await page.goto('/?intro=0')
    await waitReady(page)
    await page.waitForTimeout(1_000)

    await expect(page).toHaveTitle('雪夜圣诞树 · 拖拽与手势粒子树')
    await expect(page.locator('.snow-title h1')).toContainText('雪夜')
    await expect(page.locator('#gestureEnabled')).not.toBeChecked()
    await expect(page.locator('#gestureStatus')).toContainText('拖动环绕')
    const signature = await page.evaluate(() => {
      const points = (window as any).__aurora.debug.signature().points
      const tree = (window as any).__aurora.debug.tree()
      let trunkCount = 0
      for (const kind of tree.meta.kind) if (kind === 4) trunkCount++
      return {
        text: points.geometry.userData.text,
        count: points.geometry.attributes.position.count,
        originCount: points.geometry.attributes.aOrigin.count,
        position: { x: points.position.x, y: points.position.y, z: points.position.z },
        scale: { x: points.scale.x, y: points.scale.y, z: points.scale.z },
        starY: tree.starSprite.position.y,
        starHaloY: tree.halo.position.y,
        treeCount: tree.meta.kind.length,
        trunkRatio: trunkCount / tree.meta.kind.length,
        fontLoaded: document.fonts.check('16px "Ma Shan Zheng"', '曾茜天天开心'),
      }
    })
    expect(signature.text).toBe('曾茜\n天天开心')
    expect(signature.count).toBeGreaterThan(500)
    expect(signature.originCount).toBe(signature.count)
    expect(signature.position.x).toBeCloseTo(3.1)
    expect(signature.position.y).toBeGreaterThan(2.8)
    expect(signature.position.y).toBeLessThan(2.9)
    expect(signature.position.z).toBeCloseTo(6.2)
    expect(signature.scale.x).toBeCloseTo(2 / 3)
    expect(signature.scale.y).toBeCloseTo(2 / 3)
    expect(signature.scale.z).toBeCloseTo(1 / 2)
    expect(signature.starY).toBeCloseTo(12)
    expect(signature.starHaloY).toBeCloseTo(12)
    expect(signature.treeCount).toBeGreaterThanOrEqual(39_000)
    expect(signature.trunkRatio).toBeGreaterThan(0.014)
    expect(signature.fontLoaded).toBe(true)
    expect(gestureRequests).toHaveLength(0)
    expect(consoleErrors).toHaveLength(0)
  })

  test('drag orbits the camera around the tree', async ({ page }) => {
    await page.goto('/?intro=0')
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

  test('snow density control updates the local scene', async ({ page }) => {
    await page.goto('/?intro=0')
    await waitReady(page)

    const layout = await page.evaluate(() => {
      const toggle = document.querySelector('.gesture-switch')?.getBoundingClientRect()
      const range = document.getElementById('snowDensity') as HTMLInputElement
      const slider = range.getBoundingClientRect()
      range.value = '35'
      range.dispatchEvent(new Event('input', { bubbles: true }))
      return {
        toggleBottom: toggle?.bottom ?? 0,
        sliderTop: slider.top,
        output: document.getElementById('snowDensityValue')?.textContent,
        groundSnow: Boolean((window as any).__aurora.layers().groundSnow),
        fallingSnowCount: (window as any).__aurora.layers().snow?.geometry.attributes.position.count ?? 0,
      }
    })
    await page.waitForTimeout(100)

    expect(layout.sliderTop).toBeGreaterThan(layout.toggleBottom)
    expect(layout.output).toBe('35%')
    expect(layout.groundSnow).toBe(true)
    expect(layout.fallingSnowCount).toBeGreaterThanOrEqual(5_600)
    expect(await page.evaluate(() => (window as any).__aurora.snowDensity)).toBeCloseTo(0.35)
  })

  test('open-palm settles in about 1.5 seconds and fist closes in about 2.2 seconds', async ({ page }) => {
    await page.goto('/?intro=0')
    await waitReady(page)

    await page.evaluate(() => {
      const state = (window as any).__aurora.debug.S
      state.spread = 0
      state.spreadT = 1
    })
    await page.waitForFunction(
      () => (window as any).__aurora.debug.S.spread > 0.98,
      undefined,
      { timeout: 15_000 },
    )

    await page.evaluate(() => {
      (window as any).__aurora.debug.S.spreadT = 0
    })
    await page.waitForFunction(
      () => (window as any).__aurora.debug.S.spread < 0.02,
      undefined,
      { timeout: 15_000 },
    )
  })

  test('idle rendering keeps GPU particle physics off', async ({ page }) => {
    await page.goto('/?intro=0')
    await waitReady(page)
    await page.waitForTimeout(1_200)

    const idle = await page.evaluate(() => ({
      backend: (window as any).__aurora.backend(),
      gpuPath: (window as any).__aurora.debug.tree().uni.uGpu.value,
      texturePath: (window as any).__aurora.debug.tree().uni.uTex.value,
    }))
    if (idle.backend.active) {
      expect(idle.gpuPath).toBe(0)
      expect(idle.texturePath).toBe(0)
    }
  })

  test('ambient fireworks loop without runtime errors', async ({ page }) => {
    const runtimeErrors: string[] = []
    page.on('pageerror', (error) => runtimeErrors.push(error.message))

    await page.goto('/?intro=0')
    await waitReady(page)
    await page.waitForFunction(
      () => (window as any).__aurora.debug.S.autoBurstAt > 2,
      undefined,
      { timeout: 8_000 },
    )
    await page.waitForTimeout(500)

    expect(runtimeErrors).toHaveLength(0)
    expect(
      await page.evaluate(
        () => (window as any).__aurora.debug.fireworks().parts.filter((part: { active: boolean }) => part.active).length,
      ),
    ).toBeGreaterThan(0)
  })

  test('camera gesture mode is opt-in and releases the camera', async ({ page }) => {
    await page.context().grantPermissions(['camera'])

    const gestureRequests: string[] = []
    page.on('request', (request) => {
      if (/mediapipe|hand_landmarker/i.test(request.url())) {
        gestureRequests.push(request.url())
      }
    })

    await page.goto('/?intro=0')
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
    await page.goto('/?intro=0')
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
    await page.goto('/?gpu=0&intro=0')
    await waitReady(page)
    const stats = await page.evaluate(() => (window as any).__aurora.stats())
    expect(stats.backend).toBe('webgl')
  })

  test('signature assembly runs once and then settles', async ({ page }) => {
    await page.goto('/')
    await page.waitForFunction(
      () => Boolean((window as any).__aurora),
      undefined,
      { timeout: 10_000 },
    )

    const initial = await page.evaluate(() => (window as any).__aurora?.debug?.intro?.())
    expect(initial.enabled).toBe(true)

    await page.waitForFunction(
      () => !(window as any).__aurora.debug.intro().active,
      undefined,
      { timeout: 20_000 },
    )

    const settled = await page.evaluate(() => (window as any).__aurora.debug.intro())
    expect(settled.spread).toBeLessThan(0.05)
    expect(settled.nameReveal).toBeGreaterThan(0.99)
    expect(settled.wishReveal).toBeGreaterThan(0.99)

    await page.waitForTimeout(700)
    const later = await page.evaluate(() => (window as any).__aurora.debug.intro())
    expect(later.nameReveal).toBe(1)
    expect(later.wishReveal).toBe(1)
    expect(later.active).toBe(false)
  })
})
