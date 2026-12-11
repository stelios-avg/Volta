import { createClient, type SanityClient } from '@sanity/client';
import { isRegion } from '../../shared/land';
import { isDistrict, isStatus, resolveListing } from '../../shared/taxonomy';
import { env } from './env';
import { imageMime } from './submit';
import type { EventRecord, EventStop, PortableBlock, VenueRecord } from './types';

const EVENT_FIELDS = `{
  _id,
  title,
  "slug": slug.current,
  description,
  startDate,
  endDate,
  district,
  locationName,
  googleMapsUrl,
  category,
  subcategory,
  priceText,
  ticketUrl,
  "imageUrl": mainImage.asset->url,
  "imageAlt": coalesce(mainImage.alt, title),
  isFeatured,
  featuredUntil,
  status,
  stops[]{ startDate, district, locationName }
}`;

const LIST_QUERY = `*[_type == "event" && status == "published"] | order(startDate asc) ${EVENT_FIELDS}`;
const SLUG_QUERY = `*[_type == "event" && slug.current == $slug && status == "published"][0] ${EVENT_FIELDS}`;

interface SanityEvent {
  _id: string;
  title?: string;
  slug?: string;
  description?: PortableBlock[];
  startDate?: string;
  endDate?: string;
  district?: string;
  locationName?: string;
  googleMapsUrl?: string;
  category?: string;
  subcategory?: string;
  priceText?: string;
  ticketUrl?: string;
  imageUrl?: string;
  imageAlt?: string;
  isFeatured?: boolean;
  featuredUntil?: string;
  status?: string;
  stops?: { startDate?: string; district?: string; locationName?: string }[];
}

export interface NewEventInput {
  title: string;
  slug: string;
  description: PortableBlock[];
  startDate: string;
  endDate?: string;
  district: EventRecord['district'];
  locationName: string;
  googleMapsUrl?: string;
  category: EventRecord['category'];
  subcategory: string;
  priceText: string;
  ticketUrl?: string;
  organizerContact: string;
  stops?: EventStop[];
  mainImage?: {
    _type: 'image';
    asset: { _type: 'reference'; _ref: string };
    alt: string;
  };
}

const SANITY_PROJECT_ID = '4p9j6kpo';

export function sanityProjectId(): string | undefined {
  return env('PUBLIC_SANITY_PROJECT_ID') || SANITY_PROJECT_ID;
}

export function canReadSanity(): boolean {
  return Boolean(sanityProjectId());
}

export function canWriteSanity(): boolean {
  return Boolean(sanityProjectId() && env('SANITY_API_TOKEN'));
}

function readClient(): SanityClient | null {
  const projectId = sanityProjectId();
  if (!projectId) return null;
  const token = env('SANITY_API_READ_TOKEN') || env('SANITY_API_TOKEN');
  return createClient({
    projectId,
    dataset: env('PUBLIC_SANITY_DATASET') || 'production',
    apiVersion: '2026-11-01',
    useCdn: !token,
    token,
    perspective: 'published',
  });
}

function writeClient(): SanityClient | null {
  const projectId = sanityProjectId();
  const token = env('SANITY_API_TOKEN');
  if (!projectId || !token) return null;
  return createClient({
    projectId,
    dataset: env('PUBLIC_SANITY_DATASET') || 'production',
    apiVersion: '2026-11-01',
    useCdn: false,
    token,
    perspective: 'raw',
  });
}

function eventStops(stops?: { startDate?: string; district?: string; locationName?: string }[]): EventStop[] | undefined {
  const clean = (stops ?? []).flatMap((stop) => {
    if (!stop.startDate || !stop.district || !isDistrict(stop.district) || !stop.locationName) return [];
    return [{ startDate: stop.startDate, district: stop.district, locationName: stop.locationName }];
  });
  return clean.length > 1 ? clean.sort((a, b) => a.startDate.localeCompare(b.startDate)) : undefined;
}

function imageUrl(url?: string): string {
  if (!url) return '/media/fallback.jpg';
  if (!url.includes('cdn.sanity.io')) return url;
  const join = url.includes('?') ? '&' : '?';
  return `${url}${join}w=1600&fit=max&auto=format&q=80`;
}

