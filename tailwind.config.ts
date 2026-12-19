import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#1E5B54",
          primaryDark: "#15443E",
          primaryLight: "#2A7A71",
          yellow: "#F7C766",
          amber: "#F4B23E",
          orange: "#E8833A",
          bg: "#F2F7F6",
          text: "#17302D",
        },
      },
      fontFamily: {
        heading: ["var(--font-nunito)", "sans-serif"],
        sans: ["var(--font-inter)", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
