// Visitor positions and monitor glass in metres. Each panel faces +Z.
type Point = [number, number, number]
type View = { eye: Point; center: Point; width: number }

function deskView(side: -1 | 1, z: number): View {
  return {
    eye: [side * 1.51, 1.57, z + 1.35],
    center: [side * 2.05, 1.153, z],
    width: 0.78,
  }
}

export const officeViews = {
  sales: deskView(-1, 1.2),
  manager: deskView(1, 1.2),
  finance: deskView(-1, 4.6),
  operations: deskView(1, 4.6),
  meeting: {
    eye: [0, 1.57, -0.65],
    center: [0, 1.65, -5.57],
    width: 2.52,
  } as View,
} satisfies Record<string, View>
