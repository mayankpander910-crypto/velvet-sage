<template>
  <!-- Sticky summary sidebar — always visible throughout the wizard -->
  <div class="rounded-[10px] border border-black/10 bg-cream/70 p-5 lg:p-6">
    <h3 class="font-nixie text-[19px] font-semibold text-ink">Your Appointment</h3>

    <!-- Services -->
    <div class="mt-4">
      <p class="ev-label">Services</p>
      <ul v-if="services.length" class="mt-2 space-y-2.5">
        <li v-for="s in services" :key="s.id" class="flex items-start justify-between gap-3 font-raleway text-[14px] text-ink">
          <span class="min-w-0">
            <span class="block font-medium leading-snug text-charcoal">{{ s.name }}</span>
            <span class="text-[12.5px] text-ink/65">{{ formatDuration(s.durationMinutes) }}</span>
          </span>
          <span class="flex items-center gap-2 whitespace-nowrap">
            <span class="font-semibold">{{ money(s.price) }}</span>
            <button v-if="editable" type="button" class="text-ink/40 transition-colors hover:text-[#96463c]" :aria-label="`Remove ${s.name}`" @click="remove(s.id)">
              <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>
            </button>
          </span>
        </li>
      </ul>
      <p v-else class="mt-1.5 font-raleway text-[13.5px] italic text-ink/55">No services selected yet</p>
    </div>

    <div class="my-4 h-px bg-black/10"></div>

    <!-- Stylist / date / time rows -->
    <dl class="space-y-2.5 font-raleway text-[14px]">
      <div class="flex items-start justify-between gap-4">
        <dt class="text-ink/65">Stylist</dt>
        <dd class="text-right font-medium text-charcoal">{{ staffLabel }}</dd>
      </div>
      <div class="flex items-start justify-between gap-4">
        <dt class="text-ink/65">Date</dt>
        <dd class="text-right font-medium text-charcoal">{{ dateLabel }}</dd>
      </div>
      <div class="flex items-start justify-between gap-4">
        <dt class="text-ink/65">Time</dt>
        <dd class="text-right font-medium text-charcoal">{{ timeLabel }}</dd>
      </div>
      <div class="flex items-start justify-between gap-4">
        <dt class="text-ink/65">Duration</dt>
        <dd class="text-right font-medium text-charcoal">{{ durationLabel }}</dd>
      </div>
    </dl>

    <div class="my-4 h-px bg-black/10"></div>

    <!-- Totals -->
    <dl class="space-y-2 font-raleway text-[14px]">
      <div class="flex items-center justify-between">
        <dt class="text-ink/70">Subtotal</dt>
        <dd class="font-medium text-charcoal">{{ money(total) }}</dd>
      </div>
      <div class="flex items-center justify-between">
        <dt class="text-ink/70">Consultation</dt>
        <dd class="font-medium text-[#4d7a4a]">Included</dd>
      </div>
      <div class="flex items-baseline justify-between border-t border-black/10 pt-3">
        <dt class="font-raleway text-[14px] font-semibold uppercase tracking-[0.06em] text-charcoal">Total</dt>
        <dd class="font-nixie text-[22px] font-semibold text-charcoal">{{ money(total) }}</dd>
      </div>
    </dl>

    <p class="mt-4 font-raleway text-[12px] leading-relaxed text-ink/60">
      Pay at the salon after your service. Free cancellation up to 24 hours before your appointment.
    </p>

    <!-- Trust note -->
    <div class="mt-4 flex items-center gap-2.5 rounded-[8px] bg-sage/30 px-3 py-2.5">
      <svg class="h-4 w-4 shrink-0 text-charcoal" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/></svg>
      <p class="font-raleway text-[12.5px] leading-snug text-charcoal">Your slot is held instantly and confirmed by the salon personally.</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';
import { useBookingStore } from '@/stores/booking.store.js';
import { formatMoney, formatDuration, formatDateNice, minutesTo12h } from '@/utils/format.js';

const site = useSiteStore();
const booking = useBookingStore();

const editable = computed(() => booking.step <= 2 && !booking.confirmed);
const money = (n) => formatMoney(n, site.settings?.currencySymbol || '₹');

const services = computed(() => booking.serviceIds.map((id) => site.serviceById(id)).filter(Boolean));
const total = computed(() => services.value.reduce((sum, s) => sum + Number(s.price || 0), 0));
const totalDuration = computed(() => services.value.reduce((sum, s) => sum + Number(s.durationMinutes || 0), 0));
const durationLabel = computed(() => (totalDuration.value ? formatDuration(totalDuration.value) : '—'));

const staffLabel = computed(() => {
  if (!booking.staffId) return '—';
  if (booking.staffId === 'any') return 'No Preference';
  return site.staffById(booking.staffId)?.name || 'No Preference';
});
const dateLabel = computed(() => (booking.date ? formatDateNice(booking.date) : 'Not chosen'));
const timeLabel = computed(() => (booking.startMinute != null ? minutesTo12h(booking.startMinute) : 'Not chosen'));

function remove(id) {
  const i = booking.serviceIds.indexOf(id);
  if (i >= 0) booking.serviceIds.splice(i, 1);
  booking.startMinute = null;
  booking.persist();
}
</script>

<style scoped>
.ev-label {
  @apply font-raleway text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink/55;
}
</style>
