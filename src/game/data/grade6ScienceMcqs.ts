import { ScienceMcq, ScienceUnitMeta } from '../types';
import { UNIT_1_MCQS, UNIT_2_MCQS, UNIT_3_MCQS, UNIT_4_MCQS } from './mcqs/units1to4';
import { UNIT_5_MCQS, UNIT_6_MCQS, UNIT_7_MCQS, UNIT_8_MCQS } from './mcqs/units5to8';
import { UNIT_9_MCQS, UNIT_10_MCQS, UNIT_11_MCQS } from './mcqs/units9to11';

export const SCIENCE_UNITS: ScienceUnitMeta[] = [
  {
    id: 1,
    unitNumberLabel: 'ඒකකය 01',
    titleSi: 'ජෛව ලෝකයේ අසිරිය',
    titleEn: 'Wonders of the Living World',
    subtitleSi: 'ජීවී ලක්ෂණ, ශාක හා සතුන්, ක්ෂුද්‍ර ජීවීන් සහ දෙබෙදුම් සුචි',
    color: '#22c55e',
  },
  {
    id: 2,
    unitNumberLabel: 'ඒකකය 02',
    titleSi: 'අප අවට ඇති දේ',
    titleEn: 'Things Around Us',
    subtitleSi: 'පදාර්ථය, භෞතික අවස්ථා තුන සහ ඝන ද්‍රව්‍යවල ගුණ',
    color: '#10b981',
  },
  {
    id: 3,
    unitNumberLabel: 'ඒකකය 03',
    titleSi: 'ජලය ස්වාභාවික සම්පතක් ලෙස',
    titleEn: 'Water as a Natural Resource',
    subtitleSi: 'මිරිදිය, කිවුල්දිය, කරදිය, ජලයේ වැදගත්කම හා සංරක්ෂණය',
    color: '#0ea5e9',
  },
  {
    id: 4,
    unitNumberLabel: 'ඒකකය 04',
    titleSi: 'එදිනෙදා ජීවිතයේ දී ශක්තිය',
    titleEn: 'Energy in Daily Life',
    subtitleSi: 'සූර්ය ශක්තිය, ජෛව ස්කන්ධ, ෆොසිල ඉන්ධන, සුළං හා ජල ශක්තිය',
    color: '#f59e0b',
  },
  {
    id: 5,
    unitNumberLabel: 'ඒකකය 05',
    titleSi: 'ආලෝකය හා පෙනීම',
    titleEn: 'Light and Vision',
    subtitleSi: 'දීප්ත/අදීප්ත වස්තු, පාරදෘශ්‍ය, පාරභාසක, පාරාන්ධ හා ආලෝක භාවිත',
    color: '#eab308',
  },
  {
    id: 6,
    unitNumberLabel: 'ඒකකය 06',
    titleSi: 'ශබ්දය හා ඇසීම',
    titleEn: 'Sound and Hearing',
    subtitleSi: 'කම්පනය, සංගීතය හා ඝෝෂා, සංගීත භාණ්ඩ සහ කන ආරක්ෂාව',
    color: '#ec4899',
  },
  {
    id: 7,
    unitNumberLabel: 'ඒකකය 07',
    titleSi: 'චුම්බක',
    titleEn: 'Magnets',
    subtitleSi: 'චුම්බක ද්‍රව්‍ය, ධ්‍රැව, ආකර්ෂණ-විකර්ෂණ, මාලිමාව හා චුම්බක ක්ෂේත්‍රය',
    color: '#ef4444',
  },
  {
    id: 8,
    unitNumberLabel: 'ඒකකය 08',
    titleSi: 'සුවපහසු දිවියක් සඳහා විදුලිය',
    titleEn: 'Electricity for a Comfortable Life',
    subtitleSi: 'විදුලි ජනනය, කෝෂ, සන්නායක/පරිවාරක, ඉලෙක්ට්‍රොනික උපාංග හා ආරක්ෂාව',
    color: '#38bdf8',
  },
  {
    id: 9,
    unitNumberLabel: 'ඒකකය 09',
    titleSi: 'තාපය හා එහි බලපෑම්',
    titleEn: 'Heat and its Effects',
    subtitleSi: 'උෂ්ණත්වය, ප්‍රසාරණය, සංකෝචනය, අවස්ථා විපර්යාස හා ගෝලීය උණුසුම',
    color: '#f97316',
  },
  {
    id: 10,
    unitNumberLabel: 'ඒකකය 10',
    titleSi: 'ආහාර හා බැඳුණු අන්තර් ක්‍රියා',
    titleEn: 'Food Related Interactions',
    subtitleSi: 'ශාක/මාංශ/සර්ව භක්ෂකයන්, ආහාර දාම, ආහාර ජාල හා පරිසර සමතුලිතතාව',
    color: '#84cc16',
  },
  {
    id: 11,
    unitNumberLabel: 'ඒකකය 11',
    titleSi: 'කාලගුණය හා දේශගුණය',
    titleEn: 'Weather and Climate',
    subtitleSi: 'කාලගුණික සාධක, මිනුම් උපකරණ සහ ස්වාභාවික ආපදා පාලනය',
    color: '#a855f7',
  },
];

export const UNIT_MAP: Record<number, ScienceUnitMeta> = SCIENCE_UNITS.reduce(
  (acc, u) => {
    acc[u.id] = u;
    return acc;
  },
  {} as Record<number, ScienceUnitMeta>
);

export const MCQS_BY_UNIT: Record<number, ScienceMcq[]> = {
  1: UNIT_1_MCQS,
  2: UNIT_2_MCQS,
  3: UNIT_3_MCQS,
  4: UNIT_4_MCQS,
  5: UNIT_5_MCQS,
  6: UNIT_6_MCQS,
  7: UNIT_7_MCQS,
  8: UNIT_8_MCQS,
  9: UNIT_9_MCQS,
  10: UNIT_10_MCQS,
  11: UNIT_11_MCQS,
};

export const ALL_SCIENCE_MCQS: ScienceMcq[] = Object.values(MCQS_BY_UNIT).flat();
