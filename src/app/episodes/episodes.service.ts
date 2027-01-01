import { Injectable } from '@angular/core';
// Generated from the podcast feed by scripts/fetch-episodes.mjs.
import data from './episodes.json';

export interface Episode {
  slug: string;
  label: string;
  title: string;
  year: number;
  isoDate: string;
  date: string;
  duration: string;
  audio: string;
  notes: string[];
}

@Injectable({ providedIn: 'root' })
export class Episodes {
  /** Newest first. */
  readonly all: readonly Episode[] = data;
  readonly latest = this.all[0];

  readonly byYear = [...new Set(this.all.map((episode) => episode.year))].map((year) => ({
    year,
    episodes: this.all.filter((episode) => episode.year === year),
  }));

  find(slug: string): Episode | undefined {
    return this.all.find((episode) => episode.slug === slug);
  }
}
