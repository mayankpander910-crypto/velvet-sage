<template>
  <!-- "Follow Us On Instagram" strip: five square gallery images, horizontally scrollable on mobile -->
  <section class="bg-white">
    <div class="mx-auto w-full max-w-site px-[4%] pb-[5%] pt-10 md:pt-14">
      <h2 class="text-center font-raleway text-[18px] font-semibold uppercase text-ink">Follow Us On Instagram</h2>
      <div class="no-scrollbar mt-8 flex snap-x gap-0 overflow-x-auto md:mt-10 md:grid md:grid-cols-5 md:overflow-visible">
        <a
          v-for="img in strip"
          :key="img.id || img.url"
          :href="settings?.instagramUrl || '#'"
          target="_blank" rel="noopener"
          class="group relative block w-[64%] flex-shrink-0 snap-start overflow-hidden sm:w-[42%] md:w-auto"
          :aria-label="img.alt || 'View on Instagram'"
        >
          <img :src="img.url" :alt="img.alt || 'Salon work'" class="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]" loading="lazy" width="420" height="420" />
          <span class="absolute inset-0 flex items-center justify-center bg-black/0 text-white opacity-0 transition-all duration-300 group-hover:bg-black/20 group-hover:opacity-100">
            <svg class="h-8 w-8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
          </span>
        </a>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';

const site = useSiteStore();
const settings = computed(() => site.settings);
const strip = computed(() => (site.gallery?.length ? site.gallery.slice(0, 5) : []));
</script>
