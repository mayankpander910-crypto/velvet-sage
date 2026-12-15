import { createApp } from 'vue';
import { createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import Aura from '@primevue/themes/aura';

import App from './App.vue';
import router from './router/index.js';
import { revealDirective } from './composables/useReveal.js';
import './assets/css/main.css';

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.use(PrimeVue, {
  theme: {
    preset: Aura,
    options: {
      darkModeSelector: '.never-dark',
      cssLayer: { name: 'primevue', order: 'tailwind, primevue' },
    },
  },
});
app.use(ToastService);
app.directive('reveal', revealDirective);

app.mount('#app');
