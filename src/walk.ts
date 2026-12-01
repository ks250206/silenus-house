import { rooms } from "./rooms.ts";
// Both gates open into the room from the same wall. A half-turn joins their local frames.
export const HALF_DEPTH = 7;
export const HALF_WIDTH = 8;
export const PORTAL_RADIUS = 1.65;
export const gateX = (direction: number) => (direction < 0 ? 0 : 5);
export const adjacent = (room: number, direction: number) =>
  (room - direction + rooms.length) % rooms.length;
export const throughX = (x: number, dir: number) =>
  gateX(-dir) - (x - gateX(dir));
export const throughZ = (z: number) => -2 * HALF_DEPTH - z;
export type Pose = { room: number; x: number; z: number };
export type Obstacle = { x: number; z: number; w: number; d: number };
const body = 0.22;
const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));
export function move(p: Pose, dx: number, dz: number, obstacles: Obstacle[][]) {
  const blocked = (x: number, z: number) =>
    obstacles[p.room].some(
      (b) =>
        Math.abs(x - b.x) < b.w / 2 + body &&
        Math.abs(z - b.z) < b.d / 2 + body,
    );
  const x = clamp(p.x + dx, -HALF_WIDTH + body, HALF_WIDTH - body);
  if (!blocked(x, p.z)) p.x = x;
  let z = Math.min(HALF_DEPTH - body, p.z + dz);
  const direction = p.x > gateX(1) / 2 ? 1 : -1;
  const opening = Math.abs(p.x - gateX(direction)) < PORTAL_RADIUS - body;
  if (!opening) z = Math.max(z, -HALF_DEPTH + body);
  if (blocked(p.x, z)) return;
  if (z <= -HALF_DEPTH && dz < 0 && opening) {
    p.x = throughX(p.x, direction);
    z = throughZ(z);
    p.room = adjacent(p.room, direction);
  }
  p.z = z;
}
