import { Component, inject, resource } from '@angular/core';
import { SectionHeading } from '../../shared/section-heading';
import { OpenApiLoader, SPEC_URL } from './openapi-loader';
import { OperationView } from './operation-view';

@Component({
  selector: 'tn-docs-section',
  imports: [OperationView, SectionHeading],
  template: `
    @if (spec.error()) {
      <p class="failure">No se pudo leer openapi.yaml.</p>
    } @else if (spec.hasValue()) {
      @let api = spec.value();
      <tn-section-heading
        index="05"
        eyebrow="API · OpenAPI {{ api.version }}"
        title="Cada método, listo para probar."
      >
        <p class="meta">
          <code>{{ api.server }}</code>
          <a [href]="specUrl" download>openapi.yaml</a>
        </p>
      </tn-section-heading>
      <div class="glass operations">
        @for (operation of api.operations; track operation.id) {
          <details [id]="operation.id" [attr.name]="'operations'">
            <summary>
              <b [attr.data-method]="operation.method">{{ operation.method }}</b>
              <code>
                @for (part of operation.path.split('/'); track $index) {
                  <span>{{ $first ? part : '/' + part }}</span><wbr />
                }
              </code>
              <span lang="en">{{ operation.summary }}</span>
            </summary>
            <tn-operation-view [operation]="operation" />
          </details>
        }
      </div>
    }
  `,
  styles: `
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 0.4rem 1.25rem;
      color: var(--muted);
    }

    .meta a {
      color: var(--blue);
      font-weight: 600;
    }

    .operations {
      padding: 0.25rem 0;
    }

    details + details {
      border-top: 1px solid var(--line);
    }

    summary {
      display: grid;
      grid-template-columns: 4.5rem minmax(0, auto) minmax(0, 1fr) 1rem;
      align-items: center;
      gap: 1rem;
      min-height: 64px;
      padding: 0 1.75rem;
      list-style: none;
      cursor: pointer;
      transition: background-color 0.15s;
    }

    summary::-webkit-details-marker {
      display: none;
    }

    summary::after {
      content: '';
      justify-self: end;
      width: 8px;
      height: 8px;
      border: solid var(--muted);
      border-width: 0 2px 2px 0;
      transform: rotate(45deg);
      transition: transform 0.2s;
    }

    details[open] > summary::after {
      transform: rotate(-135deg);
    }

    summary:hover {
      background: rgb(232 233 255 / 0.5);
    }

    b {
      justify-self: start;
      padding: 0.2rem 0.55rem;
      border-radius: 6px;
      background: var(--lavender);
      color: var(--blue);
      font-family: var(--mono);
      font-size: 0.75rem;
      font-weight: 600;
    }

    b[data-method='POST'],
    b[data-method='PUT'] {
      background: var(--navy);
      color: var(--yellow);
    }

    summary code {
      font-size: 0.9375rem;
      font-weight: 500;
      overflow-wrap: anywhere;
    }

    summary > span {
      color: var(--muted);
      font-size: 0.875rem;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    tn-operation-view {
      padding: 0.5rem 1.75rem 2rem;
    }

    @media (max-width: 700px) {
      summary {
        grid-template-columns: 4rem minmax(0, 1fr) 1rem;
        padding: 0.75rem 1.15rem;
      }

      summary > span {
        display: none;
      }

      tn-operation-view {
        padding: 0.5rem 1.15rem 1.5rem;
      }
    }
  `,
})
export class DocsSection {
  private readonly loader = inject(OpenApiLoader);

  protected readonly specUrl = SPEC_URL;
  protected readonly spec = resource({ loader: () => this.loader.load() });
}