export function normalizeEvent(doc: SanityEvent | null): EventRecord | null {
  if (!doc?.title || !doc.slug || !doc.startDate || !doc.district || !doc.category || !doc.status) return null;
  const listing = resolveListing(doc.category, doc.subcategory);
  if (!listing || !isDistrict(doc.district) || !isStatus(doc.status)) return null;
  return {
    id: doc._id,
    title: doc.title,
    slug: doc.slug,
    description: doc.description?.length ? doc.description : '',
    startDate: doc.startDate,
    endDate: doc.endDate,
    district: doc.district,
    locationName: doc.locationName || doc.district,
    googleMapsUrl: doc.googleMapsUrl,
    category: listing.category,
    subcategory: listing.subcategory,
    priceText: doc.priceText || 'Δωρεάν',
    ticketUrl: doc.ticketUrl,
    stops: eventStops(doc.stops),
    imageUrl: imageUrl(doc.imageUrl),
    imageAlt: doc.imageAlt || doc.title,
    isFeatured: Boolean(doc.isFeatured),
    featuredUntil: doc.featuredUntil,
    status: doc.status,
  };
}

export async function fetchPublishedEvents(): Promise<EventRecord[]> {
  const client = readClient();
  if (!client) return [];
  const docs = await client.fetch<SanityEvent[]>(LIST_QUERY);
  return docs.map((doc) => normalizeEvent(doc)).filter((event): event is EventRecord => Boolean(event));
}

export async function fetchEventBySlug(slug: string): Promise<EventRecord | null> {
  const client = readClient();
  if (!client) return null;
  const doc = await client.fetch<SanityEvent | null>(SLUG_QUERY, { slug });
  return normalizeEvent(doc);
}

export async function uploadEventImage(file: File): Promise<NewEventInput['mainImage']> {
  const client = writeClient();
  if (!client) return undefined;
  const asset = await client.assets.upload('image', Buffer.from(await file.arrayBuffer()), {
    filename: file.name || 'event-image',
    contentType: imageMime(file) || file.type || 'image/jpeg',
  });
  return {
    _type: 'image',
    asset: { _type: 'reference', _ref: asset._id },
    alt: file.name,
  };
}

export async function createPendingEvent(input: NewEventInput): Promise<string> {
  const client = writeClient();
  if (!client) throw new Error('Sanity is not configured');
  const id = `event-${crypto.randomUUID()}`;
  await client.create({
    _id: `drafts.${id}`,
    _type: 'event',
    title: input.title,
    slug: { _type: 'slug', current: input.slug },
    description: input.description,
    startDate: input.startDate,
    endDate: input.endDate,
    district: input.district,
    locationName: input.locationName,
    googleMapsUrl: input.googleMapsUrl,
    category: input.category,
    subcategory: input.subcategory,
    priceText: input.priceText,
    ticketUrl: input.ticketUrl,
    organizerContact: input.organizerContact,
    stops: input.stops?.map((stop) => ({
      _key: crypto.randomUUID().replace(/-/g, ''),
      _type: 'stop',
      startDate: stop.startDate,
      district: stop.district,
      locationName: stop.locationName,
    })),
    mainImage: input.mainImage,
    isFeatured: false,
    status: 'published',
  });
  return id;
}

const VENUE_FIELDS = `{
  _id,
  title,
  "slug": slug.current,
  description,
  district,
  locationName,
  googleMapsUrl,
  websiteUrl,
  category,
  subcategory,
  "imageUrl": mainImage.asset->url,
  "imageAlt": coalesce(mainImage.alt, title),
  status,
  region,
  products,
  visitHours,
  tasting,
  workshop,
  publicContact
}`;

const VENUE_LIST_QUERY = `*[_type == "venue" && status == "published"] | order(title asc) ${VENUE_FIELDS}`;
const VENUE_SLUG_QUERY = `*[_type == "venue" && slug.current == $slug && status == "published"][0] ${VENUE_FIELDS}`;

interface SanityVenue {
  _id: string;
  title?: string;
  slug?: string;
  description?: PortableBlock[];
  district?: string;
  locationName?: string;
  googleMapsUrl?: string;
  websiteUrl?: string;
  category?: string;
  subcategory?: string;
  imageUrl?: string;
  imageAlt?: string;
  status?: string;
  region?: string;
  products?: unknown;
  visitHours?: string;
  tasting?: boolean;
  workshop?: string;
  publicContact?: string;
}

