import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { SHIPMENT_STATUS_INFO } from '../../shared/status-info';
import { ShipmentStore } from '../tracking/shipment-store';
import type { DecorScene } from './scene/decor-scene';

@Component({
  selector: 'tn-decor',
  template: `<canvas #canvas aria-hidden="true" [class.ready]="ready()"></canvas>`,
  styles: `
    canvas {
      position: fixed;
      inset: 0;
      z-index: -1;
      width: 100vw;
      height: 100dvh;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.6s ease-out;
    }

    canvas.ready {
      opacity: var(--ghost, 1);
    }
  `,
})
export class Decor {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly store = inject(ShipmentStore);
  private readonly scene = signal<DecorScene | null>(null);
  private destroyed = false;

  protected readonly ready = signal(false);

  constructor() {
    afterNextRender(() => this.load());
    effect(() => {
      const status = this.store.shipment()?.currentStatus;
      this.scene()?.setAccent(status ? SHIPMENT_STATUS_INFO[status].color : null);
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.scene()?.dispose();
    });
  }

  private hideLoader(): void {
    // Two frames so the first rendered frame is on screen before the loader fades.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.documentElement.classList.add('loaded');
        setTimeout(() => document.getElementById('loader')?.remove(), 900);
      }),
    );
  }

  private async load(): Promise<void> {
    try {
      const [{ DecorScene }] = await Promise.all([
        import('./scene/decor-scene'),
        document.fonts.load('500 22px "JetBrains Mono Variable"'),
        document.fonts.load('italic 800 128px "Sora Variable"'),
      ]);
      if (this.destroyed) {
        return;
      }
      const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const scene = new DecorScene(this.canvas().nativeElement, reducedMotion);
      this.scene.set(scene);
      await scene.start();
      this.ready.set(true);
    } catch (error) {
      console.warn('3D decoration unavailable', error);
    } finally {
      this.hideLoader();
    }
  }
}
