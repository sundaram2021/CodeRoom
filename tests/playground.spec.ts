import { test, expect, type Page } from '@playwright/test'

// On software WebGL runners a new renderer can take several seconds to initialize.
// Stop on a reported import error instead of silently waiting on the previous room.
async function waitForImport(page: Page) {
  await page.waitForFunction(
    () => !document.querySelector('dialog[open]') || !!document.querySelector('[role=alert]'),
    undefined,
    { timeout: 20000 },
  )
  const error = page.getByRole('alert')
  if (await error.count()) throw Error('Import failed: ' + (await error.innerText()))
  await expect(page.locator('.scene canvas').first()).toBeVisible({ timeout: 15000 })
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', e => console.error('App error', e.message))
  await page.goto('/explorer.html')
  await expect(page.locator('.scene canvas').first()).toBeVisible({ timeout: 15000 })
  await expect(page.locator('.tag:visible')).toHaveCount(12)
})
test('selection, source, camera, labels and navigation', async ({ page }) => {
  await page.locator('[data-node=checkout]').click()
  await expect(page.getByRole('heading', { name: 'Checkout' })).toBeVisible()
  await expect(page.locator('.proof a').first()).toHaveAttribute('href', /checkoutservice\/main.go#L111/)
  await page.getByRole('button', { name: 'Focus in 3D' }).click()
  await expect(page.locator('.zoom')).toHaveText('165%')
  await page.keyboard.press('r')
  await expect(page.locator('.zoom')).toHaveText('100%')
  await page.keyboard.press('l')
  await expect(page.locator('.tag:visible')).toHaveCount(0)
  await page.keyboard.press('/')
  await page.locator('#filter').fill('redis')
  await expect(page.locator('.node')).toHaveCount(2)
  await page.locator('.node').filter({ hasText: 'Redis' }).click()
  await page.getByText('Fail node').click()
  await expect(page.locator('.risk')).toHaveCount(3)
  await page.getByText('Restore all').click()
  await expect(page.locator('.risk')).toHaveCount(0)
})
test('OpenUI streaming, trace, scaling and shared simulation state', async ({ page }) => {
  await page.route('**/api/ask', r =>
    r.fulfill({
      status: 200,
      contentType: 'text/plain',
      body: 'root = Board("Checkout path", "Two hops.", [a,b])\na = TracePath("web","payment")\nb = LoadTest("web","payment")',
    }),
  )
  await page.getByText('More ideas').click()
  await page.getByText('Trace checkout').click()
  await expect(page.locator('.steps')).toHaveText('Frontend → Checkout → Payment')
  await page.getByRole('button', { name: 'Load test · 800/s' }).click()
  await expect(page.locator('.throughput b')).toHaveText('300/s served')
  await page.getByRole('button', { name: 'Scale up Payment' }).click()
  await expect(page.locator('.throughput b')).toHaveText('500/s served')
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  const url = await page.locator('dialog input').inputValue()
  await page.goto(url)
  await expect(page.locator('.throughput b')).toHaveText('500/s served')
  await page.getByRole('button', { name: 'Run trace' }).click()
  await expect(page.locator('.hop.active')).toHaveText('Payment', { timeout: 7500 })
})
test('local OpenUI fallback, help and simulated failure', async ({ page }) => {
  await page.route('**/api/ask', r => r.abort())
  await page.getByText('More ideas').click()
  await page.getByText('What if Redis fails?').click()
  await expect(page.getByText('Local graph · OpenUI')).toBeVisible()
  await page.getByText('Simulate outage').click()
  await expect(page.locator('.metrics b')).toHaveText(['1', '3', '8'])
  await page.locator('[data-node=payment]').click()
  await expect(page.locator('.metrics b')).toHaveText(['2', '3', '7'])
  await page.getByLabel('Help & shortcuts').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
test('public repo import and switching back', async ({ page }) => {
  await page.route('https://api.github.com/**', r =>
    r.fulfill({
      json: r.request().url().includes('trees/')
        ? { tree: ['ui/index.ts', 'api/index.ts', 'db/index.ts'].map(path => ({ type: 'blob', path })) }
        : { default_branch: 'main', sha: 'a'.repeat(40) },
    }),
  )
  await page.route('https://raw.githubusercontent.com/**', r =>
    r.fulfill({ body: r.request().url().includes('/ui/') ? 'import "../api/index"' : 'import "../db/index"' }),
  )
  await page.getByLabel('Import repo').click()
  await page.getByLabel('Public repository').fill('org/project')
  await page.getByText('Build room').click()
  await waitForImport(page)
  await expect(page.locator('.tag')).toHaveCount(3)
  await page.getByLabel('Open panel').click()
  await expect(page.locator('.stats summary')).toContainText('2 links')
  await page.getByLabel('Import repo').click()
  await page.getByText('GoogleCloudPlatform / microservices-demo').click()
  await waitForImport(page)
  await expect(page.locator('.tag')).toHaveCount(12)
})
test('phone layout and orbit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(page.locator('.tag:visible')).toHaveCount(12)
  await expect(page.locator('aside')).toHaveCount(0)
  const before = await page.locator('[data-node=web]').boundingBox()
  await page.mouse.move(30, 200)
  await page.mouse.down()
  await page.mouse.move(90, 211, { steps: 3 })
  await page.mouse.up()
  await expect.poll(() => page.locator('[data-node=web]').boundingBox()).not.toEqual(before)
  await page.getByLabel('Open panel').click()
  await expect(page.locator('.node')).toHaveCount(12)
})

test('source evidence opens the exact line in the room', async ({ page }) => {
  await page.route('https://raw.githubusercontent.com/**', r =>
    r.fulfill({
      body: Array.from({ length: 130 }, (_, i) =>
        i === 110 ? 'mustMapEnv("SHIPPING_SERVICE_ADDR")' : '// line ' + (i + 1),
      ).join('\n'),
    }),
  )
  await page.locator('[data-node=checkout]').click()
  await page.locator('.proof button').first().click()
  await expect(page.locator('mark')).toContainText('SHIPPING_SERVICE_ADDR')
  await expect(page.locator('mark em')).toHaveText('111')
})
test('folder imports and questions do not send source to a server', async ({ page }) => {
  const requests: string[] = []
  page.on('request', r => requests.push(r.url()))
  await page.getByLabel('Import repo').click()
  await page.locator('input[type=file]').setInputFiles('src/graph')
  await waitForImport(page)
  await expect(page.locator('.branch')).toHaveText('Local')
  await page.locator('#ask').fill('What if paths fails?')
  await page.getByLabel('Ask', { exact: true }).click()
  await expect(page.getByText('Simulate outage')).toBeVisible()
  expect(requests.filter(url => /github|api\/ask|nebius/.test(url))).toHaveLength(0)
})
test('when WebGL is unavailable the graph remains usable', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (this: HTMLCanvasElement, type: string) {
        return type.startsWith('webgl') ? null : original.call(this, type)
      },
    })
  })
  await page.reload()
  await expect(page.locator('.planar .tag')).toHaveCount(12)
  await page.locator('.planar [data-node=checkout]').click()
  await expect(page.getByText('Fail node')).toBeVisible()
})