export interface NewVenueInput {
  title: string;
  slug: string;
  description: PortableBlock[];
  district: VenueRecord['district'];
  locationName: string;
  googleMapsUrl?: string;
  websiteUrl?: string;
  category: VenueRecord['category'];
  subcategory: string;
  organizerContact: string;
  region?: string;
  products?: string[];
  visitHours?: string;
  tasting?: boolean;
  workshop?: string;
  publicContact?: string;
  mainImage?: NewEventInput['mainImage'];
}

function normalizeVenue(doc: SanityVenue | null): VenueRecord | null {
  if (!doc?.title || !doc.slug || !doc.district || !doc.category || !doc.status) return null;
  const listing = resolveListing(doc.category, doc.subcategory);
  if (!listing || !isDistrict(doc.district) || !isStatus(doc.status)) return null;
  return {
    id: doc._id,
    title: doc.title,
    slug: doc.slug,
    description: doc.description?.length ? doc.description : '',
    district: doc.district,
    locationName: doc.locationName || doc.district,
    googleMapsUrl: doc.googleMapsUrl,
    websiteUrl: doc.websiteUrl,
    category: listing.category,
    subcategory: listing.subcategory,
    imageUrl: imageUrl(doc.imageUrl),
    imageAlt: doc.imageAlt || doc.title,
    status: doc.status,
    region: doc.region && isRegion(doc.region) ? doc.region : undefined,
    products: stringList(doc.products),
    visitHours: cleanLine(doc.visitHours),
    tasting: doc.tasting === true ? true : undefined,
    workshop: cleanLine(doc.workshop),
    publicContact: cleanLine(doc.publicContact),
  };
}

function cleanLine(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, 180) : undefined;
}

function stringList(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 1)
    .slice(0, 8);
  return items.length ? items : undefined;
}

export async function fetchPublishedVenues(): Promise<VenueRecord[]> {
  const client = readClient();
  if (!client) return [];
  const docs = await client.fetch<SanityVenue[]>(VENUE_LIST_QUERY);
  return docs.map((doc) => normalizeVenue(doc)).filter((venue): venue is VenueRecord => Boolean(venue));
}

export async function fetchVenueBySlug(slug: string): Promise<VenueRecord | null> {
  const client = readClient();
  if (!client) return null;
  const doc = await client.fetch<SanityVenue | null>(VENUE_SLUG_QUERY, { slug });
  return normalizeVenue(doc);
}

export async function createPendingVenue(input: NewVenueInput): Promise<string> {
  const client = writeClient();
  if (!client) throw new Error('Sanity is not configured');
  const id = `venue-${crypto.randomUUID()}`;
  await client.create({
    _id: `drafts.${id}`,
    _type: 'venue',
    title: input.title,
    slug: { _type: 'slug', current: input.slug },
    description: input.description,
    district: input.district,
    locationName: input.locationName,
    googleMapsUrl: input.googleMapsUrl,
    websiteUrl: input.websiteUrl,
    category: input.category,
    subcategory: input.subcategory,
    organizerContact: input.organizerContact,
    region: input.region,
    products: input.products,
    visitHours: input.visitHours,
    tasting: input.tasting,
    workshop: input.workshop,
    publicContact: input.publicContact,
    mainImage: input.mainImage,
    status: 'published',
  });
  return id;
}

export async function markEventBoosted(eventId: string): Promise<'updated' | 'missing'> {
  const client = writeClient();
  if (!client) throw new Error('Sanity is not configured');
  const publishedId = eventId.replace(/^drafts\./, '');
  const draftId = `drafts.${publishedId}`;
  const featuredUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const draft = await client.getDocument(draftId);
  const published = await client.getDocument(publishedId);
  const source = draft ?? published;
  if (!source) return 'missing';

  const { _id, _rev, _createdAt, _updatedAt, ...rest } = source;
  await client.createOrReplace({
    ...rest,
    _id: publishedId,
    _type: 'event',
    isFeatured: true,
    status: 'published',
    featuredUntil,
  });
  if (draft) await client.delete(draftId);
  return 'updated';
}
