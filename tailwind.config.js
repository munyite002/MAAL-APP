/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.tsx", "./components/**/*.{js,jsx,ts,tsx}", "./components/*.{js,jsx,ts,tsx}", "./app/*.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}" ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary:"#08518F",
        greenPrimary:"#008B5C",
        greenSecondary:"#00A86B",
        darkGreen:"#1A3A2E",
        disabled:"#D9D9D9",
        headings:"#343434",
        textSecondary:"#6B7280",
        accent:"#0096D6",
        lightBg:"#E8F5F1",
        whiteBg:"#FFFFFF",
      }
    },
  },
  plugins: [],
}

