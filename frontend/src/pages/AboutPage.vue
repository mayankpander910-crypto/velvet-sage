<template>
  <div>
    <PageHero
      title="About Velvet & Sage"
      subtitle="We believe that a great salon experience is about more than just beautiful hair — it’s about connection, confidence, and care."
      image="/images/hero-about.jpg"
      image-alt="Inside the Velvet & Sage salon in Vadodara"
      priority
    />

    <!-- ═══════════ Our Story ═══════════ -->
    <section class="bg-white">
      <div class="mx-auto w-full max-w-site px-[4%] pb-10 pt-10 md:pb-14 md:pt-14">
        <h2 class="font-nixie text-[24px] font-semibold text-ink md:text-[28px]" v-reveal>Our Story</h2>
        <div class="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-10">
          <p class="p-body leading-[1.65]" v-reveal="{ delay: 60 }">
            Velvet &amp; Sage began in 2016 as a small two-chair studio with a big dream — to create a space where clients feel genuinely cared for and stylists can grow into their full potential. What started in a quiet lane off Gotri Road quickly gathered a following of regulars who came for honest advice as much as great hair. In 2021 we moved into our purpose-designed studio on Gotri–Sevasi Road, built to keep up with our growing team and clientele.
          </p>
          <p class="p-body leading-[1.65]" v-reveal="{ delay: 100 }">
            Over the years, Velvet &amp; Sage has become more than just a salon — it’s a space built on teamwork, creativity and connection. Our passionate team has grown into a supportive, skilled group of stylists dedicated to delivering beautiful results and genuine care to every client who walks through the door. We’re proud to be a studio people bring their daughters, their mothers and their best friends to.
          </p>
        </div>
      </div>
    </section>

    <!-- ═══════════ Products band (soft cream) ═══════════ -->
    <section class="bg-ivory">
      <div class="mx-auto flex w-full max-w-site flex-col px-[4%] py-10 md:flex-row md:items-center md:gap-10 md:py-16">
        <div class="w-full md:w-[46%]" v-reveal>
          <img src="/images/products.jpg" alt="Professional hair care products at Velvet & Sage" class="h-auto w-full rounded-[4px] object-cover" width="1000" height="830" loading="lazy" />
        </div>
        <div class="mt-8 w-full md:mt-0 md:w-[54%]">
          <h2 class="font-nixie text-[24px] font-semibold text-ink md:text-[28px]" v-reveal="{ delay: 40 }">Professional products, honest advice</h2>
          <p class="p-body mt-4 leading-[1.65]" v-reveal="{ delay: 80 }">
            We are proud to work exclusively with professional, salon-grade haircare — sulphate-free, colour-safe and chosen for how it performs on real hair. As part of a select collective of salons committed to ongoing education, our team regularly attends advanced training sessions, keeping us at the forefront of industry trends and the science behind haircare.
          </p>
          <p class="p-body mt-4 leading-[1.65]" v-reveal="{ delay: 110 }">
            At Velvet &amp; Sage, we’re more than just good hair — we’re about people, progress, and being part of a community we truly care about.
          </p>
        </div>
      </div>
    </section>

    <!-- ═══════════ Our Ethos ═══════════ -->
    <section class="bg-white">
      <div class="mx-auto flex w-full max-w-site flex-col gap-10 px-[4%] py-10 md:flex-row md:items-center md:py-16">
        <div class="w-full md:w-[54%]">
          <h2 class="font-nixie text-[24px] font-semibold text-ink md:text-[28px]" v-reveal>Our Ethos</h2>
          <p class="p-body mt-4 leading-[1.65]" v-reveal="{ delay: 50 }">
            At Velvet &amp; Sage, we believe that a great salon experience is about more than just beautiful hair — it’s about connection, confidence, and care. Our approach is built on four core values:
          </p>
          <ul class="mt-5 space-y-3">
            <li v-for="(v, i) in values" :key="v.title" class="p-body leading-[1.6]" v-reveal="{ delay: 70 + i * 30 }">
              <strong class="font-semibold text-charcoal">{{ v.title }}</strong> – {{ v.text }}
            </li>
          </ul>
          <p class="p-body mt-5 leading-[1.65]" v-reveal>
            Our mission is simple: to create stunning hair while making every client feel confident, listened to, and cared for — all while using thoughtful products that respect both your hair and the planet.
          </p>
        </div>
        <div class="w-full md:w-[46%]" v-reveal="{ delay: 80 }">
          <img src="/images/hero-team.jpg" alt="The Velvet & Sage team at work" class="aspect-[5/4] w-full rounded-[4px] object-cover object-top" width="900" height="720" loading="lazy" />
        </div>
      </div>
    </section>

    <!-- ═══════════ Quote band (blush) ═══════════ -->
    <section class="bg-mist">
      <div class="mx-auto max-w-[880px] px-6 py-14 text-center md:py-20">
        <blockquote class="font-nixie text-[22px] leading-[1.45] text-ink md:text-[32px]" v-reveal>
          “A woman who cuts her hair is about to change her life”
        </blockquote>
        <p class="mt-4 font-raleway text-[15px] text-ink/80 md:text-[16px]" v-reveal="{ delay: 80 }">Coco Chanel</p>
      </div>
    </section>

    <InstaStrip />
  </div>
</template>

<script setup>
import { useSeo } from '@/composables/useSeo.js';
import PageHero from '@/components/site/PageHero.vue';
import InstaStrip from '@/components/site/InstaStrip.vue';

useSeo({
  title: 'About Us — Velvet & Sage Hair Studio, Vadodara',
  description: 'The story, ethos and values behind Velvet & Sage Hair Studio — a purpose-built salon on Gotri–Sevasi Road, Vadodara, where great hair starts with genuinely listening.',
});

const values = [
  { title: 'Listening First', text: 'Every client is unique, and we take the time to understand their individual hair goals, ensuring they leave feeling their absolute best.' },
  { title: 'Passion & Innovation', text: 'We are dedicated to our craft, constantly upskilling and staying ahead of the latest trends, techniques and hair care advancements.' },
  { title: 'Education & Growth', text: 'We foster a culture of learning, where both our team and clients are empowered with knowledge, helping them achieve healthy, radiant hair.' },
  { title: 'A Welcoming Experience', text: 'Velvet & Sage is a space where everyone feels valued, relaxed and at home — whether you’re here for a quick refresh or a complete transformation.' },
];
</script>
