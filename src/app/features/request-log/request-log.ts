import { JsonPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ExchangeLog } from '../../core/api/exchange-log';

@Component({
  selector: 'tn-request-log',
  imports: [JsonPipe],
  templateUrl: './request-log.html',
  styleUrl: './request-log.css',
})
export class RequestLog {
  protected readonly log = inject(ExchangeLog);
}
