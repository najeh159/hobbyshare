/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bone: '#F6F4EE',
        ink: '#151614',
        surface: '#FFFFFF',
        muted: '#6C7066',
        line: '#E5E1D5',
        lime: {
          DEFAULT: '#CBF56A',
          dark: '#B5E84A',
          soft: '#F0F9D6',
        },
        danger: '#C4483D',
        'danger-soft': '#FBEBE9',
      },
      fontFamily: {
        display: ['Tajawal', '"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Cairo', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 8px rgba(21, 22, 20, 0.04), 0 18px 40px -24px rgba(21, 22, 20, 0.25)',
        lift: '0 6px 16px rgba(21, 22, 20, 0.05), 0 30px 60px -28px rgba(21, 22, 20, 0.32)',
        inset: 'inset 0 1px 0 rgba(255,255,255,0.5)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-500px 0' },
          '100%': { backgroundPosition: '500px 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.65s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fade-in 0.4s ease both',
        'pop-in': 'pop-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) both',
        shimmer: 'shimmer 1.8s linear infinite',
      },
    },
  },
  plugins: [],
};
