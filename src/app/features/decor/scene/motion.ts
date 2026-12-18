export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;

export const easeOutQuint = (t: number): number => 1 - (1 - t) ** 5;

export const clamp01 = (value: number): number => Math.min(Math.max(value, 0), 1);

export class Spring {
  velocity = 0;

  constructor(
    public value: number,
    private readonly omega: number,
  ) {}

  step(target: number, delta: number): number {
    const acceleration =
      this.omega * this.omega * (target - this.value) - 2 * this.omega * this.velocity;
    this.velocity += acceleration * delta;
    this.value += this.velocity * delta;
    return this.value;
  }
}
