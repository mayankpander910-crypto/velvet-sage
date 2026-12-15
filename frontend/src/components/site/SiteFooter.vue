<template>
  <!-- Footer (reference: centred 800px block — quick links left, logo+social centre, services right — peach copyright strip below) -->
  <footer class="bg-white">
    <div class="mx-auto w-full max-w-[800px] px-5 pb-8 pt-10 md:pb-16 md:pt-[70px]">
      <!-- Mobile: logo + socials first, then 2-col links. Desktop: 3-col row. -->
      <div class="flex flex-col md:flex-row md:items-start">
        <!-- Left: Quick links -->
        <div class="order-2 mt-8 w-1/2 md:order-1 md:mt-0 md:w-[30%]">
          <h6 class="mb-4 font-raleway text-[15px] font-semibold uppercase tracking-[0.02em] text-ink md:mb-5 md:text-[16px]">Quick Links</h6>
          <ul class="space-y-2.5 font-raleway text-[14px] text-ink md:space-y-3 md:text-[16px]">
            <li><router-link to="/book" class="transition-colors hover:text-coral">Book Online</router-link></li>
            <li><router-link to="/services" class="transition-colors hover:text-coral">Our Services</router-link></li>
            <li><router-link to="/gallery" class="transition-colors hover:text-coral">Gallery</router-link></li>
            <li><a :href="`tel:${phoneHref}`" class="transition-colors hover:text-coral">{{ settings?.phone }}</a></li>
          </ul>
        </div>

        <!-- Centre: logo + social icons -->
        <div class="order-1 flex w-full flex-col items-center md:order-2 md:w-[40%]">
          <router-link to="/" aria-label="Velvet & Sage Hair Studio — home">
            <img src="/images/logo.svg" alt="Velvet & Sage Hair Studio" class="h-[118px] w-auto md:h-[110px]" width="150" height="120" loading="lazy" />
          </router-link>
          <div class="mt-5 flex items-center gap-[22px] text-charcoal">
            <a :href="settings?.facebookUrl || '#'" target="_blank" rel="noopener" aria-label="Facebook" class="transition-colors hover:text-coral">
              <svg class="h-[26px] w-[26px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 12.061C22 6.505 17.523 2 12 2S2 6.505 2 12.061c0 5.022 3.657 9.184 8.438 9.939v-7.03h-2.54v-2.909h2.54V9.845c0-2.522 1.492-3.915 3.777-3.915 1.094 0 2.238.197 2.238.197v2.476h-1.26c-1.243 0-1.63.775-1.63 1.571v1.887h2.773l-.443 2.908h-2.33V22c4.78-.755 8.437-4.917 8.437-9.939z"/></svg>
            </a>
            <a :href="settings?.instagramUrl || '#'" target="_blank" rel="noopener" aria-label="Instagram" class="transition-colors hover:text-coral">
              <svg class="h-[26px] w-[26px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
            </a>
            <a :href="`tel:${phoneHref}`" aria-label="Call the salon" class="transition-colors hover:text-coral">
              <svg class="h-[26px] w-[26px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1.02l-2.2 2.2z"/></svg>
            </a>
            <router-link to="/book" aria-label="Book an appointment" class="transition-colors hover:text-coral">
              <svg class="h-[26px] w-[26px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm0 16H5V9h14v10zm0-12H5V5h14v2zm-8.09 4.59L9.5 13l-1.41-1.41L7 12.68l2.5 2.5 4.59-4.59-1.41-1.41z"/></svg>
            </router-link>
          </div>
        </div>

        <!-- Right: Services -->
        <div class="order-3 mt-8 w-1/2 text-left md:mt-0 md:w-[30%] md:text-right">
          <h6 class="mb-4 font-raleway text-[15px] font-semibold uppercase tracking-[0.02em] text-ink md:mb-5 md:text-[16px]">Services</h6>
          <ul class="space-y-2.5 font-raleway text-[14px] text-ink md:space-y-3 md:text-[16px]">
            <li v-for="link in footerServices" :key="link.label">
              <router-link :to="{ path: '/services', hash: link.hash }" class="transition-colors hover:text-coral">{{ link.label }}</router-link>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Copyright strip -->
    <div class="bg-peach px-5 py-4 text-center">
      <p class="font-raleway text-[14px] leading-[1.5] text-ink">© {{ salonName }} {{ year }} | All Rights Reserved</p>
      <p class="font-raleway text-[14px] leading-[1.5] text-ink">Crafted with care in Vadodara</p>
    </div>
  </footer>
</template>

<script setup>
import { computed } from 'vue';
import { useSiteStore } from '@/stores/site.store.js';

const site = useSiteStore();
const settings = computed(() => site.settings);
const salonName = computed(() => settings.value?.salonName || 'Velvet & Sage Hair Studio');
const phoneHref = computed(() => (settings.value?.phone || '').replace(/[^\d+]/g, ''));
const year = new Date().getFullYear();

const footerServices = [
  { label: 'Haircuts', hash: '#haircuts' },
  { label: 'Colour & Highlights', hash: '#colour' },
  { label: 'Styling', hash: '#styling' },
  { label: 'Treatments', hash: '#treatments' },
];
</script>
