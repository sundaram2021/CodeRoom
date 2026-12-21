import { useCallback, useEffect, useRef, useState } from 'react'
import { cameraError, detectFacing, openVideo, type Facing } from './camera'

type Camera = {
  status: 'idle' | 'opening' | 'live' | 'error'
  video: HTMLVideoElement | null
  error: string
  facing: Facing
  devices: MediaDeviceInfo[]
  deviceId: string
}
const initial: Camera = { status: 'idle', video: null, error: '', facing: 'user', devices: [], deviceId: '' }
const phone = () => window.matchMedia('(pointer: coarse)').matches

export function useCamera() {
  const [state, setState] = useState(initial)
  const current = useRef<AbortController | null>(null)
  const close = useCallback(() => {
    current.current?.abort()
    current.current = null
    setState(initial)
  }, [])

  const start = useCallback(async (facing: Facing = phone() ? 'environment' : 'user', deviceId = '') => {
    current.current?.abort()
    const control = new AbortController()
    const { signal } = control
    current.current = control
    setState({ ...initial, facing, status: 'opening' })
    const fail = (error: string) => {
      if (signal.aborted) return
      control.abort()
      current.current = null
      setState({ ...initial, status: 'error', error, facing })
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      return fail('Open in a camera-enabled browser over HTTPS to use your camera.')
    }
    try {
      const lost = () => fail('Camera feed interrupted. Reconnect your camera and try again.')
      const camera = await openVideo(facing, deviceId, signal, lost)
      if (signal.aborted) return
      setState({
        ...initial,
        video: camera.video,
        facing: camera.facing,
        deviceId: camera.deviceId,
        status: 'live',
      })
      let request = 0
      const refresh = async () => {
        const count = ++request
        try {
          const list = await navigator.mediaDevices.enumerateDevices()
          if (signal.aborted || count !== request) return
          const devices = list.filter(device => device.kind === 'videoinput' && device.deviceId)
          const active = camera.deviceId || devices.find(d => d.label === camera.label)?.deviceId || ''
          setState(previous => ({ ...previous, devices, deviceId: active }))
        } catch {
          // Camera access can succeed in browsers that restrict device enumeration.
        }
      }
      navigator.mediaDevices.addEventListener?.('devicechange', refresh, { signal })
      void refresh()
    } catch (error) {
      fail(cameraError(error))
    }
  }, [])

  const { facing, devices, deviceId } = state
  const switchCamera = useCallback(async () => {
    const other = facing === 'user' ? 'environment' : 'user'
    const alternate = devices.find(d => d.deviceId !== deviceId && detectFacing(d.label) === other)
    const next = (devices.findIndex(d => d.deviceId === deviceId) + 1) % devices.length
    const fallback = devices.length > 1 && (!phone() || devices.length === 2) ? devices[next] : undefined
    await start(other, (alternate || fallback)?.deviceId)
  }, [facing, devices, deviceId, start])

  useEffect(() => {
    window.addEventListener('pagehide', close)
    return () => {
      window.removeEventListener('pagehide', close)
      current.current?.abort()
    }
  }, [close])
  return { ...state, start, switchCamera, close }
}
