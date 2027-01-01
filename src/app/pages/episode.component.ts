import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Episodes } from '../episodes/episodes.service';
import { Seo } from '../shared/seo.service';
import { NotFound } from './not-found.component';

@Component({
  selector: 'app-episode',
  imports: [NotFound, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './episode.html',
  styleUrl: './episode.scss',
})
export class EpisodePage {
  private readonly episodes = inject(Episodes);

  /** From the route. */
  readonly slug = input.required<string>();

  protected readonly episode = computed(() => this.episodes.find(this.slug()));
  private readonly index = computed(() => this.episodes.all.findIndex((e) => e.slug === this.slug()));
  protected readonly newer = computed(() => this.episodes.all[this.index() - 1]);
  protected readonly older = computed(() => this.episodes.all[this.index() + 1]);

  constructor() {
    const seo = inject(Seo);
    effect(() => {
      const episode = this.episode();
      if (!episode) return;
      const notes = episode.notes.join(' ');
      seo.set({
        title: episode.title,
        description: notes.length > 160 ? `${notes.slice(0, 157).trimEnd()}...` : notes || episode.label,
        path: `/episodes/${episode.slug}/`,
      });
    });
  }
}
