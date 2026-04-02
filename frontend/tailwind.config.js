/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          base: '#110D11',
          panel: '#273343',
          sidebar: '#294C6D'
        },
        accent: {
          cyan: '#20ABDC',
          green: '#41D35E',
          muted: '#818FA6'
        }
      }
    },
  },
  plugins: [],
}
