import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EpisodeRows } from '../episodes/episode-rows.component';
import { Episodes } from '../episodes/episodes.service';
import { Seo } from '../shared/seo.service';

@Component({
  selector: 'app-episode-list',
  imports: [EpisodeRows],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-title">
      <div class="wrap">
        <h1>Episodes</h1>
        <p>All {{ count }} episodes, newest first.</p>
      </div>
    </div>
    <div class="wrap">
      @for (group of years; track group.year) {
        <section [attr.aria-labelledby]="'year-' + group.year">
          <h2 [id]="'year-' + group.year">{{ group.year }}</h2>
          <app-episode-rows [episodes]="group.episodes" />
        </section>
      }
    </div>
  `,
  styles: `
    section {
      margin-top: clamp(2rem, 5vw, 3.5rem);
    }

    @media (min-width: 820px) {
      section {
        display: grid;
        grid-template-columns: 11rem 1fr;
      }

      h2 {
        position: sticky;
        top: 1rem;
        align-self: start;
        padding-top: 1rem;
      }
    }
  `,
})
export class EpisodeList {
  private readonly episodes = inject(Episodes);

  protected readonly count = this.episodes.all.length;
  protected readonly years = this.episodes.byYear;

  constructor() {
    inject(Seo).set({
      title: 'Episodes',
      description: `Listen to all ${this.count} episodes of The Salty Curmudgeons podcast.`,
      path: '/episodes/',
    });
  }
}
