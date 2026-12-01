import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type Box = (
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => void;
type Add = (
  g: T.BufferGeometry,
  m: T.Material,
  x: number,
  y: number,
  z: number,
  w?: number,
  h?: number,
  d?: number,
  rx?: number,
  ry?: number,
  rz?: number,
) => void;
interface Workshop {
  glacier: T.MeshStandardMaterial;
  upholstery: T.Material;
  add: Add;
  box: Box;
  cyl: (
    m: T.Material,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
  ) => void;
  solid: (x: number, z: number, w: number, d: number) => void;
  exhibit: (
    name: string,
    x: number,
    y: number,
    z: number,
    h: number,
    angle?: number,
  ) => void;
  arcade: (
    x: number,
    z: number,
    angle: number,
    span: number,
    base: number,
  ) => void;
  wood: T.Material;
  stone: T.Material;
  brass: T.Material;
  ivory: T.Material;
  black: T.Material;
  linen: T.Material;
  leather: T.Material;
  glow: T.Material;
}

function manuscript() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#e6d6ab";
  ctx.fillRect(0, 0, 768, 512);
  for (const start of [0, 384]) {
    ctx.strokeStyle = "#a77c38";
    ctx.lineWidth = 4;
    ctx.strokeRect(start + 24, 25, 336, 461);
    ctx.strokeStyle = "#773a30";
    ctx.lineWidth = 1;
    ctx.strokeRect(start + 30, 31, 324, 449);
    ctx.fillStyle = "#70402d";
    ctx.font = "italic 52px Georgia";
    ctx.fillText(start ? "C" : "S", start + 51, 104);
    const words = [
      "caelum",
      "stellae",
      "lumen",
      "mare",
      "umbrae",
      "aurora",
      "arcus",
      "terra",
    ];
    ctx.font = "italic 14px Georgia, serif";
    for (let row = 0; row < 21; row++) {
      const x = start + (row < 3 ? 99 : 52),
        y = 66 + row * 19;
      ctx.fillStyle = row % 7 === 0 ? "#973d37" : "#554435";
      const line = Array.from(
        { length: row < 3 ? 5 : 7 },
        (_, n) => words[(row * 3 + n * 5 + (start ? 1 : 0)) % words.length],
      ).join(" ");
      ctx.fillText(line, x, y + 5, start + 324 - x);
    }
    const gutter = ctx.createLinearGradient(start, 0, start + 384, 0);
    const fold = start === 0 ? 1 : 0;
    gutter.addColorStop(fold, "rgba(71,42,16,.45)");
    gutter.addColorStop(start === 0 ? 0.88 : 0.12, "rgba(71,42,16,0)");
    ctx.fillStyle = gutter;
    ctx.fillRect(start, 0, 384, 512);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, roughness: 0.95 });
}

// Rounded striations and sheared crests follow the direction of glacier flow.
function iceRib(phase: number) {
  const geometry = new T.SphereGeometry(1, 36, 24);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const angle = Math.atan2(z, x);
    const flute =
      1 +
      0.18 * Math.sin(angle * 5 + y * 1.8 + phase) +
      0.07 * Math.sin(angle * 9 - y * 3);
    pos.setXYZ(
      i,
      x * flute + 0.32 * y * y,
      y,
      z * flute + 0.23 * y * Math.sin(phase),
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

function valleyPrint() {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#e8d8b7";
  ctx.fillRect(0, 0, 640, 400);
  ctx.strokeStyle = "#655346";
  ctx.strokeRect(32, 28, 576, 344);
  ctx.save();
  ctx.beginPath();
  ctx.rect(43, 40, 554, 318);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(464, 98, 28, 0, Math.PI * 2);
  ctx.stroke();
  // Parallel copperplate cuts describe rows of hills below the volcanic peak.
  for (let ridge = 0; ridge < 4; ridge++) {
    const height = (x: number) =>
      174 +
      ridge * 44 +
      19 * Math.sin(x * 0.017 + ridge * 1.6) -
      (84 - ridge * 16) * Math.exp(-Math.abs(x - 248) / 49);
    ctx.beginPath();
    for (let x = 40; x <= 600; x += 2) {
      if (x === 40) ctx.moveTo(x, height(x));
      else ctx.lineTo(x, height(x));
    }
    ctx.stroke();
    for (let x = 39; x < 603; x += 4) {
      const length = 3 + 15 * (1 + Math.sin(x * 0.024 + ridge));
      ctx.beginPath();
      ctx.moveTo(x, height(x) + 2);
      ctx.lineTo(x - length * 0.57, height(x) + length);
      ctx.stroke();
    }
  }
  ctx.restore();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, roughness: 0.87 });
}

