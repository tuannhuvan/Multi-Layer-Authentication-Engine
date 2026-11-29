/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Poppins"', '"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        akademi: {
          bg: '#F3F4FF',
          purple: '#4D44B5',
          orange: '#FB7D5B',
          yellow: '#FCC43E',
          navy: '#303972',
          muted: '#A098AE',
          green: '#4CBC9A',
          red: '#FF4550',
          darkBg: '#16171B',
          darkCard: '#21232B',
        },
        canvas: '#070A11',
        panel: '#0C111D',
        inset: '#05070C',
        shield: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          500: '#0284c7',
          600: '#0369a1',
          700: '#075985',
          900: '#0c4a6e',
        },
      },
    },
  },
  plugins: [],
};
