import { type useLab } from '../studio/use-lab'
import { prompts, type Idea } from './questions'
import { incoming, longest } from '../graph/paths'

export function nextQuestions(l: ReturnType<typeof useLab>) {
  const { r, p, id, ids } = l
  const { failure, flow, path, lesson, explain, item } = prompts(r)
  const ideas: Idea[] = []
  const add = (label: string, question: string, run: () => void) =>
    ideas.push({ ...item(p.mode, id, id, label, question), run })
  const source = () =>
    add('See the code', 'Where is this in the code?', () => {
      l.play(false)
      l.read(true)
    })
  const rerun = () => {
    l.seek(0)
    l.play(true)
  }
  if (l.order) {
    if (l.result.failed && l.fault === 'shipping' && !l.result.refund) {
      add('Simulate refund', 'What if we refund the charge?', () => {
        l.recover('refund')
        l.seek(3)
      })
    }
    if (l.fault) {
      add('Restore service', 'What if it works this time?', () => {
        l.fail('')
        l.play(true)
      })
    } else {
      add('Fail shipping', 'What if shipping fails?', () => {
        l.fail('shipping')
        l.play(true)
      })
      add('Fail payment', 'What if payment fails?', () => {
        l.fail('payment')
        l.play(true)
      })
    }
    ideas.push(flow(['web', 'checkout', 'payment']))
    source()
    ideas.push(failure('cart'))
  } else if (l.raft) {
    const c = l.cluster
    if (c.offline.length) add('Heal network', 'Can the nodes reconnect?', () => l.vote('heal'))
    else if (c.leader < 0) add('Election', 'Can node ' + (l.index + 1) + ' win?', () => l.vote('elect'))
    else {
      add('Replication', 'Can we commit an entry?', () => l.vote('append'))
      if (l.index === c.leader) add('Test partition', 'What if the leader goes offline?', () => l.vote('toggle'))
    }
    source()
  } else if (p.mode === 'review') {
    const pr = l.g.room.review!
    const current = l.selected.file
    const change = pr.files.find(f => f.filename === current || f.previous_filename === current)
    const file = (l.rev ? change?.previous_filename : change?.filename) || current
    const target = l.rev ? pr.before : pr.after
    const i = target.nodes.findIndex(n => n.file === file)
    if (i !== -1)
      add('Compare revisions', l.rev ? 'How did it look before?' : 'What changed in the update?', () => {
        l.seek(i)
        l.setRev(1 - l.rev)
      })
    source()
  } else {
    if (l.flow) {
      const weak = l.traffic.weak
      const copies = l.copies[weak] ?? 1
      if (l.fault) add('Restore service', 'What if it recovers?', () => l.fail(''))
      else if (weak && copies < 500)
        add('Add capacity', 'What if we scale ' + l.scene.nodes.find(n => n.id === weak)!.name + '?', () =>
          l.scale({ ...l.copies, [weak]: copies + 1 }),
        )
      else if (l.rate < 100000)
        add('Increase load', 'What if traffic doubles?', () => l.setRate(Math.min(100000, l.rate * 2)))
    }
    if (p.mode === 'impact') {
      const caller = incoming(r, ids[0])[0]
      if (caller) ideas.push(path([caller.from, ids[0]]))
    } else if (p.mode === 'lesson') {
      if (ids.length > 1)
        add('Practice', 'Can I find the path myself?', () =>
          l.g.begin({ type: 'route', a: ids[0], b: ids.at(-1)! }),
        )
    } else if (p.mode === 'path' && ids.length > 1 && !r.layer) ideas.push(flow(ids))
    if (p.mode !== 'impact' && incoming(r, id).length) ideas.push(failure(id))
    source()
    const tour = longest(r, id)
    if (tour.length > 1 && p.mode !== 'lesson') ideas.push(lesson(tour))
    if (p.mode !== 'path') ideas.push(explain(id))
    if (l.index === l.end && ids.length > 1) add('Play again', 'Can I replay the steps?', rerun)
  }
  return ideas.filter(i => i.question !== l.g.question)
}
