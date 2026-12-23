/**
 * How each real dish is drawn: colour, fleck, and shape when it isn't a bowl. Presentation only, so it
 * lives here and not in packages/data. A dish missing from the table gets DEFAULT (a test keeps it full).
 */
import type { PlateShape } from './types';

export type Visual = readonly [color: string, fleck: string, shape?: PlateShape];

const DEFAULT: Visual = ['#DDB171', '#A97A3E'];

export const DISH_VISUALS: Readonly<Record<string, Visual>> = {
  // Dals and legumes
  'dal-tadka': ['#EDB72F', '#B23B22'], 'rajma': ['#8E3B2A', '#C9694E'], 'chole': ['#A9632F', '#E2B878'],
  'dal-makhani': ['#6B3324', '#F6EFD2'], 'kadhi': ['#F2D360', '#5F9444'], 'kadhi-pakora': ['#F2D360', '#A8682C'],
  'sambar': ['#D07A32', '#6E9B4A'], 'rasam': ['#C9502C', '#5F9444'], 'cholar-dal': ['#E7BE45', '#F6EFD2'],
  'dalma': ['#DDAE48', '#6E9B4A'], 'moong-dal': ['#F0D568', '#5F9444'], 'masoor-dal': ['#E08A3C', '#6E9B4A'],
  'lauki-chana-dal': ['#E7C24A', '#A9CF8E'], 'kootu': ['#D9CC72', '#6E9B4A'], 'gujarati-dal': ['#E0A23A', '#C98A4C'],
  'amti': ['#D9903A', '#5F9444'],
  // Vegetable sabzis
  'aloo-gobi': ['#EBC25A', '#FBF3DD'], 'bhindi-masala': ['#5F8F3C', '#C9583A'], 'jeera-aloo': ['#EFCB63', '#7A4A2E'],
  'methi-aloo': ['#5E8C3E', '#EBC966'], 'gajar-matar': ['#EE8238', '#6E9B4A'], 'sarson-ka-saag': ['#3F6B2E', '#F6EFD2'],
  'lauki-sabzi': ['#B9CF86', '#D9643F'], 'patta-gobhi': ['#CFE0A0', '#5F9444'], 'aloo-tamatar': ['#D8562F', '#EFCB63'],
  'aloo-matar': ['#D9683C', '#7FA850'], 'aloo-baingan': ['#8A4A3A', '#EFCB63'], 'dum-aloo': ['#C4502E', '#EFCB63'],
  'mixed-veg-curry': ['#DD8A45', '#6E9B4A'], 'mixed-veg': ['#E59A48', '#6E9B4A'], 'turai-sabzi': ['#93B25E', '#D9643F'],
  'tinda-masala': ['#A9BF6A', '#C9583A'], 'baingan-bharta': ['#7B4433', '#6E9B4A'], 'beans-poriyal': ['#7FA850', '#F6F2E6'],
  'cabbage-thoran': ['#DCE3B0', '#6E9B4A'], 'avial': ['#E8E0B4', '#EE8238'], 'urulai-roast': ['#D98A35', '#7A4A2E'],
  'begun-bhaja': ['#5E3B4A', '#C98A4C'], 'labra': ['#CF9443', '#5E8C3E'], 'sev-tameta': ['#D8432B', '#EFCB63'],
  'batata-bhaji': ['#F0CE4E', '#5F9444'], 'aloo-dum': ['#C05A30', '#F0D568'],
  // Paneer, soya, egg, chicken, fish
  'palak-paneer': ['#4A7A35', '#FBF7EA'], 'matar-paneer': ['#D0603A', '#FBF7EA'], 'paneer-bhurji': ['#F5E3B4', '#D9643F'],
  'soya-chunks-curry': ['#B9573A', '#E2B878'], 'egg-bhurji': ['#F4D35E', '#C9583A'], 'goan-egg-curry': ['#D9803A', '#FBF7EA'],
  'dimer-dalna': ['#C9652F', '#FBF7EA'], 'butter-chicken': ['#E07A3A', '#F6EFD2'], 'chicken-curry': ['#A84E2A', '#E2B878'],
  'chicken-chettinad': ['#7A3A24', '#C98A4C'], 'chilli-chicken': ['#A8321F', '#6E9B4A'], 'kerala-fish-curry': ['#D8612B', '#F6EFD2'],
  'macher-jhol': ['#DDA23A', '#F6EFD2'], 'masor-tenga': ['#E2B04A', '#D8432B'],
  // Breakfasts and flatbreads
  'aloo-paratha': ['#DDB171', '#A97A3E', 'bread'], 'plain-paratha': ['#E6C48C', '#B98544', 'bread'],
  'gobhi-paratha': ['#E2B878', '#B98544', 'bread'], 'sattu-paratha': ['#D5AC6E', '#8A6030', 'bread'],
  'methi-thepla': ['#C9B565', '#4F7F3A', 'bread'], 'besan-chilla': ['#E3AE3F', '#6E9B4A', 'flat'],
  'moong-dal-chilla': ['#D9C35C', '#6E9B4A', 'flat'], 'palak-besan-chilla': ['#9CAF4A', '#4F7F3A', 'flat'],
  'masala-omelette': ['#F2CB4A', '#D9643F', 'flat'], 'idli': ['#F6F2E6', '#E4DDC8', 'bread'],
  'masala-dosa': ['#DFA64F', '#B97A2F', 'flat'], 'plain-dosa': ['#E3B25F', '#B97A2F', 'flat'],
  'set-dosa': ['#F0DDB0', '#D5AC6E', 'flat'], 'uttapam': ['#F0DDB0', '#B8524E', 'flat'],
  'appam-stew': ['#F8F3E4', '#EE8238', 'flat'], 'radhaballavi': ['#DFB06A', '#B97A2F', 'bread'],
  'koraishutir-kochuri': ['#C9BE6A', '#6E9B4A', 'bread'], 'litti-chokha': ['#B98B52', '#7A4A2E', 'bread'],
  'bread-upma': ['#D79A55', '#5F9444'], 'upma': ['#F1E2B8', '#C9583A'], 'vermicelli-upma': ['#EAD6A0', '#6E9B4A'],
  'rava-kichadi': ['#EED27A', '#EE8238'], 'pongal': ['#F2E2A8', '#7A4A2E'], 'puttu-kadala': ['#F4EFE0', '#7A4A2E'],
  'kanda-poha': ['#F0CE4E', '#5F9444'], 'sabudana-khichdi': ['#F4EEDC', '#C98A4C'], 'chire-bhaja': ['#E4C878', '#C98A4C'],
  'doi-chira': ['#FAF5E6', '#C98A4C'], 'jolpan': ['#F6EFDC', '#8A6030'], 'ghugni': ['#D9A84C', '#D8432B'],
  // One-pots, rice and noodles
  'moong-dal-khichdi': ['#EFD27A', '#6E9B4A'], 'veg-pulao': ['#F2E6BE', '#EE8238'], 'veg-tehri': ['#EDC44F', '#6E9B4A'],
  'lemon-rice': ['#F2D95C', '#C98A4C'], 'curd-rice': ['#FBF8EE', '#5F9444'], 'bisi-bele-bath': ['#C9732F', '#6E9B4A'],
  'veg-biryani': ['#E6B45A', '#6E9B4A'], 'hyderabadi-chicken-biryani': ['#DFA24A', '#8E3B2A'],
  'egg-fried-rice': ['#F0DFA8', '#F4C430'], 'veg-hakka-noodles': ['#DDA64E', '#D9643F'], 'chicken-thukpa': ['#E2B968', '#6E9B4A'],
  'pav-bhaji': ['#C94F2B', '#EFCB63'], 'misal-pav': ['#B9482A', '#EFCB63'],
  // Evening snacks
  'masala-chaas': ['#FAF7EC', '#6E9B4A'], 'bhuna-chana': ['#B98B52', '#7A4A2E'], 'chai-makhana': ['#F6EFDC', '#C99B5A'],
  'fruit-chaat': ['#EE9A3A', '#A9CF8E'], 'chana-sundal': ['#8A5A38', '#F6F2E6'], 'khaman-dhokla': ['#F2D044', '#5F9444'],
  'sprouts-chaat': ['#A9B85C', '#D8432B'], 'peanut-chaat': ['#C98A4C', '#D8432B'], 'bhel': ['#E0B868', '#D8432B'],
  'poha-chivda': ['#EFCB63', '#A8682C'], 'jhal-muri': ['#EBDCB4', '#A8321F'],
  'masala-corn': ['#F6D145', '#D8432B'], 'banana-shake': ['#F8ECC2', '#E3B25F'], 'sweet-lassi': ['#FBF7EA', '#E6C48C'],
  'aloo-chaat': ['#E3B04F', '#5F9444'], 'roasted-shakarkandi': ['#D9783F', '#7A3A24'], 'khakhra-chai': ['#DDB171', '#8A6030', 'flat'],
  'kothimbir-vadi': ['#8FA04A', '#D9A84C'],
  // Non-veg and egg
  'kadai-chicken': ['#B5482A', '#6E9B4A'], 'keema-matar': ['#8E4A2E', '#7FA850'], 'mutton-curry': ['#7E3420', '#C98A4C'],
  'chicken-pulao': ['#EBD9A0', '#A8682C'], 'kolhapuri-chicken': ['#A62B1C', '#E2B878'], 'prawn-masala': ['#D2592E', '#F4B79A'],
  'goan-fish-curry': ['#DE7A33', '#F6EFD2'], 'fish-fry': ['#C9762F', '#8A3A1E'], 'shorshe-maach': ['#E0BC3A', '#6E9B4A'],
  'egg-curry': ['#C4552D', '#FBF7EA'], 'kerala-egg-roast': ['#9C4326', '#FBF7EA'], 'egg-paratha': ['#E0B25C', '#F4D35E', 'bread'],
  'boiled-eggs-toast': ['#FBF7EA', '#F4C430'],
  // Maharashtrian, Gujarati, Bengali
  'varan': ['#F2CF52', '#F6EFD2'], 'pithla': ['#E9BE3C', '#5F9444'], 'matki-usal': ['#A8683A', '#5F9444'], 'bharli-vangi': ['#6E3F36', '#C98A4C'],
  'bhendi-bhaji': ['#6B9A42', '#E2B878'], 'thalipeeth': ['#C98F4A', '#5F9444', 'flat'], 'masale-bhat': ['#DDA44A', '#6E9B4A'],
  'gujarati-kadhi': ['#FAF0C8', '#5F9444'], 'bateta-shaak': ['#D8703A', '#EFCB63'], 'undhiyu': ['#7C8F3A', '#D9783F'],
  'bhaja-moong-dal': ['#E3B848', '#7FA850'], 'aloo-posto': ['#EFE2B8', '#C9A65A'], 'shukto': ['#E9E3C6', '#6E9B4A'],
  'chhanar-dalna': ['#D07B36', '#FBF7EA'], 'bhuni-khichuri': ['#E6B948', '#6E9B4A'],
};

