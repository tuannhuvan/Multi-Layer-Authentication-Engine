/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', '"Plus Jakarta Sans"', '"Segoe UI"', 'Roboto', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Cascadia Mono"', 'Consolas', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        edu: {
          canvas: '#F8FAFC',
          surface: '#FFFFFF',
          ice: '#EFF6FF',
          'ice-soft': '#F8FAFC',
          border: '#E2E8F0',
          'border-soft': '#E2E8F0',
          ink: '#0F172A',
          body: '#1E293B',
          muted: '#64748B',
          primary: '#2563EB',
          'primary-hover': '#1D4ED8',
          teal: '#0D9488',
          success: '#16A34A',
          warning: '#D97706',
          danger: '#DC2626',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04)',
        'card-hover': '0 4px 12px rgba(15, 23, 42, 0.06)',
      },
    },
  },
  plugins: [],
};
