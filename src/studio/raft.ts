export type Action = 'elect' | 'toggle' | 'append' | 'heal' | 'reset'
export const start = {
  leader: -1,
  term: 0,
  commits: 0,
  log: [0, 0, 0, 0, 0],
  offline: [] as number[],
  votes: 0,
  message: 'Choose a voter on the map. Start an election to win three votes.',
  achievements: 0,
}
// Deterministic quorum lesson. Isolated voters cannot vote or replicate.
// Keep only committed log lengths. A reconnected follower catches up from the leader.
export function transition(s: typeof start, action: Action, i: number) {
  const blocked = s.offline.includes(i)
  if (action === 'reset') return start
  if (action === 'toggle' || action === 'heal') {
    const offline = action === 'heal' ? [] : blocked ? s.offline.filter(x => x !== i) : [...s.offline, i]
    const leader = offline.includes(s.leader) || offline.length >= 3 ? -1 : s.leader
    const log = s.log.map((n, j) => (leader >= 0 && !offline.includes(j) ? s.commits : n))
    return {
      ...s,
      offline,
      leader,
      log,
      votes: 0,
      achievements:
        s.achievements |
        (offline.length >= 3 ? 4 : 0) |
        (s.offline.length && !offline.length && leader >= 0 ? 8 : 0),
      message:
        offline.length >= 3
          ? 'Quorum lost. Writes pause.'
          : leader < 0
            ? 'Elect an up-to-date voter to resume.'
            : 'Connected followers caught up.',
    }
  }
  if (action === 'elect') {
    if (blocked) return { ...s, message: 'Reconnect this voter first.' }
    const term = s.term + 1
    const votes = s.log.filter((n, j) => !s.offline.includes(j) && n <= s.log[i]).length
    const elected = votes >= 3
    const log = s.log.map((n, j) => (elected && !s.offline.includes(j) ? s.commits : n))
    return {
      ...s,
      term,
      votes,
      log,
      leader: elected ? i : -1,
      achievements:
        s.achievements | (elected ? 1 : 0) | (elected && !s.offline.length && s.achievements & 4 ? 8 : 0),
      message: elected
        ? 'Node ' + (i + 1) + ' won ' + votes + ' votes. Append a log entry.'
        : 'Fewer than three votes. Check connectivity and log freshness.',
    }
  }
  if (s.leader < 0 || s.offline.length > 2)
    return { ...s, message: 'A leader and majority are required to commit.' }
  const commits = s.commits + 1
  return {
    ...s,
    commits,
    achievements: s.achievements | 2,
    log: s.log.map((v, j) => (s.offline.includes(j) ? v : commits)),
    message: 'Entry ' + commits + ' committed on ' + (5 - s.offline.length) + ' voters.',
  }
}
