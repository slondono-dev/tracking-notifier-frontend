import { Component, inject } from '@angular/core';
import { SectionHeading } from '../../shared/section-heading';
import { TRIALS } from './trials';
import { TrialsStore } from './trials-store';

@Component({
  selector: 'tn-trials-section',
  imports: [SectionHeading],
  templateUrl: './trials-section.html',
  styleUrl: './trials-section.css',
})
export class TrialsSection {
  protected readonly store = inject(TrialsStore);
  protected readonly trials = TRIALS;
}
