<template>
  <div>
    <PageHero
      title="Contact Velvet & Sage"
      subtitle="Conveniently located in the heart of Gotri–Sevasi Road, Vadodara, Velvet & Sage offers expert hairdressing services for women, men and children."
      image="/images/hero-contact.jpg"
      image-alt="A stylist at work in the Velvet & Sage salon"
      priority
    />

    <!-- ═══════════ Contact form (reference: centred 630px form) ═══════════ -->
    <section class="bg-white">
      <div class="mx-auto w-full max-w-[640px] px-5 pb-2 pt-12 md:pt-16">
        <form class="space-y-4" novalidate @submit.prevent="submit">
          <div>
            <label for="c-name" class="sr-only">Name</label>
            <input id="c-name" v-model.trim="form.name" type="text" name="name" autocomplete="name" placeholder="Name" class="input-field !rounded-none !border-[#d9d9d9] !py-[15px]" :class="errors.name ? '!border-[#b3453a]' : ''" />
            <p v-if="errors.name" class="input-error">{{ errors.name }}</p>
          </div>
          <div>
            <label for="c-email" class="sr-only">Email</label>
            <input id="c-email" v-model.trim="form.email" type="email" name="email" autocomplete="email" placeholder="Email" class="input-field !rounded-none !border-[#d9d9d9] !py-[15px]" :class="errors.email ? '!border-[#b3453a]' : ''" />
            <p v-if="errors.email" class="input-error">{{ errors.email }}</p>
          </div>
          <div>
            <label for="c-phone" class="sr-only">Phone (optional)</label>
            <input id="c-phone" v-model.trim="form.phone" type="tel" name="phone" autocomplete="tel" placeholder="Phone (optional)" class="input-field !rounded-none !border-[#d9d9d9] !py-[15px]" />
          </div>
          <div>
            <label for="c-msg" class="sr-only">Message</label>
            <textarea id="c-msg" v-model.trim="form.message" name="message" rows="5" placeholder="Message" class="input-field resize-y !rounded-none !border-[#d9d9d9] !py-[15px]" :class="errors.message ? '!border-[#b3453a]' : ''"></textarea>
            <p v-if="errors.message" class="input-error">{{ errors.message }}</p>
          </div>
          <!-- Honeypot -->
          <input v-model="form.website" type="text" name="website" tabindex="-1" autocomplete="off" class="hidden" aria-hidden="true" />

          <button type="submit" class="btn-primary !h-[55px] w-full !py-[19px] !text-[16px]" :disabled="sending">
            <span v-if="!sending">Send</span>
            <span v-else class="inline-flex items-center gap-2"><span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>Sending…</span>
          </button>

          <p v-if="sent" class="!mt-5 rounded-[3px] border border-[#c9dcc6] bg-[#E9F2E7] px-4 py-3 text-center font-raleway text-[14.5px] text-[#3d6b3a]" role="status">
            Thank you — your message is on its way. We usually reply within one business day.
          </p>
          <p v-if="sendError" class="!mt-5 rounded-[3px] border border-[#e5c5c1] bg-[#F7E8E6] px-4 py-3 text-center font-raleway text-[14.5px] text-[#96463c]" role="alert">
            {{ sendError }}
          </p>
        </form>

        <p class="mx-auto mt-10 max-w-[560px] text-center font-raleway text-[16px] leading-[1.7] text-ink">
          Fill in the form above to make an enquiry about any of our available services. Alternatively, give us a
          <a :href="`tel:${phoneHref}`" class="underline decoration-ink/60 underline-offset-2 hover:text-coral">call</a>
          or make a
          <router-link to="/book" class="underline decoration-ink/60 underline-offset-2 hover:text-coral">booking online</router-link>.
        </p>
      </div>
    </section>

    <!-- ═══════════ Info band: Find Us / Call Us / Book Online (blush tint) ═══════════ -->
    <section class="mt-10 bg-mist md:mt-14">
      <div class="mx-auto grid w-full max-w-site grid-cols-1 gap-10 px-[6%] py-12 text-center sm:grid-cols-3 md:py-16">
        <!-- Find Us -->
        <div v-reveal>
          <svg class="mx-auto h-10 w-10 text-charcoal" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a7 7 0 00-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z"/></svg>
          <h2 class="mt-4 font-nixie text-[20px] font-semibold text-ink md:text-[24px]">Find Us</h2>
          <p class="mt-2 font-raleway text-[15px] leading-[1.55] text-ink md:text-[16px]">
            {{ settings?.addressLine1 }}<br />{{ settings?.addressLine2 }}
          </p>
        </div>
        <!-- Call Us -->
        <div v-reveal="{ delay: 70 }">
          <svg class="mx-auto h-10 w-10 text-charcoal" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z"/></svg>
          <h2 class="mt-4 font-nixie text-[20px] font-semibold text-ink md:text-[24px]">Call Us</h2>
          <p class="mt-2 font-raleway text-[15px] text-ink md:text-[16px]">
            <a :href="`tel:${phoneHref}`" class="hover:text-coral">{{ settings?.phone }}</a><br />
            <a :href="`mailto:${settings?.email}`" class="hover:text-coral">{{ settings?.email }}</a>
          </p>
        </div>
        <!-- Book Online -->
        <div v-reveal="{ delay: 140 }">
          <svg class="mx-auto h-10 w-10 text-charcoal" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm0 16H5V9h14v10zm0-12H5V5h14v2zm-8.09 4.59L9.5 13l-1.41-1.41L7 12.68l2.5 2.5 4.59-4.59-1.41-1.41z"/></svg>
          <h2 class="mt-4 font-nixie text-[20px] font-semibold text-ink md:text-[24px]">Book Online</h2>
          <p class="mt-2 font-raleway text-[15px] text-ink md:text-[16px]">
            <router-link to="/book" class="hover:text-coral">Lock in an Appointment</router-link><br />
            <a :href="whatsappHref" target="_blank" rel="noopener" class="hover:text-coral">Chat on WhatsApp</a>
          </p>
        </div>
      </div>
    </section>

    <!-- ═══════════ Opening hours + Map ═══════════ -->
    <section class="bg-white">
      <div class="mx-auto grid w-full max-w-site grid-cols-1 gap-8 px-[4%] py-10 md:grid-cols-[340px_1fr] md:gap-10 md:py-14">
        <!-- Hours -->
        <div v-reveal>
          <h2 class="font-nixie text-[24px] font-semibold text-ink">Opening Hours</h2>
          <ul class="mt-5 divide-y divide-black/5 border-y border-black/5">
            <li v-for="row in hoursRows" :key="row.day" class="flex items-center justify-between py-2.5 font-raleway text-[15px] text-ink">
              <span class="font-medium">{{ row.day }}</span>
              <span :class="row.isClosed ? 'text-ink/55' : ''">{{ row.text }}</span>
            </li>
          </ul>
          <p class="mt-5 font-raleway text-[13.5px] leading-relaxed text-ink/70">
            Walk-ins are welcome when we have space, but booking ahead guarantees your preferred stylist and time.
          </p>
        </div>

        <!-- Map -->
        <div class="overflow-hidden rounded-[10px] border border-black/5" v-reveal="{ delay: 80 }">
          <iframe
            :title="`Map showing the location of ${settings?.salonName || 'Velvet & Sage Hair Studio'}`"
            class="h-[360px] w-full md:h-[420px]"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            :src="mapSrc"
          ></iframe>
        </div>
      </div>
    </section>

    <InstaStrip />
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue';
import { catalogService } from '@/services/catalog.service.js';
import { apiErrorMessage, apiFieldErrors } from '@/services/api.js';
import { useSiteStore } from '@/stores/site.store.js';
import { useSeo } from '@/composables/useSeo.js';
import PageHero from '@/components/site/PageHero.vue';
import InstaStrip from '@/components/site/InstaStrip.vue';

