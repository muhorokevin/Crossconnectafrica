/** Brand colours and type. Class names are found by reading the files below. */
export default {
  content: ['./index.html', './index.tsx', './App.tsx', './{components,pages,data,lib}/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#0c2a21', ink: '#081c16', gold: '#d98a14', amber: '#f2b544', cream: '#f6f2ea',
          stone: '#e6e0d3', sand: '#eee8dc', clay: '#7a3e0c'
        }
      },
      fontFamily: {
        serif: ['"Archivo"', 'system-ui', 'sans-serif'],
        display: ['"Archivo"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Tight"', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        soft: '0 1px 2px rgba(8,28,22,.06), 0 8px 24px rgba(8,28,22,.08)',
        lift: '0 2px 4px rgba(8,28,22,.06), 0 20px 48px rgba(8,28,22,.14)'
      }
    }
  }
};
