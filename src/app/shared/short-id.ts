import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'shortId' })
export class ShortIdPipe implements PipeTransform {
  transform(value: string): string {
    return value.length > 13 ? `${value.slice(0, 8)}…${value.slice(-4)}` : value;
  }
}
