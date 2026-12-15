<template>
  <!-- STEP 1 — Choose one or more services -->
  <div>
    <div class="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 class="font-nixie text-[22px] font-semibold text-ink md:text-[26px]">Select your services</h2>
        <p class="mt-1.5 font-raleway text-[14.5px] text-ink/80">
          Choose up to {{ maxServices }} services — we’ll do them back to back with the same stylist.
        </p>
      </div>
      <span class="rounded-full bg-peach/50 px-3 py-1 font-raleway text-[12.5px] font-semibold uppercase tracking-[0.06em] text-charcoal">
        {{ booking.selectedCount }} / {{ maxServices }} selected
      </span>
    </div>

    <!-- Skeleton -->
    <div v-if="loading" class="mt-6 space-y-8" aria-hidden="true">
      <div v-for="i in 2" :key="i">
        <div class="h-5 w-40 animate-pulse rounded bg-black/10"></div>
        <div class="mt-4 space-y-3">
          <div v-for="j in 3" :key="j" class="h-[86px] animate-pulse rounded-[10px] bg-black/5"></div>
        </div>
      </div>
    </div>

    <div v-else class="mt-6 space-y-8">
      <section v-for="cat in categories" :key="cat.id">
        <h3 class="font-raleway text-[13px] font-bold uppercase tracking-[0.1em] text-ink/60">{{ cat.name }}</h3>
        <div class="mt-3 space-y-3">
          <button
            v-for="s in cat.services"
            :key="s.id"
            type="button"
            class="group flex w-full items-center gap-4 rounded-[10px] border p-3 text-left transition-all duration-200 md:p-4"
            :class="isSelected(s.id)
              ? 'border-taupe bg-peach/30 shadow-[0_2px_12px_rgba(160,136,109,0.18)]'
              : 'border-black/10 bg-white hover:border-taupe/60 hover:bg-peach/10'"
            :aria-pressed="isSelected(s.id)"
            @click="toggle(s)"
          >
            <!-- image -->
            <img :src="s.imageUrl || '/images/svc-cutting.jpg'" :alt="s.name" class="hidden h-[64px] w-[64px] shrink-0 rounded-[8px] object-cover sm:block" loading="lazy" width="64" height="64" />
            <!-- copy -->
            <span class="min-w-0 flex-1">
              <span class="block font-nixie text-[16.5px] font-semibold leading-snug text-ink">{{ s.name }}</span>
              <span class="mt-0.5 block font-raleway text-[13.5px] leading-snug text-ink/75 clamp-2">{{ s.description }}</span>
              <span class="mt-1.5 flex items-center gap-3 font-raleway text-[13px] text-ink/80">
                <span class="font-semibold text-charcoal">{{ money(s.price) }}</span>
                <span aria-hidden="true">·</span>
                <span>{{ formatDuration(s.durationMinutes) }}</span>
              </span>
            </span>
            <!-- check -->
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
              :class="isSelected(s.id) ? 'border-taupe bg-taupe text-white' : 'border-black/20 text-transparent group-hover:border-taupe/60'"
              aria-hidden="true"
            >
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2"><path d="M5 13l4 4L19 7"/></svg>
            </span>
          </button>
        </div>
      </section>
    </div>

    <!-- Limit notice -->
    <transition enter-active-class="transition duration-200" leave-active-class="transition duration-150">
      <p v-if="limitNote" class="mt-4 rounded-[6px] border border-[#ecd9ae] bg-[#FFF3DC] px-4 py-2.5 font-raleway text-[13.5px] text-[#8a5b12]" role="status">
        You can book up to {{ maxServices }} services per appointment. Remove one to add another, or call us for longer sessions.
      </p>
    </transition>

    <div class="mt-8 flex justify-end">
      <button type="button" class="btn-primary" :disabled="booking.selectedCount === 0" :class="booking.selectedCount === 0 ? 'cursor-not-allowed opacity-40 hover:!bg-ink hover:!text-white' : ''" @click="booking.step = 2">
        Continue to Stylist
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';
import { useBookingStore } from '@/stores/booking.store.js';
import { formatMoney, formatDuration } from '@/utils/format.js';

const site = useSiteStore();
const booking = useBookingStore();

const loading = computed(() => site.loading && !site.loaded);
const categories = computed(() => site.categories || []);
const maxServices = computed(() => site.settings?.maxServicesPerBooking || 3);
const money = (n) => formatMoney(n, site.settings?.currencySymbol || '₹');

const limitNote = ref(false);
const isSelected = (id) => booking.serviceIds.includes(id);

function toggle(s) {
  if (!isSelected(s.id) && booking.serviceIds.length >= maxServices.value) {
    limitNote.value = true;
    setTimeout(() => { limitNote.value = false; }, 3500);
    return;
  }
  booking.toggleService(s.id, maxServices.value);
}
watch(() => booking.serviceIds.length, () => { limitNote.value = false; });
</script>
