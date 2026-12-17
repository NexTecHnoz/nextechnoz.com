/** @type {import('tailwindcss').Config} */
module.exports = {
  // dark mode is toggled by a `dark` class on <html> (see the header button + js/main.js);
  // it starts from the visitor's saved choice, else their OS setting
  darkMode: 'selector',
  content: ['./*.html', './js/*.js'],
  theme: {
    extend: {
      colors: {
        // macOS-style selection blue; white text on it passes WCAG AA
        accent: '#0a5fd6',
      },
    },
  },
  plugins: [],
}
