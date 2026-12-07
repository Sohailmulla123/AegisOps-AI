/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          primary: '#F5EFE6',
          secondary: '#EAE0D2',
          card: '#FFFDF9',
        },
        espresso: {
          primary: '#4A3028',
          dark: '#2C1E1A',
          secondary: '#765545',
          taupe: '#A58D79',
          border: '#DED0C0',
        },
        ink: {
          primary: '#30231F',
          secondary: '#806F63',
        },
        status: {
          critical: '#9B3B36',
          high: '#B85D2A',
          medium: '#A67B2E',
          low: '#3F6E4C',
          info: '#6E5649',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(44, 30, 26, 0.06), 0 4px 14px rgba(44, 30, 26, 0.04)',
      },
    },
  },
  plugins: [],
};
