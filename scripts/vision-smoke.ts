import { chromium } from '@playwright/test'
import { randomInt } from 'node:crypto'
import { frame } from '../server/vision/image'
import { direct } from '../server/vision/director'
import { validateProgram } from '../server/vision/program'

// Hold out the answer. Only pixels go to the model, no names, labels or scene hints.
const palette = [
  ['#ec1111', /\b(red|scarlet|crimson)\b/i],
  ['#123bf4', /\b(blue|cobalt|royal blue)\b/i],
  ['#10b410', /\b(green|lime)\b/i],
  ['#f7e200', /\b(yellow|gold|golden)\b/i],
] as const
const shapes = [
  /\b(circular|circle|disc|disk|round)\b/i,
  /\b(square|rectangle|rectangular)\b/i,
  /\b(triangle|triangular)\b/i,
]
const [color, expectedColor] = palette[randomInt(palette.length)]
const shape = randomInt(shapes.length)

async function sample() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || (process.env.CI ? '/usr/bin/google-chrome' : undefined),
    env: { PATH: process.env.PATH ?? '', HOME: process.env.HOME ?? '' },
  })
  try {
    const page = await browser.newPage()
    return await page.evaluate(
      ({ color, shape }) => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 320
        const c = canvas.getContext('2d')!
        c.fillStyle = 'white'
        c.fillRect(0, 0, 320, 320)
        c.fillStyle = color
        if (shape === 0) c.arc(160, 160, 125, 0, Math.PI * 2)
        else if (shape === 1) c.rect(45, 45, 230, 230)
        else {
          c.moveTo(160, 24)
          c.lineTo(300, 278)
          c.lineTo(20, 278)
          c.closePath()
        }
        c.fill()
        return canvas.toDataURL('image/jpeg', 0.84)
      },
      { color, shape },
    )
  } finally {
    await browser.close()
  }
}

const image = frame({ consent: true, image: await sample() })
if (!image) throw Error('Invalid browser vision fixture')
const result = await direct(
  {
    NEBIUS_OPENUI_API_KEY: process.env.NEBIUS_OPENUI_API_KEY,
    NEBIUS_VISION_MODEL: process.env.NEBIUS_VISION_MODEL,
  },
  image,
  AbortSignal.timeout(26000),
)
const program = validateProgram(result.program)
if (!program) throw Error('Invalid OpenUI camera response')
const root = program.split('\n')[0]
const [observation]: [string, string] = JSON.parse(
  '[' + root.slice('root = Director('.length, root.lastIndexOf(', [')) + ']',
)
const recognized = palette.filter(([, name]) => name.test(observation))
if (recognized.length !== 1 || recognized[0][1] !== expectedColor || !shapes[shape].test(observation))
  throw Error('Could not verify both the hidden shape and color from the model observation.')
console.log('Nebius recognized the held-out shape and color and produced valid camera looks.', result.model)
