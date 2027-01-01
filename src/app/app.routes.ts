import { Routes } from '@angular/router';
import { About } from './pages/about.component';
import { EpisodeList } from './pages/episode-list.component';
import { EpisodePage } from './pages/episode.component';
import { Home } from './pages/home.component';
import { Listen } from './pages/listen.component';
import { NotFound } from './pages/not-found.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: Home },
  { path: 'episodes', component: EpisodeList },
  { path: 'episodes/:slug', component: EpisodePage },
  { path: 'about', component: About },
  { path: 'platforms', component: Listen },
  // Built as 404.html, which GitHub Pages shows for unknown addresses.
  { path: '404', component: NotFound },
  { path: '**', component: NotFound },
];
