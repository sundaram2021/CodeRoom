import assert from 'node:assert/strict'
import test from 'node:test'
import { normalize, patchSize, pixels } from '../src/depth/pixels'

test('depth preserves video orientation and aligns the model input to whole patches', () => {
  assert.deepEqual(patchSize(1920, 1080, 210), { width: 210, height: 112 })
  assert.deepEqual(patchSize(1080, 1920, 210), { width: 112, height: 210 })
  assert.deepEqual(patchSize(800, 800, 182), { width: 182, height: 182 })
})

test('channel-first model input and luminance use the same unmirrored pixels', () => {
  const { rgb, luma } = pixels(new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]))
  assert.deepEqual(Array.from(luma), [77, 149])
  assert.ok(rgb[0] > 2 && rgb[1] < 0)
  assert.ok(rgb[2] < 0 && rgb[3] > 2)
  assert.ok(rgb[4] === rgb[5] && rgb[5] < 0)
})

test('inverse depth keeps nearer surfaces brighter while excluding extreme outliers', () => {
  const raw = Float32Array.from({ length: 300 }, (_, i) => i)
  raw[299] = 1e6
  const data = normalize(raw)
  assert.equal(data[0], 0)
  assert.ok(data[150] >= 125 && data[150] <= 130)
  assert.ok(data[290] > 240)
  assert.equal(data[299], 255)
  assert.deepEqual(Array.from(normalize(new Float32Array([4, 4]))), [128, 128])
  assert.throws(() => normalize(new Float32Array([NaN])))
})