export function furnishWorldwebRoom(
  id: string,
  {
    add,
    box,
    cyl,
    solid,
    exhibit,
    arcade,
    wood,
    stone,
    brass,
    ivory,
    black,
    linen,
    leather,
    glow,
    glacier,
    upholstery,
  }: Workshop,
) {
  const pi = Math.PI;
  const board = new T.BoxGeometry();
  if (id === "pacem") {
    const vellum = manuscript();
    box(stone, 0, 5.93, 0, 16, 0.27, 14);
    for (const x of [-7.64, 7.64]) {
      for (const z of [-4.56, 0, 4.56])
        arcade(x, z, x > 0 ? -pi / 2 : pi / 2, 4.54, 3.15);
      for (const z of [-6.84, -2.28, 2.28, 6.84]) {
        cyl(stone, x, 1.73, z, 0.27, 3.46);
        box(ivory, x, 0.16, z, 0.76, 0.32, 0.76);
        box(ivory, x, 3.23, z, 0.76, 0.31, 0.76);
        solid(x, z, 0.77, 0.77);
      }
    }
    for (const z of [-2.8, 1.8]) {
      const x = -4.08;
      for (const dx of [-1.09, 1.09])
        for (const dz of [-0.5, 0.5])
          box(wood, x + dx, 0.51, z + dz, 0.12, 1.02, 0.14);
      add(board, wood, x, 1.09, z, 2.63, 0.13, 1.58, -0.14);
      add(board, leather, x, 1.165, z, 1.45, 0.053, 0.96, -0.14);
      add(board, ivory, x, 1.199, z, 1.38, 0.048, 0.9, -0.14);
      add(
        new T.PlaneGeometry(1.35, 0.89),
        vellum,
        x,
        1.228,
        z,
        1,
        1,
        1,
        -pi / 2 - 0.14,
      );
      cyl(black, x + 1, 1.22, z - 0.3, 0.1, 0.14);
      add(
        board,
        brass,
        x + 0.92,
        1.21,
        z + 0.08,
        0.035,
        0.025,
        0.42,
        -0.14,
        0.42,
      );
      exhibit("dining_chair_02", x, 0, z + 1.48, 1.12, pi);
      solid(x, z, 2.7, 1.69);
      solid(x, z + 1.48, 0.76, 0.68);
    }
    for (const z of [-4.7, -0.5, 3.7]) {
      box(brass, 6.9, 2.56, z, 0.2, 0.16, 0.42);
      add(new T.SphereGeometry(0.14, 16, 12), glow, 6.9, 2.77, z);
    }
  } else if (id === "barnard") {
    const seat = new RoundedBoxGeometry(1.04, 0.29, 0.92, 4, 0.105);
    const back = new RoundedBoxGeometry(1.04, 0.75, 0.3, 4, 0.12);
    const arm = new RoundedBoxGeometry(0.22, 0.28, 1.08, 4, 0.09);
    box(wood, 0, 4.98, 0, 16, 0.2, 14);
    for (const x of [-7.8, 7.8]) {
      box(wood, x, 0.49, 0, 0.16, 0.98, 14);
      box(ivory, x, 1.03, 0, 0.34, 0.1, 14);
      for (const z of [-6.8, -3.4, 0, 3.4, 6.8]) {
        box(wood, x, 2.9, z, 0.14, 3.9, 0.14);
        solid(x, z, 0.21, 0.21);
      }
      box(ivory, x, 3.92, 0, 0.12, 0.075, 14);
    }
    box(wood, 0, 0.47, 6.91, 16, 0.94, 0.19);
    for (let x = -7.5; x < 8; x += 2.5) box(wood, x, 2.92, 6.91, 0.14, 4, 0.16);
    for (const z of [-2.2, 1.4]) {
      const s = Math.sign(z);
      box(wood, -4.25, 0.33, z, 3.24, 0.18, 1.08);
      for (const x of [-5.28, -4.25, -3.22]) {
        add(seat, upholstery, x, 0.54, z - s * 0.04);
        add(back, upholstery, x, 0.83, z + s * 0.45, 1, 1, 1, s * 0.16);
      }
      for (const x of [-5.85, -2.65]) {
        add(arm, upholstery, x, 0.72, z);
        for (const dz of [-0.41, 0.41]) cyl(wood, x, 0.35, z + dz, 0.065, 0.7);
      }
      solid(-4.25, z, 3.36, 1.2);
    }
    cyl(wood, -4.25, 0.53, -0.4, 0.83, 0.1);
    cyl(brass, -4.25, 0.26, -0.4, 0.1, 0.52);
    solid(-4.25, -0.4, 1.66, 1.66);
    for (let i = 0; i < 3; i++)
      add(
        board,
        i === 1 ? linen : leather,
        -4.45,
        0.62 + i * 0.072,
        -0.39,
        0.57,
        0.072,
        0.4,
        0,
        0.12 * i,
      );
    exhibit("mantel_clock_01", -3.82, 0.59, -0.59, 0.36, 0.32);
    exhibit("potted_plant_02", 6.32, 0, 3.81, 1.54);
    solid(6.32, 3.81, 0.79, 0.79);
  } else if (id === "atelier") {
    for (const x of [-7.77, 7.77]) {
      box(stone, x, 0.52, 0, 0.35, 1.04, 14);
      box(brass, x, 1.08, 0, 0.41, 0.09, 14);
      for (const z of [-6.8, -2.27, 2.27, 6.8]) {
        box(wood, x, 2.8, z, 0.26, 5.6, 0.24);
        solid(x, z, 0.4, 0.4);
      }
    }
    for (let z = -6.8; z < 7; z += 2.26) box(wood, 0, 5.4, z, 16, 0.22, 0.16);
    box(linen, -3.8, 5.55, 0, 8.4, 0.1, 14.25);
    // A screw press, sliding bed, turning handles and a rack of relief plates.
    const x = -4.35,
      z = -0.85;
    box(wood, x, 0.88, z, 3.48, 0.31, 2.58);
    for (const dx of [-1.42, 1.42])
      for (const dz of [-1.03, 1.03])
        box(wood, x + dx, 0.39, z + dz, 0.25, 0.78, 0.25);
    for (const dx of [-1.32, 1.32])
      box(black, x + dx, 1.92, z, 0.23, 1.92, 0.32);
    box(wood, x, 2.86, z, 3.1, 0.33, 0.48);
    cyl(brass, x, 2.63, z, 0.12, 1.2);
    for (let k = 0; k < 12; k++)
      cyl(black, x, 2.13 + k * 0.082, z, 0.147, 0.031);
    box(black, x, 2.03, z, 2.31, 0.18, 1.18);
    box(brass, x, 1.13, z + 0.2, 2.47, 0.09, 1.88);
    box(ivory, x, 1.19, z + 0.41, 1.77, 0.024, 1.02);
    add(
      new T.PlaneGeometry(1.66, 0.98),
      valleyPrint(),
      x,
      1.204,
      z + 0.41,
      1,
      1,
      1,
      -pi / 2,
    );
    add(board, brass, x, 3.24, z, 2.08, 0.07, 0.07, 0, 0.4);
    solid(x, z, 3.5, 2.63);
    for (let k = 0; k < 5; k++) {
      box(wood, -5.77, 1.61, 2.2 + k * 0.49, 0.13, 3.22, 0.07);
      box(brass, -5.12, 1.42, 2.2 + k * 0.49, 1.24, 1.68, 0.06);
      for (let j = 0; j < 7; j++)
        box(
          black,
          -5.59 + j * 0.15,
          0.95 + j * 0.036,
          2.245 + k * 0.49,
          0.066,
          0.67 + j * 0.071,
          0.018,
        );
    }
    solid(-5.17, 3.18, 1.51, 2.25);
    exhibit("vintage_cabinet_01", 5.93, 0, 3.09, 1.15, -pi / 2);
    solid(5.93, 3.09, 1.22, 2.6);
  } else if (id === "septem") {
    const core = glacier.clone();
    core.color.set("#c8e8e9");
    core.normalScale.set(0.25, 0.25);
    // Ribs of fractured ice sit outside the usable deck; the river remains visible between them.
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const z = -6.5 + i * 2.12,
          h = 2.1 + 0.8 * Math.sin(i * 1.8);
        add(
          iceRib(i * 0.83 + side),
          glacier,
          side * (8.7 + 0.45 * Math.sin(i * 1.9)),
          h * 0.36,
          z,
          0.94,
          h * 0.9,
          0.86,
          0.15,
          i * 0.91,
          side * 0.13,
        );
        box(black, side * 7.65, 0.95, z, 0.085, 1.9, 0.085);
      }
    for (const x of [-7.65, 7.65])
      for (const y of [0.52, 1.02]) box(brass, x, y, 0, 0.055, 0.05, 13.7);
    for (const z of [-2.62, 0.1, 2.82]) {
      box(black, -4.5, 0.98, z, 3.08, 0.12, 1.14);
      for (const x of [-5.79, -3.22])
        for (const dz of [-0.44, 0.44])
          box(black, x, 0.48, z + dz, 0.09, 0.96, 0.09);
      for (let j = 0; j < 3; j++) {
        add(
          new T.CylinderGeometry(0.115, 0.115, 2.38, 24),
          core,
          -4.5,
          1.19,
          z - 0.31 + j * 0.31,
          1,
          1,
          1,
          0,
          0,
          pi / 2,
        );
        for (const dx of [-0.96, 0.44])
          box(ivory, -4.5 + dx, 1.14, z - 0.31 + j * 0.31, 0.05, 0.15, 0.25);
      }
      solid(-4.5, z, 3.11, 1.16);
    }
    for (const z of [-4, 0, 4]) {
      cyl(black, 6.85, 0.76, z, 0.12, 1.52);
      cyl(glow, 6.85, 1.64, z, 0.1, 0.33);
      cyl(brass, 6.85, 1.84, z, 0.15, 0.07);
      solid(6.85, z, 0.3, 0.3);
    }
  }
}
