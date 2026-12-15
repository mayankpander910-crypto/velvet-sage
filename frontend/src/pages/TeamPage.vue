<template>
  <div>
    <PageHero
      title="Meet The Team"
      subtitle="To book with one of our talented stylists, simply choose their name during online booking — or select “No Preference” and we’ll match you with the right artist for your hair."
      image="/images/hero-team.jpg"
      image-alt="Members of the Velvet & Sage team"
      priority
    />

    <section class="bg-white">
      <div class="mx-auto w-full max-w-site px-[4%] pb-12 pt-10 md:pb-20 md:pt-14">
        <!-- Skeleton while loading -->
        <div v-if="loading" class="space-y-14" aria-hidden="true">
          <div v-for="i in 3" :key="i" class="flex animate-pulse flex-col gap-6 md:flex-row">
            <div class="h-[330px] w-full rounded-[24px] bg-black/5 md:w-[30%]"></div>
            <div class="flex-1 space-y-3">
              <div class="h-14 w-2/3 rounded bg-black/5"></div>
              <div class="h-4 w-full rounded bg-black/5"></div>
              <div class="h-4 w-11/12 rounded bg-black/5"></div>
            </div>
          </div>
        </div>

        <!-- Staff rows -->
        <div v-else class="space-y-12 md:space-y-16">
          <article
            v-for="(member, i) in staff"
            :key="member.id"
            class="flex flex-col gap-6 md:flex-row md:gap-8"
            v-reveal
          >
            <!-- Photo (reference: rounded-3xl corners) -->
            <div class="w-full md:w-[29%] md:shrink-0">
              <div class="overflow-hidden rounded-[24px] bg-[#efeae4]">
                <img
                  :src="member.photoUrl || '/images/staff-anaya.jpg'"
                  :alt="`${member.name} — ${member.title}`"
                  class="aspect-[5/6] w-full object-cover object-top transition-transform duration-700 hover:scale-[1.03]"
                  loading="lazy" width="600" height="720"
                />
              </div>
            </div>

            <!-- Name bar + bio -->
            <div class="min-w-0 flex-1">
              <header class="px-5 py-4" :class="i % 2 === 0 ? 'bg-peach/60' : 'bg-sage/30'">
                <h2 class="font-nixie text-[19px] font-semibold uppercase tracking-[0.01em] text-ink">{{ member.name }}</h2>
                <p class="mt-1 font-nixie text-[17px] font-normal text-ink/90">{{ member.title }}</p>
              </header>
              <div class="px-5 py-5">
                <p class="p-body leading-[1.65]">{{ member.bio }}</p>
                <div class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-raleway text-[13.5px] text-ink/75">
                  <span class="font-semibold uppercase tracking-[0.05em] text-ink/60">Works</span>
                  <span>{{ workingDays(member.workingDays) }}</span>
                </div>
                <div class="mt-5 flex flex-wrap gap-3">
                  <router-link :to="{ path: '/book', query: { staff: member.id } }" class="btn-primary !px-5 !py-2.5 !text-[12px]">Book with {{ firstName(member.name) }}</router-link>
                </div>
              </div>
            </div>
          </article>

          <!-- Empty state -->
          <div v-if="staff.length === 0" class="py-16 text-center">
            <p class="font-nixie text-[20px] text-ink">Team profiles are on their way</p>
            <p class="mt-2 font-raleway text-ink/80">Call us and we’ll happily match you with the right stylist.</p>
          </div>
        </div>
      </div>
    </section>

    <TestimonialsCarousel />
    <InstaStrip />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';
import { useSeo } from '@/composables/useSeo.js';
import PageHero from '@/components/site/PageHero.vue';
import TestimonialsCarousel from '@/components/site/TestimonialsCarousel.vue';
import InstaStrip from '@/components/site/InstaStrip.vue';

const site = useSiteStore();
const staff = computed(() => site.staff || []);
const loading = computed(() => site.loading && !site.loaded);

const firstName = (n) => String(n || '').split(' ')[0];
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function workingDays(days) {
  if (!days?.length) return 'By appointment';
  const sorted = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  return sorted.map((d) => DAY[d]).join(', ');
}

useSeo({
  title: 'Meet The Team — Velvet & Sage Hair Studio, Vadodara',
  description: 'Meet the stylists and colourists behind Velvet & Sage Hair Studio — their specialties, working days and how to book directly with your favourite.',
});
</script>
