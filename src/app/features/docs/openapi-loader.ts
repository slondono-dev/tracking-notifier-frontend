import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { parse } from 'yaml';
import { SKIP_LOG } from '../../core/api/exchange-log';
import { ApiSpec, toApiSpec } from './openapi';

export const SPEC_URL = 'openapi.yaml';

@Injectable({ providedIn: 'root' })
export class OpenApiLoader {
  private readonly http = inject(HttpClient);

  async load(): Promise<ApiSpec> {
    const text = await firstValueFrom(
      this.http.get(SPEC_URL, {
        responseType: 'text',
        context: new HttpContext().set(SKIP_LOG, true),
      }),
    );
    return toApiSpec(parse(text));
  }
}
