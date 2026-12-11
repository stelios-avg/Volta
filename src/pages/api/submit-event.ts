import type { APIRoute } from 'astro';
import { json, sameOrigin } from '../../lib/http';
import { submitForReview } from '../../lib/inbox';
import { deliverHeldListing, notifyNewSubmission } from '../../lib/notify';
import { canWriteSanity, createPendingEvent, uploadEventImage } from '../../lib/sanity';
import { slugify } from '../../lib/slug';
import { categoryLabels, districtLabels, subcategoryLabel } from '../../lib/labels';
import { IMAGE_HELD, explainSaveError, imageMime, imageWasRejected, parseSubmitForm } from '../../lib/submit';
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

  const parsed = parseSubmitForm(form);
  if (!parsed.data) return json({ ok: false, errors: parsed.errors }, 400);

  const image = form.get('image');
  const imageFile = image instanceof File && image.size > 0 ? image : undefined;
  if (imageFile) {
    const problem = imageProblem(imageFile);
    if (problem) return json({ ok: false, errors: [problem] }, 400);
  }

  const slug = slugify(parsed.data.title);

  const when = new Intl.DateTimeFormat('el-CY', {
    timeZone: 'Asia/Nicosia',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(parsed.data.startDate));
  const lines: [string, string][] = [
    ['Τίτλος', parsed.data.title],
    ['Κατηγορία', categoryLabels[parsed.data.category]],
    ['Υποκατηγορία', subcategoryLabel(parsed.data.subcategory)],
    ['Επαρχία', districtLabels[parsed.data.district]],
    ['Χώρος', parsed.data.locationName],
    ['Έναρξη', when],
    ['Επικοινωνία', parsed.data.organizerContact],
  ];

  if (canWriteSanity()) {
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
    try {
      const id = await createPendingEvent({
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
            note: 'Η εκδήλωση καταχωρίστηκε. Η φωτογραφία δεν μπήκε στη λίστα και είναι συνημμένη.',
          });
        } else {
          await notifyNewSubmission(parsed.data, id, url.origin);
        }
      } catch (error) {
        console.error(error);
      }
      return json({ ok: true, id, preview: false, tier: parsed.data.tier });
    } catch (error) {
      console.error(error);
      if (imageWasRejected(error)) {
        return json({ ok: false, errors: [explainSaveError(error)] }, 400);
      }
      const kept = await deliverHeldListing({ title: parsed.data.title, image: imageFile, lines });
      if (kept) return json({ ok: true, id: `mail-${slug}`, preview: false, emailed: true, tier: parsed.data.tier });
      return json({ ok: false, errors: [imageFile ? IMAGE_HELD : explainSaveError(error)] }, 502);
    }
  }

  if (process.env.RESEND_API_KEY && process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY) {
    try {
      const review = await submitForReview(parsed.data, slug, imageFile, url.origin);
      return json({ ok: true, id: review.id, preview: false, emailed: review.emailed, tier: parsed.data.tier });
    } catch (error) {
      console.error(error);
      return json({ ok: false, errors: ['Η αποστολή για έγκριση απέτυχε. Δοκίμασε ξανά.'] }, 502);
    }
  }

  return json({ ok: true, id: `preview-${slug}`, preview: true, tier: parsed.data.tier });
};
