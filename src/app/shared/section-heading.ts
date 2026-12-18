import { Component, input } from '@angular/core';

@Component({
  selector: 'tn-section-heading',
  template: `
    <p class="eyebrow">{{ index() }} · {{ eyebrow() }}</p>
    <h2>{{ title() }}</h2>
    <ng-content />
  `,
  styles: `
    :host {
      display: grid;
      gap: 0.6rem;
      margin-bottom: 2rem;
    }

    h2 {
      max-width: 22ch;
      font-size: clamp(1.9rem, 3.6vw, 3rem);
      font-weight: 700;
      line-height: 1.08;
      letter-spacing: -0.035em;
      text-wrap: balance;
    }
  `,
})
export class SectionHeading {
  readonly index = input.required<string>();
  readonly eyebrow = input.required<string>();
  readonly title = input.required<string>();
}
