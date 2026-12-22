import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { crew, workRoute } from '../src/crew.ts'

test('the stance foot stays planted through stops, turns and changes of speed', () => {
  for (const [role, variant, route] of [
    ['warehouse', 0, workRoute([5.77, -1.303], [6.356, -1.303], 2.76, 3.63, 3.12, 0)],
    ['qa', 0, workRoute([-0.55, -0.526], [-0.55, -0.047], 2.44, 3.65, 4.27)],
    ['office', 1, workRoute([1.8, 0], [0, 0], 7.8, 3.45, 4)],
  ]) {
    const worker = crew(new Group(), role, variant)
    const feet = ['Left boot', 'Right boot'].map((name) => worker.root.getObjectByName(name))
    const steps = [0, 0]
    let previous
    for (let frame = 0; frame < 24 * 60; frame++) {
      worker.tick(frame / 60, route)
      const soles = feet.map((foot) => foot.localToWorld(new Vector3(0, -0.018, 0)))
      assert.ok(Math.abs(Math.min(...soles.map((v) => v.y))) < 1e-6, role + ' lost contact')
      if (previous) {
        const travel = soles.map((v, i) => v.distanceTo(previous[i]))
        assert.ok(Math.min(...travel) < 1e-6, role + ' slid on both feet')
        for (let side = 0; side < 2; side++) {
          if (previous[side].y < 0.01 && soles[side].y >= 0.01) steps[side]++
          assert.ok(travel[side] < 0.023, role + ' skipped a footfall')
        }
      }
      previous = soles
    }
    assert.ok(
      steps.every((n) => n >= 4),
      role + ' did not alternate feet',
    )
  }
})

test('seeking to a shift time reproduces the same posture at any frame rate', () => {
  const path = workRoute([0, 0], [0.83, 0], 3.6, 3.2, 4.5, 0)
  const actor = crew(new Group(), 'qa', 1)
  const pose = (t) => {
    actor.tick(t, path)
    actor.root.updateMatrixWorld()
    const positions = []
    actor.root.traverse((o) => {
      if (o.isMesh) positions.push(...o.matrixWorld.elements)
    })
    assert.ok(positions.every(Number.isFinite))
    return positions
  }
  const checking = pose(5.1)
  const walking = pose(1.43)
  assert.notDeepEqual(walking, checking)
  pose(63.55)
  assert.deepEqual(pose(1.43), walking)
  assert.deepEqual(pose(5.1), checking)
})
