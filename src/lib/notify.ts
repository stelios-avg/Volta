import { categoryLabels, districtLabels, subcategoryLabel } from './labels';
import type { SubmitPayload } from './submit';

function escape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function notifyNewSubmission(input: SubmitPayload, id: string, origin: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info('Submission saved. RESEND_API_KEY is missing, so no email was sent.');
    return;
  }

  const to = process.env.MODERATION_EMAIL || 'stelios0102@gmail.com';
  const when = new Intl.DateTimeFormat('el-CY', {
    timeZone: 'Asia/Nicosia',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(input.startDate));
  const studio = `${origin}/studio/intent/edit/id=drafts.${id};type=event`;
  const rows = [
    ['Τίτλος', input.title],
    ['Κατηγορία', categoryLabels[input.category]],
    ['Υποκατηγορία', subcategoryLabel(input.subcategory)],
    ['Επαρχία', districtLabels[input.district]],
    ['Χώρος', input.locationName],
    ['Έναρξη', when],
    ['Επικοινωνία', input.organizerContact || '—'],
  ];
  if (input.stops && input.stops.length > 1) {
    const tour = input.stops
      .map((stop) => {
        const date = new Intl.DateTimeFormat('el-CY', {
          timeZone: 'Asia/Nicosia',
          dateStyle: 'medium',
          timeStyle: 'short',
        }).format(new Date(stop.startDate));
        return `${date} · ${districtLabels[stop.district]} · ${stop.locationName}`;
      })
      .join(' | ');
    rows.push(['Πρόγραμμα', tour]);
  }
  const details = rows
    .map(([label, value]) => `<p><strong>${escape(label)}</strong><br />${escape(value)}</p>`)
    .join('');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'Volta <onboarding@resend.dev>',
      to: [to],
      subject: `Νέα καταχώρηση: ${input.title}`,
      html: `<div style="font-family:Inter,Arial,sans-serif;color:#16120c">
        <p>Κάποιος έστειλε νέα εκδήλωση. Άνοιξε το Studio και πάτα Publish για να φανεί στο site.</p>
        ${details}
        <p><a href="${studio}">Άνοιγμα στο Studio</a></p>
      </div>`,
    }),
  });

  if (!response.ok) console.error(await response.text());
}

export async function deliverHeldListing(input: {
  title: string;
  lines: [string, string][];
  image?: File;
  note?: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const to = process.env.MODERATION_EMAIL || 'stelios0102@gmail.com';
  const rows = input.lines
    .filter(([, value]) => value.trim())
    .map(([label, value]) => `<p><strong>${escape(label)}</strong><br />${escape(value)}</p>`)
    .join('');
  let attachment: { filename: string; content: string } | undefined;
  if (input.image && input.image.size > 0) {
    const filename = (input.image.name || 'photo.jpg').replace(/[^\w.\-]+/g, '_').slice(0, 80);
    attachment = {
      filename: filename || 'photo.jpg',
      content: Buffer.from(await input.image.arrayBuffer()).toString('base64'),
    };
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'Volta <onboarding@resend.dev>',
      to: [to],
      subject: `Καταχώριση για έλεγχο: ${input.title}`,
      html: `<div style="font-family:Inter,Arial,sans-serif;color:#16120c">
        <p>${escape(input.note || 'Η καταχώριση δεν μπήκε μόνη της στη λίστα. Τα στοιχεία είναι εδώ, μαζί με τη φωτογραφία αν στάλθηκε.')}</p>
        ${rows}
      </div>`,
      attachments: attachment ? [attachment] : undefined,
    }),
  });
  if (!response.ok) {
    console.error(await response.text());
    return false;
  }
  return true;
}

export async function notifyNewVenue(
  input: { title: string; category: SubmitPayload['category']; subcategory: string; district: SubmitPayload['district']; locationName: string; organizerContact: string },
  id: string,
  origin: string,
): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const to = process.env.MODERATION_EMAIL || 'stelios0102@gmail.com';
  const studio = `${origin}/studio/intent/edit/id=drafts.${id};type=venue`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'Volta <onboarding@resend.dev>',
      to: [to],
      subject: `Νέος χώρος φιλοξενίας: ${input.title}`,
      html: `<div style="font-family:Inter,Arial,sans-serif;color:#16120c">
        <p>Κάποιος έστειλε έναν χώρο φιλοξενίας. Άνοιξε το Studio και πάτα Publish για να φανεί στην κατηγορία του.</p>
        <p><strong>Χώρος</strong><br />${escape(input.title)}</p>
        <p><strong>Κατηγορία</strong><br />${escape(categoryLabels[input.category])}</p>
        <p><strong>Υποκατηγορία</strong><br />${escape(subcategoryLabel(input.subcategory))}</p>
        <p><strong>Επαρχία</strong><br />${escape(districtLabels[input.district])}</p>
        <p><strong>Τοποθεσία</strong><br />${escape(input.locationName)}</p>
        <p><strong>Επικοινωνία</strong><br />${escape(input.organizerContact)}</p>
        <p><a href="${studio}">Άνοιγμα στο Studio</a></p>
      </div>`,
    }),
  });
  if (!response.ok) console.error(await response.text());
}
