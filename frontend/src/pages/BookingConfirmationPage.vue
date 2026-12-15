<template>
  <div>
    <section class="bg-sage/75">
      <div class="mx-auto w-full max-w-site px-[5%] pb-8 pt-8 md:pb-10 md:pt-10">
        <h1 class="h-page">Booking Request Received</h1>
      </div>
    </section>

    <section class="bg-white">
      <div class="mx-auto w-full max-w-[760px] px-5 pb-16 pt-10 md:pt-14">
        <!-- Loading -->
        <div v-if="loading" class="space-y-4" aria-hidden="true">
          <div class="mx-auto h-16 w-16 animate-pulse rounded-full bg-black/5"></div>
          <div class="mx-auto h-6 w-2/3 animate-pulse rounded bg-black/10"></div>
          <div class="mx-auto h-4 w-1/2 animate-pulse rounded bg-black/5"></div>
          <div class="h-[260px] animate-pulse rounded-[10px] bg-black/5"></div>
        </div>

        <!-- Error / not found -->
        <div v-else-if="error" class="py-10 text-center">
          <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F7E8E6] text-[#96463c]">
            <svg class="h-8 w-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v5M12 16.5v.5M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/></svg>
          </div>
          <h2 class="mt-4 font-nixie text-[22px] font-semibold text-ink">We couldn’t find that booking</h2>
          <p class="mx-auto mt-2 max-w-[460px] font-raleway text-[15px] text-ink/75">{{ error }}</p>
          <div class="mt-6 flex flex-wrap justify-center gap-3">
            <router-link to="/book" class="btn-primary">Make a new booking</router-link>
            <router-link to="/booking/lookup" class="btn-outline">Manage my booking</router-link>
          </div>
        </div>

        <!-- Success -->
        <div v-else-if="appt">
          <!-- Success mark -->
          <div class="text-center">
            <div class="mx-auto flex h-[72px] w-[72px] items-center justify-center rounded-full bg-sage/60 text-charcoal">
              <svg class="h-9 w-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M5 13l4 4L19 7"/></svg>
            </div>
            <h2 class="mt-4 font-nixie text-[24px] font-semibold text-ink md:text-[28px]">Thank you, {{ firstName }} — your request is in!</h2>
            <p class="mx-auto mt-2 max-w-[520px] font-raleway text-[15px] leading-relaxed text-ink/80">
              We’ve received your booking request and sent it straight to the salon. Our team will confirm it shortly
              {{ appt.customerEmail ? 'by email' : '' }} and on WhatsApp — keep your reference handy.
            </p>

            <!-- Reference pill -->
            <div class="mt-6 inline-flex flex-col items-center rounded-[10px] border border-dashed border-taupe bg-peach/25 px-8 py-4">
              <span class="font-raleway text-[11.5px] font-bold uppercase tracking-[0.14em] text-ink/60">Booking Reference</span>
              <span class="mt-1 select-all font-nixie text-[30px] font-semibold tracking-[0.06em] text-charcoal" data-testid="booking-reference">{{ appt.reference }}</span>
              <button type="button" class="mt-1 inline-flex items-center gap-1.5 font-raleway text-[12.5px] font-semibold text-taupe underline-offset-2 hover:underline" @click="copyRef">
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/></svg>
                {{ copied ? 'Copied!' : 'Copy reference' }}
              </button>
            </div>
          </div>

          <!-- Appointment details card -->
          <div class="mt-8 overflow-hidden rounded-[10px] border border-black/10">
            <div class="flex items-center justify-between bg-charcoal px-5 py-3.5">
              <h3 class="font-nixie text-[17px] font-semibold text-white">Appointment Details</h3>
              <span class="rounded-full px-3 py-1 font-raleway text-[11.5px] font-bold uppercase tracking-[0.08em]" :class="statusClass">{{ appt.status }}</span>
            </div>
            <dl class="grid grid-cols-1 gap-x-8 gap-y-4 px-5 py-5 sm:grid-cols-2 md:px-6">
              <div>
                <dt class="ev-dt">Services</dt>
                <dd class="ev-dd">
                  <span v-for="(s, i) in appt.services" :key="s.id || i" class="block">{{ s.name }} <span class="text-ink/60">· {{ formatDuration(s.durationMinutes) }}</span></span>
                </dd>
              </div>
              <div>
                <dt class="ev-dt">Stylist</dt>
                <dd class="ev-dd">{{ appt.staff?.name || 'No Preference' }}</dd>
              </div>
              <div>
                <dt class="ev-dt">Date</dt>
                <dd class="ev-dd">{{ appt.dateLabel }}</dd>
              </div>
              <div>
                <dt class="ev-dt">Time</dt>
                <dd class="ev-dd">{{ appt.timeLabel }} <span class="text-ink/60">· {{ formatDuration(appt.durationMinutes) }}</span></dd>
              </div>
              <div>
                <dt class="ev-dt">Booked For</dt>
                <dd class="ev-dd">{{ appt.customerName }}<br />{{ prettyPhone(appt.customerPhone) }}<span v-if="appt.customerEmail"> · {{ appt.customerEmail }}</span></dd>
              </div>
              <div>
                <dt class="ev-dt">Total</dt>
                <dd class="ev-dd font-semibold">{{ appt.totalLabel }}</dd>
              </div>
              <div v-if="appt.customerNotes" class="sm:col-span-2">
                <dt class="ev-dt">Notes</dt>
                <dd class="ev-dd">{{ appt.customerNotes }}</dd>
              </div>
            </dl>
          </div>

          <!-- What happens next -->
          <div class="mt-6 rounded-[10px] bg-cream px-5 py-5 md:px-6">
            <h3 class="font-nixie text-[17px] font-semibold text-ink">What happens next</h3>
            <ol class="mt-3 space-y-2.5 font-raleway text-[14.5px] leading-relaxed text-ink">
              <li class="flex gap-3"><span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-peach/70 font-raleway text-[12px] font-bold text-charcoal">1</span> Our team reviews your request and confirms the appointment — usually within salon hours on the same day.</li>
              <li class="flex gap-3"><span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-peach/70 font-raleway text-[12px] font-bold text-charcoal">2</span> You’ll get a confirmation message on WhatsApp or email with everything you need to know.</li>
              <li class="flex gap-3"><span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-peach/70 font-raleway text-[12px] font-bold text-charcoal">3</span> Need to change or cancel? Use your reference and phone number on the <router-link to="/booking/lookup" class="font-semibold text-taupe underline underline-offset-2">Manage Booking</router-link> page.</li>
            </ol>
          </div>

          <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
            <router-link to="/" class="btn-primary">Back to Home</router-link>
            <router-link to="/booking/lookup" class="btn-outline">Manage Booking</router-link>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { bookingService } from '@/services/catalog.service.js';
import { useBookingStore } from '@/stores/booking.store.js';
import { useSeo } from '@/composables/useSeo.js';
import { formatDuration, STATUS_META, prettyPhone } from '@/utils/format.js';

const route = useRoute();
const booking = useBookingStore();

const appt = ref(null);
const loading = ref(true);
const error = ref('');
const copied = ref(false);

const firstName = computed(() => String(appt.value?.customerName || 'there').split(' ')[0]);
const statusClass = computed(() => STATUS_META[appt.value?.status]?.cls || 'bg-white/15 text-white border-white/20');

function copyRef() {
  navigator.clipboard?.writeText(appt.value.reference).then(() => {
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 1800);
  });
}

onMounted(async () => {
  const ref = String(route.params.reference || '').toUpperCase();
  // Prefer the freshly-created booking held in the store (includes phone), else fetch via lookup
  const fresh = booking.confirmed;
  if (fresh && fresh.reference === ref) {
    appt.value = fresh;
    loading.value = false;
    booking.reset({ keepCustomer: true });
    return;
  }
  try {
    // Try lookup with stored last-4 (may not exist after refresh) — otherwise show generic error
    const phoneTail = booking.customer?.phone ? booking.customer.phone.replace(/\D/g, '').slice(-4) : '';
    appt.value = await bookingService.lookup(ref, phoneTail);
  } catch (e) {
    error.value = 'The reference may be mistyped, or the link has expired. Use “Manage my booking” with your reference and phone number.';
  } finally {
    loading.value = false;
  }
});

useSeo({ title: 'Booking Confirmed — Velvet & Sage Hair Studio', description: 'Your appointment request has been received. Keep your reference handy to manage your booking.' });
</script>

<style scoped>
.ev-dt { @apply font-raleway text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink/55; }
.ev-dd { @apply mt-1 font-raleway text-[15px] leading-snug text-charcoal; }
</style>
