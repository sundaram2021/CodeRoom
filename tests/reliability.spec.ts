import { test, expect } from '@playwright/test'
const program =
  'root = Studio("Checkout failure","Simulation",[world,form,fail,quick])\nworld = World("order","web","payment")\nform = Basket()\nfail = Faults("")\nquick = Preset("Break shipping","shipping","shipping",800)'
test('native OpenUI actions, source lookup, program inspection and a private replay link', async ({ page }) => {
  let calls = 0
  await page.route('https://raw.githubusercontent.com/**', r => r.fulfill({ body: 'x\n'.repeat(300) }))
  await page.route('**/api/ask', r => {
    calls++
    return r.fulfill({ contentType: 'text/plain', body: program })
  })
  await page.goto('/explorer.html?lab=order')
  await page.getByText('Break shipping').click()
  await expect(page.locator('.ticker')).toContainText('Charged, shipping failed')
  await page.getByLabel('Inspect OpenUI').click()
  await expect(page.locator('dialog pre')).toContainText('@Set($cursor, 3)')
  await page.keyboard.press('Escape')
  await page.getByLabel('Share', { exact: true }).click()
  const url = await page.locator('dialog input').inputValue()
  expect(url).not.toContain('explain')
  expect(new URL(url).searchParams.get('at')).toBe('3')
  await page.goto(url)
  await expect(page.locator('.ticker')).toContainText('Charged, shipping failed')
  await expect(page.getByText('Shared · OpenUI')).toBeVisible()
  expect(calls).toBe(1)
})
test('late streamed response cannot replace a lab after the first interaction', async ({ page }) => {
  let unblock!: () => void
  const barrier = new Promise<void>(resolve => {
    unblock = resolve
  })
  await page.route('https://raw.githubusercontent.com/**', r => r.abort())
  await page.route('**/api/ask', async r => {
    await barrier
    await r.fulfill({ contentType: 'text/plain', body: program })
  })
  await page.goto('/explorer.html?lab=order')
  await page.getByLabel('Add item').click()
  unblock()
  await expect(page.getByText('Apply AI update')).toBeVisible()
  await expect(page.locator('.receipt')).toContainText('96')
  await page.getByText('Apply AI update').click()
  await expect(page.getByText('Break shipping')).toBeVisible()
  await expect(page.locator('.source-strip')).toContainText('Preview unavailable')
})
test('incomplete stream falls back, retry recovers and never sends source bodies', async ({ page }) => {
  let calls = 0
  await page.route('https://raw.githubusercontent.com/**', r => r.fulfill({ body: 'private_payload' }))
  await page.route('**/api/ask', async r => {
    expect(r.request().postData()).not.toContain('private_payload')
    calls++
    await r.fulfill({ contentType: 'text/plain', body: calls === 1 ? program + '\n!interrupted' : program })
  })
  await page.goto('/explorer.html?lab=order')
  await expect(page.getByText('Response interrupted.')).toBeVisible()
  await page.getByText('Retry AI').click()
  await expect(page.getByText('Nebius · OpenUI')).toBeVisible()
  expect(calls).toBe(2)
})
test('review swaps the base and head, highlights the patch and covers caller risk', async ({ page }) => {
  await page.route('https://api.github.com/**', r => {
    const url = r.request().url()
    const json = url.includes('/compare/')
      ? {
          merge_base_commit: { sha: 'old' },
          files: [
            {
              filename: 'api.ts',
              status: 'modified',
              additions: 1,
              deletions: 1,
              patch: '@@ -1 +1 @@\n-import "./old"\n+import "./new"',
            },
          ],
        }
      : url.includes('trees')
        ? { tree: ['app', 'api', 'old', 'new'].map(n => ({ type: 'blob', path: n + '.ts', size: 40 })) }
        : { title: 'Replace API', base: { sha: 'base' }, head: { sha: 'head' }, changed_files: 1 }
    return r.fulfill({ json })
  })
  await page.route('https://raw.githubusercontent.com/**', r => {
    const url = r.request().url()
    return r.fulfill({
      body: url.endsWith('app.ts')
        ? 'import "./api"'
        : url.endsWith('api.ts')
          ? url.includes('/old/')
            ? 'import "./old"'
            : 'import "./new"'
          : 'export {}',
    })
  })
  await page.goto('/explorer.html')
  await page.getByLabel('Import repo').click()
  await page.getByLabel('Public repository').fill('https://github.com/demo/app/pull/15')
  await page.getByText('Review changes').click()
  await expect(page.locator('.patch')).toContainText('./new')
  await expect(page.getByText('Check caller app.ts')).toBeVisible()
  await expect(page.locator('.source-strip')).toContainText('./new')
  await page.getByText('Before · old').click()
  await expect(page.locator('.source-strip')).toContainText('./old')
  await expect(page.getByText('+ api.ts → new.ts')).toBeVisible()
  await page.locator('.check input').first().check()
  await expect(page.locator('.check input').first()).toBeChecked()
})
