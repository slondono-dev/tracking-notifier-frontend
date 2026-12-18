import { Component, input } from '@angular/core';
import { Operation } from './openapi';
import { SchemaView } from './schema-view';
import { TryIt } from './try-it';

@Component({
  selector: 'tn-operation-view',
  imports: [SchemaView, TryIt],
  templateUrl: './operation-view.html',
  styleUrl: './operation-view.css',
})
export class OperationView {
  readonly operation = input.required<Operation>();
}
