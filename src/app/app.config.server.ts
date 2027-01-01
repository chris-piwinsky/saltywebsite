import { ApplicationConfig, inject, mergeApplicationConfig } from '@angular/core';
import { RenderMode, ServerRoute, provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { Episodes } from './episodes/episodes.service';

const serverRoutes: ServerRoute[] = [
  {
    path: 'episodes/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => inject(Episodes).all.map(({ slug }) => ({ slug })),
  },
  { path: '**', renderMode: RenderMode.Prerender },
];

export const serverConfig: ApplicationConfig = mergeApplicationConfig(appConfig, {
  providers: [provideServerRendering(withRoutes(serverRoutes))],
});
