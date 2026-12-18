import {
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { seededRandom } from './layout';

const NODE_COUNT = 34;
const SPREAD = { x: 17, y: 10 };
const DEPTH = -7;

function numberLabel(value: number): Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 32;
  const context = canvas.getContext('2d')!;
  context.font = '500 22px "JetBrains Mono Variable", monospace';
  context.fillStyle = '#7a7f99';
  context.textBaseline = 'middle';
  context.fillText(String(value).padStart(2, '0'), 4, 17);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, opacity: 0.55 }));
  sprite.scale.set(0.5, 0.25, 1);
  return sprite;
}

export function createNetwork(): Group {
  const random = seededRandom(31);
  const nodes = Array.from(
    { length: NODE_COUNT },
    () =>
      new Vector3(
        (random() - 0.5) * SPREAD.x * 2,
        (random() - 0.5) * SPREAD.y * 2,
        DEPTH + (random() - 0.5) * 3,
      ),
  );
  const segments: number[] = [];
  nodes.forEach((node, index) => {
    const nearest = nodes
      .map((other, otherIndex) => ({ otherIndex, distance: node.distanceTo(other) }))
      .filter(({ otherIndex }) => otherIndex > index)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 2)
      .filter(({ distance }) => distance < 9);
    for (const { otherIndex } of nearest) {
      segments.push(...node.toArray(), ...nodes[otherIndex].toArray());
    }
  });

  const network = new Group();
  const lines = new BufferGeometry();
  lines.setAttribute('position', new Float32BufferAttribute(segments, 3));
  network.add(
    new LineSegments(
      lines,
      new LineBasicMaterial({ color: '#9da2bd', transparent: true, opacity: 0.22 }),
    ),
  );
  const points = new BufferGeometry().setFromPoints(nodes);
  network.add(new Points(points, new PointsMaterial({ color: '#7a7f99', size: 0.06 })));
  nodes.forEach((node, index) => {
    if (index % 5 === 0) {
      const label = numberLabel(10 + Math.round(random() * 89));
      label.position.copy(node).add(new Vector3(0.32, 0.16, 0));
      network.add(label);
    }
  });
  return network;
}