export const visualFor = (id: string): Visual => DISH_VISUALS[id] ?? DEFAULT;

export const BASE_VISUALS: Readonly<Record<string, readonly [name: string, color: string, fleck: string]>> = {
  'phulka': ['phulka', '#E9CF9F', '#B58A52'],
  'plain-rice': ['rice', '#FBF9F1', '#E6E1D0'],
  'jeera-rice': ['jeera rice', '#FBF9F1', '#C98A4C'],
  'puri': ['puri', '#E0A050', '#C27F33'],
  'makki-roti': ['makki di roti', '#EBB93C', '#C08A20'],
  'bhatura': ['bhatura', '#EBCB92', '#C99B5A'],
};

/** The surface of a dish, for bowls without a photo. */
export type Texture = 'gravy' | 'grain' | 'bread';
const GRAIN = /rice|pulao|biryani|khichdi|khichuri|poha|upma|tehri|bhat$|bath$|pongal|dalia|chivda|chire|muri|bhel|noodles|kichadi|corn|sundal|bhuna-chana|makhana|puttu|bhurji|keema|chaat/;
export const textureFor = (id: string, shape: PlateShape): Texture => (shape === 'bread' || shape === 'flat' ? 'bread' : GRAIN.test(id) ? 'grain' : 'gravy');
