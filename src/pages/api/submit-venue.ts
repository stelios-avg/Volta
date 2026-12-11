import type { APIRoute } from 'astro';
import { json, sameOrigin } from '../../lib/http';
import { notifyNewVenue } from '../../lib/notify';
import { canWriteSanity, createPendingVenue, uploadEventImage } from '../../lib/sanity';
import { slugify } from '../../lib/slug';
import { errorStatus, explainSaveError, explainUploadError, imageMime, parseVenueForm } from '../../lib/submit';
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
  try {
    mainImage = imageFile ? await uploadEventImage(imageFile) : undefined;
    if (mainImage) mainImage.alt = parsed.data.title;
  } catch (error) {
    console.error(error);
    return json({ ok: false, errors: [explainUploadError(error)], code: errorStatus(error) }, 400);
  }

  try {
    const slug = slugify(parsed.data.title);
    const id = await createPendingVenue({
      ...parsed.data,
      slug,
      description: parsed.data.description ? textToBlocks(parsed.data.description) : [],
      mainImage,
    });
    try {
      await notifyNewVenue(parsed.data, id, url.origin);
    } catch (error) {
      console.error(error);
    }
    return json({ ok: true, id, preview: false });
  } catch (error) {
    console.error(error);
    return json({ ok: false, errors: [explainSaveError(error)], code: errorStatus(error) }, 502);
  }
};
