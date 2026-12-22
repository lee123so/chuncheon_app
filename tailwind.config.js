import { heroui } from '@heroui/theme';
import { hero_config } from './src/config/hero_config';

// 보조 글씨(장소 · 날짜 · 설명)의 색. 값은 globals.css 의 --text-sub 에 있고
// 라이트/다크에 따라 바뀐다. 글씨에만 쓰이고 배경 · 테두리의 회색은 그대로다.
const textSub = 'rgb(var(--text-sub) / <alpha-value>)';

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
      // 작은 글씨(text-xs)를 12px 에서 13px 로 키운다
      fontSize: {
        xs: ['0.8125rem', { lineHeight: '1.125rem' }],
      },
      textColor: {
        gray: { 400: textSub, 500: textSub },
        zinc: { 400: textSub, 500: textSub },
        default: { 400: textSub, 500: textSub },
        color_text_highlight: textSub,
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
