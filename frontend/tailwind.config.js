/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html','./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand:   { DEFAULT:'#0095F6', dark:'#0074CC' },
        ig:      {
          white:  '#FFFFFF',
          bg:     '#FAFAFA',
          border: '#DBDBDB',
          text:   '#262626',
          muted:  '#8E8E8E',
          red:    '#ED4956',
          link:   '#00376B',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':  'fadeIn 0.25s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'shimmer':  'shimmer 1.4s ease-in-out infinite',
        'pop':      'pop 0.15s ease-out',
      },
      keyframes: {
        fadeIn:  { from:{ opacity:0 }, to:{ opacity:1 } },
        slideUp: { from:{ opacity:0, transform:'translateY(10px)' }, to:{ opacity:1, transform:'translateY(0)' } },
        shimmer: { '0%,100%':{ opacity:1 }, '50%':{ opacity:.5 } },
        pop:     { '0%':{ transform:'scale(1)' }, '50%':{ transform:'scale(1.25)' }, '100%':{ transform:'scale(1)' } },
      },
      boxShadow: {
        'ig-modal': '0 4px 12px rgba(0,0,0,0.15)',
        'ig-card':  '0 1px 2px rgba(0,0,0,0.06)',
      },
    },
  },
  plugins: [],
};
