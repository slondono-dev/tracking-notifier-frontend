import { Color, Group, Mesh, MeshPhysicalMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { seededRandom } from './layout';

const LEFT = -3.8;
const RIGHT = 5.2;

interface Parcel {
  object: Group;
  baseY: number;
  parallax: number;
  phase: number;
  delay: number;
}

function easeOutBack(t: number, s = 1.2): number {
  const u = t - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
}

export class Parcels {
  readonly object = new Group();

  private readonly parcels: Parcel[] = [];
  private readonly random = seededRandom(7);

  constructor(count: number) {
    const random = this.random;
    const clay = new MeshPhysicalMaterial({
      color: '#eef0f7',
      roughness: 0.62,
      clearcoat: 0.25,
      clearcoatRoughness: 0.5,
    });
    const tape = new MeshPhysicalMaterial({ color: new Color('#ffd117'), roughness: 0.4 });

    for (let index = 0; index < count; index++) {
      const behind = index % 2 === 0;
      const size = 0.28 + random() * 0.17;
      const height = size * (0.7 + random() * 0.3);
      const parcel = new Group();
      const box = new Mesh(new RoundedBoxGeometry(size, height, size * 0.9, 4, size * 0.1), clay);
      box.castShadow = true;
      parcel.add(box);
      if (index === 1) {
        parcel.add(
          new Mesh(
            new RoundedBoxGeometry(size * 0.18, height + 0.01, size * 0.9 + 0.01, 2, 0.008),
            tape,
          ),
        );
      }
      const baseY = behind ? 1.4 + random() * 1.2 : -0.95 + random() * 0.15;
      parcel.position.set(
        LEFT + (index / count) * (RIGHT - LEFT) + random() * 0.5,
        baseY,
        behind ? -3.5 + random() * 1.3 : 2.4 + random() * 0.8,
      );
      parcel.rotation.set(random() * 0.3, random() * Math.PI, random() * 0.2);
      parcel.scale.setScalar(0.6);
      this.object.add(parcel);
      this.parcels.push({
        object: parcel,
        baseY,
        parallax: behind ? 0.35 : 0.6,
        phase: random() * Math.PI * 2,
        delay: 0.5 + index * 0.08,
      });
    }
  }

  update(
    delta: number,
    elapsed: number,
    motion: number,
    speed: number,
    intro: number,
    visibility = 1,
  ): void {
    for (const parcel of this.parcels) {
      const { object } = parcel;
      object.position.x -= speed * parcel.parallax * delta * motion;
      if (object.position.x < LEFT) {
        object.position.x = RIGHT + this.random();
      }
      const x = object.position.x;
      const edge = Math.min(Math.min(x - LEFT, RIGHT - x) / 1.2, 1);
      object.position.y = parcel.baseY + 0.06 * Math.sin(elapsed * 0.5 + parcel.phase) * motion;
      object.rotation.y += 0.15 * delta * motion;
      const t = Math.min(Math.max((intro - parcel.delay) / 0.9, 0), 1);
      object.scale.setScalar((0.6 + 0.4 * easeOutBack(t)) * Math.max(edge, 0) * visibility);
      object.visible = visibility > 0.01;
    }
  }
}
