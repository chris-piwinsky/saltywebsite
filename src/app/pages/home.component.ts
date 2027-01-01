import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EpisodeRows } from '../episodes/episode-rows.component';
import { Episodes } from '../episodes/episodes.service';
import { LISTEN_LINKS } from '../shared/links';
import { Seo } from '../shared/seo.service';

@Component({
  selector: 'app-home',
  imports: [EpisodeRows, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly episodes = inject(Episodes);

  protected readonly count = this.episodes.all.length;
  protected readonly latest = this.episodes.latest;
  protected readonly recent = this.episodes.all.slice(1, 6);
  protected readonly apps = LISTEN_LINKS.slice(0, 4);

  constructor() {
    inject(Seo).set({
      description:
        'Three curmudgeons share their wisdom and thoughts on culture, lifestyle, current events, and sports. Listen to every episode of the podcast.',
      path: '/',
    });
  }
}
