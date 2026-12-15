<template>
  <div class="space-y-5">
    <div v-if="loading" class="space-y-4" aria-hidden="true">
      <div class="h-[320px] animate-pulse rounded-[10px] bg-white"></div>
      <div class="h-[260px] animate-pulse rounded-[10px] bg-white"></div>
    </div>

    <template v-else>
      <!-- WhatsApp status card -->
      <section class="rounded-[10px] border border-black/5 bg-white p-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="flex h-11 w-11 items-center justify-center rounded-full" :class="wa.live ? 'bg-[#E9F2E7] text-[#3d6b3a]' : 'bg-[#FFF3DC] text-[#8a5b12]'">
              <svg class="h-6 w-6" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm-3.8 5.6c.2 0 .5 0 .7.5l.9 2.1c.1.3 0 .5-.1.7l-.6.7c-.2.2-.2.4-.1.6.4.9 1.6 2.4 3.2 3.2.3.1.5.1.7-.1l.7-.8c.2-.2.4-.2.6-.1l2.1.9c.3.2.5.4.4.8-.1 1-1 1.8-2 1.9-1.6.2-3.9-.5-6-2.5s-3.2-4.7-3-6.3c.1-1.1.9-1.9 1.9-2z"/></svg>
            </span>
            <div>
              <h2 class="font-nixie text-[17px] font-semibold text-charcoal">WhatsApp Business Cloud API</h2>
              <p class="font-raleway text-[13px] text-ink/65">
                <template v-if="wa.live">Live — messages are being delivered to <strong class="text-charcoal">{{ settings.whatsappNumber }}</strong>.</template>
                <template v-else>Simulation mode — notifications are rendered and logged but not sent. Add <code class="rounded bg-cream px-1.5 py-0.5 text-[12px]">WHATSAPP_ACCESS_TOKEN</code>, <code class="rounded bg-cream px-1.5 py-0.5 text-[12px]">WHATSAPP_PHONE_NUMBER_ID</code> and <code class="rounded bg-cream px-1.5 py-0.5 text-[12px]">WHATSAPP_MODE=live</code> to the backend <code class="rounded bg-cream px-1.5 py-0.5 text-[12px]">.env</code> to go live.</template>
              </p>
            </div>
          </div>
          <div class="flex flex-col items-end gap-1">
            <span class="rounded-full px-3 py-1 font-raleway text-[11.5px] font-bold uppercase tracking-[0.06em]" :class="wa.live ? 'bg-[#E9F2E7] text-[#3d6b3a]' : 'bg-[#FFF3DC] text-[#8a5b12]'">{{ wa.live ? 'Live' : 'Simulation' }}</span>
            <span class="font-raleway text-[11.5px] text-ink/50">Graph v{{ wa.graphVersion }} · new-booking template: {{ wa.templates?.NEW_BOOKING || 'plain text fallback' }}</span>
          </div>
        </div>
        <p class="mt-3 rounded-[8px] bg-cream/80 px-4 py-3 font-raleway text-[12.5px] leading-relaxed text-ink/70">
          Credentials are kept <strong>only in the backend environment</strong> — never in this dashboard, never in the browser.
          The salon’s notification number below is safe to change anytime and takes effect immediately.
        </p>
      </section>

      <!-- Salon details -->
      <form class="rounded-[10px] border border-black/5 bg-white" novalidate @submit.prevent="saveSalon">
        <header class="border-b border-black/5 px-5 py-3.5">
          <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Salon Information</h2>
          <p class="mt-0.5 font-raleway text-[12.5px] text-ink/60">Shown across the website, booking messages, emails and invoices.</p>
        </header>
        <div class="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">
          <div>
            <label class="input-label" for="se-name">Salon name</label>
            <input id="se-name" v-model.trim="form.salonName" type="text" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-tag">Tagline</label>
            <input id="se-tag" v-model.trim="form.tagline" type="text" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-phone">Phone (displayed)</label>
            <input id="se-phone" v-model.trim="form.phone" type="text" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-wa">WhatsApp number for notifications <span class="font-normal normal-case text-ink/50">(digits, country code first)</span></label>
            <input id="se-wa" v-model.trim="form.whatsappNumber" type="text" inputmode="numeric" class="input-field" placeholder="919825012345" />
          </div>
          <div>
            <label class="input-label" for="se-email">Email</label>
            <input id="se-email" v-model.trim="form.email" type="email" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-map">Map search query <span class="font-normal normal-case text-ink/50">(Google Maps)</span></label>
            <input id="se-map" v-model.trim="form.mapQuery" type="text" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-addr1">Address line 1</label>
            <input id="se-addr1" v-model.trim="form.addressLine1" type="text" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-addr2">Address line 2</label>
            <input id="se-addr2" v-model.trim="form.addressLine2" type="text" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-ig">Instagram URL</label>
            <input id="se-ig" v-model.trim="form.instagramUrl" type="url" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-fb">Facebook URL</label>
            <input id="se-fb" v-model.trim="form.facebookUrl" type="url" class="input-field" />
          </div>
          <div>
            <label class="input-label" for="se-cur">Currency code</label>
            <input id="se-cur" v-model.trim="form.currency" type="text" class="input-field" placeholder="INR" />
          </div>
          <div>
            <label class="input-label" for="se-sym">Currency symbol</label>
            <input id="se-sym" v-model.trim="form.currencySymbol" type="text" class="input-field" placeholder="₹" maxlength="4" />
          </div>
          <div>
            <label class="input-label" for="se-tz">Timezone</label>
            <select id="se-tz" v-model="form.timezone" class="input-field">
              <option v-for="tz in timezones" :key="tz" :value="tz">{{ tz }}</option>
            </select>
          </div>
          <div>
            <label class="input-label" for="se-loc">Locale</label>
            <input id="se-loc" v-model.trim="form.locale" type="text" class="input-field" placeholder="en-IN" />
          </div>
          <div class="sm:col-span-2">
            <p class="input-label">Booking behaviour</p>
            <div class="flex flex-wrap gap-x-6 gap-y-2">
              <label class="inline-flex cursor-pointer items-center gap-2 font-raleway text-[14px] text-charcoal">
                <input v-model="form.autoConfirmBookings" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> Auto-confirm new bookings
              </label>
              <label class="inline-flex cursor-pointer items-center gap-2 font-raleway text-[14px] text-charcoal">
                <input v-model="form.showVerifiedReviews" type="checkbox" class="h-4 w-4 accent-[#A0886D]" /> Show verified reviews on the website
              </label>
              <div class="flex items-center gap-2">
                <label for="se-max" class="font-raleway text-[14px] text-charcoal">Max services per booking</label>
                <input id="se-max" v-model.number="form.maxServicesPerBooking" type="number" min="1" max="6" class="input-field !w-[70px] !py-1.5 !text-[13.5px]" />
              </div>
            </div>
            <p class="mt-1.5 font-raleway text-[12px] text-ink/55">Slot interval, buffers, notice and book-ahead window live in <router-link to="/admin/availability" class="font-semibold text-taupe underline underline-offset-2">Availability</router-link>.</p>
          </div>
          <p v-if="errors.salon" class="rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-3 py-2 font-raleway text-[13px] text-[#96463c] sm:col-span-2">{{ errors.salon }}</p>
        </div>
        <footer class="flex items-center justify-between border-t border-black/5 px-5 py-3.5">
          <p class="font-raleway text-[12px] text-ink/50">Changes go live within 15 seconds across the whole site.</p>
          <button type="submit" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="savingSalon">{{ savingSalon ? 'Saving…' : 'Save salon information' }}</button>
        </footer>
      </form>

      <div class="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <!-- Policies -->
        <section class="rounded-[10px] border border-black/5 bg-white">
          <header class="border-b border-black/5 px-5 py-3.5">
            <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Policies</h2>
            <p class="mt-0.5 font-raleway text-[12.5px] text-ink/60">Shown to customers on the booking confirmation and in messages.</p>
          </header>
          <div class="space-y-4 p-5">
            <div>
              <label class="input-label" for="po-cancel">Cancellation policy</label>
              <textarea id="po-cancel" v-model.trim="form.cancellationPolicy" rows="3" maxlength="400" class="input-field resize-y !text-[13.5px]"></textarea>
            </div>
            <div>
              <label class="input-label" for="po-late">Late arrival policy</label>
              <textarea id="po-late" v-model.trim="form.latePolicy" rows="2" maxlength="300" class="input-field resize-y !text-[13.5px]"></textarea>
            </div>
            <div>
              <label class="input-label" for="po-allergy">Allergy / patch test note</label>
              <textarea id="po-allergy" v-model.trim="form.allergyPolicy" rows="2" maxlength="300" class="input-field resize-y !text-[13.5px]"></textarea>
            </div>
            <div class="flex justify-end">
              <button type="button" class="btn-primary !px-5 !py-2.5 !text-[12px]" :disabled="savingPolicies" @click="savePolicies">{{ savingPolicies ? 'Saving…' : 'Save policies' }}</button>
            </div>
          </div>
        </section>

        <!-- Admin users & password -->
        <div class="space-y-5">
          <section class="rounded-[10px] border border-black/5 bg-white">
            <header class="border-b border-black/5 px-5 py-3.5">
              <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Your Account</h2>
              <p class="mt-0.5 font-raleway text-[12.5px] text-ink/60">{{ auth.user?.email }} · {{ auth.user?.role?.replace('_', ' ') }}</p>
            </header>
            <form class="space-y-3.5 p-5" novalidate @submit.prevent="changePassword">
              <div>
                <label class="input-label" for="pw-cur">Current password</label>
                <input id="pw-cur" v-model="pw.current" type="password" autocomplete="current-password" class="input-field" />
              </div>
              <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label class="input-label" for="pw-new">New password</label>
                  <input id="pw-new" v-model="pw.next" type="password" autocomplete="new-password" class="input-field" />
                </div>
                <div>
                  <label class="input-label" for="pw-rep">Repeat new password</label>
                  <input id="pw-rep" v-model="pw.repeat" type="password" autocomplete="new-password" class="input-field" />
                </div>
              </div>
              <p v-if="pw.error" class="rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-3 py-2 font-raleway text-[13px] text-[#96463c]">{{ pw.error }}</p>
              <div class="flex justify-end">
                <button type="submit" class="btn-outline !px-5 !py-2.5 !text-[12px]" :disabled="pw.saving">{{ pw.saving ? 'Updating…' : 'Update password' }}</button>
              </div>
            </form>
          </section>

          <section v-if="admins.length" class="rounded-[10px] border border-black/5 bg-white">
            <header class="border-b border-black/5 px-5 py-3.5">
              <h2 class="font-nixie text-[17px] font-semibold text-charcoal">Admin Users</h2>
            </header>
            <ul class="divide-y divide-black/5">
              <li v-for="a in admins" :key="a.id" class="flex items-center justify-between gap-3 px-5 py-3">
                <div>
                  <p class="font-raleway text-[14px] font-semibold text-charcoal">{{ a.name }} <span v-if="a.id === auth.user?.id" class="text-[12px] font-normal text-ink/50">(you)</span></p>
                  <p class="font-raleway text-[12.5px] text-ink/60">{{ a.email }} · {{ a.role?.replace('_', ' ') }} · {{ a.isActive ? 'active' : 'disabled' }}</p>
                </div>
                <span class="rounded-full px-2.5 py-0.5 font-raleway text-[10.5px] font-bold uppercase" :class="a.isActive ? 'bg-[#E9F2E7] text-[#3d6b3a]' : 'bg-[#EFEFEF] text-ink/55'">{{ a.isActive ? 'Active' : 'Disabled' }}</span>
              </li>
            </ul>
            <p class="border-t border-black/5 px-5 py-3 font-raleway text-[12px] text-ink/50">New admin users are created by a Super Admin through <code class="rounded bg-cream px-1.5 py-0.5">POST /api/admin/admins</code> — see docs/ADMIN_GUIDE.md.</p>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue';
