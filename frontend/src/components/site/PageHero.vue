
<template>
  <!-- Responsive hero section -->
  <section class="relative isolate w-full overflow-visible">

    <!-- Sage background -->
    <div class="absolute inset-x-0 top-0 bottom-[78px] bg-sage/75 max-xl:bottom-0"></div>

    <div class="relative mx-auto flex w-full max-w-site flex-col px-5 sm:px-8 xl:flex-row xl:items-stretch xl:px-10">

      <!-- Hero Image -->
      <div class="relative flex w-full justify-center xl:w-1/2 xl:justify-start">
        <div class="relative z-10 w-full max-w-[520px] xl:ml-[5%] xl:w-[90%] xl:max-w-none">
          <img
            :src="image"
            :alt="imageAlt"
            class="arch-mask hero-responsive-image block h-auto w-full object-cover object-center"
            width="488"
            height="581"
            :loading="priority ? 'eager' : 'lazy'"
            :fetchpriority="priority ? 'high' : 'auto'"
          />
        </div>
      </div>

      <!-- Hero Content -->
      <div class="relative z-10 flex w-full min-w-0 flex-col justify-center py-10 sm:py-12 xl:w-1/2 xl:py-16 xl:pl-[3%] xl:pr-[5%] 2xl:pl-[4%] 2xl:pr-[8%]">

        <h1 class="h-page w-full max-w-[550px]">
          {{ title }}
        </h1>

        <p
          v-if="subtitle"
          class="p-lead mt-5 w-full max-w-[440px] xl:mt-6"
        >
          {{ subtitle }}
        </p>

        <div class="mt-7 xl:mt-8">
          <router-link to="/book" class="btn-primary">
            {{ ctaText }}
          </router-link>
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

<style scoped>

/* Mobile and tablet: Same image size */
.hero-responsive-image {
  aspect-ratio: 488 / 581;
  width: 100%;
  object-fit: cover;
  object-position: center;
  max-height: none;
}

/* LG and larger: Large hero image */
@media (min-width: 1280px) {
  .hero-responsive-image {
    aspect-ratio: 488 / 581;
    max-height: none;
    object-position: center;
  }
}

</style>
