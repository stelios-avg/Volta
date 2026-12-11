import { isRegion, type RegionId } from '../../shared/land';
import { isCategory, isDistrict, listingKind, type Category, type District } from '../../shared/taxonomy';
import { cyprusLocalToISO } from './dates';
import type { EventStop } from './types';

export interface SubmitPayload {
  title: string;
  description: string;
  startDate: string;
  endDate?: string;
  district: District;
  locationName: string;
  googleMapsUrl?: string;
  category: Category;
  subcategory: string;
  priceText: string;
  ticketUrl?: string;
  organizerContact: string;
  stops?: EventStop[];
  tier: 'free' | 'boosted';
}

function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

function listField(form: FormData, name: string): string[] {
  return form.getAll(name).map((value) => (typeof value === 'string' ? value.trim() : ''));
}

function extraStops(form: FormData): { stops: EventStop[]; error?: string } {
  const days = listField(form, 'stopDay');
  const times = listField(form, 'stopTime');
  const districts = listField(form, 'stopDistrict');
  const places = listField(form, 'stopPlace');
  const count = Math.max(days.length, times.length, districts.length, places.length);
  const stops: EventStop[] = [];
  for (let index = 0; index < count; index += 1) {
    const day = days[index] || '';
    const time = (times[index] || '').slice(0, 5);
    const district = districts[index] || '';
    const place = places[index] || '';
    if (!day && !time && !district && !place) continue;
    const startDate = day && time ? cyprusLocalToISO(`${day}T${time}`) : undefined;
    if (!startDate) return { stops, error: 'Κάθε πόλη θέλει ημέρα και ώρα.' };
    if (!isDistrict(district)) return { stops, error: 'Διάλεξε επαρχία για κάθε πόλη.' };
    if (place.length < 2 || place.length > 160) return { stops, error: 'Συμπλήρωσε τον χώρο για κάθε πόλη.' };
    stops.push({ startDate, district, locationName: place });
  }
  return { stops };
}

export function httpUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export function websiteUrl(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return httpUrl(withScheme);
}

export function isContact(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || /^\+?[0-9][0-9\s()-]{6,}$/.test(value);
}

export function imageMime(file: { type: string; name: string }): string | null {
  const type = file.type.toLowerCase();
  if (type === 'image/jpeg' || type === 'image/jpg' || type === 'image/pjpeg') return 'image/jpeg';
  if (type === 'image/png' || type === 'image/x-png') return 'image/png';
  if (type === 'image/webp') return 'image/webp';
  const name = file.name.toLowerCase();
  if (/\.jpe?g$/.test(name)) return 'image/jpeg';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  return null;
}

const PHOTO_PROBLEM = 'Το πρόβλημα είναι στη φωτογραφία. Χρησιμοποίησε JPG, PNG ή WebP, έως 4MB.';

function errorText(error: unknown): { status?: number; raw: string } {
  const parts = [error instanceof Error ? error.message : ''];
  let status: number | undefined;
  if (typeof error === 'object' && error) {
    const record = error as { responseBody?: unknown; statusCode?: unknown };
    if (typeof record.responseBody === 'string') parts.push(record.responseBody);
    const code = Number(record.statusCode);
    if (code >= 400 && code < 600) status = code;
  }
  return { status, raw: parts.join(' ').toLowerCase() };
}

export function imageWasRejected(error: unknown): boolean {
  const { status, raw } = errorText(error);
  return status === 400 && /decode|mime|unsupported image|invalid image|not an image|content-type|content type/.test(raw);
}

export function explainSaveError(error: unknown): string {
  const { raw } = errorText(error);
  if (imageWasRejected(error)) return PHOTO_PROBLEM;
  if (/invalid uri|invalid url|url scheme/.test(raw)) {
    return 'Το πρόβλημα είναι στον ιστότοπο ή στον σύνδεσμο χάρτη. Γράψε τη διεύθυνση, για παράδειγμα example.com.';
  }
  if (/slug/.test(raw)) return 'Το πρόβλημα είναι στον τίτλο. Χρησιμοποίησε από 3 έως 140 χαρακτήρες.';
  return 'Η καταχώριση δεν αποθηκεύτηκε αυτή τη στιγμή. Δοκίμασε ξανά σε λίγο.';
}

