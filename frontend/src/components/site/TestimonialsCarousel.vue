<template>
  <!-- Sage testimonial carousel: 2 per view on md+, 1 on mobile; slides by one; dots per review (as the reference) -->
  <section :class="bgClass">
    <div class="mx-auto w-full max-w-site px-[4%] pb-[6%] pt-[6%]">
      <div class="relative">
        <button class="absolute left-0 top-1/2 z-10 -translate-y-1/2 text-coral transition-opacity hover:opacity-70 md:left-2" aria-label="Previous testimonials" @click="prevSlide">
          <svg class="h-9 w-9 md:h-10 md:w-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 19l-7-7 7-7"/></svg>
        </button>
        <button class="absolute right-0 top-1/2 z-10 -translate-y-1/2 text-coral transition-opacity hover:opacity-70 md:right-2" aria-label="Next testimonials" @click="nextSlide">
          <svg class="h-9 w-9 md:h-10 md:w-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
        </button>

        <div class="overflow-hidden px-8 md:px-10" @mouseenter="paused = true" @mouseleave="paused = false">
          <transition name="fade" mode="out-in">
            <div :key="page" class="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-6">
              <figure v-for="r in visibleReviews" :key="r.id || r.authorName" class="text-center">
                <blockquote class="font-raleway text-[16px] font-semibold italic leading-[1.55] text-ink md:text-[18px]">
                  “{{ (r.comment || '').replace(/^[“”"]+|[“”"]+$/g, '') }}”
                </blockquote>
                <figcaption class="mt-3 font-raleway text-[16px] font-normal not-italic text-ink md:text-[18px]">{{ r.authorName }}</figcaption>
              </figure>
            </div>
          </transition>
        </div>

        <div class="mt-10 flex items-center justify-center gap-[9px] md:mt-16" role="tablist" aria-label="Testimonial pages">
          <button
            v-for="(p, i) in pages"
            :key="i"
            class="h-[10px] w-[10px] rounded-full transition-colors duration-300"
            :class="i === page ? 'bg-black' : 'bg-black/25 hover:bg-black/40'"
            :aria-label="`Go to testimonials page ${i + 1}`"
            :aria-selected="i === page"
            role="tab"
            @click="goToPage(i)"
          ></button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';

defineProps({ bgClass: { type: String, default: 'bg-sage/50' } });

const site = useSiteStore();
const page = ref(0);
const paused = ref(false);
let timer = null;

const fallbackReviews = [
  { authorName: 'Priya Mehta', comment: 'I walked in nervous about a big colour change and walked out feeling like the best version of myself. The balayage is soft, grown-out and exactly what I asked for.' },
  { authorName: 'Sneha Trivedi', comment: 'Anaya took the time to actually understand my hair history before touching a single strand. Three months later my colour is still gorgeous.' },
  { authorName: 'Kavita Nair', comment: 'Booked a hair spa and blow-dry before my sister’s wedding and the whole experience was lovely — warm welcome, zero rush.' },
  { authorName: 'Dhruvi Patel', comment: 'The first salon where the stylist listened to everything I said. Meera nailed my curtain bangs and the cut has grown out beautifully.' },
  { authorName: 'Rohan Bhatt', comment: 'Clean, stylish and genuinely friendly. Kian gave me the best scissor cut I’ve had — sharp, easy to style at home.' },
];

const reviews = computed(() => (site.reviews?.length ? site.reviews : fallbackReviews));
const perPage = ref(2);
const updatePerPage = () => { if (typeof window !== 'undefined') perPage.value = window.innerWidth >= 768 ? 2 : 1; };
const pages = computed(() => Math.max(reviews.value.length, 1));
const visibleReviews = computed(() => {
  const list = reviews.value; const n = list.length;
  if (!n) return [];
  const out = [];
  for (let i = 0; i < perPage.value && i < n; i++) out.push(list[(page.value + i) % n]);
  return out;
});
const nextSlide = () => { page.value = (page.value + 1) % pages.value; restart(); };
const prevSlide = () => { page.value = (page.value - 1 + pages.value) % pages.value; restart(); };
const goToPage = (i) => { page.value = i; restart(); };
function restart() { clearInterval(timer); timer = setInterval(() => { if (!paused.value) page.value = (page.value + 1) % pages.value; }, 5000); }

onMounted(() => { updatePerPage(); window.addEventListener('resize', updatePerPage); restart(); });
onBeforeUnmount(() => { clearInterval(timer); window.removeEventListener('resize', updatePerPage); });
</script>
