import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { gateX, HALF_DEPTH, PORTAL_RADIUS, type Obstacle } from "./walk";
import { ocean } from "./ocean";
import { rooms, art } from "./rooms";

export type Residence = Awaited<ReturnType<typeof buildResidence>>;
const standard = (
  color: T.ColorRepresentation,
  metalness = 0,
  roughness = 0.68,
) => new T.MeshStandardMaterial({ color, metalness, roughness });
const PI = Math.PI;
const unitBox = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(1, 1, 1, 24);
const ball = new T.SphereGeometry(1, 28, 18);

const colors = ["#ffd6a0", "#c0e3e7", "#a9c4cc", "#fee2ee"];
export async function buildResidence(renderer: T.WebGLRenderer) {
  const loader = new T.TextureLoader();
  const skies = await Promise.all(
    rooms.map((r) =>
      loader.loadAsync(art(r.id === "vector" ? "vector-horizon" : r.id)),
    ),
  );
  async function surface(asset: string, repeat: number, tint: string) {
    const [map, normalMap, roughnessMap] = await Promise.all(
      ["color", "normal", "rough"].map((k) =>
        loader.loadAsync(
          import.meta.env.BASE_URL + "materials/" + asset + "-" + k + ".webp",
        ),
      ),
    );
    for (const t of [map, normalMap, roughnessMap]) {
      t.wrapS = t.wrapT = T.RepeatWrapping;
      t.repeat.set(repeat, repeat);
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    }
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshStandardMaterial({
      color: tint,
      map,
      normalMap,
      normalScale: new T.Vector2(0.55, 0.55),
      roughnessMap,
      roughness: 0.68,
    });
  }
  const [stone, wood] = await Promise.all([
    surface("marble_01", 1, "#ac9a82"),
    surface("brown_planks_03", 1, "#936446"),
  ]);
  const ivory = standard("#dbceab"),
    dark = standard("#393932", 0.23),
    brass = standard("#bd9457", 0.8, 0.32),
    antique = standard("#82613d", 0.68, 0.48),
    black = standard("#242a29", 0.72, 0.36);
  const porcelain = standard("#ece4d5", 0.05, 0.15),
    linen = standard("#dfd4be", 0, 1),
    leather = standard("#4c2b24", 0.04, 0.49);
  const glow = new T.MeshStandardMaterial({
    color: "#ffe0a0",
    emissive: "#ffbd64",
    emissiveIntensity: 2,
  });
  const gltf = new GLTFLoader();
  const engraving = await loader.loadAsync(
    import.meta.env.BASE_URL + "materials/archivolt.webp",
  );
  engraving.colorSpace = T.SRGBColorSpace;
  engraving.wrapS = T.RepeatWrapping;
  engraving.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const relief = new T.MeshStandardMaterial({
    map: engraving,
    bumpMap: engraving,
    bumpScale: 0.026,
    metalness: 0.36,
    roughness: 0.43,
  });
  const gallery = Object.fromEntries(
    await Promise.all(
      [
        "marble_bust_01",
        "brass_vase_03",
        "vintage_cabinet_01",
        "dining_chair_02",
        "bronze_whale_statue",
        "potted_plant_02",
        "mantel_clock_01",
      ].map(
        async (name) =>
          [
            name,
            (
              await gltf.loadAsync(
                import.meta.env.BASE_URL + "objects/" + name + ".glb",
              )
            ).scene,
          ] as const,
      ),
    ),
  );
  const pmrem = new T.PMREMGenerator(renderer);
  const worlds = skies.map((sky, index) => {
    const scene = new T.Scene(),
      solids: Obstacle[] = [],
      gates: T.Mesh<T.ShapeGeometry, T.ShaderMaterial>[] = [];
    function exhibit(
      name: string,
      x: number,
      y: number,
      z: number,
      height: number,
      angle = 0,
    ) {
      const object = gallery[name].clone(true);
      object.rotation.y = angle;
      const bounds = new T.Box3().setFromObject(object),
        size = bounds.getSize(new T.Vector3());
      object.scale.setScalar(height / size.y);
      bounds.setFromObject(object);
      object.position.set(
        x - (bounds.min.x + bounds.max.x) / 2,
        y - bounds.min.y,
        z - (bounds.min.z + bounds.max.z) / 2,
      );
      object.traverse((n) => {
        if (n instanceof T.Mesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
      scene.add(object);
    }
    // Mirror the landscape at its edges to wrap the horizon without an equirectangular seam.
    const pano = document.createElement("canvas");
    pano.width = 1024;
    pano.height = 512;
    const ctx = pano.getContext("2d")!;
    ctx.scale(0.25, 0.25);
    const img = sky.image;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(i * 1024 + (i % 2 ? 1024 : 0), 0);
      ctx.scale(i % 2 ? -1 : 1, 1);
      ctx.drawImage(img, 0, 0, img.width, 1, 0, 0, 1024, 510);
      ctx.drawImage(img, 0, 509, 1024, 1028);
      ctx.drawImage(img, 0, img.height - 1, img.width, 1, 0, 1536, 1024, 512);
      ctx.restore();
    }
    const env = new T.CanvasTexture(pano);
    env.colorSpace = T.SRGBColorSpace;
    env.mapping = T.EquirectangularReflectionMapping;
    scene.background = new T.Color(colors[index]);
    scene.environment = pmrem.fromEquirectangular(env).texture;
    scene.environmentIntensity = 0.72;
    env.dispose();
    // Keep the horizon sharp while filtering lighting at a much smaller resolution.
    sky.colorSpace = T.SRGBColorSpace;
    sky.wrapS = T.MirroredRepeatWrapping;
    sky.repeat.set(index === 0 ? 1 : 4, index === 0 ? 1.6 : 2);
    sky.offset.set(index === 0 ? -0.05 : 0.42, index === 0 ? -0.3 : -0.5);
    if (index === 0) sky.wrapS = T.RepeatWrapping;
    const skyDome = new T.Mesh(
      new T.SphereGeometry(1, 64, 32),
      new T.MeshBasicMaterial({
        map: sky,
        side: T.BackSide,
        depthWrite: false,
        fog: false,
      }),
    );
    skyDome.scale.setScalar(120);
    skyDome.renderOrder = -100;
    skyDome.frustumCulled = false;
    skyDome.onBeforeRender = (_renderer, _scene, camera) => {
      skyDome.position.copy(camera.position);
      skyDome.updateMatrixWorld();
    };
    scene.add(skyDome);
    const hemi = new T.HemisphereLight(
      colors[index],
      index === 2 ? "#282e31" : "#655442",
      1.15,
    );
    scene.add(hemi);
    const sun = new T.DirectionalLight(colors[index], index === 2 ? 1.4 : 2.95);
    sun.position.set(14, 11, -9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -16,
      right: 16,
      top: 16,
      bottom: -16,
      far: 55,
    });
    sun.shadow.normalBias = 0.018;
    sun.shadow.bias = -0.00018;
    scene.add(sun);
    const batches = new Map<T.Material, T.BufferGeometry[]>();
    const add = (
      g: T.BufferGeometry,
      m: T.Material,
      x: number,
      y: number,
      z: number,
      w = 1,
      h = 1,
      d = 1,
      rx = 0,
      ry = 0,
      rz = 0,
    ) => {
      const geometry = g
        .clone()
        .applyMatrix4(
          new T.Matrix4().compose(
            new T.Vector3(x, y, z),
            new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
            new T.Vector3(w, h, d),
          ),
        );
      if (!batches.has(m)) batches.set(m, []);
      batches.get(m)!.push(geometry);
    };
    const box = (
      m: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
    ) => add(unitBox, m, x, y, z, w, h, d);
    const cyl = (
      m: T.Material,
      x: number,
      y: number,
      z: number,
      r: number,
      h: number,
    ) => add(cylinder, m, x, y, z, r, h, r);
    const solid = (x: number, z: number, w: number, d: number) =>
      solids.push({ x, z, w, d });
    const lathe = (
      m: T.Material,
      x: number,
      z: number,
      profile: number[][],
      y = 0,
    ) =>
      add(
        new T.LatheGeometry(
          profile.map(([r, h]) => new T.Vector2(r, h)),
          48,
        ),
        m,
        x,
        y,
        z,
      );
    function column(x: number, z: number, height: number) {
      const scale = height / 5;
      box(dark, x, 0.13, z, 0.98, 0.26, 0.98);
      lathe(
        stone,
        x,
        z,
        [
          [0.51, 0],
          [0.51, 0.1],
          [0.46, 0.12],
          [0.48, 0.18],
          [0.4, 0.24],
          [0.37, 0.36],
          [0.31, height - 0.85],
          [0.35, height - 0.74],
          [0.45, height - 0.66],
          [0.46, height - 0.56],
          [0.36, height - 0.51],
          [0.49, height - 0.33],
          [0.5, height - 0.27],
        ],
        0.24,
      );
      for (let i = 0; i < 18; i++) {
        const a = (i * PI) / 9;
        cyl(
          ivory,
          x + 0.32 * Math.cos(a),
          height * 0.5,
          z + 0.32 * Math.sin(a),
          0.035,
          3.9 * scale,
        );
      }
      for (const y of [0.31, 0.48, height - 0.5, height - 0.35, height - 0.23])
        cyl(antique, x, y, z, 0.49, 0.045);
      box(stone, x, height - 0.07, z, 1.14, 0.16, 1.14);
      solid(x, z, 0.8, 0.8);
    }
    // A stone arcade and balustrade frame the view beyond the long elevation.
    function arcade(
      x: number,
      z: number,
      angle: number,
      span: number,
      base: number,
    ) {
      const rad = span / 2;
      const section = new T.Shape();
      section.moveTo(-rad, base);
      section.absarc(0, base, rad, PI, 0, true);
      section.lineTo(rad, 5.83);
      section.lineTo(-rad, 5.83);
      section.closePath();
      const soffit = new T.ExtrudeGeometry(section, {
        depth: 0.42,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.04,
        bevelSegments: 2,
        curveSegments: 36,
      });
      add(soffit, stone, x, 0, z, 1, 1, 1, 0, angle);
      const trim = new T.TorusGeometry(rad, 0.085, 10, 64, PI);
      add(trim, brass, x, base, z, 1, 1, 1, 0, angle);
    }
    // The grille, furniture and trim are batched by finish after construction.
    const floor = index === 3 ? wood : index === 2 ? black : stone;
    for (let ix = 0; ix < 8; ix++)
      for (let iz = 0; iz < 7; iz++)
        box(floor, -7 + ix * 2, -0.095, -6 + iz * 2, 1.993, 0.18, 1.993);
    box(dark, 0, -0.24, 0, 16.04, 0.32, 14.04);
    if (index !== 3) {
      for (const x of [-7.6, 7.6])
        for (const z of [-6.55, -2.15, 2.15, 6.55]) {
          if (index === 2) {
            box(black, x, 2.84, z, 0.32, 5.68, 0.42);
            for (const dz of [-0.25, 0.25])
              box(dark, x, 2.84, z + dz, 0.69, 5.68, 0.08);
            for (const dx of [-0.28, 0.28])
              for (const y of [0.3, 0.6, 4.9, 5.2])
                add(ball, antique, x + dx, y, z + 0.31, 0.055, 0.055, 0.032);
            solid(x, z, 0.72, 0.63);
          } else column(x, z, 5.65);
        }
      if (index === 2) {
        for (const x of [-6.9, 6.9])
          for (const y of [3.6, 4.08, 4.62]) {
            add(cylinder, black, x, y, 0, 0.16, 13.9, 0.16, PI / 2);
            for (let z = -6; z <= 6; z += 2)
              add(cylinder, antique, x, y, z, 0.184, 0.068, 0.184, PI / 2);
          }
        for (const z of [-4, 0, 4])
          for (const x of [-5.75, 5.75]) {
            add(
              unitBox,
              dark,
              x,
              4.9,
              z,
              3.7,
              0.14,
              0.24,
              0,
              0,
              Math.sign(x) * 0.53,
            );
          }
      }
      for (const x of [-7.65, 7.65]) {
        for (const [y, w, h] of [
          [5.66, 0.94, 0.27],
          [5.88, 1.12, 0.19],
          [6.04, 1.24, 0.14],
          [0.2, 0.47, 0.4],
          [0.83, 0.16, 0.09],
        ])
          box(y < 1 ? antique : stone, x, y, 0, w, h, 14);
        for (let z = -6.7; z < 7; z += 0.49)
          cyl(antique, x, 0.55, z, 0.055, 0.68);
      }
      if (index !== 2) {
        for (const x of [-7.48, 7.48])
          for (const z of [-4.35, 0, 4.35])
            arcade(x, z, x > 0 ? -PI / 2 : PI / 2, 4.34, 3.32);
        for (const x of [-5.35, -1.8, 1.8, 5.35])
          arcade(x, 6.74, PI, 3.55, 3.74);
        for (const x of [-7.14, -3.58, 0, 3.58, 7.14]) column(x, 6.65, 5.58);
        box(stone, 0, 0.12, 6.78, 15.7, 0.25, 0.44);
        box(stone, 0, 0.91, 6.78, 15.7, 0.12, 0.42);
        for (let x = -7.6; x < 7.6; x += 0.42)
          lathe(ivory, x, 6.78, [
            [0.1, 0.24],
            [0.12, 0.31],
            [0.054, 0.39],
            [0.103, 0.5],
            [0.092, 0.62],
            [0.045, 0.75],
            [0.1, 0.86],
          ]);
      }
      box(index === 2 ? dark : wood, 0, 6.23, 0, 16.3, 0.24, 14.25);
      for (let x = -8; x <= 8; x += 2)
        box(antique, x, 6.025, 0, 0.14, 0.21, 14);
      for (let z = -7; z <= 7; z += 2) box(antique, 0, 6.02, z, 16, 0.22, 0.13);
    }
    for (const dir of [-1, 1]) {
      const x = gateX(dir),
        z = -HALF_DEPTH,
        r = PORTAL_RADIUS,
        h = 2.48;
      // Build concentric archivolts and individually jointed voussoirs.
      for (const [offset, tube, material] of [
        [0.01, 0.025, glow],
        [0.1, 0.085, brass],
        [0.29, 0.17, dark],
        [0.48, 0.08, antique],
        [0.59, 0.065, brass],
      ] as const) {
        const arc = new T.TorusGeometry(r + offset, tube, 12, 80, PI);
        add(arc, material, x, h, z);
        for (const s of [-1, 1])
          cyl(material, x + s * (r + offset), h / 2, z, tube, h);
      }
      for (let i = 0; i < 23; i++) {
        const a = (i * PI) / 23 + 0.004,
          b = ((i + 1) * PI) / 23 - 0.004;
        const shape = new T.Shape();
        shape.absarc(0, 0, r + 0.48, a, b, false);
        shape.absarc(0, 0, r + 0.16, b, a, true);
        shape.closePath();
        add(
          new T.ExtrudeGeometry(shape, {
            depth: 0.27,
            bevelEnabled: true,
            bevelThickness: 0.017,
            bevelSize: 0.018,
            bevelSegments: 2,
          }),
          antique,
          x,
          h,
          z - 0.135,
        );
      }
      for (const sign of [-1, 1]) {
        const px = x + sign * (r + 0.32);
        box(dark, px, h / 2, z, 0.58, h, 0.52);
        for (const face of [-1, 1])
          for (const dx of [-0.18, -0.06, 0.06, 0.18])
            cyl(antique, px + dx, h / 2, z + 0.27 * face, 0.033, h);
        for (const y of [0.13, 0.32, h - 0.14, h + 0.02])
          box(brass, px, y, z, 0.75, 0.09, 0.66);
      }
      // Map the frieze along the curve so the relief follows the stone joints.
      const segments = 96,
        band = new T.PlaneGeometry(1, 1, segments, 1);
      const bandPos = band.attributes.position,
        bandUV = band.attributes.uv;
      for (let vertex = 0; vertex < bandPos.count; vertex++) {
        const u = bandUV.getX(vertex),
          v = bandUV.getY(vertex),
          theta = (1 - u) * PI;
        const radius = r + 0.15 + v * 0.34;
        bandPos.setXYZ(
          vertex,
          Math.cos(theta) * radius,
          Math.sin(theta) * radius,
          0,
        );
        bandUV.setXY(vertex, u * 8, v);
      }
      band.computeVertexNormals();
      add(band, relief, x, h, z + 0.162);
      for (const sign of [-1, 1]) {
        const px = x + sign * (r + 0.32);
        const panel = new T.PlaneGeometry(1, 1);
        panel.rotateZ(PI / 2);
        const uv = panel.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 3);
        add(panel, relief, px, h / 2, z + 0.314, 0.38, 1.91, 1);
        box(stone, px, 0.115, z, 0.88, 0.23, 0.83);
        box(antique, px, h - 0.28, z, 0.74, 0.045, 0.67);
      }
      const shape = new T.Shape();
      shape.moveTo(-r, -0.04);
      shape.lineTo(r, -0.04);
      shape.lineTo(r, h);
      shape.absarc(0, h, r, 0, PI, false);
      shape.closePath();
      const mat = new T.ShaderMaterial({
        side: T.DoubleSide,
        uniforms: { image: { value: sky } },
        vertexShader:
          "varying vec4 clip;void main(){clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;gl_Position.z=max(gl_Position.z,-gl_Position.w+0.000001);}",
        fragmentShader:
          "uniform sampler2D image;varying vec4 clip;void main(){gl_FragColor=texture2D(image,clip.xy/clip.w*.5+.5);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
      });
      const gate = new T.Mesh(new T.ShapeGeometry(shape, 64), mat);
      gate.position.set(x, 0, z);
      scene.add(gate);
      gates.push(gate);
    }
    const goblet = (x: number, y: number, z: number) =>
      lathe(
        brass,
        x,
        z,
        [
          [0.09, 0],
          [0.095, 0.018],
          [0.03, 0.04],
          [0.019, 0.14],
          [0.085, 0.18],
          [0.11, 0.28],
          [0.1, 0.29],
          [0.084, 0.2],
        ],
        y,
      );
    function candles(x: number, y: number, z: number) {
      lathe(
        brass,
        x,
        z,
        [
          [0.17, 0],
          [0.19, 0.04],
          [0.08, 0.09],
          [0.045, 0.3],
          [0.1, 0.34],
          [0.055, 0.4],
        ],
        y,
      );
      for (const dx of [-0.19, 0, 0.19]) {
        const cy = y + 0.46 + (dx === 0 ? 0.17 : 0);
        box(brass, x + dx / 2, y + 0.33, z, Math.abs(dx) + 0.04, 0.035, 0.05);
        cyl(brass, x + dx, (y + 0.33 + cy) / 2, z, 0.035, cy - y - 0.33);
        cyl(ivory, x + dx, cy + 0.13, z, 0.033, 0.26);
        add(ball, glow, x + dx, cy + 0.29, z, 0.025, 0.065, 0.025);
      }
    }
    if (index === 0 || index === 1) {
      // Border the stone pavement with double brass filets and contrasting stone.
      for (const x of [-6.55, 6.55])
        for (const dx of [-0.1, 0.1])
          box(brass, x + dx, 0.005, 0, 0.023, 0.008, 12.8);
      for (const z of [-6.35, 6.35])
        for (const dz of [-0.1, 0.1])
          box(brass, 0, 0.006, z + dz, 13.32, 0.009, 0.023);
      for (const x of [-6.55, 6.55]) box(dark, x, 0.005, 0, 0.16, 0.008, 12.7);
      for (const z of [-6.35, 6.35]) box(dark, 0, 0.006, z, 13.15, 0.009, 0.16);
      // Inlaid compass rose marks the meeting of the two paths.
      for (const radius of [1.05, 1.11, 1.27])
        add(
          new T.TorusGeometry(radius, 0.013, 5, 96),
          antique,
          1.7,
          0.012,
          0.85,
          1,
          1,
          1,
          PI / 2,
        );
      for (let i = 0; i < 16; i++) {
        const a = (i * PI) / 8,
          rad = i % 2 ? 0.63 : 0.97;
        const petal = new T.Shape();
        petal.moveTo(0, 0);
        petal.lineTo(0.086, rad * 0.33);
        petal.lineTo(0, rad);
        petal.closePath();
        const rose = new T.ShapeGeometry(petal);
        rose.rotateX(-PI / 2);
        rose.rotateY(a);
        add(rose, brass, 1.7, 0.018, 0.85);
      }
    }
    if (index === 0) {
      exhibit("vintage_cabinet_01", -5.5, 0, -5.9, 1.35);
      solid(-5.5, -5.9, 2.4, 0.85);
      exhibit("mantel_clock_01", -5.4, 1.35, -5.85, 0.63);
      for (const [x, z, rot] of [
        [-2.9, -6.18, 0.48],
        [6.5, 4.9, -0.92],
      ]) {
        box(stone, x, 0.13, z, 1.16, 0.26, 1.16);
        lathe(dark, x, z, [
          [0.55, 0.26],
          [0.54, 0.33],
          [0.37, 0.4],
          [0.31, 1.17],
          [0.47, 1.25],
          [0.48, 1.34],
        ]);
        exhibit("marble_bust_01", x, 1.34, z, 1.32, rot);
        solid(x, z, 1.16, 1.16);
      }
      exhibit("potted_plant_02", -6.25, 0, 4.7, 1.76);
      solid(-6.25, 4.7, 0.76, 0.76);
      exhibit("brass_vase_03", -4.55, 1.15, 1.43, 0.49);
      // The dining suite sits along the window, clear of both gate approaches.
      const tx = -4.55;
      box(wood, tx, 1.03, 0, 2.2, 0.18, 7.25);
      box(brass, tx, 0.94, 0, 2.13, 0.045, 7.12);
      for (const z of [-2.5, 2.5]) {
        lathe(wood, tx, z, [
          [0.64, 0],
          [0.69, 0.09],
          [0.31, 0.25],
          [0.4, 0.55],
          [0.28, 0.78],
          [0.54, 0.94],
        ]);
      }
      box(linen, tx, 1.128, 0, 0.51, 0.014, 7.14);
      solid(tx, 0, 2.25, 7.25);
      for (const s of [-1, 1])
        for (let i = -2; i <= 2; i++) {
          const z = i * 1.32,
            x = tx + s * 1.52;
          exhibit("dining_chair_02", x, 0, z, 1.18, (-s * PI) / 2);
          solid(x, z, 0.68, 0.7);
          lathe(
            porcelain,
            tx + s * 0.74,
            z,
            [
              [0.03, 0],
              [0.18, 0.008],
              [0.245, 0.035],
              [0.26, 0.041],
              [0.25, 0.046],
              [0.16, 0.023],
              [0, 0.022],
            ],
            1.121,
          );
          goblet(tx + s * 0.55, 1.126, z + 0.25);
          for (const dz of [-0.3, 0.3])
            box(brass, tx + s * 0.76, 1.134, z + dz, 0.28, 0.015, 0.026);
        }
      for (const z of [-2.75, 0, 2.75]) candles(tx, 1.14, z);
    } else if (index === 1) {
      exhibit("potted_plant_02", -6.2, 0, -4.8, 1.92);
      solid(-6.2, -4.8, 1, 1);
      box(stone, -4.9, 0.52, 4.82, 2.4, 1.04, 1.25);
      solid(-4.9, 4.82, 2.4, 1.25);
      exhibit("bronze_whale_statue", -4.9, 1.05, 4.82, 0.85, 0.4);
      box(linen, -3, 0.014, 0, 8, 0.038, 9);
      for (const z of [-2.75, 2.75]) {
        const s = Math.sign(z);
        box(wood, -3.9, 0.24, z, 4.1, 0.21, 1.28);
        box(linen, -3.9, 0.8, z + s * 0.53, 4.1, 1.06, 0.22);
        for (const x of [-5.15, -3.9, -2.65])
          box(linen, x, 0.52, z, 1.22, 0.4, 1.04);
        for (const dx of [-2, 2])
          box(wood, -3.9 + dx, 0.69, z, 0.16, 0.46, 1.21);
        solid(-3.9, z, 4.22, 1.4);
      }
      box(wood, -4, 0.56, 0, 3, 0.14, 1.26);
      solid(-4, 0, 3, 1.26);
      for (const x of [-5.2, -2.8])
        for (const z of [-0.48, 0.48]) cyl(brass, x, 0.27, z, 0.055, 0.54);
      for (let i = 0; i < 3; i++)
        add(
          unitBox,
          i % 2 ? leather : dark,
          -4.7,
          0.67 + 0.075 * i,
          0.08,
          0.64,
          0.073,
          0.42,
          0,
          0.12 * i,
        );
      candles(-3.35, 0.64, 0);
    } else if (index === 2) {
      for (const x of [-5.8, -3.5]) {
        for (const z of [-2, 2]) {
          cyl(black, x, 1.02, z, 0.09, 2.04);
          box(black, x, 0.08, z, 0.68, 0.14, 0.78);
        }
        add(cylinder, brass, x, 1.95, 0, 0.044, 5.65, 0.044, PI / 2);
        for (const z of [-2.24, 2.24])
          for (let j = 0; j < 3; j++)
            add(
              cylinder,
              black,
              x,
              1.95,
              z + Math.sign(z) * j * 0.13,
              0.31 - j * 0.035,
              0.12,
              0.31 - j * 0.035,
              PI / 2,
            );
        box(leather, x, 0.69, 0, 0.65, 0.2, 2.7);
        solid(x, 0, 0.86, 5.2);
      }
      for (const x of [-7.2, 7.2])
        for (let z = -5; z <= 5; z += 2) box(glow, x, 4.9, z, 0.07, 0.07, 1.25);
    } else {
      for (const [x, z] of [
        [-4.6, 1.2],
        [-4.6, -0.65],
      ]) {
        lathe(
          porcelain,
          x,
          z,
          [
            [0.18, 0],
            [0.23, 0.09],
            [0.15, 0.27],
            [0.31, 0.38],
            [0.36, 0.52],
            [0.325, 0.55],
            [0.27, 0.46],
            [0.14, 0.37],
          ],
          0.01,
        );
        box(porcelain, x, 0.63, z + 0.35, 0.62, 0.48, 0.21);
        solid(x, z, 0.8, 1);
      }
      lathe(porcelain, -4.55, -3, [
        [0.27, 0],
        [0.16, 0.16],
        [0.15, 0.76],
        [0.4, 0.85],
        [0.5, 1],
        [0.46, 1.03],
        [0.15, 0.88],
      ]);
      cyl(brass, -4.55, 1.07, -3.38, 0.033, 0.27);
      box(brass, -4.55, 1.2, -3.3, 0.06, 0.05, 0.22);
      solid(-4.55, -3, 1, 1);
      box(stone, 5, 0.05, -2, 2.05, 0.11, 2.05);
      cyl(brass, 5.8, 1.38, -2.8, 0.048, 2.76);
      box(brass, 5.45, 2.73, -2.8, 0.75, 0.06, 0.065);
      cyl(brass, 5.12, 2.69, -2.8, 0.21, 0.06);
      solid(5.8, -2.8, 0.1, 0.1);
    }
    if (index === 0 || index === 1) {
      for (const z of [-3.1, 3.1]) {
        const x = -3.45;
        cyl(brass, x, 4.96, z, 0.028, 2.13);
        lathe(
          antique,
          x,
          z,
          [
            [0.07, 0],
            [0.18, 0.08],
            [0.25, 0.15],
            [0.13, 0.22],
            [0.12, 0.44],
            [0.2, 0.49],
            [0.08, 0.53],
          ],
          3.83,
        );
        add(
          new T.TorusGeometry(0.73, 0.036, 12, 64),
          brass,
          x,
          4.08,
          z,
          1,
          1,
          1,
          PI / 2,
        );
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4,
            dx = Math.cos(a),
            dz = Math.sin(a);
          add(
            unitBox,
            antique,
            x + 0.37 * dx,
            4.09,
            z + 0.37 * dz,
            0.75,
            0.037,
            0.037,
            0,
            -a,
          );
          cyl(ivory, x + 0.74 * dx, 4.23, z + 0.74 * dz, 0.045, 0.28);
          add(ball, glow, x + 0.74 * dx, 4.41, z + 0.74 * dz, 0.03, 0.08, 0.03);
        }
      }
    }
    if (index === 3) scene.add(ocean());
    for (const [mat, geos] of batches) {
      // Primitive geometries share position, UV and normal channels. Normalize indexing for extrusion.
      const normalized = geos.map((g) => (g.index ? g.toNonIndexed() : g));
      const merged = mergeGeometries(normalized)!;
      const mesh = new T.Mesh(merged, mat);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      scene.add(mesh);
      normalized.forEach((g) => g.dispose());
      geos.forEach((g) => g.dispose());
    }
    return { scene, solids, gates };
  });
  pmrem.dispose();
  return worlds;
}
