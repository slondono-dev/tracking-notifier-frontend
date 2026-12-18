import {
  Color,
  Group,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
} from 'three';

const SPACING = 0.95;
const PER_LANE = 14;
const SPAN = 6.6;
const LANES = [1.05, -1.05];
const DASH_OPACITY = 0.5;
const LINE_OPACITY = 0.18;

export class Road {
  readonly object = new Group();

  private readonly dashMaterial = new MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  private readonly lineMaterial = new MeshBasicMaterial({
    color: '#1722ff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  private readonly dashes: InstancedMesh;
  private readonly helper = new Object3D();
  private readonly paper = new Color('#f6f7fb');
  private readonly blue = new Color('#1722ff');
  private readonly tint = new Color();
  private offset = 0;

  constructor() {
    this.dashes = new InstancedMesh(
      new PlaneGeometry(0.55, 0.05),
      this.dashMaterial,
      PER_LANE * LANES.length,
    );
    this.dashes.rotation.x = -Math.PI / 2;
    this.dashes.position.y = 0.002;
    const line = new Mesh(new PlaneGeometry(SPAN * 2, 0.012), this.lineMaterial);
    line.rotation.x = -Math.PI / 2;
    line.position.y = 0.001;
    this.object.add(line, this.dashes);
    this.layout();
  }

  update(delta: number, speed: number, fade: number): void {
    this.offset = (this.offset + speed * delta) % SPACING;
    this.dashMaterial.opacity = DASH_OPACITY * fade;
    this.lineMaterial.opacity = LINE_OPACITY * fade;
    this.layout();
  }

  private layout(): void {
    LANES.forEach((lane, laneIndex) => {
      for (let index = 0; index < PER_LANE; index++) {
        const x = index * SPACING - SPAN - this.offset + SPACING;
        const visibility = 1 - MathUtils.smoothstep(Math.abs(x), 4, SPAN);
        const slot = laneIndex * PER_LANE + index;
        this.helper.position.set(x, -lane, 0);
        this.helper.updateMatrix();
        this.dashes.setMatrixAt(slot, this.helper.matrix);
        this.dashes.setColorAt(slot, this.tint.copy(this.paper).lerp(this.blue, visibility));
      }
    });
    this.dashes.instanceMatrix.needsUpdate = true;
    this.dashes.instanceColor!.needsUpdate = true;
  }
}
