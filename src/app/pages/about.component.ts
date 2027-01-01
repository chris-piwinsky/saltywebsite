import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Seo } from '../shared/seo.service';

@Component({
  selector: 'app-about',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './about.html',
  styleUrl: './about.scss',
})
export class About {
  constructor() {
    inject(Seo).set({
      title: 'The Curmudgeons',
      description: 'Meet Riptide, Blaze, and KillJoy, the three hosts of The Salty Curmudgeons podcast.',
      path: '/about/',
    });
  }
}