import adminService from '@/services/admin.service.js';
import api from '@/services/api.js';
import { apiErrorMessage, apiFieldErrors } from '@/services/api.js';
import { useToast } from '@/composables/useToast.js';
import { useAuthStore } from '@/stores/auth.store.js';
import { useSiteStore } from '@/stores/site.store.js';

const toast = useToast();
const auth = useAuthStore();
const site = useSiteStore();

const loading = ref(true);
const settings = ref({});
const wa = ref({ live: false, graphVersion: '21.0', templates: {} });
const form = reactive({});
const errors = reactive({ salon: '' });
const savingSalon = ref(false);
const savingPolicies = ref(false);
const pw = reactive({ current: '', next: '', repeat: '', error: '', saving: false });
const admins = ref([]);

const timezones = ['Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Europe/London', 'America/New_York', 'Australia/Sydney'];

async function load() {
  loading.value = true;
  try {
    const res = await adminService.getSettings();
    settings.value = res.settings;
    wa.value = res.whatsapp;
    Object.assign(form, res.settings);
    if (!form.cancellationPolicy) form.cancellationPolicy = 'We kindly ask for at least 24 hours’ notice to cancel or reschedule. Late cancellations may be subject to a fee of 50% of the service value.';
    if (!form.latePolicy) form.latePolicy = 'If you arrive more than 15 minutes late we may need to shorten your service or reschedule it so we don’t keep the next guest waiting.';
    if (!form.allergyPolicy) form.allergyPolicy = 'Colour and chemical services require a patch test at least 48 hours before your first appointment — just ask us at your consultation.';
    if (auth.user?.role === 'SUPER_ADMIN') {
      try { admins.value = await adminService.listAdmins(); } catch { /* optional */ }
    }
  } catch (e) { toast.error(apiErrorMessage(e)); }
  finally { loading.value = false; }
}

