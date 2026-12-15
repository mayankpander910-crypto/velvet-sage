<template>
  <!-- Gradient split band: arch photo left (hidden on mobile, like the reference), copy + CTA right -->
  <section class="extensions-band">
    <div class="mx-auto flex w-full max-w-site flex-col md:flex-row">
      <div class="hidden w-[40%] flex-col pt-[2%] md:flex">
        <div class="z-10 -mb-[15%] -ml-[20%] mt-[4%] text-right">
          <img
            :src="image"
            :alt="imageAlt"
            class="arch-mask inline-block w-[60%] max-w-none object-cover"
            width="760" height="980" loading="lazy"
          />
        </div>
      </div>
      <div class="w-full px-[4%] py-[8%] md:w-[60%] md:py-[4%] md:pl-[6%] md:pr-[2%]">
        <h2 class="h-feature text-center md:max-w-[80%] md:text-left" v-reveal>{{ title }}</h2>
        <p class="p-lead mt-5 text-center md:max-w-[80%] md:text-left" v-reveal="{ delay: 80 }">{{ body }}</p>
        <div class="mt-6 text-center md:text-left">
          <router-link to="/book" class="btn-primary !text-[14px] md:!text-[16px]">{{ ctaText }}</router-link>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  body: { type: String, required: true },
  image: { type: String, default: '/images/extensions.jpg' },
  imageAlt: { type: String, default: 'Long blonde waves with volume, created with hair extensions' },
  ctaText: { type: String, default: 'Book In Now' },
});
</script>

<style scoped>
.extensions-band {
  background-image: linear-gradient(90deg, rgba(216, 184, 181, 0.41) 38%, rgba(160, 136, 109, 0.15) 38%);
}
@media (max-width: 767px) {
  .extensions-band {
    background-image: none;
    background-color: rgba(216, 184, 181, 0.35);
  }
}
</style>
