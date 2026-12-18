import {
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const NAVY = '#070a4d';
const BLUE = '#1722ff';
const YELLOW = '#ffd117';
const RED = '#c8102e';

const CARGO = { length: 3, height: 1.9, width: 1.62 };
const CAB = { length: 1.15, height: 1.5, width: 1.56 };
const WHEEL_RADIUS = 0.3;
const LIFT = 0.52;
const CRUISE_SPEED = 1.4;

function livery(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 560;
  const context = canvas.getContext('2d')!;
  context.fillStyle = BLUE;
  context.beginPath();
  context.moveTo(0, 440);
  context.lineTo(1024, 400);
  context.lineTo(1024, 560);
  context.lineTo(0, 560);
  context.fill();
  context.fillStyle = YELLOW;
  context.beginPath();
  context.moveTo(0, 426);
  context.lineTo(1024, 386);
  context.lineTo(1024, 400);
  context.lineTo(0, 440);
  context.fill();
  context.fillStyle = NAVY;
  context.font = 'italic 800 150px "Sora Variable", sans-serif';
  context.textBaseline = 'middle';
  context.fillText('domina', 70, 250);
  const width = context.measureText('domina').width;
  context.fillStyle = YELLOW;
  context.fillRect(70 + width + 10, 268, 34, 34);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function softShadow(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(7, 10, 77, 0.55)');
  gradient.addColorStop(0.45, 'rgba(7, 10, 77, 0.22)');
  gradient.addColorStop(1, 'rgba(7, 10, 77, 0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return new CanvasTexture(canvas);
}

export class Truck {
  readonly object = new Group();
  readonly body = new Group();

  private readonly wheels: Mesh[] = [];
  private readonly tailLight = new MeshStandardMaterial({
    color: RED,
    emissive: RED,
    emissiveIntensity: 0.6,
  });
  private pitch = 0;
  private pitchVelocity = 0;

  constructor() {
    const paint = new MeshPhysicalMaterial({
      color: '#f7f8fc',
      roughness: 0.38,
      clearcoat: 0.8,
      clearcoatRoughness: 0.18,
    });
    const glass = new MeshPhysicalMaterial({
      color: '#0b0f4a',
      roughness: 0.05,
      clearcoat: 1,
      envMapIntensity: 1.4,
    });
    const dark = new MeshStandardMaterial({ color: '#1b1d2e', roughness: 0.85 });
    const chassisPaint = new MeshStandardMaterial({ color: '#2a2d45', roughness: 0.7 });
    const seamPaint = new MeshStandardMaterial({ color: '#d9dbe8', roughness: 0.6 });
    const hub = new MeshPhysicalMaterial({ color: '#d9dbe8', roughness: 0.3, metalness: 0.5 });

    const cargoX = -0.55;
    const cab = { x: cargoX + CARGO.length / 2 + 0.05 + CAB.length / 2 };
    const cabFront = cab.x + CAB.length / 2;

    const chassis = new Mesh(new RoundedBoxGeometry(4.3, 0.16, 1.2, 2, 0.03), chassisPaint);
    chassis.position.set(0.05, 0.42, 0);

    const cargo = new Mesh(
      new RoundedBoxGeometry(CARGO.length, CARGO.height, CARGO.width, 4, 0.06),
      paint,
    );
    cargo.position.set(cargoX, LIFT + CARGO.height / 2, 0);

    const cabin = new Mesh(
      new RoundedBoxGeometry(CAB.length, CAB.height, CAB.width, 4, 0.12),
      paint,
    );
    cabin.position.set(cab.x, LIFT + CAB.height / 2, 0);

    const seam = new Mesh(
      new RoundedBoxGeometry(0.06, CAB.height - 0.1, CAB.width - 0.1, 2, 0.02),
      seamPaint,
    );
    seam.position.set(cargoX + CARGO.length / 2 + 0.025, LIFT + CAB.height / 2, 0);

    const windshield = new Mesh(new PlaneGeometry(CAB.width - 0.24, 0.5), glass);
    windshield.position.set(cabFront + 0.004, LIFT + CAB.height - 0.4, 0);
    windshield.rotation.y = Math.PI / 2;

    const bumper = new Mesh(
      new RoundedBoxGeometry(0.12, 0.08, CAB.width, 2, 0.03),
      new MeshPhysicalMaterial({ color: YELLOW, roughness: 0.4 }),
    );
    bumper.position.set(cabFront + 0.02, LIFT + 0.06, 0);

    const headlight = new MeshBasicMaterial({ color: '#fffbe6' });
    const lampGeometry = new RoundedBoxGeometry(0.04, 0.1, 0.22, 2, 0.015);
    const tailGeometry = new RoundedBoxGeometry(0.04, 0.22, 0.08, 2, 0.015);
    const windowGeometry = new PlaneGeometry(0.5, 0.4);
    const panel = new PlaneGeometry(CARGO.length - 0.16, CARGO.height - 0.16);
    const decal = new MeshPhysicalMaterial({
      map: livery(),
      transparent: true,
      roughness: 0.38,
      clearcoat: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });

    for (const side of [1, -1]) {
      const lamp = new Mesh(lampGeometry, headlight);
      lamp.position.set(cabFront + 0.005, LIFT + 0.28, side * 0.55);
      const tail = new Mesh(tailGeometry, this.tailLight);
      tail.position.set(cargoX - CARGO.length / 2 - 0.005, LIFT + 0.3, side * 0.68);
      const sideWindow = new Mesh(windowGeometry, glass);
      sideWindow.position.set(
        cab.x + 0.1,
        LIFT + CAB.height - 0.42,
        side * (CAB.width / 2 + 0.004),
      );
      sideWindow.rotation.y = side === 1 ? 0 : Math.PI;
      const sticker = new Mesh(panel, decal);
      sticker.position.set(cargoX, cargo.position.y, side * (CARGO.width / 2 + 0.003));
      sticker.rotation.y = side === 1 ? 0 : Math.PI;
      this.body.add(lamp, tail, sideWindow, sticker);
    }

    const arch = new CircleGeometry(0.36, 32, 0, Math.PI);
    const tire = new CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, 0.22, 32);
    const cap = new CylinderGeometry(WHEEL_RADIUS * 0.42, WHEEL_RADIUS * 0.42, 0.23, 20);
    for (const x of [-1.35, cab.x - 0.05]) {
      for (const side of [1, -1]) {
        const width = x < 0 ? CARGO.width : CAB.width;
        const shade = new Mesh(arch, dark);
        shade.position.set(x, WHEEL_RADIUS, side * (width / 2 + 0.004));
        shade.rotation.set(0, side === 1 ? 0 : Math.PI, 0);
        this.body.add(shade);
        const wheel = new Mesh(tire, dark);
        wheel.add(new Mesh(cap, hub));
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(x, WHEEL_RADIUS, side * (width / 2 - 0.13));
        this.wheels.push(wheel);
        this.object.add(wheel);
      }
    }

    // Details that give the body depth: a soft contact shadow, grille, mirrors,
    // roof deflector, door lines, rear doors, side skirts and spoked rims.
    const contact = new Mesh(
      new PlaneGeometry(5.4, 2.4),
      new MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false }),
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(0.1, 0.003, 0);
    this.object.add(contact);

    const trim = new MeshStandardMaterial({ color: '#2a2d45', roughness: 0.45, metalness: 0.3 });
    const chrome = new MeshPhysicalMaterial({ color: '#eef0f8', roughness: 0.15, metalness: 0.9 });

    const grille = new Mesh(new RoundedBoxGeometry(0.05, 0.42, CAB.width - 0.5, 2, 0.02), trim);
    grille.position.set(cabFront + 0.01, LIFT + 0.34, 0);
    this.body.add(grille);
    for (let i = 0; i < 3; i++) {
      const bar = new Mesh(new RoundedBoxGeometry(0.02, 0.025, CAB.width - 0.62, 1, 0.01), chrome);
      bar.position.set(cabFront + 0.04, LIFT + 0.22 + i * 0.12, 0);
      this.body.add(bar);
    }

    const deflector = new Mesh(
      new RoundedBoxGeometry(0.75, 0.22, CAB.width - 0.06, 3, 0.08),
      paint,
    );
    deflector.position.set(cab.x - 0.12, LIFT + CAB.height + 0.08, 0);
    deflector.rotation.z = 0.32;
    deflector.castShadow = true;
    this.body.add(deflector);

    const doorLine = new PlaneGeometry(0.012, CAB.height - 0.32);
    const skirt = new RoundedBoxGeometry(1.35, 0.12, 0.05, 2, 0.02);
    const armGeometry = new RoundedBoxGeometry(0.22, 0.03, 0.03, 1, 0.01);
    const mirrorGeometry = new RoundedBoxGeometry(0.06, 0.26, 0.12, 2, 0.025);
    for (const side of [1, -1]) {
      const z = side * (CAB.width / 2 + 0.006);
      for (const x of [cab.x - CAB.length / 2 + 0.16, cabFront - 0.12]) {
        const line = new Mesh(doorLine, trim);
        line.position.set(x, LIFT + CAB.height / 2 - 0.04, z);
        line.rotation.y = side === 1 ? 0 : Math.PI;
        this.body.add(line);
      }
      const handle = new Mesh(new RoundedBoxGeometry(0.16, 0.035, 0.03, 1, 0.012), chrome);
      handle.position.set(cab.x - 0.12, LIFT + 0.78, side * (CAB.width / 2 + 0.012));
      const arm = new Mesh(armGeometry, trim);
      arm.position.set(cabFront - 0.18, LIFT + CAB.height - 0.42, side * (CAB.width / 2 + 0.1));
      arm.rotation.y = side * 0.6;
      const mirror = new Mesh(mirrorGeometry, trim);
      mirror.position.set(cabFront - 0.1, LIFT + CAB.height - 0.42, side * (CAB.width / 2 + 0.2));
      mirror.castShadow = true;
      const sideSkirt = new Mesh(skirt, trim);
      sideSkirt.position.set(-0.3, LIFT - 0.02, side * (CARGO.width / 2 - 0.06));
      this.body.add(handle, arm, mirror, sideSkirt);
    }

    const back = cargoX - CARGO.length / 2 - 0.006;
    const rearSeam = new Mesh(new PlaneGeometry(0.014, CARGO.height - 0.14), trim);
    rearSeam.position.set(back, cargo.position.y, 0);
    rearSeam.rotation.y = -Math.PI / 2;
    this.body.add(rearSeam);
    for (const z of [-0.12, 0.12]) {
      const latch = new Mesh(new RoundedBoxGeometry(0.03, 0.9, 0.035, 1, 0.012), chrome);
      latch.position.set(back - 0.01, cargo.position.y - 0.05, z);
      this.body.add(latch);
    }

    const spoke = new RoundedBoxGeometry(WHEEL_RADIUS * 1.15, 0.235, 0.035, 1, 0.012);
    for (const wheel of this.wheels) {
      for (let i = 0; i < 3; i++) {
        const rib = new Mesh(spoke, hub);
        rib.rotation.y = (i * Math.PI) / 3;
        wheel.add(rib);
      }
      wheel.castShadow = true;
    }

    for (const part of [chassis, cargo, cabin]) {
      part.castShadow = true;
      part.receiveShadow = true;
    }
    this.body.add(chassis, cargo, cabin, seam, windshield, bumper);
    this.object.add(this.body);
  }

  brake(): void {
    this.pitchVelocity += 0.35;
  }

  setTailGlow(intensity: number): void {
    this.tailLight.emissiveIntensity = intensity;
  }

  update(delta: number, elapsed: number, motion: number, speed: number): void {
    for (const wheel of this.wheels) {
      wheel.rotation.y -= (speed / WHEEL_RADIUS) * delta * motion;
    }
    const omega = 9;
    const acceleration = -omega * omega * this.pitch - 2 * 0.55 * omega * this.pitchVelocity;
    this.pitchVelocity += acceleration * delta;
    this.pitch += this.pitchVelocity * delta;

    const drive = motion * (speed / CRUISE_SPEED);
    this.body.position.y =
      (0.012 * Math.sin(elapsed * 7.1) + 0.006 * Math.sin(elapsed * 11.3 + 1)) * drive;
    this.body.rotation.z = 0.004 * Math.sin(elapsed * 5.3) * drive - this.pitch;
  }
}
