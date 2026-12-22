import { heroui } from '@heroui/theme';
import { hero_config } from './src/config/hero_config';

/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/data/**/*.{js,ts,jsx,tsx}',
"./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx}", 
'./node_modules/@heroui/theme/dist/components/(button|snippet|code|input).js'

],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
        pretendard: ["Pretendard Variable", "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", "sans-serif"],
      },
      letterSpacing: {
        'extra-wide': '0.2em', // 간격
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        color_primary: "#002E62",
        color_secondry: "#004493",
        color_ready:'#006FEE',
        color_error:'#FF0000',
        color_warning:'#920B3A',
        color_success:'#32CD32',
        color_info:'#00BFFF',
        color_light:'#FAFAFA',
        color_text_main:'#3F3F46',
        color_text_sub:'#4A4A4A',
        color_text_sub_ight:'#868686',
        color_text_sub_dark:'#333333',
        color_text_highlight:'#A1A1AA',
        color_text_highlight_dark:'#FF8899',
      },
    },
  },
  darkMode: 'class',
  plugins: [heroui(hero_config)],
};

export default config;
