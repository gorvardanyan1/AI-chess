/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          50: '#f6f5f2',
          100: '#e9e6dd',
          200: '#d3cdc0',
          300: '#b3aa97',
          400: '#8f8470',
          500: '#6f6453',
          600: '#564d40',
          700: '#3f3830',
          800: '#2a2620',
          900: '#1a1814',
          950: '#0f0e0b',
        },
        board: {
          light: '#eaddc4',
          dark: '#9c6b3f',
          lightAlt: '#f0e6d2',
          darkAlt: '#7a4f2c',
        },
        accent: {
          50: '#fff8eb',
          100: '#ffefc6',
          200: '#ffd97f',
          300: '#ffc23c',
          400: '#f5a623',
          500: '#d98a14',
          600: '#b36c0d',
          700: '#8a520f',
          800: '#6b3f12',
          900: '#4d2c10',
        },
        sage: {
          400: '#7fa67d',
          500: '#5a8459',
          600: '#3f6440',
        },
        crimson: {
          400: '#e85d6a',
          500: '#c93748',
          600: '#a32635',
        },
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.92)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-18px) rotate(2deg)' },
        },
        'float-medium': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'glow-pulse': {
          '0%, 100%': { opacity: '0.4' },
          '50%': { opacity: '0.9' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        'piece-enter': {
          '0%': { opacity: '0', transform: 'scale(0.3) translateY(-8px)' },
          '60%': { opacity: '1', transform: 'scale(1.1) translateY(0)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'slide-in-left': {
          '0%': { opacity: '0', transform: 'translateX(-40px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'slide-in-right': {
          '0%': { opacity: '0', transform: 'translateX(40px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.8s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 1s ease-out both',
        'scale-in': 'scale-in 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
        'float-slow': 'float-slow 7s ease-in-out infinite',
        'float-medium': 'float-medium 5s ease-in-out infinite',
        'glow-pulse': 'glow-pulse 4s ease-in-out infinite',
        'shimmer': 'shimmer 3s linear infinite',
        'piece-enter': 'piece-enter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both',
        'slide-in-left': 'slide-in-left 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-right': 'slide-in-right 0.7s cubic-bezier(0.22, 1, 0.36, 1) both',
        'spin-slow': 'spin-slow 28s linear infinite',
      },
    },
  },
  plugins: [],
};
