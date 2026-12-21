// Keep one GPU job in flight. A saturated GPU can drop video frames instead
// of queuing renders behind each other and blocking input or MediaRecorder.
export function renderBudget(gl: WebGL2RenderingContext) {
  let pending: WebGLSync | null = null
  function clear() {
    if (pending) gl.deleteSync(pending)
    pending = null
  }
  function available() {
    if (!pending) return true
    if (gl.clientWaitSync(pending, 0, 0) === gl.TIMEOUT_EXPIRED) return false
    clear()
    return true
  }
  function commit() {
    pending = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
  }
  return { available, commit, clear }
}
