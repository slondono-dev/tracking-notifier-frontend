import { HttpClient, HttpContext } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { parse } from 'yaml';
import { environment } from '../../../environments/environment';
import { SKIP_LOG } from '../../core/api/exchange-log';
import { ApiSpec, toApiSpec } from './openapi';

export const SPEC_URL = 'openapi.yaml';

@Injectable({ providedIn: 'root' })
export class OpenApiLoader {
  private readonly http = inject(HttpClient);

  // The spec is shipped with the page; its server is swapped for the API this build talks to,
  // both on screen and in the downloadable copy.
  async load(): Promise<ApiSpec & { downloadUrl: string }> {
    const text = await firstValueFrom(
      this.http.get(SPEC_URL, {
        responseType: 'text',
        context: new HttpContext().set(SKIP_LOG, true),
      }),
    );
    const published = text.replace(
      /(servers:\s*\n\s*- url:\s*)\S+/,
      `$1${environment.publicApiUrl}`,
    );
    const downloadUrl = URL.createObjectURL(new Blob([published], { type: 'application/yaml' }));
    return { ...toApiSpec(parse(published)), downloadUrl };
  }
}
