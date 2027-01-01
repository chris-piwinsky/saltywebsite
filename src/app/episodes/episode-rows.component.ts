import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Episode } from './episodes.service';

@Component({
  selector: 'app-episode-rows',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul>
      @for (episode of episodes(); track episode.slug) {
        <li>
          <a [routerLink]="['/episodes', episode.slug]">{{ episode.title }}</a>
          <p>
            <span>{{ episode.label }}</span>
            <time [attr.datetime]="episode.isoDate">{{ episode.date }}</time>
            <span>{{ episode.duration }}</span>
          </p>
        </li>
      }
    </ul>
  `,
  styleUrl: './episode-rows.scss',
})
export class EpisodeRows {
  readonly episodes = input.required<readonly Episode[]>();
}
