import type { Circle, Guest, Member } from "@/lib/types";
import type copy from "../../../data/copy.json";

export type Copy = { house3d: typeof copy.house3d.en };
export type Data = {
  members: Pick<Member, "id" | "name" | "role" | "city" | "headline" | "needs" | "offers" | "source">[];
  rooms: Circle[];
  lobby: Guest[];
  unplaced: string[];
};
export type Spot = { x: number; z: number; yaw: number; y?: number };
export type Kind = "sofa" | "pallet" | "round" | "desk" | "dine" | "wall" | "rear" | "oak" | "milan" | "r1";
/** A table of the house. busy: its circle is in today; the others stand empty. */
export type Place = { x: number; z: number; kind: Kind; room: Circle; seats: Spot[]; featured: boolean; busy: boolean };

/** The member's circle always meets in Milan, the glazed room at the far right of LAYOUT.md. */
export const MILAN = { x: 4.18, d: 43.32, glass: 2.15, wall: 6.5 };
/** The invited guest waits in a far corner of the room, at the end of the table where the member they are for sits. The dashboard labels the open seat there. */
// (A step in from the corner itself, so that from the aisle they are not hidden behind whoever sits at that end.)
const corners: Spot[] = [
  { x: 5.95, z: -44.8, yaw: -0.87 },
  { x: 5.95, z: -41.85, yaw: -2.26 },
];
/** People on their feet, in threes: by the sofas at the entrance, by the bookshelf, in the kitchen. */
export const standing: Spot[] = (
  [
    [-6.17, -0.82],
    [-6.22, -1.57],
    [-6.92, -1.02],
    [-3.72, -32.78],
    [-3.05, -32.6],
    [-3.22, -33.38],
    [15.35, -34.43],
    [16.19, -34.31],
    [15.9, -34.98],
  ] as [number, number][]
).map(([x, z], i, all) => {
  const [a, c] = all[i - (i % 3) + ((i + 2) % 3)];
  return { x, z, yaw: Math.atan2(a - x, c - z) };
});

// Columns left to right, rows from street to rear, in the coordinates of LAYOUT.md.
const rows = [
  [1, 10, 33, 13, 43],
  [34, 37, 8, 27, 17],
  [44, 23, 42, 18, 35],
  [16, 45, 11, 46, 3],
  [47, 20, 36, 9, 28],
  [25, 48, 4, 29, 49],
  [50, 24, 39, 12, 30],
  [26, 51, 14, 40, 52],
];
const sites: [number, number, number, Kind][] = [
  [6, -8.32, 3.55, "sofa"],
  [31, -4.42, 2.4, "pallet"],
  [5, 2.75, 5.05, "round"],
  [32, 4.2, 32.96, "wall"],
  [41, -3, 35.6, "rear"],
  [7, -3, 39, "round"],
  [15, 3.85, 36.55, "dine"],
  [53, 7, 36.55, "dine"],
  [54, 3.85, 39.65, "dine"],
  [21, 7, 39.65, "dine"],
  [2, -4.18, 43.32, "r1"],
  [38, MILAN.x, MILAN.d, "milan"],
];
// The two columns by the aisle keep all eight rows of desks; the wing beyond the planters keeps every other row.
rows.forEach((row, i) =>
  row.forEach((n, j) => {
    if (j < 2 || i % 2 === 0) sites.push([n, [-3, 3, 7, 11, 15][j], 8 + 3.2 * i, j >= 3 && i >= 4 ? "oak" : j === 4 ? "round" : "desk"]);
  }),
);
// The circles that are in today. The rest of the tables stand empty: the house is not full.
const today = new Set([38, 2, 7, 41, 54, 15, 32, 6, 1, 44, 47, 50, 37, 45, 48, 51, 33, 36, 18, 12, 43, 28]);

const far = 1.05,
  end = 1.62;
