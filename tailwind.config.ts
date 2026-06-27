import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#071014",
        panel: "#0d1a20",
        line: "#20313a",
        mint: "#28d8c1",
        gold: "#f7c857",
        coral: "#ff7f6e"
      },
      boxShadow: {
        glow: "0 0 50px rgba(40, 216, 193, 0.16)",
        gold: "0 0 36px rgba(247, 200, 87, 0.18)"
      }
    }
  },
  plugins: []
};

export default config;
