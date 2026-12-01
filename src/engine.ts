import { rooms } from "./rooms";
import { libraryFloorHeight } from "./stairs";
import * as T from "three";
import { buildResidence, type Residence } from "./architecture";
import {
  adjacent,
  throughX,
  throughZ,
  HALF_DEPTH,
  move,
  type Pose,
} from "./walk";

export class WalkEngine {
  private renderer: T.WebGLRenderer;
  private camera = new T.PerspectiveCamera(66, 1, 0.035, 500);
  private remote = this.camera.clone();
  private worlds!: Residence;
  private targets: T.WebGLRenderTarget[] = [];
  private pose: Pose = { room: 0, x: 0, z: 3 };
  private halfTurn = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(0, 1, 0),
    Math.PI,
  );
  private yaw = 0;
  private pitch = 0;
  private active = false;
  private keys = new Set<string>();
  private frame = 0;
  private last = 0;
  private drag: number | null = null;
  private lastTouch = [0, 0];
  private stick = [0, 0];
  private solids: Residence[number]["solids"][] = [];
  private frustum = new T.Frustum();
  private pv = new T.Matrix4();
  constructor(
    private canvas: HTMLCanvasElement,
    private change: (i: number) => void,
    private exit: () => void,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
  }
  async prepare() {
    this.worlds = await buildResidence(this.renderer);
    this.solids = this.worlds.map((w) => w.solids);
    for (let i = 0; i < 2; i++)
      this.targets.push(
        new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType }),
      );
    this.resize();
    // Draw every material and shadow pass before allowing the first step.
    this.camera.position.set(0, 1.75, 3);
    this.camera.updateMatrixWorld();
    for (const w of this.worlds) {
      await this.renderer.compileAsync(w.scene, this.camera);
      this.renderer.setRenderTarget(this.targets[0]);
      this.renderer.render(w.scene, this.camera);
      this.renderer.setRenderTarget(null);
      this.renderer.render(w.scene, this.camera);
    }
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.setRenderTarget(null);
    window.addEventListener("resize", () => this.resize());
    window.addEventListener("keydown", (e) => {
      if (!this.active) return;
      if (e.code === "Escape") {
        this.stop();
        return;
      }
      if (
        [
          "KeyW",
          "KeyS",
          "KeyA",
          "KeyD",
          "ShiftLeft",
          "ShiftRight",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ].includes(e.code)
      ) {
        e.preventDefault();
        this.keys.add(e.code);
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => {
      if (this.active) this.stop();
    });
    document.addEventListener("pointerlockchange", () => {
      if (this.active && !document.pointerLockElement && this.hadLock)
        this.stop();
      this.hadLock = !!document.pointerLockElement;
    });
    document.addEventListener("mousemove", (e) => {
      if (this.active && document.pointerLockElement === this.canvas)
        this.look(e.movementX, e.movementY);
    });
    this.canvas.addEventListener("pointerdown", (e) => {
      if (!this.active || document.pointerLockElement) return;
      this.drag = e.pointerId;
      this.lastTouch = [e.clientX, e.clientY];
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener("pointermove", (e) => {
      if (!this.active || this.drag !== e.pointerId) return;
      this.look(e.clientX - this.lastTouch[0], e.clientY - this.lastTouch[1]);
      this.lastTouch = [e.clientX, e.clientY];
    });
    this.canvas.addEventListener(
      "lostpointercapture",
      () => (this.drag = null),
    );
  }
  private hadLock = false;
  private look(dx: number, dy: number) {
    this.yaw -= dx * 0.00245;
    this.pitch = T.MathUtils.clamp(this.pitch - dy * 0.00245, -1.4, 1.4);
  }
  setStick(x: number, y: number) {
    this.stick = [x, y];
  }
  start(room: number, resume: boolean) {
    if (!resume || this.pose.room !== room) {
      this.pose = { room, x: 0, z: 3 };
      this.yaw = 0;
      this.pitch = 0.015;
    }
    this.active = true;
    this.last = performance.now();
    this.change(room);
    if (window.matchMedia("(pointer:fine)").matches)
      this.canvas.requestPointerLock?.()?.catch(() => {});
    this.tick(this.last);
  }
  stop() {
    if (!this.active) return;
    this.active = false;
    cancelAnimationFrame(this.frame);
    this.keys.clear();
    this.stick = [0, 0];
    this.drag = null;
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
    this.exit();
  }
  private resize() {
    const w = window.innerWidth,
      h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio, 1.6, 2000 / Math.max(w, h));
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    for (const t of this.targets)
      t.setSize(
        Math.max(1, Math.round(w * dpr * 0.85)),
        Math.max(1, Math.round(h * dpr * 0.85)),
      );
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  private gateCorner = new T.Vector4();
  private restrictTarget(target: T.WebGLRenderTarget, gate: T.Mesh) {
    let left = 1,
      right = -1,
      bottom = 1,
      top = -1;
    for (const dx of [-1.66, 1.66])
      for (const y of [-0.05, 4.15]) {
        const v = this.gateCorner
          .set(gate.position.x + dx, y, gate.position.z, 1)
          .applyMatrix4(this.pv);
        if (v.w <= this.camera.near) {
          target.scissorTest = false;
          return;
        }
        left = Math.min(left, v.x / v.w);
        right = Math.max(right, v.x / v.w);
        bottom = Math.min(bottom, v.y / v.w);
        top = Math.max(top, v.y / v.w);
      }
    const pixel = (n: number, size: number) =>
      T.MathUtils.clamp((n * 0.5 + 0.5) * size, 0, size);
    const x = Math.max(0, Math.floor(pixel(left, target.width)) - 2),
      y = Math.max(0, Math.floor(pixel(bottom, target.height)) - 2);
    target.scissor.set(
      x,
      y,
      Math.min(target.width - x, Math.ceil(pixel(right, target.width)) - x + 2),
      Math.min(target.height - y, Math.ceil(pixel(top, target.height)) - y + 2),
    );
    target.scissorTest = true;
  }
  private render() {
    const w = this.worlds[this.pose.room];
    this.camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(
      this.pv.multiplyMatrices(
        this.camera.projectionMatrix,
        this.camera.matrixWorldInverse,
      ),
    );
    for (const [i, gate] of w.gates.entries()) {
      if (
        this.pose.z > -HALF_DEPTH + 0.15 &&
        !this.frustum.intersectsObject(gate)
      )
        continue;
      const dir = i === 0 ? -1 : 1;
      const destination = this.worlds[adjacent(this.pose.room, dir)];
      const cam = this.remote;
      cam.copy(this.camera);
      cam.position.x = throughX(cam.position.x, dir);
      cam.position.z = throughZ(cam.position.z);
      cam.quaternion.premultiply(this.halfTurn);
      cam.updateMatrixWorld();
      // Clip the destination on its threshold using an oblique near plane.
      const plane = new T.Plane(
        new T.Vector3(0, 0, 1),
        HALF_DEPTH + 0.004,
      ).applyMatrix4(cam.matrixWorldInverse);
      const cp = new T.Vector4(
        plane.normal.x,
        plane.normal.y,
        plane.normal.z,
        plane.constant,
      );
      const proj = cam.projectionMatrix.elements;
      const q = new T.Vector4(
        (Math.sign(cp.x) + proj[8]) / proj[0],
        (Math.sign(cp.y) + proj[9]) / proj[5],
        -1,
        (1 + proj[10]) / proj[14],
      );
      cp.multiplyScalar(2 / cp.dot(q));
      proj[2] = cp.x;
      proj[6] = cp.y;
      proj[10] = cp.z + 1;
      proj[14] = cp.w;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      // The two coplanar openings are behind rays leaving the arrival threshold.
      for (const door of destination.gates) door.visible = false;
      this.restrictTarget(this.targets[i], gate);
      this.renderer.setRenderTarget(this.targets[i]);
      this.renderer.render(destination.scene, cam);
      for (const door of destination.gates) door.visible = true;
      gate.material.uniforms.image.value = this.targets[i].texture;
    }
    this.renderer.setRenderTarget(null);
    this.renderer.render(w.scene, this.camera);
  }
  private tick = (now: number) => {
    if (!this.active) return;
    const dt = Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    const down = (...keys: string[]) =>
      keys.some((k) => this.keys.has(k)) ? 1 : 0;
    const forward =
      down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown") - this.stick[1];
    const side =
      down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft") + this.stick[0];
    const step =
      (dt * (down("ShiftLeft", "ShiftRight") ? 5.1 : 3.25)) /
      Math.max(1, Math.hypot(forward, side));
    const steps = Math.max(1, Math.ceil(step / 0.14));
    for (let i = 0; i < steps; i++) {
      const c = Math.cos(this.yaw),
        s = Math.sin(this.yaw),
        old = this.pose.room;
      move(
        this.pose,
        ((side * c - forward * s) * step) / steps,
        ((-forward * c - side * s) * step) / steps,
        this.solids,
      );
      if (old !== this.pose.room) {
        this.yaw += Math.PI;
        this.change(this.pose.room);
      }
    }
    const elevation =
      rooms[this.pose.room].id === "nordholm"
        ? libraryFloorHeight(this.pose.z)
        : 0;
    this.camera.position.set(this.pose.x, 1.73 + elevation, this.pose.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    this.render();
    this.frame = requestAnimationFrame(this.tick);
  };
}
