import { watchEffect } from 'vue';

/**
 * Per-page SEO: sets <title>, meta description and og:title/description.
 * Call inside a page component: useSeo({ title, description }).
 */
export function useSeo({ title, description, image }) {
  watchEffect(() => {
    if (typeof document === 'undefined') return;
    if (title) document.title = title;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    if (image) setMeta('property', 'og:image', image);
  });
}

function setMeta(attr, key, content) {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}
