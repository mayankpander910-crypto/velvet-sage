<template>
  <div>
    <!-- ═══════════════ 1. HERO ═══════════════ -->
    <section class="bg-sage/75">
      <!-- Desktop: split 45/55 — blurred photo w/ arch cut-out left, copy right -->
      <div class="mx-auto hidden w-full max-w-[1300px] md:flex">
        <!-- Left: backdrop + arch image with negative margins (reference .d8c3675 / .4d8647c) -->
        <div class="relative flex w-[45%] shrink-0 flex-col pt-[3%]">
          <!-- backdrop is clipped to the band height even though the photo overhangs below -->
          <div class="absolute inset-0 overflow-hidden" aria-hidden="true">
            <div class="absolute inset-0 bg-cover bg-bottom" style="background-image: url('/images/hero-backdrop.jpg')"></div>
            <div class="absolute inset-0 bg-white/50"></div>
          </div>
          <div class="relative z-10 -mb-[12%] -mr-[12%] text-right">
            <img
              src="/images/hero-main.jpg"
              alt="Client with long, soft blonde waves styled at Velvet & Sage Hair Studio"
              class="arch-mask ml-auto inline-block h-[626px] w-auto max-w-none object-cover object-top"
              width="900" height="956"
              fetchpriority="high"
            />
          </div>
        </div>

        <!-- Right: script welcome + heading + paragraph + button -->
        <div class="relative flex w-[55%] flex-col justify-center py-[4%] pl-[8%] pr-0">
          <p class="hero-script absolute left-[9px] top-[40px] z-[60] rotate-[-10deg] font-script text-[70px] font-thin leading-none text-cream">Hey &amp; welcome!</p>
          <h1 class="max-w-[66%] font-seriflight text-[35px] font-thin uppercase leading-[1.2] text-ink">
            Step inside a space<br />of warmth &amp; tranquility
          </h1>
          <p class="mt-5 max-w-[400px] font-open text-[18px] leading-[1.4] text-ink">
            Tucked into the heart of Gotri’s leafy lanes, {{ salonName }} is a full-service hair studio for the whole family — thoughtful colour, precision cuts and honest care.
          </p>
          <div class="mt-7">
            <router-link to="/book" class="btn-primary">Book an Appointment</router-link>
          </div>
        </div>
      </div>

      <!-- Mobile hero (reference mobile: photo top w/ script overlay, sage block w/ centred copy) -->
      <div class="md:hidden">
        <div
          class="relative flex h-[214px] items-start justify-end overflow-hidden bg-cover bg-center sm:h-[260px]"
          style="background-image: url('/images/hero-backdrop.jpg')"
        >
          <div class="pointer-events-none absolute inset-0 bg-white/50" aria-hidden="true"></div>
          <p class="hero-script absolute left-[11px] top-1/2 z-20 -translate-y-1/2 rotate-[-10deg] font-script text-[46px] font-thin leading-none text-cream sm:text-[56px]">Hey &amp; welcome!</p>
          <img
            src="/images/hero-main.jpg"
            alt="Client with long, soft blonde waves styled at Velvet & Sage Hair Studio"
            class="arch-mask relative z-10 mr-[6%] h-[124%] w-[62%] max-w-none translate-y-[-10%] object-cover object-top"
            fetchpriority="high"
          />
        </div>
        <div class="relative bg-sage/75 px-4 pb-[8%] pt-[4%]">
          <div class="mx-auto max-w-[470px] pt-6 text-center">
            <h1 class="font-seriflight text-[22px] font-thin uppercase leading-[1.2] text-ink">Step inside a space of warmth &amp; tranquility</h1>
            <p class="mt-4 font-open text-[16px] leading-[1.4] text-ink">
              Tucked into the heart of Gotri’s leafy lanes, {{ salonName }} is a full-service hair studio for the whole family — thoughtful colour, precision cuts and honest care.
            </p>
            <div class="mt-6">
              <router-link to="/book" class="btn-primary !text-[14px]">Book an Appointment</router-link>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ═══════════════ 2. CTA TILES (View our Team / Services / Gallery) ═══════════════ -->
    <section class="bg-white">
      <div class="mx-auto grid w-full max-w-tiles grid-cols-3 gap-[10px] px-4 pb-[8%] pt-[10%] md:gap-10 md:px-[4%] md:pb-0 md:pt-[8%]">
        <router-link
          v-for="(tile, i) in tiles"
          :key="tile.value"
          :to="tile.to"
          class="cta-tile group relative flex items-center justify-center overflow-hidden text-center transition-[filter] duration-500"
          :style="{ backgroundColor: tile.color }"
          v-reveal="{ delay: i * 90 }"
        >
          <span class="block px-[8%] py-[12%] md:px-[10%] md:py-[35px]">
            <span class="block font-open text-[12px] font-medium uppercase leading-snug text-[#43505c] md:text-[14px]">{{ tile.label }}</span>
            <span class="mt-0.5 block font-open text-[14px] font-semibold uppercase leading-snug text-[#43505c] md:mt-0 md:text-[20px]">{{ tile.value }}</span>
          </span>
        </router-link>
      </div>
    </section>

    <!-- ═══════════════ 3. INTRO + SERVICE PREVIEW (4 cards) ═══════════════ -->
    <section class="bg-white">
      <div class="mx-auto w-full max-w-site px-[4%] pb-0 pt-[8%] md:pt-[4%]">
        <h2 class="h-section text-center" v-reveal>Voted a favourite hair studio in Vadodara</h2>
        <p class="p-body mt-5 text-center leading-[1.65] md:mt-6 md:text-left" v-reveal="{ delay: 80 }">
          We pride ourselves on truly listening — so you leave with hair that feels like you. Using professional, salon-grade products, we focus on creating healthy, radiant hair in a calm, welcoming space. Whether you’re after a transformative colour or a fresh cut, Velvet &amp; Sage is your go-to studio in Vadodara. Specialising in lived-in blondes and dimensional colour, balayage, keratin smoothing, event styling and thoughtful everyday cuts.
        </p>

        <!-- 4 preview cards -->
        <div class="grid grid-cols-1 gap-y-8 pb-10 pt-10 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-0 lg:pb-[5%] lg:pt-14">
          <article v-for="(svc, i) in previews" :key="svc.title" class="px-[3%] sm:px-0 lg:px-[6%]" v-reveal="{ delay: i * 90 }">
            <router-link :to="{ path: '/services', hash: '#' + svc.slug }" class="block">
              <div class="frame-card">
                <img :src="svc.image" :alt="svc.alt" class="h-[350px] w-full object-cover transition-transform duration-700 hover:scale-[1.04] md:h-[200px] lg:h-[300px]" :style="{ objectPosition: svc.pos }" loading="lazy" width="640" height="700" />
              </div>
              <h3 class="h-card mt-5 text-center transition-colors duration-300 hover:text-coral">{{ svc.title }}</h3>
            </router-link>
            <p class="p-body mt-3.5 text-[15px] leading-[1.6] lg:text-[16px]">{{ svc.text }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- ═══════════════ 4. FEATURE BANNER (extensions) ═══════════════ -->
    <ExtensionsBand
      title="Looking to add length, volume or a bit of both?"
      body="Our senior stylist Rhea specialises in premium hair extension services — tape-in, keratin bond and weft options, all tailored to suit your lifestyle and hair goals. Whether you’re after a subtle boost or full glam, Rhea works closely with you to create a seamless, natural-looking result that blends beautifully with your own hair. Extension consultations are complimentary — book yours to get started."
    />

    <!-- ═══════════════ 5. TESTIMONIALS CAROUSEL ═══════════════ -->
    <TestimonialsCarousel />

    <!-- ═══════════════ 6. FOLLOW / INSTAGRAM STRIP ═══════════════ -->
    <InstaStrip />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';
import { useSeo } from '@/composables/useSeo.js';
import ExtensionsBand from '@/components/site/ExtensionsBand.vue';
import TestimonialsCarousel from '@/components/site/TestimonialsCarousel.vue';
import InstaStrip from '@/components/site/InstaStrip.vue';

const site = useSiteStore();
const salonName = computed(() => site.settings?.salonName || 'Velvet & Sage Hair Studio');

useSeo({
  title: 'Velvet & Sage Hair Studio — Hair Salon in Vadodara | Colour, Cuts & Styling',
  description:
    'Velvet & Sage Hair Studio is a full-service hair salon on Gotri–Sevasi Road, Vadodara — balayage, lived-in colour, precision cuts, hair spa and occasion styling. Book your appointment online.',
});

const tiles = [
  { label: 'View Our', value: 'Team', to: '/team', color: '#FFE4CF' },
  { label: 'View Our', value: 'Services', to: '/services', color: 'rgba(216,184,181,0.5)' },
  { label: 'See Our', value: 'Gallery', to: '/gallery', color: 'rgba(195,204,195,0.5)' },
];

const previews = [
  {
    title: 'Colouring', slug: 'colour', image: '/images/svc-colour.jpg', pos: 'center 30%',
    alt: 'Vibrant copper-red waves styled at Velvet & Sage',
    text: 'Explore a spectrum of shades, from subtle balayage to vibrant fashion colours. Trust our colour specialists to find the perfect shade for your unique style.',
  },
  {
    title: 'Cutting', slug: 'haircuts', image: '/images/svc-cutting.jpg', pos: 'center 35%',
    alt: 'Stylist precision-cutting a client’s hair with scissors',
    text: 'A great haircut is more than just technique — it’s tailored. With a personalised consultation and an eye for detail, our stylists create shapes that complement your features and reflect your individual style.',
  },
  {
    title: 'Styling', slug: 'styling', image: '/images/svc-styling.jpg', pos: 'center 42%',
    alt: 'Soft blonde updo styled for a wedding at Velvet & Sage',
    text: 'Weddings, formals or just because — we’ve got your styling covered. Blowouts, updos, and everything in between, all tailored to your vibe.',
  },
  {
    title: 'Treatments', slug: 'treatments', image: '/images/svc-treatments.jpg', pos: 'center 40%',
    alt: 'A relaxing hair wash and treatment at the basin',
    text: 'Restore shine and health to your locks with nourishing hair treatments. From deep conditioning to keratin smoothing, promising beautiful, manageable hair.',
  },
];
</script>

<style scoped>
.cta-tile:hover {
  filter: brightness(0.97);
}

/* Script welcome heading: white with soft shadow (reference) */
.hero-script {
  text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.45);
  white-space: nowrap;
}
</style>
