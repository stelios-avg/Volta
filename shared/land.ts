import type { District } from './taxonomy';

export const REGIONS = [
  {
    id: 'troodos',
    label: 'Τρόοδος',
    blurb: 'Το βουνό. Μονοπάτια, πλατείες και χωριά που γεμίζουν το Σαββατοκύριακο.',
    lat: 34.923,
    lon: 32.881,
    districts: ['Troodos & Mountains', 'Limassol'] as District[],
  },
  {
    id: 'pitsilia',
    label: 'Πιτσιλιά',
    blurb: 'Αγρός, Χανδριά, Κυπερούντα. Ροδόσταγμα, μήλα και κρασί σε μεγάλο υψόμετρο.',
    lat: 34.933,
    lon: 32.99,
    districts: ['Limassol', 'Nicosia'] as District[],
  },
  {
    id: 'krasochoria',
    label: 'Κρασοχώρια',
    blurb: 'Η νότια πλευρά του Τροόδους. Αμπέλια, οινοποιεία, ταβέρνες και γλυκό του κουταλιού.',
    lat: 34.844,
    lon: 32.85,
    districts: ['Limassol'] as District[],
  },
  {
    id: 'akamas',
    label: 'Ακάμας',
    blurb: 'Η χερσόνησος πάνω από την Πάφο. Μονοπάτια, θάλασσα και το Λατσί για το μεσημέρι.',
    lat: 35.03,
    lon: 32.34,
    districts: ['Paphos'] as District[],
  },
  {
    id: 'solea',
    label: 'Σολέα',
    blurb: 'Κακοπετριά και Γαλάτα, στο βόρειο ρίζωμα του βουνού.',
    lat: 34.992,
    lon: 32.9,
    districts: ['Nicosia'] as District[],
  },
  {
    id: 'marathasa',
    label: 'Μαραθάσα',
    blurb: 'Πεδουλάς και Καλοπαναγιώτης. Κεράσια, εκκλησίες και δροσερά βράδια.',
    lat: 34.978,
    lon: 32.828,
    districts: ['Nicosia', 'Troodos & Mountains'] as District[],
  },
  {
    id: 'kokkinochoria',
    label: 'Κοκκινοχώρια',
    blurb: 'Η κόκκινη γη της Λάρνακας. Πατάτα, ελιές και οι δουλειές της εποχής.',
    lat: 34.98,
    lon: 33.82,
    districts: ['Larnaca'] as District[],
  },
] as const;

export type RegionId = (typeof REGIONS)[number]['id'];

export function isRegion(value: string): value is RegionId {
  return REGIONS.some((region) => region.id === value);
}

export function regionById(value: string) {
  return REGIONS.find((region) => region.id === value);
}
