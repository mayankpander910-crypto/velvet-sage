<template>
  <div>
    <PageHero
      title="Our Gallery"
      subtitle="Our team of stylists &amp; colourists love showcasing the transformations they create — from stylish cuts to statement colour and occasion hair."
      image="/images/hero-gallery.jpg"
      image-alt="Soft blonde bridal updo created at Velvet & Sage"
      priority
    />

    <section class="bg-white">
      <div class="mx-auto w-full max-w-site px-[4%] pb-10 pt-10 md:pb-16 md:pt-12">
        <!-- Filters -->
        <div class="flex flex-wrap items-center gap-2">
          <button
            class="rounded-full border px-4 py-1.5 font-raleway text-[13px] font-semibold uppercase tracking-[0.06em] transition-colors"
            :class="active === 'All' ? 'border-taupe bg-peach/40 text-charcoal' : 'border-black/10 text-ink hover:border-taupe hover:bg-peach/20'"
            @click="active = 'All'"
          >All</button>
          <button
            v-for="c in categories" :key="c"
            class="rounded-full border px-4 py-1.5 font-raleway text-[13px] font-semibold uppercase tracking-[0.06em] transition-colors"
            :class="active === c ? 'border-taupe bg-peach/40 text-charcoal' : 'border-black/10 text-ink hover:border-taupe hover:bg-peach/20'"
            @click="active = c"
          >{{ c }}</button>
        </div>

        <!-- Skeleton -->
        <div v-if="loading" class="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4" aria-hidden="true">
          <div v-for="i in 8" :key="i" class="aspect-[5/6] animate-pulse rounded-[6px] bg-black/5"></div>
        </div>

        <!-- Grid -->
        <div v-else-if="filtered.length" class="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          <button
            v-for="(img, i) in visible"
            :key="img.id || img.url"
            class="group relative block overflow-hidden rounded-[6px] bg-[#efeae4]"
            :aria-label="`Open image: ${img.alt || 'Gallery image'}`"
            @click="openLightbox(i, filtered)"
            v-reveal="{ delay: (i % 4) * 50 }"
          >
            <img
              :src="img.url"
              :alt="img.alt || 'Salon work'"
              class="aspect-[5/6] w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
              loading="lazy" width="700" height="840"
            />
            <span class="absolute inset-0 flex items-end bg-gradient-to-t from-black/35 via-black/0 to-black/0 p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <span class="font-raleway text-[12.5px] uppercase tracking-[0.08em] text-white">{{ img.category || 'View' }}</span>
            </span>
          </button>
        </div>

        <!-- Empty -->
        <div v-else class="py-16 text-center">
          <p class="font-nixie text-[20px] text-ink">No images in this category yet</p>
        </div>

        <!-- Load more (reference has a centred charcoal button) -->
        <div v-if="visible.length < filtered.length" class="mt-10 text-center">
          <button class="btn-primary" @click="shown += 8">Load More</button>
        </div>
      </div>
    </section>

    <InstaStrip />

    <!-- Lightbox -->
    <teleport to="body">
      <transition enter-active-class="transition duration-200" enter-from-class="opacity-0" leave-active-class="transition duration-150" leave-to-class="opacity-0">
        <div v-if="lightbox.open" class="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true" aria-label="Gallery image viewer" @click.self="close">
          <button class="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close viewer" @click="close">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg>
          </button>
          <button class="absolute left-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 md:left-6" aria-label="Previous image" @click="step(-1)">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M15 19l-7-7 7-7"/></svg>
          </button>
          <button class="absolute right-3 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 md:right-6" aria-label="Next image" @click="step(1)">
            <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 5l7 7-7 7"/></svg>
          </button>
          <figure class="max-h-full" @click.stop>
            <img :src="lightbox.items[lightbox.index]?.url" :alt="lightbox.items[lightbox.index]?.alt || 'Salon work'" class="max-h-[82vh] max-w-[92vw] rounded-[4px] object-contain" />
            <figcaption class="mt-3 text-center font-raleway text-[13.5px] text-white/85">
              {{ lightbox.items[lightbox.index]?.alt }} · {{ lightbox.index + 1 }} / {{ lightbox.items.length }}
            </figcaption>
          </figure>
        </div>
      </transition>
    </teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';
import { useSeo } from '@/composables/useSeo.js';
import PageHero from '@/components/site/PageHero.vue';
import InstaStrip from '@/components/site/InstaStrip.vue';

const site = useSiteStore();
const loading = computed(() => site.loading && !site.loaded);
const active = ref('All');
const shown = ref(8);
const lightbox = ref({ open: false, items: [], index: 0 });

const allImages = computed(() => site.gallery || []);
const categories = computed(() => [...new Set(allImages.value.map((g) => g.category).filter(Boolean))]);
const filtered = computed(() => (active.value === 'All' ? allImages.value : allImages.value.filter((g) => g.category === active.value)));
const visible = computed(() => filtered.value.slice(0, shown.value));

watch(active, () => { shown.value = 8; });

function openLightbox(i, items) {
  lightbox.value = { open: true, items: items.slice(0, shown.value), index: i };
}
function close() { lightbox.value.open = false; }
function step(dir) {
  const n = lightbox.value.items.length;
  lightbox.value.index = (lightbox.value.index + dir + n) % n;
}
function onKey(e) {
  if (!lightbox.value.open) return;
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowRight') step(1);
  if (e.key === 'ArrowLeft') step(-1);
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

useSeo({
  title: 'Gallery — Velvet & Sage Hair Studio, Vadodara',
  description: 'Browse transformations from Velvet & Sage Hair Studio — balayage, lived-in blondes, precision cuts, glossy blowouts, occasion hair and salon moments.',
});
</script>
