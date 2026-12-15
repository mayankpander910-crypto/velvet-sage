<template>
  <!-- Inner-page hero band: sage tinted strip, copy left, arch photo right that overhangs into the next section -->
  <section class="relative overflow-hidden bg-sage/75">
    <div class="mx-auto flex w-full max-w-site flex-col px-5 md:flex-row md:px-10">
      <!-- Copy -->
      <div class="w-full pb-10 pt-10 md:flex md:w-[52%] md:flex-col md:justify-center md:pb-14 md:pl-[4%] md:pr-0 md:pt-8 lg:pl-[6%]">
        <h1 class="h-page md:max-w-[92%]">{{ title }}</h1>
        <p class="p-lead mt-5 max-w-[62%] !w-full max-md:max-w-none md:mt-6 md:max-w-[420px]">{{ subtitle }}</p>
        <div class="mt-7 md:mt-8">
          <router-link to="/book" class="btn-primary">{{ ctaText }}</router-link>
        </div>
      </div>
      <!-- Arch photo — overlaps the band's bottom edge (reference behaviour) -->
      <div class="relative w-full md:w-[48%]">
        <div class="ml-auto w-[72%] translate-y-0 sm:w-[64%] md:absolute md:bottom-0 md:right-0 md:top-[-2px] md:w-[68%] lg:w-[58%]">
          <img
            :src="image"
            :alt="imageAlt"
            class="arch-mask aspect-[488/581] h-auto w-full object-cover object-top md:h-full"
            width="488" height="581"
            :loading="priority ? 'eager' : 'lazy'"
            :fetchpriority="priority ? 'high' : 'auto'"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  ctaText: { type: String, default: 'Book an Appointment' },
  image: { type: String, required: true },
  imageAlt: { type: String, default: '' },
  priority: { type: Boolean, default: false },
});
</script>
