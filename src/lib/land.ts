import type { District } from '../../shared/taxonomy';
import { isRegion, regionById, REGIONS, type RegionId } from '../../shared/land';
import { cyprusDate } from './dates';
import { fold } from './filters';
import { districtLabels, subcategoryLabel } from './labels';
import type { VenueRecord } from './types';

export { REGIONS, regionById, type RegionId };

export const MONTHS = ['Ιαν', 'Φεβ', 'Μαρ', 'Απρ', 'Μάι', 'Ιουν', 'Ιουλ', 'Αυγ', 'Σεπ', 'Οκτ', 'Νοε', 'Δεκ'] as const;

const COAST: [number, number][] = [
  [35.171, 32.713],
  [35.16, 32.772],
  [35.181, 32.88],
  [35.278, 32.926],
  [35.39, 32.942],
  [35.358, 33.123],
  [35.342, 33.308],
  [35.336, 33.459],
  [35.354, 33.608],
  [35.474, 34.063],
  [35.546, 34.192],
  [35.57, 34.272],
  [35.629, 34.411],
  [35.662, 34.556],
  [35.594, 34.463],
  [35.292, 33.942],
  [35.202, 33.908],
  [35.14, 33.931],
  [35.065, 34.004],
  [35.046, 34.024],
  [34.988, 34.05],
  [34.971, 33.937],
  [34.966, 33.822],
  [34.973, 33.759],
  [34.97, 33.699],
  [34.806, 33.514],
  [34.751, 33.415],
  [34.718, 33.297],
  [34.698, 33.176],
  [34.696, 33.116],
  [34.675, 33.062],
  [34.637, 33.025],
  [34.6, 33.024],
  [34.57, 33.008],
  [34.576, 32.942],
  [34.635, 32.914],
  [34.661, 32.867],
  [34.648, 32.75],
  [34.649, 32.693],
  [34.706, 32.506],
  [34.729, 32.449],
  [34.778, 32.414],
  [34.953, 32.317],
  [35.083, 32.301],
  [35.05, 32.391],
  [35.09, 32.475],
  [35.156, 32.556],
  [35.183, 32.652],
];

export interface Village {
  id: string;
  name: string;
  region: RegionId;
  district: District;
  lat: number;
  lon: number;
  note: string;
  aliases: string[];
}

