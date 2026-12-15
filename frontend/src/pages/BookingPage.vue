<template>
  <div>
    <!-- Compact sage band header (matches inner page heroes) -->
    <section class="bg-sage/75">
      <div class="mx-auto flex w-full max-w-site items-center justify-between px-[5%] pb-8 pt-8 md:pb-10 md:pt-10">
        <div>
          <h1 class="h-page">Book an Appointment</h1>
          <p class="mt-2 max-w-[560px] font-raleway text-[15px] leading-[1.5] text-ink md:text-[16px]">
            Choose your services, stylist and time — confirmation is instant and you’ll receive a booking reference you can manage any time.
          </p>
        </div>
      </div>
    </section>

    <section class="bg-white">
      <div class="mx-auto w-full max-w-site px-4 pb-16 pt-8 md:px-[4%] md:pt-10">
        <!-- Step progress -->
        <ol class="mx-auto flex max-w-[880px] items-center" aria-label="Booking steps">
          <li v-for="(s, i) in steps" :key="s.n" class="flex flex-1 items-center" :class="i < steps.length - 1 ? '' : 'flex-none'">
            <button
              class="flex items-center gap-2.5 text-left"
              :disabled="s.n > booking.step || !!booking.confirmed"
              :aria-current="booking.step === s.n ? 'step' : undefined"
              @click="goToStep(s.n)"
            >
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border font-raleway text-[14px] font-bold transition-colors"
                :class="[
                  booking.step === s.n ? 'border-charcoal bg-charcoal text-white' : '',
                  booking.step > s.n ? 'border-taupe bg-taupe text-white' : '',
                  booking.step < s.n ? 'border-black/15 text-ink/40' : '',
                ]"
              >
                <svg v-if="booking.step > s.n" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 13l4 4L19 7"/></svg>
                <template v-else>{{ s.n }}</template>
              </span>
              <span class="hidden font-raleway text-[13.5px] font-semibold uppercase tracking-[0.06em] sm:block" :class="booking.step === s.n ? 'text-charcoal' : 'text-ink/50'">{{ s.label }}</span>
            </button>
            <span v-if="i < steps.length - 1" class="mx-3 h-px flex-1 bg-black/10 md:mx-4" aria-hidden="true"></span>
          </li>
        </ol>

        <div class="mt-8 grid grid-cols-1 gap-8 md:mt-10 lg:grid-cols-[1fr_340px] lg:gap-10">
          <!-- Step content -->
          <div class="min-w-0">
            <transition name="fade" mode="out-in">
              <BookingStepService v-if="booking.step === 1" key="s1" />
              <BookingStepStaff v-else-if="booking.step === 2" key="s2" />
              <BookingStepDateTime v-else-if="booking.step === 3" key="s3" />
              <BookingStepDetails v-else-if="booking.step === 4" key="s4" />
            </transition>
          </div>

          <!-- Summary sidebar -->
          <aside class="h-fit lg:sticky lg:top-[120px]">
            <BookingSummary />
          </aside>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useSiteStore } from '@/stores/site.store.js';
import { useBookingStore } from '@/stores/booking.store.js';
import { useSeo } from '@/composables/useSeo.js';
import BookingStepService from '@/components/booking/BookingStepService.vue';
import BookingStepStaff from '@/components/booking/BookingStepStaff.vue';
import BookingStepDateTime from '@/components/booking/BookingStepDateTime.vue';
import BookingStepDetails from '@/components/booking/BookingStepDetails.vue';
import BookingSummary from '@/components/booking/BookingSummary.vue';

const site = useSiteStore();
const booking = useBookingStore();
const route = useRoute();
const router = useRouter();

const steps = [
  { n: 1, label: 'Services' },
  { n: 2, label: 'Stylist' },
  { n: 3, label: 'Date & Time' },
  { n: 4, label: 'Your Details' },
];

useSeo({
  title: 'Book an Appointment — Velvet & Sage Hair Studio, Vadodara',
  description: 'Book your appointment at Velvet & Sage Hair Studio in under a minute — choose services, stylist, date and time. Instant booking reference and WhatsApp notification for the salon.',
});

// Pre-select from query params (?service=ID or ?staff=ID)
onMounted(async () => {
  await site.load();
  if (booking.confirmed) { booking.reset({ keepCustomer: true }); }
  const svc = route.query.service;
  const stf = route.query.staff;
  if (svc && site.serviceById(svc) && !booking.serviceIds.includes(svc)) {
    booking.serviceIds = [svc];
  }
  if (stf && site.staffById(stf)) booking.staffId = stf;
  booking.persist();
});

function goToStep(n) {
  if (n <= booking.step && !booking.confirmed) booking.step = n;
}
watch(() => booking.step, () => booking.persist());
</script>