export const IMAGE_HELD = 'Η εικόνα είναι εντάξει. Η καταχώριση δεν αποθηκεύτηκε αυτή τη στιγμή. Δοκίμασε ξανά σε λίγο.';

export function isEventId(value: string): boolean {
  return /^(preview-[a-z0-9-]{3,96}|event-[0-9a-f-]{10,80})$/i.test(value);
}

export function parseSubmitForm(form: FormData): { data?: SubmitPayload; errors: string[] } {
  const errors: string[] = [];
  const title = field(form, 'title');
  if (title.length < 3 || title.length > 140) errors.push('Ο τίτλος χρειάζεται 3 έως 140 χαρακτήρες.');

  const description = field(form, 'description');
  if (description.length > 4000) {
    errors.push('Η περιγραφή μπορεί να έχει έως 4000 χαρακτήρες.');
  }

  const stamp = (dayName: string, timeName: string) => {
    const day = field(form, dayName);
    const time = field(form, timeName).slice(0, 5);
    if (!day && !time) return undefined;
    if (!day || !time) return null;
    return cyprusLocalToISO(`${day}T${time}`);
  };

  const startDate = stamp('startDay', 'startTime');
  if (!startDate) errors.push('Συμπλήρωσε ημέρα και ώρα έναρξης.');

  const endDate = stamp('endDay', 'endTime');
  if (endDate === null) errors.push('Η λήξη θέλει και ημέρα και ώρα.');
  if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
    errors.push('Η λήξη είναι πριν από την έναρξη.');
  }

  const district = field(form, 'district');
  if (!isDistrict(district)) errors.push('Διάλεξε επαρχία.');

  const category = field(form, 'category');
  if (!isCategory(category)) errors.push('Διάλεξε κατηγορία.');

  const subcategory = field(form, 'subcategory');
  if (isCategory(category) && listingKind(category, subcategory) !== 'event') {
    errors.push('Διάλεξε υποκατηγορία εκδήλωσης.');
  }

  const locationName = field(form, 'locationName');
  if (locationName.length < 2 || locationName.length > 160) errors.push('Συμπλήρωσε τον χώρο ή το χωριό.');

  const tour = extraStops(form);
  if (tour.error) errors.push(tour.error);
  const stops =
    startDate && isDistrict(district) && locationName.length >= 2 && tour.stops.length
      ? [{ startDate, district, locationName }, ...tour.stops].sort((a, b) => a.startDate.localeCompare(b.startDate))
      : undefined;

  const mapsRaw = field(form, 'googleMapsUrl');
  const googleMapsUrl = mapsRaw ? httpUrl(mapsRaw) : undefined;
  if (mapsRaw && !googleMapsUrl) errors.push('Ο σύνδεσμος χάρτη πρέπει να ξεκινά με http ή https.');

  const ticketRaw = field(form, 'ticketUrl');
  const ticketUrl = ticketRaw ? httpUrl(ticketRaw) : undefined;
  if (ticketRaw && !ticketUrl) errors.push('Ο σύνδεσμος εισιτηρίων πρέπει να ξεκινά με http ή https.');

  const organizerContact = field(form, 'organizerContact');
  if (organizerContact && !isContact(organizerContact)) errors.push('Το email ή το τηλέφωνο δεν είναι έγκυρο.');

  const priceText = (field(form, 'priceText') || 'Δωρεάν').slice(0, 40);

  if (errors.length || !startDate || !isDistrict(district) || !isCategory(category) || listingKind(category, subcategory) !== 'event') {
    return { errors };
  }

  return {
    errors: [],
    data: {
      title,
      description,
      startDate,
      endDate: endDate || undefined,
      district,
      locationName,
      googleMapsUrl,
      category,
      subcategory,
      priceText,
      ticketUrl,
      stops,
      organizerContact,
      tier: 'free',
    },
  };
}

