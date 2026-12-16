// The places of the playable house, and the real Nova House they stand for.
//
// The real-house facts come from the team's reference pack in Drive (The Nova House (Madrid) |
// Referencias 3D Fable-Astra): Nova's own photos, Street View, and the Catastro record of the plot.
// The photos stay reference only (see house3d/LAYOUT.md): nothing here ships a picture. What ships
// is public data: the cadastral outline of plot 0181806VK4708A (INSPIRE, EPSG:25830) in metres,
// north up, and the facts the photos and Nova's site confirm. The interior plan is not published,
// so the house in the game is a bigger version drawn from the photos.

import type { Zone } from "./world";

const PI = Math.PI;

/** Where the map drops the player in each place: x, z and the way they face. */
export const TRAVEL: Record<Zone, [number, number, number]> = {
  street: [0.5, 2.2, PI],
  lobby: [1.2, -3.2, PI / 2],
  lounge: [-7.8, -4.6, PI],
  cowork: [0, -18, PI],
  library: [-1.6, -32.9, PI],
  dining: [6, -38.1, PI],
  kitchen: [15, -37.2, PI / 2],
  booths: [-1.0, -43.0, PI],
  lisboa: [-2.75, -42.95, -PI / 2],
  milan: [2.45, -43.32, PI / 2],
};

/** Where a place's name sits on the map, when it is not where the map drops you: the three rooms at the back are close together. */
export const LABEL: Partial<Record<Zone, [number, number]>> = {
  lisboa: [-4.7, -41.6],
  booths: [-1.0, -45.6],
  milan: [4.6, -41.6],
};

/** Every place, front door to back wall: the explorer's list. */
export const PLACES = Object.keys(TRAVEL) as Zone[];

/** Who took a photo: shown under it. */
export type Credit = "nova" | "streetview" | "catastro" | "social" | "past";
/**
 * The real photos of each place in the Drive reference pack, by path inside the pack. The game shows
 * them only where scripts/play-photos.ts copied them into data/local/; none of them is in the repo or
 * a deployment. Shots without people first. The kitchen and the rooms have no recent
 * photo, so theirs are the same space in 2021, before Nova; the library corner has none.
 */
export const PHOTOS: Partial<Record<Zone, { id: string; file: string; credit: Credit }[]>> = {
  street: [
    { id: "street-corner", file: "01 Fotos del espacio/Exterior/Nova-House-StreetView-2024-05-fachada-esquina-entrada.jpg", credit: "streetview" },
    { id: "street-side", file: "01 Fotos del espacio/Exterior/Nova-House-StreetView-2024-05-fachada-lateral-aranjuez.jpg", credit: "streetview" },
    { id: "street-catastro", file: "01 Fotos del espacio/Exterior/catastro-foto-fachada-0181806VK4708A.jpg", credit: "catastro" },
  ],
  lobby: [
    { id: "lobby-tables", file: "01 Fotos del espacio/07-Pared-verde-y-mesas.jpg", credit: "nova" },
    { id: "lobby-reverse", file: "01 Fotos del espacio/10-Pared-verde-contravista.jpg", credit: "nova" },
    { id: "lobby-logo", file: "03 Ampliación visual y búsqueda del plano/02 Actual | Nova House 2026/Nova-2026-10-07-00m10s-pared-verde.jpg", credit: "social" },
  ],
  lounge: [
    { id: "lounge-tv", file: "01 Fotos del espacio/05-Lounge-TV-y-coworking.jpg", credit: "nova" },
    { id: "lounge-brick", file: "01 Fotos del espacio/06-Rincon-ladrillo-y-paves.jpg", credit: "nova" },
    { id: "lounge-wide", file: "01 Fotos del espacio/08-Lounge-y-coworking-panoramica.jpg", credit: "nova" },
    { id: "lounge-pitch", file: "03 Ampliación visual y búsqueda del plano/02 Actual | Nova House 2026/Nova-House-2026-10-14-zona-presentacion-pantalla-caras-difuminadas.jpg", credit: "social" },
  ],
  cowork: [
    { id: "cowork-axis", file: "01 Fotos del espacio/Interior general/01-Coworking-eje-central.jpg", credit: "nova" },
    { id: "cowork-windows", file: "01 Fotos del espacio/Interior general/02-Coworking-eje-ventanales.jpg", credit: "nova" },
    { id: "cowork-side", file: "01 Fotos del espacio/03-Coworking-vista-lateral.jpg", credit: "nova" },
    { id: "cowork-desks", file: "03 Ampliación visual y búsqueda del plano/02 Actual | Nova House 2026/Nova-House-2026-11-puestos-trabajo-ventanales.jpg", credit: "social" },
  ],
  dining: [{ id: "dining-lamp", file: "03 Ampliación visual y búsqueda del plano/02 Actual | Nova House 2026/Nova-Coworking-2026-10-19-00m06s-luz-comedor.jpg", credit: "social" }],
  kitchen: [
    { id: "kitchen-bar", file: "03 Ampliación visual y búsqueda del plano/01 Histórico | Geoblink 2021 y 2022/Geoblink-2021-01m18s-cocina-y-barra.jpg", credit: "past" },
    { id: "kitchen-front", file: "03 Ampliación visual y búsqueda del plano/01 Histórico | Geoblink 2021 y 2022/Geoblink-2021-01m19s-cocina-frontal.jpg", credit: "past" },
  ],
  booths: [{ id: "booths-booth", file: "01 Fotos del espacio/04-Cabina-y-coworking.jpg", credit: "nova" }],
  lisboa: [{ id: "lisboa-brick", file: "03 Ampliación visual y búsqueda del plano/01 Histórico | Geoblink 2021 y 2022/Geoblink-2021-01m02s-sala-ladrillo-pilar.jpg", credit: "past" }],
  milan: [
    { id: "milan-glass", file: "03 Ampliación visual y búsqueda del plano/01 Histórico | Geoblink 2021 y 2022/Geoblink-2021-00m54s-sala-acristalada-1.jpg", credit: "past" },
    { id: "milan-rooms", file: "03 Ampliación visual y búsqueda del plano/01 Histórico | Geoblink 2021 y 2022/Geoblink-2021-00m47s-panoramica-salas.jpg", credit: "past" },
  ],
};

