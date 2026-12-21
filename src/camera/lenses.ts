import type { LensStyle } from '../lens/live-lens'

export const lenses = {
  natural: 'Natural',
  portrait: 'Portrait',
  clay: 'Clay',
  toon: 'Comic',
  voxel: 'Voxel',
  points: 'Points',
} satisfies Record<LensStyle, string>
export const styles = Object.keys(lenses) as LensStyle[]
export function preset(style: LensStyle) {
  return {
    style,
    relief: style === 'natural' ? 0.66 : 0.78,
    light: 0.35,
    warmth: 0,
    exposure: 0,
    focus: style === 'portrait' ? 0.76 : 0,
  }
}
export type Settings = ReturnType<typeof preset>
export type Slider = Exclude<keyof Settings, 'style'>
export const sliders: Record<Slider, string> = {
  relief: 'Depth',
  light: 'Light position',
  exposure: 'Exposure',
  warmth: 'Warmth',
  focus: 'Background blur',
}
export const instruments = (style: LensStyle): Slider[] => [
  'relief',
  ...(['natural', 'portrait', 'clay', 'toon', 'voxel'].includes(style) ? ['light' as const] : []),
  ...(['portrait', 'natural'].includes(style) ? ['focus' as const] : []),
  'exposure',
  'warmth',
]
