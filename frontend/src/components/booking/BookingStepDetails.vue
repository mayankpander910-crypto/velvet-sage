<template>
  <!-- STEP 4 — Customer details + confirm -->
  <div>
    <h2 class="font-nixie text-[22px] font-semibold text-ink md:text-[26px]">Your details</h2>
    <p class="mt-1.5 font-raleway text-[14.5px] text-ink/80">No account needed — just your name and a number so we can reach you about your appointment.</p>

    <form class="mt-6 space-y-5" novalidate @submit.prevent="handleSubmit">
      <!-- Full name -->
      <div>
        <label for="b-name" class="input-label">Full name <span class="text-[#b3453a]">*</span></label>
        <input id="b-name" v-model.trim="booking.customer.name" type="text" name="name" autocomplete="name" placeholder="e.g. Priya Mehta" class="input-field" :class="errors.name ? '!border-[#b3453a]' : ''" />
        <p v-if="errors.name" class="input-error">{{ errors.name }}</p>
      </div>

      <!-- Mobile with country code -->
      <div>
        <label for="b-phone" class="input-label">Mobile number <span class="text-[#b3453a]">*</span></label>
        <div class="flex gap-2">
          <select v-model="booking.customer.countryCode" class="input-field w-[112px] shrink-0 !pr-2" aria-label="Country code">
            <option v-for="c in countryCodes" :key="c.code" :value="c.code">{{ c.flag }} {{ c.code }}</option>
          </select>
          <input id="b-phone" v-model.trim="booking.customer.phone" type="tel" name="tel" inputmode="numeric" autocomplete="tel-national" placeholder="98250 12345" class="input-field min-w-0 flex-1" :class="errors.phone ? '!border-[#b3453a]' : ''" />
        </div>
        <p v-if="errors.phone" class="input-error">{{ errors.phone }}</p>
        <p v-else class="mt-1 font-raleway text-[12.5px] text-ink/60">We’ll only contact you about this booking.</p>
      </div>

      <!-- Email -->
      <div>
        <label for="b-email" class="input-label">Email address <span class="text-[#b3453a]">*</span></label>
        <input id="b-email" v-model.trim="booking.customer.email" type="email" name="email" autocomplete="email" placeholder="you@example.com" class="input-field" :class="errors.email ? '!border-[#b3453a]' : ''" />
        <p v-if="errors.email" class="input-error">{{ errors.email }}</p>
      </div>

      <!-- Notes -->
      <div>
        <label for="b-notes" class="input-label">Anything we should know? <span class="font-normal normal-case text-ink/50">(optional)</span></label>
        <textarea id="b-notes" v-model.trim="booking.notes" name="notes" rows="4" maxlength="500" placeholder="Hair history, colour you’ve had before, allergies, occasion…" class="input-field resize-y"></textarea>
        <p class="mt-1 text-right font-raleway text-[12px] text-ink/50">{{ booking.notes.length }} / 500</p>
      </div>

      <!-- honeypot -->
      <input v-model="honeypot" type="text" name="website" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true" />

      <!-- server error -->
      <p v-if="serverError" class="rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-4 py-3 font-raleway text-[14px] text-[#96463c]" role="alert">{{ serverError }}</p>

      <div class="flex items-center justify-between gap-3 pt-1">
        <button type="button" class="btn-outline" @click="booking.step = 3">
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
          Back
        </button>
        <button type="submit" class="btn-primary min-w-[210px]" :disabled="booking.submitting" :class="booking.submitting ? 'cursor-wait opacity-70' : ''">
          <template v-if="!booking.submitting">Confirm Booking</template>
          <template v-else>
            <span class="inline-flex items-center gap-2">
              <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
              Booking…
            </span>
          </template>
        </button>
      </div>

      <p class="font-raleway text-[12.5px] leading-relaxed text-ink/60">
        By confirming you agree to our booking policy — we hold your slot for 10 minutes and the salon confirms every request personally.
      </p>
    </form>
  </div>
</template>

<script setup>
import { reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useBookingStore } from '@/stores/booking.store.js';
import { apiErrorMessage, apiFieldErrors } from '@/services/api.js';

const booking = useBookingStore();
const router = useRouter();

const honeypot = ref('');
const errors = reactive({});
const serverError = ref('');

const countryCodes = [
  { code: '+91', flag: '🇮🇳' },
  { code: '+1', flag: '🇺🇸' },
  { code: '+44', flag: '🇬🇧' },
  { code: '+61', flag: '🇦🇺' },
  { code: '+971', flag: '🇦🇪' },
  { code: '+65', flag: '🇸🇬' },
];

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (booking.customer.name.length < 2) errors.name = 'Please enter your full name';
  const digits = booking.customer.phone.replace(/\D/g, '');
  if (digits.length < 8) errors.phone = 'Please enter a valid mobile number (at least 8 digits)';
  else if (digits.length > 13) errors.phone = 'That number looks too long — please check it';
  // Email is required in step 4 (API accepts empty for lookup bookings, but the wizard asks for it)
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(booking.customer.email)) errors.email = 'Please enter a valid email address';
  return Object.keys(errors).length === 0;
}

async function handleSubmit() {
  serverError.value = '';
  if (!validate()) return;
  if (honeypot.value) return; // silently drop bots

  booking.persist();

  try {
    const result = await booking.createBooking();
    router.push({ name: 'booking-confirmed', params: { reference: result.reference } });
  } catch (e) {
    const fieldErrors = apiFieldErrors(e);
    Object.assign(errors, fieldErrors);
    serverError.value = apiErrorMessage(e);
    // If the slot was taken in the meantime, guide the user back to step 3
    if (e?.response?.status === 409) {
      setTimeout(() => { booking.startMinute = null; booking.step = 3; }, 1800);
    }
  }
}

// Clear server error as soon as the user edits anything
watch(() => [booking.customer.name, booking.customer.phone, booking.customer.email], () => { serverError.value = ''; });
</script>
