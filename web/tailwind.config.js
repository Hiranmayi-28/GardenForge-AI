/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          950: '#0B201B',
          900: '#102F28',
          800: '#173F35',
          700: '#235547',
          600: '#2E7D5B',
        },
        cream: {
          50: '#FBFBF7',
          100: '#F6F4EC',
          200: '#EAE6D7',
        },
        brass: {
          400: '#D8BA81',
          500: '#C7A76C',
          600: '#A8874A',
        },
        ink: {
          900: '#14221C',
          700: '#354840',
          500: '#5C6F66',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