/** Plot 0181806VK4708A as Catastro draws it, in metres from its north-west corner (807 m², box 33.68 × 35.39 m). */
export const PLOT: [number, number][] = [
  [23.9, 0.8], [33.7, 1.2], [33.6, 3.2], [33.6, 6.3], [33.5, 10.5], [33.4, 15.9], [33.4, 16.3], [33.2, 23.0], [33.1, 28.4], [33.0, 34.1], [29.4, 35.4],
  [27.3, 34.0], [22.5, 31.0], [18.4, 28.4], [13.6, 25.3], [11.1, 23.7], [8.8, 22.2], [6.5, 20.7], [4.2, 19.2], [3.8, 18.4], [2.6, 15.4], [2.1, 14.3],
  [1.7, 13.1], [0.0, 9.0], [0.4, 6.3], [0.4, 6.0], [0.8, 3.0], [0.9, 2.1], [1.2, 0.0], [10.7, 0.3], [10.6, 2.4], [10.6, 4.5], [23.8, 4.8],
];

/** The block of flats on it (1970, ground floor and four more), same frame. */
export const BUILDING: [number, number][] = [
  [15.0, 6.9], [18.5, 7.0], [18.5, 6.1], [24.1, 6.2], [24.1, 7.2], [24.7, 7.2], [24.8, 3.0], [33.6, 3.2], [33.6, 6.3], [33.5, 10.5], [33.4, 15.9],
  [33.2, 23.0], [33.1, 28.4], [33.0, 34.1], [29.4, 35.4], [27.3, 34.0], [22.5, 31.0], [18.4, 28.4], [13.6, 25.3], [11.1, 23.7], [8.8, 22.2], [6.5, 20.7],
  [4.2, 19.2], [3.8, 18.4], [2.6, 15.4], [2.1, 14.3], [1.7, 13.1], [0.0, 9.0], [0.4, 6.0], [0.8, 3.0], [0.9, 2.1], [10.6, 2.4], [10.6, 4.5], [10.5, 6.8],
  [12.1, 6.8], [14.4, 6.9],
];

/** The first place on the walk-through, front door to back wall, not visited yet: where the explorer's marker points. */
export function nextPlace(seen: readonly string[]) {
  return PLACES.find((p) => !seen.includes(p)) ?? null;
}
