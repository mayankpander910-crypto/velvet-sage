import { onMounted, onBeforeUnmount } from 'vue';

/**
 * Scroll-reveal directive helper.
 * Usage: <div v-reveal> or <div v-reveal="{ delay: 150 }">
 * Adds .reveal then .is-visible when the element scrolls into view.
 */
let observer = null;
const callbacks = new WeakMap();

function ensureObserver() {
  if (observer) return observer;
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const cb = callbacks.get(entry.target);
          if (cb) cb(entry.target);
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
  );
  return observer;
}

export const revealDirective = {
  mounted(el, binding) {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return;
    el.classList.add('reveal');
    const delay = binding.value?.delay ?? 0;
    if (delay) el.style.transitionDelay = `${delay}ms`;
    callbacks.set(el, (node) => node.classList.add('is-visible'));
    ensureObserver().observe(el);
  },
  unmounted(el) {
    if (observer) observer.unobserve(el);
  },
};

/** Composable variant for cases where a directive isn't convenient */
export function useRevealOnMount() {
  onMounted(() => {});
  onBeforeUnmount(() => {});
}
