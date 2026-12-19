// The Blender exporter and Three.js use these same camera poses. Coordinates
// are metres, horizontal field of view is in degrees. Display glass faces +Z.
type Point = [number, number, number]
type View = { eye: Point; target: Point; fov: number; center: Point; width: number }

export const officeViews = {
  sales: {
    eye: [-1.51, 1.45, 2.55],
    target: [-2.05, 1.026, 1.2],
    fov: 64,
    center: [-2.05, 1.153, 1.2],
    width: 0.78,
  },
  manager: {
    eye: [1.51, 1.45, 2.55],
    target: [2.05, 1.026, 1.2],
    fov: 64,
    center: [2.05, 1.153, 1.2],
    width: 0.78,
  },
  meeting: {
    eye: [0, 1.52, -0.65],
    target: [0, 1.36, -5.57],
    fov: 64,
    center: [0, 1.65, -5.57],
    width: 2.52,
  },
} satisfies Record<string, View>
