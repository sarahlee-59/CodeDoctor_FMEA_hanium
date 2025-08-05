/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Pretendard', 'sans-serif'],
      },
      colors: {
        primary: {
          50: 'hsl(210, 40%, 98%)',
          100: 'hsl(210, 40%, 96%)',
          200: 'hsl(214, 32%, 91%)',
          300: 'hsl(213, 27%, 84%)',
          400: 'hsl(215, 20%, 65%)',
          500: 'hsl(215, 16%, 47%)',
          600: 'hsl(215, 19%, 35%)',
          700: 'hsl(215, 25%, 27%)',
          800: 'hsl(217, 33%, 17%)',
          900: 'hsl(222, 47%, 11%)',
          alpha50: 'rgba(36, 59, 85, 0.5)',
          alpha70: 'rgba(36, 59, 85, 0.7)',
          alpha90: 'rgba(36, 59, 85, 0.9)',
        },
        accent: {
          50: 'hsl(214, 100%, 97%)',
          100: 'hsl(214, 95%, 93%)',
          200: 'hsl(213, 97%, 87%)',
          300: 'hsl(212, 96%, 78%)',
          400: 'hsl(213, 94%, 68%)',
          500: 'hsl(217, 91%, 60%)',
          600: 'hsl(221, 83%, 53%)',
          700: 'hsl(224, 76%, 48%)',
          800: 'hsl(226, 71%, 40%)',
          900: 'hsl(224, 64%, 33%)',
          alpha50: 'rgba(43, 140, 255, 0.5)',
          alpha70: 'rgba(43, 140, 255, 0.7)',
          alpha90: 'rgba(43, 140, 255, 0.9)',
        },
        surface: {
          light: '#F7F9FC',
          dark: '#E5E7EB',
        },
        border: {
          DEFAULT: '#E5E7EB',
        },
        text: {
          primary: '#1E293B',
          secondary: '#64748B',
        },
      },
    },
  },
  plugins: [],
} 