const site = useSiteStore();
const settings = computed(() => site.settings);
const hoursRows = computed(() => site.hoursRows);
const phoneHref = computed(() => (settings.value?.phone || '').replace(/[^\d+]/g, ''));
const whatsappHref = computed(() => `https://wa.me/${(settings.value?.whatsappNumber || '').replace(/\D/g, '')}`);
const mapSrc = computed(() => {
  const q = encodeURIComponent(settings.value?.mapQuery || 'Gotri Sevasi Road Vadodara Gujarat');
  return `https://www.google.com/maps?q=${q}&output=embed`;
});

const form = reactive({ name: '', email: '', phone: '', message: '', website: '' });
const errors = reactive({});
const sending = ref(false);
const sent = ref(false);
const sendError = ref('');

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  if (form.name.length < 2) errors.name = 'Please enter your name';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) errors.email = 'Please enter a valid email address';
  if (form.message.length < 10) errors.message = 'Please write a short message (at least 10 characters)';
  return Object.keys(errors).length === 0;
}

async function submit() {
  sent.value = false;
  sendError.value = '';
  if (!validate()) return;
  sending.value = true;
  try {
    await catalogService.sendContact({ name: form.name, email: form.email, phone: form.phone, message: form.message, website: form.website });
    sent.value = true;
    form.name = ''; form.email = ''; form.phone = ''; form.message = '';
  } catch (e) {
    const f = apiFieldErrors(e);
    Object.assign(errors, f);
    sendError.value = apiErrorMessage(e);
  } finally {
    sending.value = false;
  }
}

useSeo({
  title: 'Contact & Location — Velvet & Sage Hair Studio, Vadodara',
  description: 'Find Velvet & Sage Hair Studio on Gotri–Sevasi Road, Vadodara. Opening hours, phone, WhatsApp, email and a contact form — or book your appointment online.',
});
</script>
