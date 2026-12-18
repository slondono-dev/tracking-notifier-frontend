import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'tn-copy-button',
  template: `
    <button type="button" [attr.aria-label]="label()" [title]="label()" (click)="copy()">
      @if (copied()) {
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" /></svg>
      } @else {
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <rect x="5" y="5" width="8" height="8" rx="1.5" />
          <path d="M3 10.5V4a1 1 0 0 1 1-1h6.5" />
        </svg>
      }
    </button>
  `,
  styles: `
    button {
      display: grid;
      place-items: center;
      width: 34px;
      min-height: 34px;
      padding: 0;
      border-color: transparent;
      background: transparent;
    }

    svg {
      width: 16px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class CopyButton {
  readonly value = input.required<string>();
  readonly label = input('Copiar');

  protected readonly copied = signal(false);

  protected async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.value());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 1200);
  }
}
