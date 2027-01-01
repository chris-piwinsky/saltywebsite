import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LISTEN_LINKS } from '../shared/links';
import { Seo } from '../shared/seo.service';

@Component({
  selector: 'app-listen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-title">
      <div class="wrap">
        <h1>Listen in your podcast app</h1>
        <p>Follow the show to get new episodes when they come out.</p>
      </div>
    </div>
    <ul class="wrap">
      @for (link of links; track link.name) {
        <li><a [href]="link.url">{{ link.name }}</a></li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr));
      gap: 0 2.5rem;
      margin-block: 1.5rem 0;
      list-style: none;
    }

    a {
      display: block;
      padding-block: 1.1rem;
      border-bottom: 1px solid var(--rule);
      color: var(--ink);
      font-size: 1.2rem;
      font-weight: 700;

      &:hover {
        color: var(--red);
      }
    }
  `,
})
export class Listen {
  protected readonly links = LISTEN_LINKS;

  constructor() {
    inject(Seo).set({
      title: 'Listen',
      description: 'Find The Salty Curmudgeons on Apple Podcasts, Spotify, Amazon Music, iHeartRadio, and more.',
      path: '/platforms/',
    });
  }
}
