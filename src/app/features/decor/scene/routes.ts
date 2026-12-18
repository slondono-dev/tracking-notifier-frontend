import {
  BufferGeometry,
  Color,
  Group,
  Line,
  LineDashedMaterial,
  Mesh,
  MeshBasicMaterial,
  QuadraticBezierCurve3,
  SphereGeometry,
  Vector3,
} from 'three';

const ARCS = [
  [0.6, 1.4],
  [2.2, 1.2],
  [-0.4, 2.6],
] as const;
const DEFAULT_ACCENT = '#1722ff';
const OPACITY = 0.22;

interface Courier {
  dot: Mesh;
  curve: QuadraticBezierCurve3;
  speed: number;
  offset: number;
}

export class Routes {
  readonly object = new Group();

  private readonly couriers: Courier[] = [];
  private readonly lineMaterial = new LineDashedMaterial({
    color: DEFAULT_ACCENT,
    dashSize: 0.12,
    gapSize: 0.18,
    transparent: true,
    opacity: 0,
  });
  private readonly dotMaterial = new MeshBasicMaterial({
    color: DEFAULT_ACCENT,
    transparent: true,
  });
  private readonly accent = new Color(DEFAULT_ACCENT);

  constructor() {
    const dot = new SphereGeometry(0.035, 12, 8);
    ARCS.forEach(([startY, endY], index) => {
      const curve = new QuadraticBezierCurve3(
        new Vector3(-7, startY, -4),
        new Vector3(0, Math.max(startY, endY) + 2, -4),
        new Vector3(7, endY, -4),
      );
      const line = new Line(
        new BufferGeometry().setFromPoints(curve.getPoints(80)),
        this.lineMaterial,
      );
      line.computeLineDistances();
      this.object.add(line);
      for (let courier = 0; courier < 2; courier++) {
        const mesh = new Mesh(dot, this.dotMaterial);
        this.object.add(mesh);
        this.couriers.push({
          dot: mesh,
          curve,
          speed: 0.05 + ((index + courier) % 3) * 0.02,
          offset: courier * 0.5 + index * 0.17,
        });
      }
    });
  }

  setAccent(color: string | null): void {
    this.accent.set(color ?? DEFAULT_ACCENT);
  }

  update(delta: number, elapsed: number, motion: number, fade: number): void {
    this.dotMaterial.color.lerp(this.accent, 1 - Math.exp(-delta * 4));
    this.lineMaterial.opacity = OPACITY * fade;
    this.dotMaterial.opacity = fade;
    for (const { dot, curve, speed, offset } of this.couriers) {
      const progress = (elapsed * speed * motion + offset) % 1;
      const eased = progress - (Math.sin(2 * Math.PI * progress) / (2 * Math.PI)) * 0.25;
      curve.getPoint(eased, dot.position);
    }
  }
}