export interface VenuePayload {
  title: string;
  description: string;
  district: District;
  locationName: string;
  googleMapsUrl?: string;
  websiteUrl?: string;
  category: Category;
  subcategory: string;
  organizerContact: string;
  region?: RegionId;
  products?: string[];
  visitHours?: string;
  tasting?: boolean;
  workshop?: string;
  publicContact?: string;
}

export function parseVenueForm(form: FormData): { data?: VenuePayload; errors: string[] } {
  const errors: string[] = [];
  const title = field(form, 'title');
  if (title.length < 2 || title.length > 140) errors.push('Το όνομα του χώρου χρειάζεται 2 έως 140 χαρακτήρες.');

  const description = field(form, 'description');
  if (description.length > 4000) errors.push('Η περιγραφή μπορεί να έχει έως 4000 χαρακτήρες.');

  const district = field(form, 'district');
  if (!isDistrict(district)) errors.push('Διάλεξε επαρχία.');

  const category = field(form, 'category');
  if (!isCategory(category)) errors.push('Διάλεξε κατηγορία.');

  const subcategory = field(form, 'subcategory');
  if (isCategory(category) && listingKind(category, subcategory) !== 'venue') {
    errors.push('Διάλεξε υποκατηγορία χώρου.');
  }

  const locationName = field(form, 'locationName');
  if (locationName.length < 2 || locationName.length > 160) errors.push('Συμπλήρωσε τη διεύθυνση ή την περιοχή.');

  const mapsRaw = field(form, 'googleMapsUrl');
  const googleMapsUrl = mapsRaw ? httpUrl(mapsRaw) : undefined;
  if (mapsRaw && !googleMapsUrl) errors.push('Ο σύνδεσμος χάρτη πρέπει να ξεκινά με http ή https.');

  const siteRaw = field(form, 'websiteUrl');
  const websiteUrlValue = siteRaw ? websiteUrl(siteRaw) : undefined;
  if (siteRaw && !websiteUrlValue) errors.push('Ο ιστότοπος δεν είναι έγκυρος.');

  const organizerContact = field(form, 'organizerContact');
  if (organizerContact && !isContact(organizerContact)) errors.push('Το email ή το τηλέφωνο δεν είναι έγκυρο.');

  const regionRaw = field(form, 'region');
  const region = regionRaw && isRegion(regionRaw) ? regionRaw : undefined;
  if (regionRaw && !region) errors.push('Διάλεξε περιοχή από τη λίστα.');

  const productParts = field(form, 'products')
    .split(/[,،]/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (productParts.some((item) => item.length > 40)) errors.push('Κάθε προϊόν μπορεί να έχει έως 40 χαρακτήρες.');
  const products = productParts.filter((item) => item.length >= 2).slice(0, 8);

  const visitHours = field(form, 'visitHours').slice(0, 160);
  const workshop = field(form, 'workshop').slice(0, 160);
  const tasting = field(form, 'tasting') === 'yes';

  const publicContact = field(form, 'publicContact');
  if (publicContact && !isContact(publicContact)) errors.push('Το τηλέφωνο ή το email για επισκέπτες δεν είναι έγκυρο.');

  if (errors.length || !isDistrict(district) || !isCategory(category) || listingKind(category, subcategory) !== 'venue') {
    return { errors };
  }

  return {
    errors: [],
    data: {
      title,
      description,
      district,
      locationName,
      googleMapsUrl,
      websiteUrl: websiteUrlValue,
      category,
      subcategory,
      organizerContact,
      region,
      products: products.length ? products : undefined,
      visitHours: visitHours || undefined,
      tasting: tasting || undefined,
      workshop: workshop || undefined,
      publicContact: publicContact || undefined,
    },
  };
}
