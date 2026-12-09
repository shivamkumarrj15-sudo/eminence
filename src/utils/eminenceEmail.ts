import { EMINENCE_EMAILS } from '../config/eminenceData';
import type { EminenceEmailAddress } from '../config/eminenceData';

export interface EmailComposePayload {
  name?: string;
  clientEmail?: string;
  selectedServices: string[];
  selectedScope?: { name: string; priceTag: string } | null;
  problemLabel?: string;
  targetEmailId?: EminenceEmailAddress['id'];
  notes?: string;
  isSupportContext?: boolean;
  isPricingContext?: boolean;
}

export interface GeneratedEmailUrls {
  toEmail: string;
  subject: string;
  body: string;
  gmailUrl: string;
  mailtoUrl: string;
}

export function getEmailAddressById(id?: EminenceEmailAddress['id']): string {
  const found = EMINENCE_EMAILS.find((e) => e.id === id);
  return found ? found.email : 'contact@eminence.com';
}

/**
 * Generates an executive, high-craft agency email tailored strictly to what the visitor
 * selected on the website, omitting empty optional personal details gracefully.
 */
export function buildEminenceEmailUrls(payload: EmailComposePayload): GeneratedEmailUrls {
  const toEmail = getEmailAddressById(
    payload.targetEmailId || (payload.isSupportContext ? 'support' : 'contact')
  );
  const cleanName = payload.name?.trim() || '';
  const cleanEmail = payload.clientEmail?.trim() || '';
  const hasServices = payload.selectedServices && payload.selectedServices.length > 0;

  const servicesSummary = hasServices
    ? payload.selectedServices.join(', ')
    : 'General Agency Overview (No specific service selected yet)';

  const scopeSummary = payload.selectedScope
    ? `${payload.selectedScope.name} (${payload.selectedScope.priceTag})`
    : 'Open to Strategic Recommendations & Custom Quote';

  const focusLabel =
    payload.problemLabel?.trim() ||
    (payload.isSupportContext
      ? 'Client Production & Account Support'
      : payload.isPricingContext
      ? 'Commercial Pricing & Custom Quotation'
      : hasServices
      ? 'Bespoke Creative Production & Partnerships'
      : 'General Information & Agency Capabilities');

  const subjectPrefix = payload.isSupportContext
    ? 'Support Request'
    : payload.isPricingContext
    ? 'Pricing & Quotation Discussion'
    : hasServices
    ? 'Partnership & Production Inquiry'
    : 'Agency Overview Inquiry';

  const subjectTopic = payload.isPricingContext
    ? payload.selectedScope
      ? `${payload.selectedScope.name} Tier`
      : hasServices
      ? payload.selectedServices.slice(0, 2).join(' & ')
      : 'Production Packages'
    : hasServices
    ? payload.selectedServices.slice(0, 2).join(' & ')
    : focusLabel;

  const subjectSuffix = cleanName ? ` — ${cleanName}` : ' — Eminence Website';
  const subject = `${subjectPrefix}: ${subjectTopic}${subjectSuffix}`;

  const defaultBodyParagraph = payload.isSupportContext
    ? 'Could your support team please review the category indicated above and assist with the next steps or turnaround update at your earliest convenience?'
    : payload.isPricingContext
    ? 'Could you please share a detailed breakdown of your commercial pricing, milestone payment terms, and deliverable commitments for the selected scope/services above? We would like to finalize budget and timelines.'
    : hasServices
    ? 'We are looking to elevate our content output and brand growth across the selected areas above. Please share relevant portfolio examples, your production workflow, availability, and commercial terms.'
    : 'I would appreciate a brief introduction to Eminence’s capabilities across Sponsorships, Thumbnail Design, Video Editing, and Creative Services, along with how we might collaborate.';

  const introLine = payload.isSupportContext
    ? 'I am writing through the Eminence Support Desk regarding an active project or support request. Here are the key details:'
    : payload.isPricingContext
    ? 'I am reaching out to discuss commercial pricing, scope details, and custom rate estimates for our upcoming production needs. Here are our selected parameters:'
    : hasServices
    ? 'I hope this note finds you well. Having explored Eminence’s capabilities, I would like to discuss a potential collaboration centered around the following requirements:'
    : 'I hope this note finds you well. I am reaching out to learn more about working with Eminence and exploring how your team supports high-tier creators and brands.';

  const bodyLines: string[] = [
    'Dear Eminence Team,',
    '',
    introLine,
    '',
    payload.isPricingContext
      ? 'PRICING & SCOPE SPECIFICATION'
      : payload.isSupportContext
      ? 'SUPPORT BRIEF'
      : 'INQUIRY BRIEF',
    `• Focus Area: ${focusLabel}`,
    `• Selected Services: ${servicesSummary}`,
    `• Engagement Scope: ${scopeSummary}`,
    '',
    payload.isPricingContext
      ? 'COMMERCIAL & BUDGET NOTES'
      : payload.isSupportContext
      ? 'SUPPORT DETAILS'
      : 'PROJECT NOTES',
    payload.notes?.trim() || defaultBodyParagraph,
  ];

  if (cleanName || cleanEmail) {
    bodyLines.push('', 'CONTACT INFORMATION');
    if (cleanName) bodyLines.push(`• Name: ${cleanName}`);
    if (cleanEmail) bodyLines.push(`• Email: ${cleanEmail}`);
  }

  bodyLines.push(
    '',
    payload.isSupportContext
      ? 'Thank you for your prompt assistance.'
      : 'Looking forward to hearing from your team and scheduling an introductory conversation.',
    '',
    'Warm regards,',
    cleanName || 'Prospective Partner'
  );

  const body = bodyLines.join('\n');

  const encodedTo = encodeURIComponent(toEmail);
  const encodedSubject = encodeURIComponent(subject);
  const encodedBody = encodeURIComponent(body);

  const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodedTo}&su=${encodedSubject}&body=${encodedBody}`;
  const mailtoUrl = `mailto:${toEmail}?subject=${encodedSubject}&body=${encodedBody}`;

  return {
    toEmail,
    subject,
    body,
    gmailUrl,
    mailtoUrl,
  };
}
