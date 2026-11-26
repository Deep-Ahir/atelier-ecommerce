/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#FAF9F6',
        'surface-bright': '#FAF9F6',
        'surface-container-lowest': '#FFFFFF',
        'surface-container-low': '#F4F3F1',
        'surface-container': '#EFEEEB',
        'surface-container-high': '#E9E8E5',
        'surface-container-highest': '#E3E2E0',
        'surface-dim': '#DBDAD7',
        background: '#FAF9F6',
        'on-background': '#1A1A1A',
        'on-surface': '#1A1A1A',
        'on-surface-variant': '#444748',
        primary: '#1A1A1A',
        'on-primary': '#FFFFFF',
        'primary-container': '#1C1B1B',
        secondary: '#666666',
        'on-secondary': '#FFFFFF',
        'tertiary-fixed': '#E5E0D8',
        outline: '#747878',
        'outline-variant': '#E5E0D8',
        border: '#E5E0D8',
        error: '#BA1A1A',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        none: '0px',
        sm: '2px',
        DEFAULT: '0px',
      },
      spacing: {
        margin: '3rem',
        'margin-mobile': '1.25rem',
      },
    },
  },
  plugins: [],
};
