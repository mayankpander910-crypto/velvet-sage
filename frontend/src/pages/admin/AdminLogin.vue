<template>
  <div class="flex min-h-screen items-center justify-center bg-[#3F444B] px-4 py-10">
    <div class="w-full max-w-[420px]">
      <!-- Brand -->
      <div class="text-center">
        <router-link to="/" class="inline-block">
          <img src="/images/logo.svg" alt="Velvet & Sage Hair Studio" class="mx-auto h-[92px] w-auto" width="240" height="196" />
        </router-link>
        <h1 class="mt-4 font-nixie text-[24px] font-semibold text-white">Admin Studio</h1>
        <p class="mt-1 font-raleway text-[14px] text-white/60">Sign in to manage bookings, services and the studio.</p>
      </div>

      <!-- Card -->
      <form class="mt-6 rounded-[12px] bg-white p-6 shadow-2xl md:p-8" novalidate @submit.prevent="submit">
        <div>
          <label for="adm-email" class="input-label">Email address</label>
          <input id="adm-email" v-model.trim="form.email" type="email" name="email" autocomplete="username" required placeholder="you@velvetsage.in" class="input-field" :class="errors.email ? '!border-[#b3453a]' : ''" :disabled="busy" />
          <p v-if="errors.email" class="input-error">{{ errors.email }}</p>
        </div>

        <div class="mt-4">
          <label for="adm-pass" class="input-label">Password</label>
          <div class="relative">
            <input id="adm-pass" v-model="form.password" :type="showPass ? 'text' : 'password'" name="password" autocomplete="current-password" required placeholder="••••••••••" class="input-field !pr-12" :class="errors.password ? '!border-[#b3453a]' : ''" :disabled="busy" />
            <button type="button" class="absolute right-3 top-1/2 -translate-y-1/2 text-ink/50 hover:text-ink" :aria-label="showPass ? 'Hide password' : 'Show password'" @click="showPass = !showPass">
              <svg v-if="!showPass" class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
              <svg v-else class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 3l18 18M10.6 5.2A10.9 10.9 0 0112 5c6.5 0 10 7 10 7a17.6 17.6 0 01-3.2 4.2M6.3 6.5A17 17 0 002 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-.9"/></svg>
            </button>
          </div>
          <p v-if="errors.password" class="input-error">{{ errors.password }}</p>
        </div>

        <p v-if="serverError" class="mt-4 rounded-[6px] border border-[#e5c5c1] bg-[#F7E8E6] px-4 py-3 font-raleway text-[13.5px] text-[#96463c]" role="alert">{{ serverError }}</p>

        <button type="submit" class="btn-primary mt-6 w-full !py-[15px]" :disabled="busy">
          <span v-if="!busy">Sign In</span>
          <span v-else class="inline-flex items-center gap-2"><span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span>Signing in…</span>
        </button>

        <p class="mt-4 text-center font-raleway text-[12.5px] text-ink/55">
          Protected area — authorised staff only. Sessions expire automatically.
        </p>
      </form>

      <p class="mt-5 text-center">
        <router-link to="/" class="font-raleway text-[13px] text-white/60 underline-offset-2 hover:text-white hover:underline">← Back to the website</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth.store.js';
import { apiErrorMessage } from '@/services/api.js';

const router = useRouter();
const route = useRoute();
const auth = useAuthStore();

const form = reactive({ email: '', password: '' });
const errors = reactive({});
const serverError = ref('');
const busy = ref(false);
const showPass = ref(false);

async function submit() {
  Object.keys(errors).forEach((k) => delete errors[k]);
  serverError.value = '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) errors.email = 'Enter your email address';
  if (form.password.length < 6) errors.password = 'Enter your password';
  if (Object.keys(errors).length) return;

  busy.value = true;
  try {
    await auth.login(form.email, form.password);
    const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/admin') ? route.query.redirect : '/admin/dashboard';
    router.replace(redirect);
  } catch (e) {
    serverError.value = e?.response?.status === 401
      ? 'That email and password don’t match our records. Please try again.'
      : apiErrorMessage(e);
  } finally {
    busy.value = false;
  }
}
</script>
