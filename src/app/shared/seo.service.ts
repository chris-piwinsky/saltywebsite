import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

const SITE = 'https://www.thesaltycurmudgeons.com';
const SHOW = 'The Salty Curmudgeons';

/** Sets what search engines and link previews show for the current page. */
@Injectable({ providedIn: 'root' })
export class Seo {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);

  /** Leave out `path` for pages that should not appear in search results. */
  set(page: { title?: string; description: string; path?: string }): void {
    const title = page.title ? `${page.title} | ${SHOW}` : SHOW;
    this.title.setTitle(title);

    const tags: Record<string, string> = {
      'og:site_name': SHOW,
      'og:type': 'website',
      'og:title': title,
      'og:description': page.description,
      'og:image': `${SITE}/images/share.jpg`,
    };
    for (const [property, content] of Object.entries(tags)) this.meta.updateTag({ property, content });
    this.meta.updateTag({ name: 'description', content: page.description });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });

    let canonical = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (page.path === undefined) {
      canonical?.remove();
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
      return;
    }

    if (!canonical) {
      canonical = this.document.createElement('link');
      canonical.rel = 'canonical';
      this.document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', SITE + page.path);
    this.meta.updateTag({ property: 'og:url', content: SITE + page.path });
    this.meta.removeTag('name="robots"');
  }
}
