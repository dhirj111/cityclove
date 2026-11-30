/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: "class",
  theme: {
      extend: {
          "colors": {
              "secondary": "#4648d4",
              "surface-bright": "#f7f9fb",
              "tertiary-fixed": "#ffdcc6",
              "surface-container": "#eceef0",
              "surface": "#f7f9fb",
              "surface-variant": "#e0e3e5",
              "background": "#f7f9fb",
              "on-tertiary-fixed-variant": "#723600",
              "secondary-container": "#6063ee",
              "on-primary": "#ffffff",
              "on-secondary-container": "#fffbff",
              "outline-variant": "#c2c6d6",
              "error": "#ba1a1a",
              "on-surface": "#191c1e",
              "on-secondary": "#ffffff",
              "surface-container-lowest": "#ffffff",
              "surface-container-low": "#f2f4f6",
              "inverse-on-surface": "#eff1f3",
              "surface-tint": "#005ac2",
              "secondary-fixed": "#e1e0ff",
              "on-secondary-fixed-variant": "#2f2ebe",
              "tertiary-container": "#b75b00",
              "primary": "#0058be",
              "surface-dim": "#d8dadc",
              "primary-fixed-dim": "#adc6ff",
              "on-surface-variant": "#424754",
              "on-error": "#ffffff",
              "error-container": "#ffdad6",
              "on-primary-fixed-variant": "#004395",
              "surface-container-high": "#e6e8ea",
              "on-primary-fixed": "#001a42",
              "on-tertiary": "#ffffff",
              "secondary-fixed-dim": "#c0c1ff",
              "on-background": "#191c1e",
              "inverse-primary": "#adc6ff",
              "on-primary-container": "#fefcff",
              "inverse-surface": "#2d3133",
              "primary-fixed": "#d8e2ff",
              "surface-container-highest": "#e0e3e5",
              "outline": "#727785",
              "tertiary": "#924700",
              "on-secondary-fixed": "#07006c",
              "primary-container": "#2170e4",
              "tertiary-fixed-dim": "#ffb786",
              "on-tertiary-container": "#fffbff",
              "on-error-container": "#93000a",
              "on-tertiary-fixed": "#311400",

              // ── Semantic aliases used across components ──────────────
              "breaking":   "#ef4444",
              "live":       "#22c55e",
              "danger":     "#ba1a1a",
              "accent-blue":   "#4F6EF7",
              "accent-purple": "#8B5CF6",

              // Text hierarchy aliases
              "text-primary":   "#191c1e",
              "text-secondary": "#424754",
              "text-muted":     "#727785",

              // Background aliases
              "bg-primary":  "#f7f9fb",
              "bg-raised":   "#eceef0",
              "bg-surface":  "#ffffff",

              // Border aliases
              "border-default": "#c2c6d6",
              "border-subtle":  "#e0e3e5",
          },
          "borderRadius": {
              "DEFAULT": "0.25rem",
              "lg": "0.5rem",
              "xl": "0.75rem",
              "2xl": "1rem",
              "3xl": "1.5rem",
              "full": "9999px"
          },
          "spacing": {
              "gutter": "24px",
              "base": "8px",
              "margin-desktop": "40px",
              "margin-mobile": "16px",
              "container-max": "1280px"
          },
          "fontFamily": {
              "headline-md": ["Plus Jakarta Sans", "sans-serif"],
              "body-lg": ["Inter", "sans-serif"],
              "headline-lg": ["Plus Jakarta Sans", "sans-serif"],
              "display-lg": ["Plus Jakarta Sans", "sans-serif"],
              "body-md": ["Inter", "sans-serif"],
              "label-sm": ["Inter", "sans-serif"],
              "headline-lg-mobile": ["Plus Jakarta Sans", "sans-serif"],
              "label-md": ["Inter", "sans-serif"]
          },
          "fontSize": {
              "headline-md": ["24px", {"lineHeight": "1.4", "fontWeight": "600"}],
              "body-lg": ["18px", {"lineHeight": "1.6", "fontWeight": "400"}],
              "headline-lg": ["32px", {"lineHeight": "1.3", "fontWeight": "600"}],
              "display-lg": ["48px", {"lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "700"}],
              "body-md": ["16px", {"lineHeight": "1.6", "fontWeight": "400"}],
              "label-sm": ["12px", {"lineHeight": "1.2", "fontWeight": "600"}],
              "headline-lg-mobile": ["24px", {"lineHeight": "1.3", "fontWeight": "600"}],
              "label-md": ["14px", {"lineHeight": "1.4", "letterSpacing": "0.01em", "fontWeight": "500"}]
          },
          animation: {
            'pulse-soft': 'pulse-soft 2s infinite',
          },
          keyframes: {
            'pulse-soft': {
              '0%': { boxShadow: '0 0 0 0 rgba(34, 197, 94, 0.4)' },
              '70%': { boxShadow: '0 0 0 6px rgba(34, 197, 94, 0)' },
              '100%': { boxShadow: '0 0 0 0 rgba(34, 197, 94, 0)' },
            }
          }
      }
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/container-queries')
  ],
};