export const VILLAGES: Village[] = [
  { id: 'omodos', name: 'Όμοδος', region: 'krasochoria', district: 'Limassol', lat: 34.8467, lon: 32.8083, note: 'Πλατεία για καφέ και γλυκό του κουταλιού.', aliases: ['omodos', 'ομοδοσ'] },
  { id: 'koilani', name: 'Κοιλάνι', region: 'krasochoria', district: 'Limassol', lat: 34.841, lon: 32.858, note: 'Οινοποιεία μέσα στα αμπέλια.', aliases: ['koilani', 'κοιλανι'] },
  { id: 'vasa', name: 'Βάσα Κοιλανίου', region: 'krasochoria', district: 'Limassol', lat: 34.843, lon: 32.889, note: 'Αμπέλια στα Κρασοχώρια.', aliases: ['vasa', 'βασα'] },
  { id: 'platres', name: 'Πλάτρες', region: 'troodos', district: 'Limassol', lat: 34.886, lon: 32.865, note: 'Ορεινό χωριό και αφετηρία για μονοπάτια.', aliases: ['platres', 'πλατρεσ'] },
  { id: 'troodos-square', name: 'Πλατεία Τροόδους', region: 'troodos', district: 'Troodos & Mountains', lat: 34.923, lon: 32.881, note: 'Το κέντρο του βουνού.', aliases: ['troodos', 'τροοδοσ'] },
  { id: 'kakopetria', name: 'Κακοπετριά', region: 'solea', district: 'Nicosia', lat: 34.988, lon: 32.902, note: 'Πέτρινο χωριό στη Σολέα.', aliases: ['kakopetria', 'κακοπετρια'] },
  { id: 'galata', name: 'Γαλάτα', region: 'solea', district: 'Nicosia', lat: 34.995, lon: 32.898, note: 'Δίπλα στην Κακοπετριά.', aliases: ['galata', 'γαλατα'] },
  { id: 'pedoulas', name: 'Πεδουλάς', region: 'marathasa', district: 'Nicosia', lat: 34.966, lon: 32.828, note: 'Μαραθάσα, κεράσια και εκκλησίες.', aliases: ['pedoulas', 'πεδουλασ'] },
  { id: 'kalopanagiotis', name: 'Καλοπαναγιώτης', region: 'marathasa', district: 'Nicosia', lat: 34.992, lon: 32.828, note: 'Λουτρά, μονοπάτια και το παλιό γεφύρι.', aliases: ['kalopanagiotis', 'καλοπαναγιωτησ'] },
  { id: 'agros', name: 'Αγρός', region: 'pitsilia', district: 'Limassol', lat: 34.917, lon: 33.005, note: 'Ροδόσταγμα, λουκάνικα και γλυκά.', aliases: ['agros', 'αγροσ'] },
  { id: 'chandria', name: 'Χανδριά', region: 'pitsilia', district: 'Limassol', lat: 34.945, lon: 32.994, note: 'Ψηλό χωριό, κρασί και δροσιά.', aliases: ['chandria', 'χανδρια'] },
  { id: 'kyperounta', name: 'Κυπερούντα', region: 'pitsilia', district: 'Limassol', lat: 34.938, lon: 32.975, note: 'Μήλα, κρασί και η ράχη της Πιτσιλιάς.', aliases: ['kyperounta', 'κυπερουντα'] },
  { id: 'neo-chorio', name: 'Νέο Χωριό', region: 'akamas', district: 'Paphos', lat: 35.033, lon: 32.348, note: 'Η πύλη για τα μονοπάτια του Ακάμα.', aliases: ['neo chorio', 'νεο χωριο'] },
  { id: 'latchi', name: 'Λατσί', region: 'akamas', district: 'Paphos', lat: 35.041, lon: 32.395, note: 'Λιμανάκι για ψάρι πριν ή μετά τον Ακάμα.', aliases: ['latchi', 'latsi', 'λατσι'] },
  { id: 'xylofagou', name: 'Ξυλοφάγου', region: 'kokkinochoria', district: 'Larnaca', lat: 34.978, lon: 33.848, note: 'Κοκκινοχώρια, πατάτα και ελιές.', aliases: ['xylofagou', 'ξυλοφαγου'] },
];

export interface Season {
  id: string;
  label: string;
  months: number[];
  regions: RegionId[];
  text: string;
  href?: string;
}

export const SEASONS: Season[] = [
  {
    id: 'trugos',
    label: 'Τρύγος',
    months: [8, 9, 10],
    regions: ['krasochoria', 'pitsilia'],
    text: 'Τα σταφύλια κόβονται στα Κρασοχώρια και στην Πιτσιλιά. Πολλά οινοποιεία ανοίγουν τις πόρτες τους αυτές τις εβδομάδες.',
  },
  {
    id: 'elia',
    label: 'Μάζεμα ελιάς',
    months: [10, 11, 12, 1],
    regions: ['krasochoria', 'pitsilia', 'kokkinochoria', 'solea'],
    text: 'Από τον Οκτώβριο ως τον Ιανουάριο τα λιοτρίβια δουλεύουν. Ρώτα αν μπορείς να περάσεις την ώρα του μαζέματος.',
  },
  {
    id: 'zivania',
    label: 'Απόσταξη ζιβανίας',
    months: [10, 11, 12],
    regions: ['krasochoria', 'pitsilia'],
    text: 'Μετά τον τρύγο βράζει το καζάνι. Η επίσκεψη κλείνεται, δεν είναι ανοιχτή κάθε μέρα.',
  },
  {
    id: 'panigyria',
    label: 'Γιορτές των χωριών',
    months: [5, 6, 7, 8, 9],
    regions: ['troodos', 'pitsilia', 'krasochoria', 'solea', 'marathasa'],
    text: 'Τα πανηγύρια πυκνώνουν από τον Μάιο ως τον Σεπτέμβριο. Το Σαββατοκύριακο είναι η μέρα που γεμίζει η πλατεία.',
    href: '/categories?category=panigyria',
  },
  {
    id: 'amygdalia',
    label: 'Αμυγδαλιές',
    months: [2, 3],
    regions: ['pitsilia', 'krasochoria'],
    text: 'Οι πλαγιές ασπρίζουν. Φτάνει ένα πρωινό στο βουνό, χωρίς άλλο πρόγραμμα.',
  },
  {
    id: 'triantafyllo',
    label: 'Τριαντάφυλλο',
    months: [5],
    regions: ['pitsilia'],
    text: 'Στον Αγρό μαζεύουν το ρόδο και βγάζουν ροδόσταγμα. Η μυρωδιά μένει στο χωριό για μέρες.',
  },
  {
    id: 'christmas',
    label: 'Χριστούγεννα στα χωριά',
    months: [12],
    regions: ['troodos', 'pitsilia', 'marathasa', 'solea'],
    text: 'Πλατείες και μικρές γιορτές. Τις καθημερινές το βουνό είναι ήσυχο, το Σαββατοκύριακο γεμίζει.',
  },
];

