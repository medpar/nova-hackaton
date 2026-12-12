import type { Circle, DemoConfig, Guest, Member } from "@/lib/types";
import type copy from "../../../data/copy.json";

export type Copy = Pick<typeof copy, "result_ui"> & {
  house3d: typeof copy.house3d.en & { kinds: typeof copy.kind_labels };
};
export type Demo = Pick<DemoConfig, "member" | "links" | "circle" | "memberId" | "pinnedCircleId" | "name">;
export type Data = {
  members: Pick<Member, "id" | "name" | "role" | "city" | "headline" | "needs" | "offers" | "source">[];
  rooms: Circle[];
  lobby: Guest[];
  unplaced: string[];
  newcomer: { memberId: string; circleId: string; joined: boolean } | null;
};
export const DENSITY = "full";
export type Density = "full" | "focus";
export const guestSpot = [-1.57, -2] as const;
export const waiting: [number, number][] = [
  [-6.17, -0.82],
  [-6.22, -1.57],
  [-6.92, -1.02],
  [-2.96, -4.9],
  [-2.17, -4.68],
  [-2.66, -5.55],
  [2.02, -3.64],
  [2.71, -3.34],
  [-3.72, -32.78],
  [-3.05, -32.6],
  [-3.22, -33.38],
  [0.65, -39.32],
  [0.87, -40.02],
  [0.64, -40.74],
  [15.35, -34.43],
  [16.19, -34.31],
  [15.9, -34.98],
  [15.35, -36.03],
  [16.19, -35.91],
  [15.9, -36.58],
  [15.35, -38.12],
  [16.19, -38.31],
];
export type Spot = { x: number; z: number; yaw: number };
type Kind = "sofa" | "pallet" | "round" | "desk" | "dine" | "wall" | "rear" | "oak" | "milan" | "r1";
export type Place = { x: number; z: number; kind: Kind; room: Circle; seats: Spot[]; featured: boolean; focus: boolean };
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
  [19, 10.15, 36.55, "dine"],
  [54, 3.85, 39.65, "dine"],
  [21, 7, 39.65, "dine"],
  [22, 10.15, 39.65, "dine"],
  [2, -4.18, 43.32, "r1"],
  [38, 4.18, 43.32, "milan"],
];
rows.forEach((row, i) =>
  row.forEach((n, j) =>
    sites.push([n, [-3, 3, 7, 11, 15][j], 8 + 3.2 * i, j >= 3 && i >= 4 ? "oak" : j === 4 ? "round" : "desk"]),
  ),
);
function seating(kind: Kind, count: number) {
  const sides = [
    [0.9, -0.51],
    [0.9, 0.51],
    [-0.9, -0.51],
    [-0.9, 0.51],
    [0, -1.37],
    [0, 1.37],
  ];
  if (kind === "round")
    return Array.from({ length: count }, (_, i) => [
      1.04 * Math.sin((i * Math.PI * 2) / count),
      -1.04 * Math.cos((i * Math.PI * 2) / count),
    ]);
  if (kind === "sofa")
    return [
      [-1.38, -0.46],
      [-1.38, 0.47],
      [0, -1.9],
    ];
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
  if (kind === "milan")
    return [
      [1.05, -0.56],
      [1.05, 0.56],
      [-1.05, -0.56],
      [-1.05, 0.56],
      [0, -1.37],
      [0, 1.37],
    ].slice(0, count);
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
export function plan(data: Data, demo: Demo) {
  const id = data.newcomer?.memberId ?? demo.memberId,
    target = data.newcomer?.circleId ?? demo.pinnedCircleId;
  const base = data.rooms.find((c) => c.id === target)!;
  const ids = base.memberIds.filter((m) => m !== id);
  const joined = base.memberIds.includes(id);
  const person = data.members.find((m) => m.id === id) ?? { ...demo.member, id, name: demo.name };
  const members = new Map(data.members.map((m) => [m.id, m]));
  members.set(id, person);
  const circle = {
    ...base,
    ...(!joined ? demo.circle : null),
    memberIds: [...ids, id],
    links: joined ? base.links : [...base.links, ...demo.links.filter((l) => l.to === id || l.from === id)],
  };
  const places: Place[] = sites.map(([n, x, d, kind]) => {
    const room = data.rooms.find((c) => c.room === n)!;
    const featured = room.id === target;
    const count = featured ? ids.length + 1 : room.memberIds.length + Number(room.status === "open");
    const seats = seating(kind, count).map(([dd, dx]) => ({ x: x + dx, z: -d - dd, yaw: Math.atan2(-dx, dd) }));
    return {
      x,
      z: -d,
      kind,
      room,
      seats,
      featured,
      focus: featured || [2, 7, 41, 54, 15, 32, 6, 1, 37, 44, 45, 25, 11, 29, 3, 26].includes(n),
    };
  });
  return {
    data,
    members,
    person,
    circle,
    places,
    main: places.find((p) => p.featured)!,
    guest: data.lobby.find((g) => g.circleId === target),
    waitingIds: data.unplaced.filter((m) => m !== id),
  };
}
export type Plan = ReturnType<typeof plan>;
