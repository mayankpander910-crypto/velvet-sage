<template>
  <div>
    <section class="bg-sage/75">
      <div class="mx-auto w-full max-w-site px-[5%] pb-8 pt-8 md:pb-10 md:pt-10">
        <h1 class="h-page">Manage My Booking</h1>
        <p class="mt-2 max-w-[560px] font-raleway text-[15px] leading-[1.5] text-ink md:text-[16px]">
          Enter your booking reference and the last 4 digits of the phone number you booked with to view or cancel your appointment.
        </p>
      </div>
    </section>

    <section class="bg-white">
      <div class="mx-auto w-full max-w-[720px] px-5 pb-16 pt-10 md:pt-12">
        <!-- Lookup form -->
        <form class="rounded-[10px] border border-black/10 bg-cream/60 p-5 md:p-6" novalidate @submit.prevent="lookup">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="l-ref" class="input-label">Booking reference</label>
              <input id="l-ref" v-model.trim="form.reference" type="text" name="reference" placeholder="VS-XXXXXX" autocomplete="off" autocapitalize="characters" class="input-field font-semibold uppercase tracking-[0.06em]" :class="errors.reference ? '!border-[#b3453a]' : ''" />
              <p v-if="errors.reference" class="input-error">{{ errors.reference }}</p>
            </div>
            <div>
              <label for="l-phone" class="input-label">Last 4 digits of phone</label>
              <input id="l-phone" v-model.trim="form.phoneTail" type="text" name="phoneTail" inputmode="numeric" maxlength="4" placeholder="e.g. 2345" autocomplete="off" class="input-field" :class="errors.phoneTail ? '!border-[#b3453a]' : ''" />
              <p v-if="errors.phoneTail" class="input-error">{{ errors.phoneTail }}</p>
            </div>
          </div>

          <p v-if="lookupError" class="mt-4 rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-4 py-3 font-raleway text-[14px] text-[#96463c]" role="alert">{{ lookupError }}</p>

          <button type="submit" class="btn-primary mt-5 w-full sm:w-auto" :disabled="searching">
            <span v-if="searching" class="inline-flex items-center gap-2"><span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>Searching…</span>
            <span v-else>Find My Booking</span>
          </button>
        </form>

        <!-- Result -->
        <transition enter-active-class="transition duration-300" enter-from-class="opacity-0 translate-y-2">
          <div v-if="appt" class="mt-8 overflow-hidden rounded-[10px] border border-black/10">
            <div class="flex flex-wrap items-center justify-between gap-2 bg-charcoal px-5 py-3.5">
              <h2 class="font-nixie text-[17px] font-semibold text-white">Booking {{ appt.reference }}</h2>
              <span class="rounded-full bg-white/15 px-3 py-1 font-raleway text-[11.5px] font-bold uppercase tracking-[0.08em] text-white">{{ appt.status }}</span>
            </div>
            <dl class="grid grid-cols-1 gap-x-8 gap-y-4 px-5 py-5 sm:grid-cols-2 md:px-6">
              <div>
                <dt class="ev-dt">Services</dt>
                <dd class="ev-dd"><span v-for="(s, i) in appt.services" :key="i" class="block">{{ s.name }} <span class="text-ink/60">· {{ formatDuration(s.durationMinutes) }}</span></span></dd>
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
                <dt class="ev-dt">Name</dt>
                <dd class="ev-dd">{{ appt.customerName }}</dd>
              </div>
              <div>
                <dt class="ev-dt">Total</dt>
                <dd class="ev-dd font-semibold">{{ appt.totalLabel }}</dd>
              </div>
            </dl>

            <!-- Cancel section -->
            <div v-if="canCancel" class="border-t border-black/5 bg-cream/60 px-5 py-4 md:px-6">
              <div v-if="!confirmingCancel">
                <button type="button" class="btn-outline !border-[#96463c] !text-[#96463c] hover:!bg-[#F7E8E6]" @click="confirmingCancel = true">Cancel this appointment</button>
                <p class="mt-2 font-raleway text-[12.5px] text-ink/60">Free cancellation up to 24 hours before your appointment time.</p>
              </div>
              <div v-else class="rounded-[8px] border border-[#e5c5c1] bg-[#F7E8E6] p-4">
                <p class="font-raleway text-[14.5px] font-semibold text-[#96463c]">Are you sure you want to cancel?</p>
                <p class="mt-1 font-raleway text-[13.5px] text-ink/80">Your slot will be released to other clients. This can’t be undone.</p>
                <div class="mt-3 flex flex-wrap gap-2">
                  <button type="button" class="btn-primary !bg-[#96463c] !text-[13px] hover:!bg-[#7d372e]" :disabled="cancelling" @click="doCancel">
                    {{ cancelling ? 'Cancelling…' : 'Yes, cancel my booking' }}
                  </button>
                  <button type="button" class="btn-outline !text-[13px]" :disabled="cancelling" @click="confirmingCancel = false">Keep my booking</button>
                </div>
              </div>
              <p v-if="cancelError" class="mt-3 font-raleway text-[13.5px] text-[#96463c]">{{ cancelError }}</p>
            </div>
            <div v-else class="border-t border-black/5 bg-cream/60 px-5 py-3.5 md:px-6">
              <p class="font-raleway text-[13.5px] text-ink/70">This appointment can no longer be cancelled online{{ appt.status !== 'PENDING' && appt.status !== 'CONFIRMED' ? ` (status: ${appt.status.toLowerCase().replace('_', ' ')})` : ' — please call the salon' }}.</p>
            </div>
          </div>
        </transition>

        <!-- Cancelled confirmation -->
        <div v-if="cancelled" class="mt-6 rounded-[8px] border border-[#c9dcc6] bg-[#E9F2E7] px-4 py-3 font-raleway text-[14.5px] text-[#3d6b3a]" role="status">
          Your booking has been cancelled and the salon has been notified. We hope to see you again soon!
        </div>

        <p class="mt-8 text-center font-raleway text-[14px] text-ink/70">
          Need a new appointment? <router-link to="/book" class="font-semibold text-taupe underline underline-offset-2">Book online</router-link> or call us.
        </p>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue';
