import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Seo } from '../shared/seo.service';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-title">
      <div class="wrap">
        <h1>This page isn’t here</h1>
        <p>The address may be wrong, or the page may have moved.</p>
      </div>
    </div>
    <p class="wrap"><a routerLink="/episodes">See all episodes</a></p>
  `,
  styles: `
    p.wrap {
      margin-top: 2rem;
      font-size: 1.2rem;
      font-weight: 700;
    }
  `,
})
export class NotFound {
  constructor() {
    inject(Seo).set({ title: 'Page not found', description: 'This page isn’t here.' });
  }
}