export interface RouteStop {
  title: string;
  text: string;
  href?: string;
  hrefLabel?: string;
}

export interface DayRoute {
  slug: string;
  title: string;
  region: RegionId;
  summary: string;
  stops: RouteStop[];
}

export const ROUTES: DayRoute[] = [
  {
    slug: 'krasochoria',
    title: 'Μία μέρα στα Κρασοχώρια',
    region: 'krasochoria',
    summary: 'Πρωινό καφέ στο χωριό, επίσκεψη σε οινοποιείο, ταβέρνα και στάση για γλυκό του κουταλιού.',
    stops: [
      { title: 'Πρωινός καφές στον Όμοδο', text: 'Η πλατεία ανοίγει νωρίς. Κάθισε πριν ξεκινήσεις για τα αμπέλια.', href: '/land?region=krasochoria#map', hrefLabel: 'Χάρτης' },
      { title: 'Επίσκεψη σε οινοποιείο', text: 'Διάλεξε όποιον δέχεται γευσιγνωσία. Στο Κοιλάνι και γύρω του είναι τα περισσότερα.', href: '/categories?category=food&sub=winery', hrefLabel: 'Οινοποιεία' },
      { title: 'Παραδοσιακή ταβέρνα', text: 'Μεσημέρι στο χωριό, όχι στη επιστροφή στον δρόμο.', href: '/categories?category=food&sub=tavern', hrefLabel: 'Ταβέρνες' },
      { title: 'Γλυκό του κουταλιού', text: 'Μικρή στάση στον Όμοδο πριν φύγεις. Κεράσι, καρύδι ή ροδοπέταλα, ό,τι έχει η μέρα.', href: '/land?region=krasochoria#map', hrefLabel: 'Όμοδος' },
    ],
  },
  {
    slug: 'akamas',
    title: 'Μία μέρα στον Ακάμα',
    region: 'akamas',
    summary: 'Πρωί στο μονοπάτι, μεσημέρι στο Λατσί, απόγευμα στο Νέο Χωριό.',
    stops: [
      { title: 'Πρωί στο μονοπάτι', text: 'Ξεκίνα από το Νέο Χωριό όσο έχει ακόμα σκιά. Πάρε νερό, το καλοκαίρι ο Ακάμας δεν συγχωρεί.', href: '/categories?category=outings&sub=hiking', hrefLabel: 'Μονοπάτια' },
      { title: 'Μεσημέρι στο Λατσί', text: 'Ψάρι στο λιμανάκι. Άφησε το αυτοκίνητο και κάθισε με θέα τη θάλασσα.', href: '/land?region=akamas#map', hrefLabel: 'Λατσί' },
      { title: 'Απόγευμα στο Νέο Χωριό', text: 'Καφές στην επιστροφή. Αν μένει φως, μια σύντομη στάση στην Αφροδίτη πριν την Πάφο.' },
    ],
  },
  {
    slug: 'troodos',
    title: 'Μία μέρα στον Τρόοδο',
    region: 'troodos',
    summary: 'Καφές στις Πλάτρες, μονοπάτι και επιστροφή στην πλατεία πριν νυχτώσει.',
    stops: [
      { title: 'Καφές στις Πλάτρες', text: 'Πάρε τον καφέ στο χωριό, όχι στο κέντρο των επισκεπτών. Από εδώ ξεκινούν τα μονοπάτια.', href: '/land?region=troodos#map', hrefLabel: 'Πλάτρες' },
      { title: 'Μονοπάτι', text: 'Διάλεξε ένα που τελειώνει πριν το απόγευμα. Το Άρτεμις και τα γύρω μονοπάτια φαίνονται στον χάρτη των εξορμήσεων.', href: '/categories?category=outings&sub=hiking', hrefLabel: 'Hiking' },
      { title: 'Πλατεία Τροόδους', text: 'Σύντομη στάση για τη θέα και μετά κατηφόρα. Το χειμώνα ρώτα για τις αλυσίδες πριν ανέβεις.', href: '/land?region=troodos#map', hrefLabel: 'Τρόοδος' },
    ],
  },
  {
    slug: 'pitsilia',
    title: 'Μία μέρα στην Πιτσιλιά',
    region: 'pitsilia',
    summary: 'Αγρός για το ρόδο και τα γλυκά, Χανδριά για το κρασί, και ένα τραπέζι στο χωριό.',
    stops: [
      { title: 'Πρωί στον Αγρό', text: 'Ροδόσταγμα, λουκάνικο και γλυκό. Μάιος είναι η εβδομάδα του τριαντάφυλλου.', href: '/land?region=pitsilia#map', hrefLabel: 'Αγρός' },
      { title: 'Κρασί στα Χανδριά', text: 'Ψηλό χωριό, λίγα οινοποιεία, μεγάλη θέα. Ρώτα αν δέχονται κόσμο εκείνη τη μέρα.', href: '/categories?category=food&sub=winery', hrefLabel: 'Οινοποιεία' },
      { title: 'Τραπέζι στην Κυπερούντα', text: 'Κλείσε τη μέρα στο χωριό. Η κατηφόρα προς τη Λεμεσό πιάνει μία ώρα με φως.', href: '/categories?category=food&sub=tavern', hrefLabel: 'Ταβέρνες' },
    ],
  },
];

