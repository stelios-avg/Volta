import type { APIRoute } from 'astro';
import { json, sameOrigin } from '../../lib/http';
import { deliverHeldListing, notifyNewVenue } from '../../lib/notify';
import { canWriteSanity, createPendingVenue, uploadEventImage } from '../../lib/sanity';
import { slugify } from '../../lib/slug';
import { categoryLabels, districtLabels, subcategoryLabel } from '../../lib/labels';
import { IMAGE_HELD, explainSaveError, imageMime, imageWasRejected, parseVenueForm } from '../../lib/submit';
import { textToBlocks } from '../../lib/text';

export const prerender = false;

const MAX_IMAGE_BYTES = 4_000_000;

function imageProblem(file: File): string | null {
  if (!imageMime(file)) return 'Το πρόβλημα είναι στη φωτογραφία. Χρησιμοποίησε JPG, PNG ή WebP.';
  if (file.size > MAX_IMAGE_BYTES) return 'Το πρόβλημα είναι στη φωτογραφία. Πρέπει να είναι έως 4MB.';
  return null;
}

export const POST: APIRoute = async ({ request, url }) => {
  if (!sameOrigin(request, url.origin)) {
    return json({ ok: false, errors: ['Μη έγκυρη προέλευση.'] }, 403);
  }

  const form = await request.formData();
  if (String(form.get('company') || '').trim()) {
    return json({ ok: true, id: 'ignored', preview: true });
  }

  const parsed = parseVenueForm(form);
  if (!parsed.data) return json({ ok: false, errors: parsed.errors }, 400);

  const image = form.get('image');
  const imageFile = image instanceof File && image.size > 0 ? image : undefined;
  if (imageFile) {
    const problem = imageProblem(imageFile);
    if (problem) return json({ ok: false, errors: [problem] }, 400);
  }

  if (!canWriteSanity()) {
    return json({ ok: true, id: `preview-${slugify(parsed.data.title)}`, preview: true });
  }

  let mainImage;
  let photoHeld = false;
  try {
    mainImage = imageFile ? await uploadEventImage(imageFile) : undefined;
    if (mainImage) mainImage.alt = parsed.data.title;
  } catch (error) {
    console.error(error);
    if (imageWasRejected(error)) {
      return json({ ok: false, errors: ['Το πρόβλημα είναι στη φωτογραφία. Χρησιμοποίησε JPG, PNG ή WebP, έως 4MB.'] }, 400);
    }
    photoHeld = Boolean(imageFile);
  }

  const slug = slugify(parsed.data.title);
  const lines: [string, string][] = [
    ['Χώρος', parsed.data.title],
    ['Κατηγορία', categoryLabels[parsed.data.category]],
    ['Υποκατηγορία', subcategoryLabel(parsed.data.subcategory)],
    ['Επαρχία', districtLabels[parsed.data.district]],
    ['Τοποθεσία', parsed.data.locationName],
    ['Ιστότοπος', parsed.data.websiteUrl || ''],
    ['Επικοινωνία', parsed.data.organizerContact],
  ];
  try {
    const id = await createPendingVenue({
      ...parsed.data,
      slug,
      description: parsed.data.description ? textToBlocks(parsed.data.description) : [],
      mainImage,
    });
    try {
      if (photoHeld) {
        await deliverHeldListing({
          title: parsed.data.title,
          image: imageFile,
          lines,
          note: 'Ο χώρος καταχωρίστηκε. Η φωτογραφία δεν μπήκε στη λίστα και είναι συνημμένη.',
        });
      } else {
        await notifyNewVenue(parsed.data, id, url.origin);
      }
    } catch (error) {
      console.error(error);
    }
    return json({ ok: true, id, preview: false });
  } catch (error) {
    console.error(error);
    if (imageWasRejected(error)) {
      return json({ ok: false, errors: [explainSaveError(error)] }, 400);
    }
    const kept = await deliverHeldListing({
      title: parsed.data.title,
      image: imageFile,
      lines,
    });
    if (kept) return json({ ok: true, id: `mail-${slug}`, preview: false, emailed: true });
    return json({ ok: false, errors: [imageFile ? IMAGE_HELD : explainSaveError(error)] }, 502);
  }
};