import { bookingService } from '@/services/catalog.service.js';
import { apiErrorMessage } from '@/services/api.js';
import { useSeo } from '@/composables/useSeo.js';
import { formatDuration, prettyPhone } from '@/utils/format.js';

const form = reactive({ reference: '', phoneTail: '' });
const errors = reactive({});
const lookupError = ref('');
const searching = ref(false);
const appt = ref(null);
const confirmingCancel = ref(false);
const cancelling = ref(false);
const cancelError = ref('');
const cancelled = ref(false);

const canCancel = computed(() => ['PENDING', 'CONFIRMED'].includes(appt.value?.status) && !cancelled.value);

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (!/^[A-Za-z]{2}-[A-Za-z0-9]{4,8}$/.test(form.reference.trim())) errors.reference = 'Reference looks like VS-ABC123';
  if (!/^\d{4}$/.test(form.phoneTail)) errors.phoneTail = 'Enter the last 4 digits';
  return Object.keys(errors).length === 0;
}

async function lookup() {
  lookupError.value = '';
  cancelled.value = false;
  appt.value = null;
  if (!validate()) return;
  searching.value = true;
  try {
    appt.value = await bookingService.lookup(form.reference.trim().toUpperCase(), form.phoneTail);
  } catch (e) {
    lookupError.value = e?.response?.status === 404
      ? 'We couldn’t find a booking with that reference and phone number. Please double-check and try again.'
      : apiErrorMessage(e);
  } finally {
    searching.value = false;
  }
}

async function doCancel() {
  cancelling.value = true;
  cancelError.value = '';
  try {
    const res = await bookingService.cancel(appt.value.reference, form.phoneTail);
    appt.value = res || { ...appt.value, status: 'CANCELLED' };
    cancelled.value = true;
    confirmingCancel.value = false;
  } catch (e) {
    cancelError.value = apiErrorMessage(e);
  } finally {
    cancelling.value = false;
  }
}

useSeo({ title: 'Manage My Booking — Velvet & Sage Hair Studio', description: 'View or cancel your Velvet & Sage appointment with your booking reference and phone number.' });
</script>

<style scoped>
.ev-dt { @apply font-raleway text-[11.5px] font-bold uppercase tracking-[0.1em] text-ink/55; }
.ev-dd { @apply mt-1 font-raleway text-[15px] leading-snug text-charcoal; }
</style>
