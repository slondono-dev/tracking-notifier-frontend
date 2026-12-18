import { Component, computed, input } from '@angular/core';
import { Schema } from './openapi';

@Component({
  selector: 'tn-schema-view',
  template: `
    <ul>
      @for (field of fields(); track field.name) {
        <li>
          <code class="name">{{ field.name }}</code>
          <span class="type">{{ field.type }}</span>
          @if (field.required) {
            <span class="required">obligatorio</span>
          }
          @if (field.rules) {
            <code class="rules">{{ field.rules }}</code>
          }
          @if (field.nested; as nested) {
            <tn-schema-view [schema]="nested" />
          }
        </li>
      }
    </ul>
  `,
  styles: `
    li {
      padding: 0.45rem 0;
    }

    li + li {
      border-top: 1px solid var(--line);
    }

    .name {
      margin-right: 0.6rem;
      font-size: 0.9375rem;
      font-weight: 700;
    }

    .type,
    .required {
      color: var(--muted);
      font-size: 0.875rem;
    }

    .required {
      margin-left: 0.6rem;
      color: var(--blue);
    }

    .rules {
      display: block;
      color: var(--muted);
      overflow-wrap: anywhere;
    }

    tn-schema-view {
      display: block;
      margin-top: 0.4rem;
      padding-left: 1.1rem;
    }
  `,
})
export class SchemaView {
  readonly schema = input.required<Schema>();

  protected readonly fields = computed(() => {
    const { properties = {}, required = [] } = this.schema();
    return Object.entries(properties).map(([name, property]) => {
      const nested = property.items ?? property;
      return {
        name,
        type: [property.type ?? 'cualquier valor', property.format].filter(Boolean).join(', '),
        required: required.includes(name),
        rules:
          property.enum?.join(' | ') ??
          property.pattern ??
          (property.maxLength ? `máximo ${property.maxLength} caracteres` : ''),
        nested: nested.properties ? nested : null,
      };
    });
  });
}