export interface MapPoint {
  x: number;
  y: number;
}

export function project(lat: number, lon: number): MapPoint {
  const minLon = 32.22;
  const maxLon = 34.62;
  const minLat = 34.55;
  const maxLat = 35.74;
  const pad = 46;
  const width = 1000;
  const height = 640;
  return {
    x: Math.round((pad + ((lon - minLon) / (maxLon - minLon)) * (width - pad * 2)) * 10) / 10,
    y: Math.round((pad + ((maxLat - lat) / (maxLat - minLat)) * (height - pad * 2)) * 10) / 10,
  };
}

export function coastPath(): string {
  return COAST.map((point, index) => {
    const { x, y } = project(point[0], point[1]);
    return `${index === 0 ? 'M' : 'L'}${x} ${y}`;
  }).join(' ') + ' Z';
}

export interface LandFilter {
  region: RegionId | null;
  district: District | 'all';
}

export function parseLandQuery(url: URL): LandFilter {
  const regionParam = url.searchParams.get('region');
  const districtParam = url.searchParams.get('district');
  return {
    region: regionParam && isRegion(regionParam) ? regionParam : null,
    district: districtParam && districtLabels[districtParam as District] ? (districtParam as District) : 'all',
  };
}

export function landHref(filter: Partial<LandFilter>, hash = 'map'): string {
  const params = new URLSearchParams();
  if (filter.district && filter.district !== 'all') params.set('district', filter.district);
  if (filter.region) params.set('region', filter.region);
  const query = params.toString();
  return `/land${query ? `?${query}` : ''}#${hash}`;
}

