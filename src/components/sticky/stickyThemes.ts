export type StickyPaletteId = 'honey' | 'matcha' | 'lavender' | 'rose' | 'sky' | 'midnight';

export interface StickyTheme {
  id: StickyPaletteId;
  name: string;
  swatch: string;
  bgGradient: string;
  dotPattern: string;
  borderOuter: string;
  headerBg: string;
  divider: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  cardBg: string;
  cardBorder: string;
  pillBg: string;
  progressTrack: string;
  progressFill: string;
  accentBg: string;
  accentSoft: string;
  accentText: string;
  inputShell: string;
  checkIdle: string;
  checkDone: string;
  timerCard: string;
}

export const STICKY_THEMES: StickyTheme[] = [
  {
    id: 'honey',
    name: 'Honey Cream',
    swatch: '#F59E0B',
    bgGradient: 'linear-gradient(165deg, #FFFDF7 0%, #FEF7D6 52%, #FDF0BC 100%)',
    dotPattern: 'radial-gradient(rgba(180, 130, 30, 0.10) 1px, transparent 1px)',
    borderOuter: 'border-[#EBD68E]',
    headerBg: 'bg-[#FFFBEB]/80 backdrop-blur-md',
    divider: 'border-[#EAD89B]/70',
    textPrimary: 'text-[#2C1E08]',
    textSecondary: 'text-[#6B501E]',
    textMuted: 'text-[#9A7B3E]',
    cardBg: 'bg-white/75 hover:bg-white/95 shadow-[0_2px_8px_-3px_rgba(146,100,14,0.12)]',
    cardBorder: 'border-[#EDE0B3]',
    pillBg: 'bg-[#F7EBC2]/80',
    progressTrack: 'bg-[#EFE0AE]',
    progressFill: 'bg-gradient-to-r from-[#F59E0B] to-[#D97706]',
    accentBg: 'bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white shadow-sm hover:brightness-105',
    accentSoft: 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D]',
    accentText: 'text-[#B45309]',
    inputShell: 'bg-white/90 border-[#E7D496] focus-within:border-[#D97706] focus-within:ring-2 focus-within:ring-[#F59E0B]/20',
    checkIdle: 'border-[#C8A455] hover:border-[#D97706] bg-white/80',
    checkDone: 'bg-[#10B981] border-[#10B981] text-white',
    timerCard: 'bg-gradient-to-r from-[#FEF3C7] to-[#FDE68A]/80 border-[#F59E0B]/40 text-[#451A03]',
  },
  {
    id: 'matcha',
    name: 'Matcha Sage',
    swatch: '#10B981',
    bgGradient: 'linear-gradient(165deg, #F6FEF9 0%, #E3F9EE 55%, #D3F4E3 100%)',
    dotPattern: 'radial-gradient(rgba(16, 120, 85, 0.09) 1px, transparent 1px)',
    borderOuter: 'border-[#A7E8C8]',
    headerBg: 'bg-[#F0FDF6]/80 backdrop-blur-md',
    divider: 'border-[#BCECD4]/75',
    textPrimary: 'text-[#0D2B22]',
    textSecondary: 'text-[#295E4D]',
    textMuted: 'text-[#548A77]',
    cardBg: 'bg-white/75 hover:bg-white/95 shadow-[0_2px_8px_-3px_rgba(13,110,80,0.10)]',
    cardBorder: 'border-[#C6EEDB]',
    pillBg: 'bg-[#D6F5E6]/80',
    progressTrack: 'bg-[#C4ECD8]',
    progressFill: 'bg-gradient-to-r from-[#10B981] to-[#0D9488]',
    accentBg: 'bg-gradient-to-br from-[#10B981] to-[#0D9488] text-white shadow-sm hover:brightness-105',
    accentSoft: 'bg-[#D1FAE5] text-[#047857] border-[#6EE7B7]',
    accentText: 'text-[#047857]',
    inputShell: 'bg-white/90 border-[#B2E5CC] focus-within:border-[#0D9488] focus-within:ring-2 focus-within:ring-[#10B981]/20',
    checkIdle: 'border-[#6AB89B] hover:border-[#0D9488] bg-white/80',
    checkDone: 'bg-[#0D9488] border-[#0D9488] text-white',
    timerCard: 'bg-gradient-to-r from-[#D1FAE5] to-[#A7F3D0]/80 border-[#10B981]/40 text-[#064E3B]',
  },
  {
    id: 'lavender',
    name: 'Lavender Mist',
    swatch: '#8B5CF6',
    bgGradient: 'linear-gradient(165deg, #FAF8FF 0%, #EFEAFE 55%, #E4DCFD 100%)',
    dotPattern: 'radial-gradient(rgba(109, 40, 217, 0.09) 1px, transparent 1px)',
    borderOuter: 'border-[#CBBDFB]',
    headerBg: 'bg-[#F7F4FF]/80 backdrop-blur-md',
    divider: 'border-[#D7CCFC]/75',
    textPrimary: 'text-[#1E1042]',
    textSecondary: 'text-[#4C3685]',
    textMuted: 'text-[#7A64B3]',
    cardBg: 'bg-white/75 hover:bg-white/95 shadow-[0_2px_8px_-3px_rgba(91,33,182,0.11)]',
    cardBorder: 'border-[#DDD4FC]',
    pillBg: 'bg-[#E5DDFD]/80',
    progressTrack: 'bg-[#D7CCFB]',
    progressFill: 'bg-gradient-to-r from-[#8B5CF6] to-[#6366F1]',
    accentBg: 'bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-sm hover:brightness-105',
    accentSoft: 'bg-[#EDE9FE] text-[#6D28D9] border-[#C4B5FD]',
    accentText: 'text-[#6D28D9]',
    inputShell: 'bg-white/90 border-[#CEC2FA] focus-within:border-[#7C3AED] focus-within:ring-2 focus-within:ring-[#8B5CF6]/20',
    checkIdle: 'border-[#A28EE8] hover:border-[#7C3AED] bg-white/80',
    checkDone: 'bg-[#7C3AED] border-[#7C3AED] text-white',
    timerCard: 'bg-gradient-to-r from-[#EDE9FE] to-[#DDD6FE]/85 border-[#8B5CF6]/40 text-[#2E1065]',
  },
  {
    id: 'rose',
    name: 'Rose Quartz',
    swatch: '#EC4899',
    bgGradient: 'linear-gradient(165deg, #FFF8FA 0%, #FCE9F1 55%, #F9DCE9 100%)',
    dotPattern: 'radial-gradient(rgba(190, 24, 93, 0.08) 1px, transparent 1px)',
    borderOuter: 'border-[#F5BDD4]',
    headerBg: 'bg-[#FFF5F9]/80 backdrop-blur-md',
    divider: 'border-[#F6C9DC]/75',
    textPrimary: 'text-[#380D20]',
    textSecondary: 'text-[#782B4D]',
    textMuted: 'text-[#A6587A]',
    cardBg: 'bg-white/75 hover:bg-white/95 shadow-[0_2px_8px_-3px_rgba(190,24,93,0.10)]',
    cardBorder: 'border-[#F8CFE0]',
    pillBg: 'bg-[#FADCE8]/80',
    progressTrack: 'bg-[#F5C6DA]',
    progressFill: 'bg-gradient-to-r from-[#EC4899] to-[#E11D48]',
    accentBg: 'bg-gradient-to-br from-[#EC4899] to-[#DB2777] text-white shadow-sm hover:brightness-105',
    accentSoft: 'bg-[#FCE7F3] text-[#BE185D] border-[#F9A8D4]',
    accentText: 'text-[#BE185D]',
    inputShell: 'bg-white/90 border-[#F3C0D6] focus-within:border-[#DB2777] focus-within:ring-2 focus-within:ring-[#EC4899]/20',
    checkIdle: 'border-[#DF8CB0] hover:border-[#DB2777] bg-white/80',
    checkDone: 'bg-[#DB2777] border-[#DB2777] text-white',
    timerCard: 'bg-gradient-to-r from-[#FCE7F3] to-[#FBCFE8]/85 border-[#EC4899]/40 text-[#500724]',
  },
  {
    id: 'sky',
    name: 'Sky Breeze',
    swatch: '#0EA5E9',
    bgGradient: 'linear-gradient(165deg, #F7FCFF 0%, #E4F3FE 55%, #D4ECFC 100%)',
    dotPattern: 'radial-gradient(rgba(3, 105, 161, 0.09) 1px, transparent 1px)',
    borderOuter: 'border-[#AEDBFA]',
    headerBg: 'bg-[#F2FAFF]/80 backdrop-blur-md',
    divider: 'border-[#C2E4FB]/75',
    textPrimary: 'text-[#0C253B]',
    textSecondary: 'text-[#2B597D]',
    textMuted: 'text-[#5B88AB]',
    cardBg: 'bg-white/75 hover:bg-white/95 shadow-[0_2px_8px_-3px_rgba(2,132,199,0.11)]',
    cardBorder: 'border-[#CBE7FC]',
    pillBg: 'bg-[#D8EEFD]/80',
    progressTrack: 'bg-[#C2E3FA]',
    progressFill: 'bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6]',
    accentBg: 'bg-gradient-to-br from-[#0EA5E9] to-[#2563EB] text-white shadow-sm hover:brightness-105',
    accentSoft: 'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]',
    accentText: 'text-[#0369A1]',
    inputShell: 'bg-white/90 border-[#B7DDF9] focus-within:border-[#0284C7] focus-within:ring-2 focus-within:ring-[#0EA5E9]/20',
    checkIdle: 'border-[#77B6DF] hover:border-[#0284C7] bg-white/80',
    checkDone: 'bg-[#0284C7] border-[#0284C7] text-white',
    timerCard: 'bg-gradient-to-r from-[#E0F2FE] to-[#BAE6FD]/85 border-[#0EA5E9]/40 text-[#082F49]',
  },
  {
    id: 'midnight',
    name: 'Midnight Glass',
    swatch: '#3B82F6',
    bgGradient: 'linear-gradient(165deg, #0B1120 0%, #0F172A 55%, #131E36 100%)',
    dotPattern: 'radial-gradient(rgba(148, 163, 184, 0.10) 1px, transparent 1px)',
    borderOuter: 'border-slate-700/80',
    headerBg: 'bg-[#0F172A]/85 backdrop-blur-md',
    divider: 'border-slate-800/90',
    textPrimary: 'text-slate-100',
    textSecondary: 'text-slate-300',
    textMuted: 'text-slate-400',
    cardBg: 'bg-[#16213A]/90 hover:bg-[#1B2846] shadow-[0_4px_14px_-4px_rgba(2,6,23,0.65)]',
    cardBorder: 'border-slate-700/65',
    pillBg: 'bg-slate-800/90',
    progressTrack: 'bg-slate-800',
    progressFill: 'bg-gradient-to-r from-blue-500 via-indigo-500 to-teal-400',
    accentBg: 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm hover:brightness-110',
    accentSoft: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    accentText: 'text-blue-400',
    inputShell: 'bg-[#152038] border-slate-700/80 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20',
    checkIdle: 'border-slate-500 hover:border-blue-400 bg-slate-900/60',
    checkDone: 'bg-teal-500 border-teal-500 text-slate-950',
    timerCard: 'bg-gradient-to-r from-blue-500/20 to-teal-500/15 border-teal-500/35 text-slate-100',
  },
];
