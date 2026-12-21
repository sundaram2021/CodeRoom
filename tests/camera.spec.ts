import { checkClip } from './recording'
import { test, expect } from '@playwright/test'

test('mobile comparison stays local until the visitor chooses to start a camera', async ({ page }) => {
  const sensitive: string[] = []
  page.on('request', req => {
    if (/\.onnx|\.wasm|\.task|api\/vision/.test(req.url())) sensitive.push(req.url())
  })
  await page.setViewportSize({ width: 375, height: 710 })
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Denied', 'NotAllowedError'))
  })
  await page.goto('/')
  await page.getByRole('slider').fill('75')
  await expect(page.locator('.seam')).toHaveAttribute('style', /75%/)
  await expect(page.getByRole('button', { name: 'Open camera' })).toBeInViewport()
  await page.getByText('How it works').click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByText('Open camera').click()
  await expect(page.getByRole('alert')).toContainText('Allow camera')
  expect(sensitive).toEqual([])
})

test('camera, real depth worker, generated OpenUI adjustments, export and release', async ({ page }) => {
  test.setTimeout(220000)
  await page.setViewportSize({ width: 400, height: 550 })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas')
      canvas.width = 480
      canvas.height = 360
      const photo = new Image()
      photo.src = '/studio.jpg'
      await photo.decode()
      const paint = () =>
        canvas.getContext('2d')!.drawImage(photo, -56 + 55 * Math.sin(performance.now() / 390), -30, 600, 450)
      paint()
      const timer = setInterval(paint, 1000 / 30)
      const stream = canvas.captureStream(30)
      const track = stream.getVideoTracks()[0]
      const release = track.stop.bind(track)
      track.stop = () => {
        release()
        clearInterval(timer)
        document.title = track.readyState
      }
      return stream
    }
  })
  let sent = 0
  await page.route('**/api/vision', async r => {
    const req = r.request().postDataJSON()
    expect(req.consent).toBe(true)
    expect(req.image.startsWith('data:image/jpeg;base64,')).toBe(true)
    sent++
    await r.fulfill({
      json: {
        program:
          'root = Director("Light on the right", "Center the chair", [a])\na = Look("Soft sun", "portrait", 31, 63, 65)',
      },
    })
  })
  await page.goto('/')
  await button('Open camera').click()
  await page.locator('[data-depth=ready]').waitFor({ timeout: 98000 })
  await checkClip(page)
  await button('Lenses').click()
  await button('Comic').click()
  await button('Adjust').click()
  const slider = page.getByRole('slider', { name: 'Depth', exact: true })
  await slider.fill('39')
  await expect(slider).toHaveValue('39')
  await button('Close panel').click()
  await button('AI director').click()
  expect(sent).toBe(0)
  await button('Analyze one frame').click()
  await button('Soft sun').click()
  expect(sent).toBe(1)
  await button('Adjust').click()
  await expect(slider).toHaveValue('31')
  await button('Close panel').click()
  await button('Photo').click()
  await button('Take photo').click()
  await expect(button('Download')).toBeVisible({ timeout: 15000 })
  await button('Done').click()
  await button('Close camera').click()
  await expect(page).toHaveTitle('ended')
})
