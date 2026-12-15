<template>
  <!-- STEP 2 — Choose a stylist (or No Preference) -->
  <div>
    <h2 class="font-nixie text-[22px] font-semibold text-ink md:text-[26px]">Choose your stylist</h2>
    <p class="mt-1.5 font-raleway text-[14.5px] text-ink/80">
      Only stylists who can perform <strong class="font-semibold">all</strong> of your selected services are shown.
      No preference? We’ll match you with the first available artist.
    </p>

    <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
      <!-- No preference -->
      <button
        type="button"
        class="group flex items-center gap-4 rounded-[10px] border p-4 text-left transition-all duration-200"
        :class="booking.staffId === 'any' ? 'border-taupe bg-peach/30 shadow-[0_2px_12px_rgba(160,136,109,0.18)]' : 'border-black/10 bg-white hover:border-taupe/60 hover:bg-peach/10'"
        :aria-pressed="booking.staffId === 'any'"
        @click="booking.setStaff('any')"
      >
        <span class="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-sage/50 text-charcoal" aria-hidden="true">
          <svg class="h-9 w-9" viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-4.42 0-8 2.24-8 5v3h16v-3c0-2.76-3.58-5-8-5z"/></svg>
        </span>
        <span class="min-w-0 flex-1">
          <span class="block font-nixie text-[17px] font-semibold text-ink">No Preference</span>
          <span class="mt-1 block font-raleway text-[13.5px] leading-snug text-ink/75">First available stylist for your services</span>
        </span>
        <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2" :class="booking.staffId === 'any' ? 'border-taupe bg-taupe text-white' : 'border-black/20 text-transparent'">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2"><path d="M5 13l4 4L19 7"/></svg>
        </span>
      </button>

      <!-- Stylists -->
      <button
        v-for="m in eligibleStaff"
        :key="m.id"
        type="button"
        class="group flex items-center gap-4 rounded-[10px] border p-4 text-left transition-all duration-200"
        :class="booking.staffId === m.id ? 'border-taupe bg-peach/30 shadow-[0_2px_12px_rgba(160,136,109,0.18)]' : 'border-black/10 bg-white hover:border-taupe/60 hover:bg-peach/10'"
        :aria-pressed="booking.staffId === m.id"
        @click="booking.setStaff(m.id)"
      >
        <img :src="m.photoUrl || '/images/staff-anaya.jpg'" :alt="m.name" class="h-[72px] w-[72px] shrink-0 rounded-full object-cover object-top" loading="lazy" width="72" height="72" />
        <span class="min-w-0 flex-1">
          <span class="block font-nixie text-[17px] font-semibold leading-snug text-ink">{{ m.name }}</span>
          <span class="mt-0.5 block font-raleway text-[13.5px] leading-snug text-ink/75">{{ m.title }}</span>
        </span>
        <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2" :class="booking.staffId === m.id ? 'border-taupe bg-taupe text-white' : 'border-black/20 text-transparent'">
          <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2"><path d="M5 13l4 4L19 7"/></svg>
        </span>
      </button>
    </div>

    <!-- No eligible stylist for this combo -->
    <div v-if="!loading && eligibleStaff.length === 0 && booking.serviceIds.length" class="mt-6 rounded-[8px] border border-[#ecd9ae] bg-[#FFF3DC] px-4 py-3 font-raleway text-[14px] text-[#8a5b12]">
      No single stylist offers all of the services you picked together. You can still continue with
      <button type="button" class="font-semibold underline" @click="booking.setStaff('any')">No Preference</button>
      and we’ll arrange the appointments, or go back and split the booking.
    </div>

    <div class="mt-8 flex items-center justify-between gap-3">
      <button type="button" class="btn-outline" @click="booking.step = 1">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
        Back
      </button>
      <button type="button" class="btn-primary" @click="booking.step = 3">
        Continue to Date &amp; Time
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';
import { useBookingStore } from '@/stores/booking.store.js';

const site = useSiteStore();
const booking = useBookingStore();
const loading = computed(() => site.loading && !site.loaded);

/** Staff who can perform every selected service */
const eligibleStaff = computed(() => {
  const ids = booking.serviceIds;
  if (!ids?.length) return site.staff || [];
  return (site.staff || []).filter((m) => ids.every((id) => m.serviceIds.includes(id)));
});
</script>
