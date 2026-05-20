/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#1e40af',
        seatAvailable: '#16a34a',
        seatBooked: '#dc2626',
        seatLocked: '#d97706',
        seatSelected: '#2563eb',
      },
    },
  },
  plugins: [],
};
