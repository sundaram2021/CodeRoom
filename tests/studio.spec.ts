import { test, expect, type Page } from '@playwright/test'
const source = Array.from({ length: 300 }, (_, i) =>
  i === 257 ? 'tracking, err := cs.shipOrder(ctx)' : i === 251 ? 'cs.chargeCard()' : 'line ' + (i + 1),
).join('\n')
const answer =
  'root = Studio("Test the shipping error","Follow the source",[a,b,c])\na = World("order","web","payment")\nb = Basket()\nc = Faults("shipping")'
async function start(p: Page) {
  await p.route('https://raw.githubusercontent.com/**', r => r.fulfill({ body: source }))
  await p.goto('/explorer.html')
}
test('OpenUI scene and source query follow the cursor and stop at a failed dependency', async ({ page }) => {
  await start(page)
  let calls = 0
  await page.route('**/api/ask', r => {
    calls++
    return r.fulfill({ contentType: 'text/plain', body: answer })
  })
  await page.getByLabel('Open panel').click()
  await page.getByText('Run checkout lab').click()
  await expect(page.getByText('Test the shipping error')).toBeVisible()
  await page.getByLabel('Add item').click()
  await expect(page.locator('.receipt')).toContainText('96.00')
  await page.getByText('Place order', { exact: true }).click()
  await expect(page.locator('.ticker')).toContainText('Charged, shipping failed', { timeout: 13500 })
  await expect(page.locator('.source-strip')).toContainText('shipOrder')
  await expect(page.getByLabel('Next step')).toBeDisabled()
  await page.locator('.source-strip').click()
  await expect(page.locator('mark em')).toHaveText('258')
  await page.getByLabel('Close source').click()
  await page.getByRole('combobox').selectOption('refund')
  await page.locator('.stage [data-node=shipping]').click()
  await expect(page.locator('.ticker')).toContainText('hypothetical')
  await page.getByRole('button', { name: 'Restore', exact: true }).click()
  await page.getByLabel('Next step').click()
  await page.getByLabel('Next step').click()
  await expect(page.locator('.source-strip')).toContainText('chargeCard')
  expect(calls).toBe(1)
})
test('follow-ups recompose the whole workspace and pressure reacts locally', async ({ page }) => {
  await start(page)
  let num = 0
  await page.route('**/api/ask', r => {
    num++
    if (num === 2) expect(r.request().postDataJSON().studio.previous).toContain('shipping')
    return r.fulfill({
      contentType: 'text/plain',
      body:
        num === 1
          ? answer
          : 'root = Studio("Stress test","Demo burst",[w,a,b])\nw = World("flow","web","payment")\na = Capacity(800)\nb = Faults("")',
    })
  })
  await page.getByLabel('Open panel').click()
  await page.getByText('Run checkout lab').click()
  await expect(page.getByText('Test the shipping error')).toBeVisible()
  await page.getByLabel('Follow up').fill('Now test 800 rps')
  await page.getByLabel('Update workspace').click()
  await expect(page.getByText('Stress test')).toBeVisible()
  await expect(page.locator('.ticker')).toContainText('300 served')
  await page.getByLabel('Increase Payment').click()
  await expect(page.locator('.ticker')).toContainText('500 served')
  await page.locator('.toggles').getByText('Payment').click()
  await expect(page.locator('.ticker')).toContainText('0 served')
  expect(num).toBe(2)
})
test('private Raft lab elects, replicates, partitions and heals without uploading code', async ({ page }) => {
  const urls: string[] = []
  page.on('request', r => urls.push(r.url()))
  await page.goto('/explorer.html')
  await page.getByLabel('Import repo').click()
  await page.locator('input[type=file]').evaluate((el: HTMLInputElement) => {
    const file = new File(['package consensus\nfunc OpenRaftServer() {}'], 'raft.go')
    Object.defineProperty(file, 'webkitRelativePath', { value: 'demo/raft.go' })
    const d = new DataTransfer()
    d.items.add(file)
    el.files = d.files
    el.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await expect(page.getByLabel('Ask CodeRoom')).toHaveValue('How does Raft elect a leader?')
  await page.getByLabel('Ask', { exact: true }).click()
  await page.getByText('Elect #1').click()
  await expect(page.locator('[data-node=v0]')).toContainText('Leader')
  await page.getByText('Append entry').click()
  await expect(page.locator('[data-node=v2]')).toContainText('Log 1')
  await expect(page.locator('.console-line')).toContainText('committed on 5')
  for (const i of [3, 4, 5]) {
    await page
      .locator('.voter')
      .nth(i - 1)
      .click()
    await page.getByText('Isolate #' + i).click()
  }
  await expect(page.locator('.console-line')).toContainText('Quorum lost')
  await expect(page.locator('[data-node=v2]')).toContainText('Isolated')
  await expect(page.locator('[data-leader=true]')).toHaveCount(0)
  await page.getByText('Heal network').click()
  await page.getByText('Elect #5').click()
  await expect(page.locator('.console-line')).toContainText('won 5 votes')
  await expect(page.locator('[data-node=v4]')).toContainText('Leader')
  expect(urls.filter(u => u.includes('/api/ask') || u.includes('github.com'))).toEqual([])
})
test('mobile lab can scroll to source, change fault and reach the follow-up form', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await start(page)
  await page.getByLabel('Open panel').click()
  await page.getByText('Run checkout lab').click()
  await expect(page.locator('.studio')).toBeVisible()
  expect(await page.locator('.studio').evaluate(el => el.clientWidth === el.scrollWidth)).toBeTruthy()
  await page.locator('.toggles').getByText('Shipping').click()
  await page.getByLabel('Follow up').fill('Trace the order')
  await expect(page.getByLabel('Follow up')).toBeInViewport()
})
test('two peers use one invitation and synchronize in both directions', async ({ browser }) => {
  test.setTimeout(95000)
  const a = await browser.newPage(),
    b = await browser.newPage()
  try {
    await a.goto('/explorer.html')
    await a.getByLabel('Pair exploration').click()
    await a.getByText('Create invitation').click()
    const output = a.getByLabel('Pairing output')
    await expect(output).toBeVisible({ timeout: 12000 })
    let joins = 0
    await b.route('**/api/pair', r => (++joins === 1 ? r.fulfill({ status: 503, body: '{}' }) : r.continue()))
    await b.goto(await output.inputValue())
    await b.getByText('Join session').click()
    await a.getByText('Continue exploring').click()
    for (const page of [a, b]) await expect(page.locator('.pair.active')).toBeVisible({ timeout: 20000 })
    expect(joins).toBeGreaterThan(1)
    await a.locator('[data-node=checkout]').click()
    await expect(b.locator('.side h2')).toContainText('Checkout')
    await b.getByText('Fail node').click()
    await expect(a.locator('[data-node=checkout]')).toContainText('Off')
    await a.getByText('Restore all').click()
    await expect(b.locator('[data-node=checkout]')).not.toContainText('Off')
  } finally {
    await a.close()
    await b.close()
  }
})
