/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "var(--color-accent)",
          light: "color-mix(in srgb, var(--color-accent) 30%, white)",
          dark: "color-mix(in srgb, var(--color-accent) 80%, black)",
        },
        success: {
          DEFAULT: "var(--color-success)",
          light: "var(--bg-success)",
          dark: "color-mix(in srgb, var(--color-success) 80%, black)",
        },
        error: {
          DEFAULT: "var(--color-error)",
          light: "var(--bg-error)",
          dark: "color-mix(in srgb, var(--color-error) 80%, black)",
        },
        warning: {
          DEFAULT: "var(--color-warning)",
          light: "var(--bg-warning)",
          dark: "color-mix(in srgb, var(--color-warning) 80%, black)",
        },
        purple: {
          DEFAULT: "var(--color-purple)",
          dark: "color-mix(in srgb, var(--color-purple) 80%, black)",
        },
        orange: {
          DEFAULT: "var(--color-orange)",
          dark: "color-mix(in srgb, var(--color-orange) 80%, black)",
        },
        bg: {
          body: "var(--bg-body)",
          sidebar: "var(--bg-sidebar)",
          card: "var(--bg-card)",
          input: "var(--bg-input)",
          hover: "var(--bg-hover)",
          selected: "var(--bg-selected)",
          badge: "var(--bg-badge)",
          secondary: "var(--bg-sidebar)",
        },
        info: {
          DEFAULT: "var(--color-info-text)",
          light: "var(--color-info-bg)",
        },
        text: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
          faint: "var(--text-faint)",
        },
        border: {
          DEFAULT: "var(--border)",
          light: "var(--border-light)",
        },
      },
      boxShadow: {
        card: "var(--shadow-card)",
        panel: "var(--shadow-panel)",
        modal: "var(--shadow-modal)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "system-ui",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