export function monthLabel(months: number[]): string {
  const names = months.map((month) => MONTHS[month - 1]);
  if (names.length === 1) return names[0];
  return `${names[0]}–${names[names.length - 1]}`;
}

export function seasonsNow(date = new Date()): Season[] {
  const month = cyprusDate(date).m;
  return SEASONS.filter((season) => season.months.includes(month));
}

export function routeBySlug(slug: string): DayRoute | undefined {
  return ROUTES.find((route) => route.slug === slug);
}

const PRODUCER_SUBS = new Set(['winery', 'tavern', 'agri', 'animals']);

export function isProducer(venue: VenueRecord): boolean {
  return Boolean(
    PRODUCER_SUBS.has(venue.subcategory) ||
      venue.products?.length ||
      venue.tasting ||
      venue.workshop ||
      venue.visitHours,
  );
}

function folded(value: string): string {
  return fold(value).replace(/[^a-z0-9α-ω\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function villageFor(locationName: string, region?: string): Village | undefined {
  const name = folded(locationName);
  if (!name) return undefined;
  return VILLAGES.find((village) => {
    if (region && isRegion(region) && venueRegionMismatch(region, village.region)) return false;
    return village.aliases.some((alias) => alias.length >= 4 && name.includes(alias));
  });
}

function venueRegionMismatch(chosen: string, villageRegion: RegionId): boolean {
  return isRegion(chosen) && chosen !== villageRegion;
}

export interface MapPlace {
  id: string;
  title: string;
  href: string;
  lat: number;
  lon: number;
  region: RegionId;
  district: District;
  kind: 'village' | 'venue';
  kicker: string;
  note: string;
}

export function venueRegion(venue: VenueRecord): RegionId | null {
  if (venue.region && isRegion(venue.region)) return venue.region;
  return villageFor(venue.locationName)?.region ?? null;
}

function placeVisible(region: RegionId, district: District, filter: LandFilter): boolean {
  if (filter.region && region !== filter.region) return false;
  if (filter.district !== 'all' && district !== filter.district) return false;
  return true;
}

export function mapPlaces(venues: VenueRecord[], filter: LandFilter): MapPlace[] {
  const villages = VILLAGES.filter((village) => placeVisible(village.region, village.district, filter)).map((village) => ({
    id: `village-${village.id}`,
    title: village.name,
    href: landHref({ region: village.region }),
    lat: village.lat,
    lon: village.lon,
    region: village.region,
    district: village.district,
    kind: 'village' as const,
    kicker: regionById(village.region)?.label ?? '',
    note: village.note,
  }));

  const pins = venues.flatMap((venue, index) => {
    const region = venueRegion(venue);
    if (!region) return [];
    const village = villageFor(venue.locationName, region);
    const spot = village ?? { lat: regionById(region)!.lat, lon: regionById(region)!.lon };
    const nudge = ((index % 5) - 2) * 0.012;
    if (!placeVisible(region, venue.district, filter)) return [];
    return [
      {
        id: venue.id,
        title: venue.title,
        href: `/venues/${venue.slug}`,
        lat: spot.lat + ((index % 3) - 1) * 0.008,
        lon: spot.lon + nudge,
        region,
        district: venue.district,
        kind: 'venue' as const,
        kicker: subcategoryLabel(venue.subcategory) || regionById(region)?.label || '',
        note: venue.locationName,
      },
    ];
  });

  return [...pins, ...villages];
}

export function producersIn(venues: VenueRecord[], filter: LandFilter): VenueRecord[] {
  return venues.filter((venue) => {
    if (!isProducer(venue)) return false;
    const region = venueRegion(venue);
    if (filter.region && region !== filter.region) return false;
    if (filter.district !== 'all' && venue.district !== filter.district) return false;
    return true;
  });
}

export function activeRegions(filter: LandFilter): RegionId[] {
  if (filter.region) return [filter.region];
  if (filter.district === 'all') return REGIONS.map((region) => region.id);
  return REGIONS.filter((region) => (region.districts as readonly string[]).includes(filter.district)).map((region) => region.id);
}