// Around the meeting table: the far side and the two ends, so nobody has their back to the camera.
const horseshoe: [number, number][][] = [
  [],
  [[0, far]],
  [
    [-0.62, far],
    [0.62, far],
  ],
  [
    [-end, 0],
    [0, far],
    [end, 0],
  ],
  [
    [-end, 0],
    [-0.62, far],
    [0.62, far],
    [end, 0],
  ],
  [
    [-end, 0],
    [-0.9, far],
    [0, far],
    [0.9, far],
    [end, 0],
  ],
];
// Seats as [further in, to the right] around the place's centre; each looks at the centre.
function seating(kind: Kind, count: number): number[][] {
  const sides = [
    [0.9, -0.51],
    [0.9, 0.51],
    [-0.9, -0.51],
    [-0.9, 0.51],
    [0, -1.37],
    [0, 1.37],
  ];
  if (kind === "milan") return [...horseshoe[Math.min(5, count - 1)], [0, -far]];
  if (kind === "r1") return horseshoe[Math.min(5, count)].map(([dd, dx]) => [dd, -dx]);
  if (kind === "round") return Array.from({ length: count }, (_, i) => [1.04 * Math.sin((i * Math.PI * 2) / count), -1.04 * Math.cos((i * Math.PI * 2) / count)]);
  // A newcomer can take a fourth seat on the sofa side and a fifth chair at the rear lounge; the
  // side seats of the default table would put them through the wall there.
  if (kind === "sofa")
    return [
      [-1.38, -0.46],
      [-1.38, 0.47],
      [0, -1.9],
      [1.25, 0],
    ].slice(0, count);
  if (kind === "rear") return [...sides.slice(0, 4), [0, 1.37], [-1.45, 0]].slice(0, count);
  if (kind === "pallet")
    return [
      [-1.42, 0.22],
      [0.01, -1.13],
      [0.89, 0.26],
    ];
  if (kind === "wall")
    return [
      [-0.7, -0.45],
      [-0.7, 0.45],
      [0, 1.34],
    ];
  if (count === 3) {
    const a = kind === "dine" ? 0.76 : 0.9;
    return [
      [a, -0.46],
      [a, 0.46],
      [-a, 0],
    ];
  }
  return sides.slice(0, count);
}

/** Where everyone sits, with the signed-in member's circle in the meeting room. */
export function plan(data: Data, me: { id: string; circleId: string }) {
  const id = me.id,
    target = me.circleId;
  const base = data.rooms.find((c) => c.id === target)!;
  const ids = base.memberIds.filter((m) => m !== id).slice(0, 5);
  const members = new Map(data.members.map((m) => [m.id, m]));
  const person = members.get(id)!;
  // The member takes the last seat, the one the walk ends on.
  const circle = { ...base, memberIds: [...ids, id] };
  // Whoever had the meeting room swaps tables with the member's circle.
  const host = data.rooms.find((c) => c.room === 38);
  const at = (n: number) => (n === 38 ? base : n === base.room ? host : data.rooms.find((c) => c.room === n));
  const places: Place[] = [];
  for (const [n, x, d, kind] of sites) {
    const room = at(n);
    if (!room) continue;
    const featured = n === 38,
      busy = featured || (today.has(n) && room.memberIds.length > 0 && !room.memberIds.includes(id));
    const count = featured ? ids.length + 1 : busy ? room.memberIds.length + Number(room.status === "open") : kind === "wall" || kind === "sofa" || kind === "pallet" ? 3 : 4;
    const seats = seating(kind, count).map(([dd, dx]) => ({ x: x + dx, z: -d - dd, yaw: Math.atan2(-dx, dd) }));
    places.push({ x, z: -d, kind, room, seats, featured, busy });
  }
  const main = places.find((p) => p.featured)!,
    guest = data.lobby.find((g) => g.circleId === target),
    theirs = guest && main.seats[circle.memberIds.indexOf(guest.forMemberId)];
  return {
    data,
    members,
    person,
    circle,
    places,
    main,
    guest,
    guestSpot: corners[theirs && theirs.z > -MILAN.d ? 1 : 0],
    waitingIds: data.unplaced.filter((m) => m !== id).slice(0, standing.length),
  };
}
export type Plan = ReturnType<typeof plan>;
