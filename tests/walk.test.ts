import { test } from "node:test";
import assert from "node:assert/strict";
import { move, gateX, HALF_DEPTH } from "../src/walk.ts";
const rooms = [[], [], [], []];
for (let room = 0; room < 4; room++)
  for (const dir of [-1, 1])
    test(`room ${room} gate ${dir} transfers and reverses`, () => {
      const pose = { room, x: gateX(dir) + 0.37, z: -HALF_DEPTH + 0.07 };
      const initial = { ...pose };
      move(pose, 0, -0.2, rooms);
      assert.equal(pose.room, (room - dir + 4) % 4);
      assert.ok(Math.abs(pose.x - gateX(-dir) + 0.37) < 1e-8);
      assert.ok(Math.abs(pose.z + HALF_DEPTH - 0.13) < 1e-8);
      move(pose, 0, -0.2, rooms);
      assert.equal(pose.room, room);
      assert.ok(Math.abs(initial.x - pose.x) < 1e-8);
      assert.ok(Math.abs(initial.z - pose.z) < 1e-8);
    });
test("walls and furnishings stop walking", () => {
  const pose = { room: 0, x: -4, z: -6.7 };
  move(pose, 0, -0.5, rooms);
  assert.equal(pose.room, 0);
  assert.ok(pose.z > -7);
  const start = { room: 0, x: 0, z: 2 };
  move(start, 0, -0.3, [[{ x: 0, z: 1, w: 1, d: 1 }], [], [], []]);
  assert.equal(start.z, 2);
});
