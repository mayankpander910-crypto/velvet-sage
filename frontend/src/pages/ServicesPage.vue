<template>
  <div>
    <PageHero
      title="Our Services"
      subtitle="Our mission is to create stunning hair while making every client feel confident, listened to, and cared for — all while using thoughtful, salon-grade products."
      image="/images/hero-services.jpg"
      image-alt="Stylist finishing an updo at Velvet & Sage Hair Studio"
      priority
    />

    <!-- ═══════════ Price Guide ═══════════ -->
    <section class="bg-white">
      <div class="mx-auto w-full max-w-site px-[4%] pb-4 pt-10 md:pt-[60px]">
        <h2 class="font-nixie text-[22px] font-semibold text-ink md:text-[24px]" v-reveal>Price Guide</h2>

        <!-- Helper strip -->
        <p class="p-body mt-3 max-w-[720px] text-[14px] text-ink/80 md:text-[15px]" v-reveal="{ delay: 60 }">
          Every service below is bookable online — pick your services, choose a stylist and lock in a time in under a minute. Prices are in {{ settings?.currency || 'INR' }} and include a consultation with your stylist.
        </p>

        <!-- Category price tables (reference: #FFE4CF40 tinted boxes, centred Nixie headings, pink dividers) -->
        <div class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 md:mt-10 lg:grid-cols-4 lg:gap-5" v-if="categories.length">
          <div v-for="(cat, ci) in categories" :key="cat.id" class="bg-peach/25 px-[5%] pb-[8%] pt-[7%]" v-reveal="{ delay: ci * 70 }">
            <h3 class="text-center font-nixie text-[17px] font-semibold uppercase tracking-[0.02em] text-ink lg:text-[18px]">{{ cat.name }}</h3>
            <ul class="mt-4">
              <li v-for="s in cat.services" :key="s.id" class="group">
                <router-link :to="{ path: '/book', query: { service: s.id } }" class="block py-[11px] text-center font-raleway text-[15px] text-ink transition-colors hover:text-taupe lg:text-[16px]">
                  {{ s.name }} <span class="whitespace-nowrap">- {{ money(s.price) }}</span>
                </router-link>
                <div class="h-px w-full bg-[#f4c2c299]" aria-hidden="true"></div>
              </li>
            </ul>
          </div>
        </div>

        <!-- Loading skeleton -->
        <div v-else class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
          <div v-for="i in 4" :key="i" class="animate-pulse bg-peach/20 px-[5%] pb-[8%] pt-[7%]">
            <div class="mx-auto h-4 w-1/2 rounded bg-black/10"></div>
            <div v-for="j in 6" :key="j" class="mx-auto mt-5 h-3.5 w-3/4 rounded bg-black/5"></div>
          </div>
        </div>

        <p class="mt-6 font-raleway text-[13.5px] italic text-ink/70">
          Longer or thicker hair may need extra time — your stylist will confirm the final price at your complimentary consultation.
        </p>
      </div>
    </section>

    <!-- ═══════════ Full service menu by category ═══════════ -->
    <section class="bg-white">
      <div class="mx-auto w-full max-w-site px-[4%] pb-10 pt-8 md:pb-16 md:pt-12">
        <!-- Category quick links -->
        <div class="flex flex-wrap items-center gap-2" v-if="categories.length">
          <a
            v-for="c in categories" :key="c.id" :href="`#${c.slug}`"
            class="rounded-full border border-black/10 px-4 py-1.5 font-raleway text-[13px] font-semibold uppercase tracking-[0.06em] text-ink transition-colors hover:border-taupe hover:bg-peach/30"
          >{{ c.name }}</a>
        </div>

        <div v-for="cat in categories" :key="cat.id" :id="cat.slug" class="scroll-mt-28 pt-12 md:pt-16">
          <div class="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
            <h2 class="font-nixie text-[24px] font-semibold text-ink md:text-[28px]" v-reveal>{{ cat.name }}</h2>
            <p class="max-w-[560px] font-raleway text-[15px] text-ink/85">{{ cat.description }}</p>
          </div>

          <div class="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-7">
            <article
              v-for="(s, i) in cat.services" :key="s.id"
              class="group flex flex-col overflow-hidden rounded-[10px] border border-black/5 bg-white transition-shadow duration-300 hover:shadow-[0_12px_32px_rgba(63,68,75,0.10)]"
              v-reveal="{ delay: (i % 3) * 80 }"
            >
              <div class="relative h-[210px] overflow-hidden bg-[#efeae4]">
                <img
                  :src="s.imageUrl || cat.imageUrl || '/images/svc-cutting.jpg'"
                  :alt="s.name"
                  class="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  loading="lazy" width="640" height="420"
                />
                <span class="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 font-raleway text-[12px] font-semibold uppercase tracking-[0.06em] text-taupe">
                  {{ formatDuration(s.durationMinutes) }}
                </span>
              </div>
              <div class="flex flex-1 flex-col px-5 pb-5 pt-4">
                <div class="flex items-start justify-between gap-3">
                  <h3 class="font-nixie text-[18px] font-semibold leading-snug text-ink">{{ s.name }}</h3>
                  <p class="whitespace-nowrap font-raleway text-[18px] font-semibold text-charcoal">{{ money(s.price) }}</p>
                </div>
                <p class="mt-2 flex-1 font-raleway text-[14.5px] leading-[1.55] text-ink/90">{{ s.description }}</p>
                <div class="mt-4 flex items-center justify-between">
                  <span class="font-raleway text-[13px] text-ink/70">{{ s.durationMinutes }} min appointment</span>
                  <router-link :to="{ path: '/book', query: { service: s.id } }" class="btn-primary !px-4 !py-2.5 !text-[12px]">Book</router-link>
                </div>
              </div>
            </article>
          </div>
        </div>

        <!-- Empty state -->
        <div v-if="!loading && categories.length === 0" class="py-16 text-center">
          <p class="font-nixie text-[20px] text-ink">The service menu is being updated</p>
          <p class="mt-2 font-raleway text-ink/80">Please check back shortly or call us and we’ll help you book.</p>
        </div>
      </div>
    </section>

    <!-- ═══════════ Extensions band ═══════════ -->
    <ExtensionsBand
      title="Looking to add length, volume or a bit of both?"
      body="Our senior stylist Rhea specialises in premium hair extension services — tape-in, keratin bond and weft options, all tailored to suit your lifestyle and hair goals. Whether you’re after a subtle boost or full glam, Rhea works closely with you to create a seamless, natural-looking result that blends beautifully with your own hair. Extension consultations are complimentary — book yours to get started."
    />

    <!-- ═══════════ Products band ═══════════ -->
    <section class="bg-white">
      <div class="mx-auto flex w-full max-w-site flex-col-reverse px-[4%] pb-8 pt-10 md:flex-row md:items-center md:gap-8 md:pb-16 md:pt-16">
        <div class="w-full md:w-[52%]">
          <h2 class="font-nixie text-[24px] font-semibold text-ink md:text-[28px]" v-reveal>Products we stand behind</h2>
          <p class="p-body mt-4 leading-[1.65]" v-reveal="{ delay: 60 }">
            We work with professional, salon-grade haircare chosen for how it performs on real hair — sulphate-free shampoos, bond-building treatments and colour-safe care that keeps your hair looking fresh between visits.
          </p>
          <p class="p-body mt-4 leading-[1.65]" v-reveal="{ delay: 100 }">
            Every product we use is available to take home, and your stylist will always recommend the simplest routine that will actually work for your hair — no upselling, just honest advice.
          </p>
        </div>
        <div class="mb-8 w-full md:mb-0 md:w-[48%]" v-reveal="{ delay: 80 }">
          <img src="/images/products.jpg" alt="Professional hair care products used at Velvet & Sage" class="h-auto w-full rounded-[6px] object-cover" width="1000" height="830" loading="lazy" />
        </div>
      </div>
    </section>

    <!-- ═══════════ Testimonials (light cream band, like the reference services page) ═══════════ -->
    <TestimonialsCarousel bg-class="bg-[#FBF4EE]" />

    <!-- ═══════════ Instagram strip ═══════════ -->
    <InstaStrip />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';
import { useSeo } from '@/composables/useSeo.js';
import { formatMoney, formatDuration } from '@/utils/format.js';
import PageHero from '@/components/site/PageHero.vue';
import ExtensionsBand from '@/components/site/ExtensionsBand.vue';
import TestimonialsCarousel from '@/components/site/TestimonialsCarousel.vue';
import InstaStrip from '@/components/site/InstaStrip.vue';

const site = useSiteStore();
const settings = computed(() => site.settings);
const categories = computed(() => site.categories || []);
const loading = computed(() => site.loading && !site.loaded);
const money = (n) => formatMoney(n, settings.value?.currencySymbol || '₹');

useSeo({
  title: 'Our Services & Price Guide — Velvet & Sage Hair Studio, Vadodara',
  description: 'Explore haircuts, colour & highlights, styling and restorative treatments at Velvet & Sage Hair Studio. Transparent prices, real durations and instant online booking.',
});
</script>
