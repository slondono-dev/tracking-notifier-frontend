import { Component, effect, ElementRef, model, signal, viewChild } from '@angular/core';
import { CopyButton } from '../../shared/copy-button';
import { ShortIdPipe } from '../../shared/short-id';

@Component({
  selector: 'tn-event-id-field',
  imports: [CopyButton, ShortIdPipe],
  template: `
    <span class="label" id="event-id-label">eventId</span>
    <div class="chip" role="group" aria-labelledby="event-id-label">
      @if (editing()) {
        <input
          #editor
          name="eventId"
          aria-labelledby="event-id-label"
          spellcheck="false"
          autocomplete="off"
          [value]="value()"
          (input)="value.set(editor.value.trim())"
          (blur)="editing.set(false)"
          (keydown.enter)="$event.preventDefault(); editing.set(false)"
        />
      } @else {
        <button type="button" class="value" title="Editar eventId" (click)="editing.set(true)">
          <code>{{ value() | shortId }}</code>
        </button>
      }
      <tn-copy-button [value]="value()" label="Copiar eventId" />
      <button
        type="button"
        class="icon"
        title="Nuevo eventId"
        aria-label="Nuevo eventId"
        (click)="renew()"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" />
        </svg>
      </button>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 0.35rem;
    }

    .label {
      color: var(--muted);
      font-size: 0.8125rem;
      font-weight: 600;
    }

    .chip {
      display: flex;
      align-items: center;
      gap: 0.15rem;
      min-height: 46px;
      padding: 0 0.3rem 0 0.2rem;
      border: 1px solid #b9bcd2;
      border-radius: 10px;
      background: var(--raised);
    }

    .value {
      flex: 1;
      justify-content: flex-start;
      min-height: 38px;
      padding: 0 0.65rem;
      border: 0;
      border-radius: 7px;
      text-align: left;
    }

    .value:hover:not(:disabled) {
      background: var(--lavender);
    }

    code {
      font-size: 0.875rem;
    }

    input {
      flex: 1;
      min-height: 38px;
      padding: 0 0.65rem;
      border: 0;
      font-family: var(--mono);
      font-size: 0.8125rem;
    }

    .icon {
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
export class EventIdField {
  readonly value = model.required<string>();

  protected readonly editing = signal(false);
  private readonly editor = viewChild<ElementRef<HTMLInputElement>>('editor');

  constructor() {
    effect(() => {
      const editor = this.editor()?.nativeElement;
      editor?.focus();
      editor?.select();
    });
  }

  protected renew(): void {
    this.value.set(crypto.randomUUID());
  }
}
