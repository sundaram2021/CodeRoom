import { expect, type Page } from '@playwright/test'

// Decode a real recording. Measure decoded frames separately from the requested stream rate.
export async function checkClip(page: Page) {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Video').click()
  await button('Record video').click()
  await expect(page.locator('.rec')).toContainText('REC')
  await page.waitForTimeout(3600)
  await button('Stop recording').click()
  const clip = page.locator('dialog video')
  await expect(clip).toBeVisible({ timeout: 18000 })
  const stats = await clip.evaluate(async (element: HTMLVideoElement) => {
    const sample = document.createElement('canvas')
    sample.width = 40
    sample.height = 28
    const ctx = sample.getContext('2d', { willReadFrequently: true })!
    let first: Uint8ClampedArray | undefined,
      delta = 0
    function read() {
      ctx.drawImage(element, 0, 0, 40, 28)
      const px = ctx.getImageData(0, 0, 40, 28).data
      if (!first) {
        first = px
        return
      }
      let d = 0
      for (let i = 0; i < px.length; i += 4) d += Math.abs(first[i + 1] - px[i + 1])
      delta = Math.max(delta, (d * 4) / px.length)
    }
    element.muted = true
    element.addEventListener('timeupdate', read)
    const done = new Promise<void>((resolve, reject) => {
      element.onended = () => resolve()
      element.onerror = () => reject(new Error('Could not decode recording'))
      setTimeout(() => reject(new Error('Playback timed out')), 30000)
    })
    await element.play()
    read()
    await done
    const frames = element.getVideoPlaybackQuality().totalVideoFrames
    return { frames, delta, seconds: element.currentTime, width: element.videoWidth, height: element.videoHeight }
  })
  console.log('Recorded camera playback', JSON.stringify(stats))
  expect(stats.frames).toBeGreaterThan(1)
  expect(stats.delta).toBeGreaterThan(0.5)
  expect(stats.seconds).toBeGreaterThan(1)
  await button('Done').click()
}
