import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RingGeometry,
  Scene,
  ShadowMaterial,
  Texture,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp01, easeOutCubic, easeOutQuint, Spring } from './motion';
import { createNetwork } from './network';
import { Parcels } from './parcels';
import { Road } from './road';
import { Routes } from './routes';
import { Truck } from './truck';

const MAX_PIXEL_RATIO = 2;
const EXIT_SPEED = 4.2;
const CRUISE_SPEED = 1.4;
const GROUND_Y = -1.1;
const INTRO_SECONDS = 1.4;
const PULSE_SECONDS = 1.1;
const STATUS_SPEED: Record<string, number> = { '#c98a00': 1.8, '#0b8a5f': 0.6 };
const RETURNED = '#c8102e';

export class DecorScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 100);
  private readonly cluster = new Group();
  private readonly ground = new Group();
  private readonly network = createNetwork();
  private readonly truck = new Truck();
  private readonly road = new Road();
  private readonly routes = new Routes();
  private readonly parcels: Parcels;
  private readonly ring = new Mesh(
    new RingGeometry(0.98, 1, 64),
    new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  private readonly listeners = new AbortController();
  private readonly pointer = { x: 0, y: 0 };
  private readonly pointerX = new Spring(0, 6);
  private readonly pointerY = new Spring(0, 6);
  private readonly speed = new Spring(3.2, 3);
  private targetSpeed = CRUISE_SPEED;
  private pulseStart = -Infinity;
  private lastTime = 0;
  private elapsed = 0;
  private frame = 0;
  private skip = false;
  private compact = innerWidth < 900;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly reducedMotion: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, MAX_PIXEL_RATIO));
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    const generator = new PMREMGenerator(this.renderer);
    this.scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.75;
    generator.dispose();

    const key = new DirectionalLight('#ffffff', 2.4);
    key.position.set(-3, 8, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 6;
    key.shadow.normalBias = 0.02;
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 25 });
    const rim = new DirectionalLight('#8f95ff', 0.8);
    rim.position.set(6, 2, -6);

    const shadow = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ opacity: 0.16 }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.receiveShadow = true;
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.004;

    this.parcels = new Parcels(this.compact ? 3 : 5);
    this.ground.position.y = GROUND_Y;
    this.ground.add(shadow, this.road.object, this.ring, this.truck.object);
    this.cluster.add(this.ground, this.parcels.object, this.routes.object);
    this.camera.position.set(0, 0, 15);
    this.scene.add(
      this.network,
      this.cluster,
      key,
      key.target,
      rim,
      new HemisphereLight('#ffffff', '#c7cae6', 0.7),
    );

    const { signal } = this.listeners;
    addEventListener('resize', () => this.resize(), { signal });
    addEventListener(
      'pointermove',
      (event) => {
        this.pointer.x = event.clientX / innerWidth - 0.5;
        this.pointer.y = event.clientY / innerHeight - 0.5;
      },
      { passive: true, signal },
    );
    document.addEventListener('visibilitychange', () => this.loop(), { signal });
    if (reducedMotion) {
      this.elapsed = INTRO_SECONDS + 1;
      this.speed.value = CRUISE_SPEED;
      addEventListener('scroll', () => this.renderFrame(0), { passive: true, signal });
    }
    this.resize();
  }

  async start(): Promise<void> {
    await this.renderer.compileAsync(this.scene, this.camera);
    this.loop();
  }

  setAccent(color: string | null): void {
    this.routes.setAccent(color);
    this.targetSpeed = STATUS_SPEED[color ?? ''] ?? CRUISE_SPEED;
    this.truck.setTailGlow(color === RETURNED ? 1.4 : 0.6);
    (this.ring.material as MeshBasicMaterial).color.set(color ?? '#1722ff');
    if (color) {
      this.pulseStart = this.elapsed;
      this.truck.brake();
    }
    if (this.reducedMotion) {
      this.renderFrame(0);
    }
  }

  dispose(): void {
    this.listeners.abort();
    this.renderer.setAnimationLoop(null);
    this.scene.traverse((object) => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
      }
    });
    (this.scene.environment as Texture | null)?.dispose();
    this.renderer.dispose();
  }

  private loop(): void {
    const running = !this.reducedMotion && !document.hidden && !this.listeners.signal.aborted;
    this.lastTime = performance.now();
    this.renderer.setAnimationLoop(running ? (time) => this.tick(time) : null);
    if (!running && !this.listeners.signal.aborted) {
      this.renderFrame(0);
    }
  }

  private tick(time: number): void {
    const delta = Math.min((time - this.lastTime) / 1000, 0.05);
    this.lastTime = time;
    // Once the truck has fully left the screen only the faint network remains,
    // so half the frame rate is enough there. While it drives away, every frame counts.
    const parked = scrollY > innerHeight * 1.1;
    if (parked && (this.skip = !this.skip)) {
      return;
    }
    this.renderFrame(parked ? delta * 2 : delta);
  }

  private renderFrame(delta: number): void {
    this.elapsed += delta;
    const motion = this.reducedMotion ? 0 : 1;
    const intro = this.elapsed;
    const page = clamp01(scrollY / (innerHeight * 0.85));
    const settle = page * page * (3 - 2 * page);
    // As the hero scrolls away the truck speeds up and drives off screen instead of
    // staying pinned behind the content, where the cards would slice through it.
    const exit = settle * settle;

    const speed = this.speed.step(this.targetSpeed * (1 + EXIT_SPEED * exit), delta);
    const fade = easeOutCubic(clamp01((intro - 0.2) / 0.8)) * (1 - settle);
    this.truck.object.position.x =
      -2.2 * (1 - easeOutQuint(clamp01(intro / INTRO_SECONDS))) + 9 * exit;
    this.truck.update(delta, this.elapsed, motion, speed);
    this.road.update(delta * motion, speed, fade);
    this.routes.update(delta, this.elapsed, motion, fade);
    // The parcels keep their calm drift (not the exit boost) and shrink away
    // with the truck, so nothing races across the page after the scroll.
    const drift = speed / (1 + EXIT_SPEED * exit);
    this.parcels.update(delta, this.elapsed, motion, drift, intro, 1 - settle);
    this.updatePulse();

    const pointerX = this.pointerX.step(this.pointer.x * motion, delta);
    const pointerY = this.pointerY.step(this.pointer.y * motion, delta);
    const home = this.compact
      ? { x: 0.2, y: 2.15, scale: 0.46 }
      : { x: 3.1, y: -0.35, scale: 0.72 };
    this.cluster.position.set(home.x + settle * 0.6, home.y + settle * 0.5, 0);
    this.cluster.scale.setScalar(home.scale);
    this.cluster.rotation.set(
      0.24 + pointerY * 0.06 + settle * 0.08,
      -0.62 + pointerX * 0.12 - settle * 0.35,
      0,
    );
    this.camera.position.x = pointerX * 0.5;
    this.camera.lookAt(0, 0, 0);
    this.network.position.set(-0.4 * pointerX, (scrollY / innerHeight) * 0.6, 0);
    this.renderer.domElement.style.setProperty('--ghost', String(1 - 0.6 * settle));

    if (this.frame++ % 3 === 0) {
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }

  private updatePulse(): void {
    const material = this.ring.material as MeshBasicMaterial;
    if (this.reducedMotion) {
      const active = this.pulseStart > -Infinity;
      this.ring.scale.setScalar(1.8);
      material.opacity = active ? 0.25 : 0;
      return;
    }
    const k = easeOutCubic(clamp01((this.elapsed - this.pulseStart) / PULSE_SECONDS));
    this.ring.scale.setScalar(1 + 3.5 * k);
    material.opacity = 0.45 * (1 - k);
  }

  private resize(): void {
    this.compact = innerWidth < 900;
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    if (this.reducedMotion) {
      this.renderFrame(0);
    }
  }
}
