import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          forest: '#14532D',
          'forest-hover': '#0F3D21',
          secondary: '#166534',
          tint: '#ECFDF5',
        },
        hydro: {
          DEFAULT: '#0369A1',
          hover: '#075985',
          tint: '#F0F9FF',
        },
        surface: {
          bg: '#F8FAFC',
          card: '#FFFFFF',
          subtle: '#F1F5F9',
        },
        ink: {
          primary: '#1E293B',
          secondary: '#475569',
        },
        border: {
          subtle: '#CBD5E1',
          light: '#E2E8F0',
          interactive: '#64748B',
        },
        status: {
          error: '#B91C1C',
          'error-bg': '#FEF2F2',
          warning: '#92400E',
          'warning-bg': '#FFFBEB',
          success: '#166534',
          'success-bg': '#F0FDF4',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
