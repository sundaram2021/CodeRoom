import { test, expect } from '@playwright/test'

test('a first-time visitor can follow checkout, fail shipping, refund and recover without typing', async ({
  page,
}) => {
  test.setTimeout(60000)
  let calls = 0
  await page.route('**/api/ask', r => {
    calls++
    const request = r.request().postDataJSON()
    expect(request.studio.guided).toBe(true)
    expect(request.studio.mode).toBe('order')
    return r.fulfill({ status: 502 })
  })
  await page.route('https://raw.githubusercontent.com/**', r => r.fulfill({ body: 'example\n'.repeat(300) }))
  await page.goto('/explorer.html')
  await expect(page.locator('aside')).toHaveCount(0)
  await expect(page.locator('#ask')).toHaveValue('What happens when I place an order?')
  await page.getByText('Show me', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  const advance = page.getByLabel('Update workspace')
  await expect(page.getByLabel('Follow up')).toHaveValue('What if shipping fails?')
  await advance.click()
  await expect(page.locator('.ticker')).toContainText('Charged, shipping failed', { timeout: 15000 })
  await expect(page.getByLabel('Follow up')).toHaveValue('What if we refund the charge?')
  await advance.click()
  await expect(page.locator('.ticker')).toContainText('Charge reversed')
  await advance.click()
  await expect(page.locator('.ticker')).toContainText('Completed', { timeout: 19000 })
  expect(calls).toBe(1)
})
test('following each traffic suggestion improves delivery until the full burst is served', async ({ page }) => {
  await page.route('**/api/ask', r => r.abort())
  await page.goto('/explorer.html')
  await page.getByText('More ideas').click()
  await page.getByText('Find the bottleneck').click()
  const question = page.getByLabel('Follow up')
  const result = page.locator('.ticker')
  await expect(result).toContainText('300 served')
  for (const [service, served] of [
    ['Payment', 500],
    ['Checkout', 600],
    ['Payment', 800],
  ] as const) {
    await expect(question).toHaveValue('What if we scale ' + service + '?')
    await page.getByLabel('Update workspace').click()
    await expect(result).toContainText(served + ' served')
  }
  await expect(question).toHaveValue('What if traffic doubles?')
})
test('suggestions change with selection and preserve an unfinished custom question', async ({ page }) => {
  let sent = 0
  await page.route('**/api/ask', r => {
    sent++
    return r.abort()
  })
  await page.goto('/explorer.html')
  const question = page.locator('#ask')
  await page.getByText('Shuffle').click()
  await expect(question).toHaveValue(/Frontend.*Payment/)
  await page.locator('[data-node=redis]').click()
  await expect(question).toHaveValue(/Cart.*Redis/)
  await page.getByText('Ask my own').click()
  await question.fill('What is a cache?')
  await page.locator('[data-node=checkout]').click()
  await expect(question).toHaveValue('What is a cache?')
  await page.getByText('Suggestions', { exact: true }).click()
  await expect(question).toHaveValue(/Checkout/)
  expect(sent).toBe(0)
})
test('on a phone the map controls and automatic question work with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/ask', r => r.abort())
  await page.route('https://raw.githubusercontent.com/**', r => r.abort())
  await page.goto('/explorer.html')
  await page.getByLabel('Camera controls').click()
  await page.getByLabel('Zoom in (+)').click()
  await expect(page.locator('.zoom')).not.toHaveText('100%')
  await page.keyboard.press('Escape')
  await expect(page.locator('aside')).toHaveCount(0)
  await page.getByText('More ideas').click()
  await page.getByText('Run checkout lab').click()
  await expect(page.getByText('Place order', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Follow up')).toBeInViewport()
  await expect(page.locator('.studio').evaluate(el => el.scrollWidth <= el.clientWidth)).resolves.toBeTruthy()
})