async function saveSalon() {
  errors.salon = '';
  if (!form.salonName || form.salonName.length < 2) { errors.salon = 'Salon name is required.'; return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email || '')) { errors.salon = 'Please enter a valid email address.'; return; }
  savingSalon.value = true;
  try {
    const updated = await adminService.saveSettings({
      salonName: form.salonName, tagline: form.tagline, phone: form.phone, whatsappNumber: form.whatsappNumber,
      email: form.email, addressLine1: form.addressLine1, addressLine2: form.addressLine2, mapQuery: form.mapQuery,
      instagramUrl: form.instagramUrl, facebookUrl: form.facebookUrl,
      currency: form.currency, currencySymbol: form.currencySymbol, timezone: form.timezone, locale: form.locale,
      autoConfirmBookings: !!form.autoConfirmBookings, showVerifiedReviews: !!form.showVerifiedReviews,
      maxServicesPerBooking: Number(form.maxServicesPerBooking) || 3,
    });
    settings.value = updated;
    Object.assign(form, updated);
    toast.success('Salon information saved.');
    site.load(true);
  } catch (e) {
    const fe = apiFieldErrors(e);
    errors.salon = Object.values(fe)[0] || apiErrorMessage(e);
  } finally { savingSalon.value = false; }
}

async function savePolicies() {
  savingPolicies.value = true;
  try {
    await adminService.saveSettings({ cancellationPolicy: form.cancellationPolicy, latePolicy: form.latePolicy, allergyPolicy: form.allergyPolicy });
    toast.success('Policies saved.');
  } catch (e) { toast.error(apiErrorMessage(e)); }
  finally { savingPolicies.value = false; }
}

async function changePassword() {
  pw.error = '';
  if (pw.current.length < 8) { pw.error = 'Enter your current password.'; return; }
  if (pw.next.length < 10) { pw.error = 'New password must be at least 10 characters.'; return; }
  if (pw.next !== pw.repeat) { pw.error = 'The new passwords don’t match.'; return; }
  pw.saving = true;
  try {
    await api.post('/auth/change-password', { currentPassword: pw.current, newPassword: pw.next });
    pw.current = ''; pw.next = ''; pw.repeat = '';
    toast.success('Password updated. Use it next time you sign in.');
  } catch (e) { pw.error = apiErrorMessage(e); }
  finally { pw.saving = false; }
}

onMounted(load);
</script>
