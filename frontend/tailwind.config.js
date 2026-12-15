/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        // Palette lifted from the reference design system
        peach: '#FFE4CF',
        blush: '#D8B8B5',
        sage: '#C3CCC3',
        sand: '#BEB9B2',
        taupe: '#A0886D',
        ink: '#666666',      // body text
        charcoal: '#3F444B', // heading text
        cream: '#F9F8F5',    // off-white secondary
        ivory: '#FFFDF9',
        coral: '#D9A89E',    // hover accent (buttons, links)
        mist: '#F9F4F2',     // light beige section background
      },
      fontFamily: {
        nixie: ['"Nixie One"', 'Georgia', 'serif'],
        raleway: ['Raleway', 'system-ui', 'sans-serif'],
        script: ['"Qwitcher Grypen"', 'cursive'],
        seriflight: ['"Roboto Serif"', 'Georgia', 'serif'],
        open: ['"Open Sans"', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        site: '1300px',
        tiles: '1000px',
      },
    },
  },
  plugins: [],
};
