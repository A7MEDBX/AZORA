/**
 * Vibes of Egypt — Admin Travel Inquiry HTML & Plain-Text Email Template
 *
 * Recreates the exact Vibes of Egypt brand email layout using table-based HTML,
 * inline CSS, 600px max width, Outlook MSO/VML compatibility, Gmail compatibility,
 * full UTF-8 / English + Arabic (`dir="auto"`) support, strict HTML escaping,
 * and a clean plain-text fallback.
 */

export type InquiryFieldIcon =
  | 'person'
  | 'email'
  | 'phone'
  | 'location'
  | 'subject'
  | 'calendar'
  | 'travelers'
  | 'style'
  | 'budget'
  | 'language'
  | 'tag';

export interface InquiryEmailField {
  label: string;
  value: string;
  icon: InquiryFieldIcon;
  /** Optional raw href (e.g. mailto: or tel:) */
  href?: string;
}

export interface InquiryNotificationPayload {
  /** Human-readable inquiry category, e.g. "Contact Inquiry", "Plan Your Journey", "Tour Inquiry" */
  inquiryCategory: string;
  /** Customer full name (required) */
  customerName: string;
  /** Customer email address (required, used for dynamic Reply button & Reply-To) */
  customerEmail: string;
  /** Optional subject line or selected item title */
  subject?: string | null;
  /** Ordered dynamic rows to display inside the "Customer Information" card */
  fields: InquiryEmailField[];
  /** Optional second structured card (used by Plan Your Journey for full itinerary details) */
  journeyFields?: InquiryEmailField[];
  /** Optional heading override for the second structured card */
  journeySectionTitle?: string;
  /** Optional heading override for the message card */
  messageSectionTitle?: string;
  /** Complete customer message / additional notes (optional; card hidden if empty) */
  message?: string | null;
  /** Optional submission reference ID */
  submissionId?: string | null;
  /** Optional ISO timestamp */
  submittedAt?: string | null;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
  replyTo: string;
}

// Brand Palette (Exact Vibes of Egypt tokens)
const COLORS = {
  midnightBlack: '#171714',
  egyptianGold: '#C99A43',
  egyptianGoldDark: '#B0822E',
  desertIvory: '#F5F0E6',
  cardSurface: '#FAF7F0',
  nileTeal: '#176B68',
  desertSandBg: '#EFE3CE',
  desertSandAccent: '#A66C46',
  white: '#FFFFFF',
  textMuted: '#5C554A',
  borderWarm: '#D9CBB5',
  rowDivider: '#E7DDD0',
} as const;

// Hosted Cloudinary brand & landmark assets (verified existing URLs)
const ASSETS = {
  logoUrl:
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:good,w_280/v1798464479/vibes-of-egypt/brand/vibes-of-egypt-logo-transparent.png',
  headerPyramidsUrl:
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:good,w_640,h_340,c_fill,g_auto/v1797242167/vibes-of-egypt/page-covers/tours.jpg',
  footerCairoUrl:
    'https://res.cloudinary.com/dvqqyden/image/upload/f_auto,q_auto:good,w_380,h_220,c_fill,g_auto/v1797242230/vibes-of-egypt/page-covers/journal.jpg',
} as const;

// Existing site social links & website URL only
const BRAND_LINKS = {
  website: 'https://vibesofegypt.com',
  websiteDisplay: 'www.vibesofegypt.com',
  facebook: 'https://facebook.com',
  instagram: 'https://instagram.com',
  youtube: 'https://youtube.com',
  linkedin: 'https://linkedin.com',
} as const;

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Strips CR/LF and unsafe characters from an email address before embedding
 * into a mailto: URI or Reply-To header.
 */
export function sanitizeEmailAddress(rawEmail: string): string {
  return rawEmail.replace(/[\r\n\t\s<>"]/g, '').trim();
}

export function buildSafeMailtoHref(customerEmail: string, replySubject: string): string {
  const safeEmail = sanitizeEmailAddress(customerEmail);
  if (!safeEmail || !safeEmail.includes('@')) {
    return '#';
  }
  const cleanSubject = replySubject.replace(/[\r\n]+/g, ' ').trim();
  return `mailto:${encodeURIComponent(safeEmail)}?subject=${encodeURIComponent(cleanSubject)}`;
}

/**
 * Formats a plain-text customer message into safe HTML paragraphs while
 * preserving original line breaks and supporting RTL/LTR text automatically.
 */
function formatMessageHtml(rawMessage: string): string {
  const normalized = rawMessage.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return '';

  const paragraphs = normalized.split(/\n{2,}/);
  return paragraphs
    .map((para, index) => {
      const escapedLines = para
        .split('\n')
        .map((line) => escapeHtml(line))
        .join('<br />');
      const marginBottom = index === paragraphs.length - 1 ? '0' : '12px';
      return `<p dir="auto" style="margin:0 0 ${marginBottom} 0;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;font-size:14px;line-height:1.65;color:${COLORS.midnightBlack};word-break:break-word;">${escapedLines}</p>`;
    })
    .join('');
}

/**
 * Email-safe gold icon glyph badge (renders cleanly in Gmail, Outlook, Apple Mail
 * without relying on blocked external SVG URLs).
 */
function renderFieldIconCell(icon: InquiryFieldIcon): string {
  const glyphMap: Record<InquiryFieldIcon, string> = {
    person: '&#128100;',
    email: '&#9993;',
    phone: '&#9742;',
    location: '&#128205;',
    subject: '&#128196;',
    calendar: '&#128197;',
    travelers: '&#128101;',
    style: '&#10022;',
    budget: '&#9733;',
    language: '&#127760;',
    tag: '&#127991;',
  };
  const glyph = glyphMap[icon] ?? '&#9679;';

  return `<td width="36" valign="middle" style="padding:11px 8px 11px 0;width:36px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="26" height="26" style="width:26px;height:26px;background-color:${COLORS.egyptianGold};border-radius:6px;">
      <tr>
        <td align="center" valign="middle" style="font-family:Arial,sans-serif;font-size:13px;line-height:26px;color:${COLORS.white};text-align:center;">
          ${glyph}
        </td>
      </tr>
    </table>
  </td>`;
}

/**
 * Template-level defense-in-depth validator for href attributes in notification emails.
 * Only permits safe https:, mailto:, and tel: URIs without control characters.
 */
export function sanitizeEmailHref(rawHref: string | undefined): string | null {
  if (!rawHref) return null;
  const trimmed = rawHref.trim();
  if (!trimmed || /[\r\n\t\x00-\x1f]/.test(trimmed)) return null;

  if (trimmed.toLowerCase().startsWith('mailto:')) {
    const addrPart = trimmed.slice('mailto:'.length);
    return addrPart.includes('@') && !/[<>"\s]/.test(addrPart) ? trimmed : null;
  }

  if (trimmed.toLowerCase().startsWith('tel:')) {
    const phonePart = trimmed.slice('tel:'.length);
    return /^[+0-9()\-.*#]+$/.test(phonePart) ? trimmed : null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function renderFieldRow(field: InquiryEmailField, isLast: boolean): string {
  const borderBottom = isLast ? 'none' : `1px solid ${COLORS.rowDivider}`;
  const escapedLabel = escapeHtml(field.label.replace(/:$/, ''));
  const escapedValue = escapeHtml(field.value);
  const safeHref = sanitizeEmailHref(field.href);

  const valueHtml = safeHref
    ? `<a href="${escapeHtml(safeHref)}" style="color:${COLORS.midnightBlack};text-decoration:none;font-weight:700;">${escapedValue}</a>`
    : escapedValue;

  return `<tr>
    <td style="padding:0 18px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-bottom:${borderBottom};">
        <tr>
          ${renderFieldIconCell(field.icon)}
          <td class="field-label" width="150" valign="middle" style="padding:11px 10px 11px 2px;width:150px;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;font-size:13.5px;line-height:1.45;color:${COLORS.textMuted};font-weight:400;vertical-align:middle;">
            ${escapedLabel}:
          </td>
          <td class="field-value" dir="auto" valign="middle" style="padding:11px 0;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;font-size:14px;line-height:1.45;color:${COLORS.midnightBlack};font-weight:700;vertical-align:middle;word-break:break-word;">
            ${valueHtml}
          </td>
        </tr>
      </table>
    </td>
  </tr>`;
}

function renderSocialCircle(href: string, label: string, symbol: string): string {
  return `<td style="padding:0 4px;">
    <a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(label)}" style="display:inline-block;width:28px;height:28px;line-height:28px;border-radius:50%;background-color:${COLORS.egyptianGold};color:${COLORS.midnightBlack};font-family:Arial,sans-serif;font-size:12px;font-weight:700;text-align:center;text-decoration:none;">${symbol}</a>
  </td>`;
}

export function renderInquiryNotificationEmail(payload: InquiryNotificationPayload): RenderedEmail {
  const safeReplyEmail = sanitizeEmailAddress(payload.customerEmail);
  const cleanCustomerName = payload.customerName.trim();
  const cleanCategory = payload.inquiryCategory.trim() || 'Travel Inquiry';
  const cleanSubjectTopic = payload.subject?.trim() || cleanCategory;

  const emailSubject = `[Vibes of Egypt] New ${cleanCategory} from ${cleanCustomerName}`;
  const replySubject = `Re: Your ${cleanSubjectTopic} — Vibes of Egypt`;
  const mailtoHref = buildSafeMailtoHref(safeReplyEmail, replySubject);

  // Filter out empty optional fields strictly
  const visibleFields = payload.fields.filter(
    (f) => typeof f.value === 'string' && f.value.trim().length > 0
  );

  const fieldsHtml = visibleFields
    .map((field, index) => renderFieldRow(field, index === visibleFields.length - 1))
    .join('\n');

  const visibleJourneyFields = (payload.journeyFields ?? []).filter(
    (f) => typeof f.value === 'string' && f.value.trim().length > 0
  );
  const journeySectionTitle = payload.journeySectionTitle?.trim() || 'Journey & Itinerary Details';
  const journeySectionHtml =
    visibleJourneyFields.length > 0
      ? `<!-- 3B. JOURNEY & ITINERARY DETAILS CARD (PLAN YOUR JOURNEY) -->
          <tr>
            <td class="content-pad" style="padding:0 28px 22px 28px;background-color:${COLORS.desertIvory};">
              <!-- Warm Bronze / Gold Tab Header -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="background-color:${COLORS.desertSandAccent};border-radius:10px 26px 0 0;padding:10px 28px 10px 16px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td valign="middle" style="padding-right:10px;font-family:Arial,sans-serif;font-size:16px;line-height:1;color:${COLORS.white};">
                          &#10022;
                        </td>
                        <td valign="middle" style="font-family:Georgia,'Playfair Display','Times New Roman',serif;font-size:17px;font-weight:700;color:${COLORS.white};line-height:1.2;white-space:nowrap;">
                          ${escapeHtml(journeySectionTitle)}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Structured Journey Details Rows Card -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:${COLORS.cardSurface};border:1px solid ${COLORS.borderWarm};border-radius:0 12px 12px 12px;border-collapse:separate;">
                <tr>
                  <td style="padding:6px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                      ${visibleJourneyFields
                        .map((field, index) =>
                          renderFieldRow(field, index === visibleJourneyFields.length - 1)
                        )
                        .join('\n')}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>`
      : '';

  const trimmedMessage = payload.message?.trim() ?? '';
  const hasMessage = trimmedMessage.length > 0;
  const formattedMessageHtml = hasMessage ? formatMessageHtml(trimmedMessage) : '';
  const messageSectionTitle = payload.messageSectionTitle?.trim() || 'Customer Message';

  const messageSectionHtml = hasMessage
    ? `<!-- CUSTOMER MESSAGE CARD -->
      <tr>
        <td class="content-pad" style="padding:0 28px 26px 28px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:${COLORS.desertSandBg};border:1px solid #DFCEB2;border-radius:12px;border-collapse:separate;">
            <tr>
              <td style="padding:18px 22px 20px 22px;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:10px;">
                  <tr>
                    <td width="34" valign="middle" style="width:34px;padding-right:8px;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="26" height="26" style="width:26px;height:26px;background-color:${COLORS.midnightBlack};border-radius:50%;">
                        <tr>
                          <td align="center" valign="middle" style="font-family:Arial,sans-serif;font-size:12px;line-height:26px;color:${COLORS.desertIvory};font-weight:700;text-align:center;">
                            &bull;&bull;&bull;
                          </td>
                        </tr>
                      </table>
                    </td>
                    <td valign="middle" style="font-family:Georgia,'Playfair Display','Times New Roman',serif;font-size:18px;font-weight:700;color:${COLORS.midnightBlack};line-height:1.25;">
                      ${escapeHtml(messageSectionTitle)}
                    </td>
                  </tr>
                </table>
                ${formattedMessageHtml}
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : '';

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <meta name="x-apple-disable-message-reformatting" />
  <title>${escapeHtml(emailSubject)}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: #ECE6DA; }
    @media only screen and (max-width: 620px) {
      .email-container { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
      .stack-col { display: block !important; width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; }
      .header-img-col { border-left: none !important; border-top: 3px solid ${COLORS.egyptianGold} !important; }
      .content-pad { padding-left: 16px !important; padding-right: 16px !important; }
      .hero-heading { font-size: 22px !important; }
      .field-label { width: 112px !important; font-size: 12.5px !important; }
      .field-value { font-size: 13.5px !important; }
      .footer-divider { border-left: none !important; border-right: none !important; border-top: 1px solid rgba(201,154,67,0.35) !important; border-bottom: 1px solid rgba(201,154,67,0.35) !important; padding: 14px 12px !important; }
      .footer-img-hide { display: none !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#ECE6DA;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;">
  <!-- Preheader preview text -->
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#ECE6DA;">
    New ${escapeHtml(cleanCategory)} from ${escapeHtml(cleanCustomerName)} (${escapeHtml(safeReplyEmail)}) on Vibes of Egypt.
  </div>

  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#ECE6DA;">
    <tr>
      <td align="center" style="padding:20px 10px;">
        <!--[if mso]>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" align="center">
        <tr><td>
        <![endif]-->
        <table role="presentation" class="email-container" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:600px;background-color:${COLORS.desertIvory};border-radius:14px;overflow:hidden;border:1px solid #DFD5C3;box-shadow:0 12px 32px rgba(23,23,20,0.12);">

          <!-- 1. HEADER: DARK MIDNIGHT BLACK BRANDING + SUNSET PYRAMIDS + GOLD ACCENT -->
          <tr>
            <td style="background-color:${COLORS.midnightBlack};padding:0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td class="stack-col" width="52%" valign="middle" align="center" style="width:52%;background-color:${COLORS.midnightBlack};background-image:linear-gradient(125deg,${COLORS.midnightBlack} 55%,#123C3B 100%);padding:20px 16px 20px 20px;text-align:center;">
                    <a href="${BRAND_LINKS.website}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
                      <img src="${ASSETS.logoUrl}" alt="Vibes of Egypt" width="112" style="display:block;margin:0 auto 6px auto;width:112px;max-width:100%;height:auto;" />
                    </a>
                    <div style="font-family:Georgia,'Playfair Display','Times New Roman',serif;font-size:18px;font-weight:700;letter-spacing:1.4px;color:${COLORS.egyptianGold};line-height:1.2;">
                      VIBES OF EGYPT
                    </div>
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:5px auto 6px auto;">
                      <tr>
                        <td width="24" style="border-bottom:1px solid ${COLORS.egyptianGold};font-size:1px;line-height:1px;">&nbsp;</td>
                        <td style="padding:0 7px;font-family:Arial,sans-serif;font-size:9px;letter-spacing:2.2px;color:${COLORS.desertIvory};font-weight:600;text-transform:uppercase;white-space:nowrap;">TRAVEL &amp; TOURS</td>
                        <td width="24" style="border-bottom:1px solid ${COLORS.egyptianGold};font-size:1px;line-height:1px;">&nbsp;</td>
                      </tr>
                    </table>
                    <div style="font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:11.5px;color:${COLORS.desertIvory};line-height:1.3;">
                      Discover Egypt. Experience More.
                    </div>
                  </td>
                  <td class="stack-col header-img-col" width="48%" valign="middle" style="width:48%;border-left:4px solid ${COLORS.egyptianGold};background-color:#2A2116;padding:0;font-size:0;line-height:0;">
                    <img src="${ASSETS.headerPyramidsUrl}" alt="Pyramids of Giza at Sunset" width="288" height="176" style="display:block;width:100%;height:176px;object-fit:cover;" />
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Subtle gold bottom accent line under header -->
          <tr>
            <td height="3" style="height:3px;font-size:1px;line-height:1px;background-color:${COLORS.egyptianGold};">&nbsp;</td>
          </tr>

          <!-- 2. MAIN CONTENT INTRO (WARM IVORY) -->
          <tr>
            <td class="content-pad" align="center" style="padding:26px 28px 18px 28px;background-color:${COLORS.desertIvory};text-align:center;">
              <!-- Gold Email Notification Icon -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 14px auto;">
                <tr>
                  <td align="center" valign="middle" width="54" height="38" style="width:54px;height:38px;border:2.5px solid ${COLORS.egyptianGold};border-radius:8px;background-color:${COLORS.cardSurface};font-family:Arial,sans-serif;font-size:24px;line-height:36px;color:${COLORS.egyptianGold};text-align:center;">
                    &#9993;
                  </td>
                </tr>
              </table>

              <h1 class="hero-heading" style="margin:0 0 10px 0;font-family:Georgia,'Playfair Display','Times New Roman',serif;font-size:26px;font-weight:700;line-height:1.22;color:${COLORS.midnightBlack};">
                You&rsquo;ve Received a New Travel Inquiry!
              </h1>

              <p style="margin:0 auto 20px auto;max-width:460px;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;font-size:14px;line-height:1.58;color:#3D3833;">
                A new visitor has submitted an inquiry through the Vibes of Egypt website. Here are the submission details.
              </p>

              <!-- Thin Egyptian Gold Divider -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td height="1" style="height:1px;font-size:1px;line-height:1px;background-color:${COLORS.egyptianGold};">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 3. CUSTOMER INFORMATION CARD (NILE TEAL TAB + GOLD ICON ROWS) -->
          <tr>
            <td class="content-pad" style="padding:6px 28px 22px 28px;background-color:${COLORS.desertIvory};">
              <!-- Nile Teal Tab Header -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="background-color:${COLORS.nileTeal};border-radius:10px 26px 0 0;padding:10px 28px 10px 16px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td valign="middle" style="padding-right:10px;font-family:Arial,sans-serif;font-size:16px;line-height:1;color:${COLORS.white};">
                          &#128101;
                        </td>
                        <td valign="middle" style="font-family:Georgia,'Playfair Display','Times New Roman',serif;font-size:17px;font-weight:700;color:${COLORS.white};line-height:1.2;white-space:nowrap;">
                          Customer Information
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Structured Label / Value Rows Card -->
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:${COLORS.cardSurface};border:1px solid ${COLORS.borderWarm};border-radius:0 12px 12px 12px;border-collapse:separate;">
                <tr>
                  <td style="padding:6px 0;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                      ${fieldsHtml}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- 3B. JOURNEY & ITINERARY DETAILS CARD (OPTIONAL) -->
          ${journeySectionHtml}

          <!-- 4. CUSTOMER MESSAGE CARD (LIGHT DESERT SAND) -->
          ${messageSectionHtml}

          <!-- 5. CENTERED EGYPTIAN GOLD REPLY BUTTON -->
          <tr>
            <td class="content-pad" align="center" style="padding:2px 28px 32px 28px;background-color:${COLORS.desertIvory};text-align:center;">
              <!--[if mso]>
              <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${escapeHtml(mailtoHref)}" style="height:46px;v-text-anchor:middle;width:236px;" arcsize="50%" strokecolor="${COLORS.egyptianGoldDark}" fillcolor="${COLORS.egyptianGold}">
                <w:anchorlock/>
                <center style="color:#FFFFFF;font-family:Arial,sans-serif;font-size:15px;font-weight:bold;">
                  &#9993;&nbsp;&nbsp;Reply to Customer
                </center>
              </v:roundrect>
              <![endif]-->
              <!--[if !mso]><!-->
              <a href="${escapeHtml(mailtoHref)}" style="display:inline-block;background-color:${COLORS.egyptianGold};border:1px solid ${COLORS.egyptianGoldDark};border-radius:26px;padding:13px 34px;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;font-size:15px;font-weight:700;color:${COLORS.white};text-decoration:none;letter-spacing:0.3px;box-shadow:0 6px 16px rgba(176,130,46,0.28);">
                &#9993;&nbsp;&nbsp;Reply to Customer
              </a>
              <!--<![endif]-->
            </td>
          </tr>

          <!-- 6. DARK FOOTER WITH CAIRO LANDMARK, BRANDING & EXISTING SOCIAL LINKS -->
          <tr>
            <td height="3" style="height:3px;font-size:1px;line-height:1px;background-color:${COLORS.egyptianGold};">&nbsp;</td>
          </tr>
          <tr>
            <td style="background-color:${COLORS.midnightBlack};padding:0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td class="stack-col footer-img-hide" width="29%" valign="middle" style="width:29%;padding:0;font-size:0;line-height:0;background-color:#241D13;">
                    <img src="${ASSETS.footerCairoUrl}" alt="Historic Cairo Skyline at Sunset" width="174" height="106" style="display:block;width:100%;height:106px;object-fit:cover;" />
                  </td>
                  <td class="stack-col footer-divider" width="43%" valign="middle" align="center" style="width:43%;padding:16px 12px;text-align:center;border-left:1px solid rgba(201,154,67,0.45);border-right:1px solid rgba(201,154,67,0.45);">
                    <div style="font-family:Georgia,'Playfair Display','Times New Roman',serif;font-size:15px;font-weight:700;letter-spacing:1.2px;color:${COLORS.egyptianGold};line-height:1.2;">
                      VIBES OF EGYPT
                    </div>
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:4px auto 5px auto;">
                      <tr>
                        <td width="18" style="border-bottom:1px solid ${COLORS.egyptianGold};font-size:1px;line-height:1px;">&nbsp;</td>
                        <td style="padding:0 6px;font-family:Arial,sans-serif;font-size:8.5px;letter-spacing:2px;color:${COLORS.desertIvory};font-weight:600;text-transform:uppercase;white-space:nowrap;">TRAVEL &amp; TOURS</td>
                        <td width="18" style="border-bottom:1px solid ${COLORS.egyptianGold};font-size:1px;line-height:1px;">&nbsp;</td>
                      </tr>
                    </table>
                    <div style="font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:11px;color:${COLORS.desertIvory};line-height:1.3;">
                      Discover Egypt. Experience More.
                    </div>
                  </td>
                  <td class="stack-col" width="28%" valign="middle" align="center" style="width:28%;padding:14px 10px;text-align:center;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                      <tr>
                        ${renderSocialCircle(BRAND_LINKS.facebook, 'Facebook', 'f')}
                        ${renderSocialCircle(BRAND_LINKS.instagram, 'Instagram', 'ig')}
                        ${renderSocialCircle(BRAND_LINKS.youtube, 'YouTube', '&#9654;')}
                        ${renderSocialCircle(BRAND_LINKS.linkedin, 'LinkedIn', 'in')}
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- BOTTOM LEGAL / AUTOMATED NOTICE BAR -->
          <tr>
            <td align="center" style="background-color:#11110E;border-top:1px solid ${COLORS.egyptianGold};padding:12px 18px;text-align:center;font-family:Arial,'Helvetica Neue',Helvetica,sans-serif;font-size:11.5px;line-height:1.5;color:${COLORS.desertIvory};">
              <span style="color:${COLORS.egyptianGold};">&#127760;</span>&nbsp;
              <a href="${BRAND_LINKS.website}" target="_blank" rel="noopener noreferrer" style="color:${COLORS.desertIvory};text-decoration:none;font-weight:600;">${BRAND_LINKS.websiteDisplay}</a>
              &nbsp;&nbsp;<span style="color:${COLORS.egyptianGold};">|</span>&nbsp;&nbsp;
              <span style="color:#CFC8BA;">This is an automated notification sent from your Vibes of Egypt website.</span>
            </td>
          </tr>

        </table>
        <!--[if mso]>
        </td></tr>
        </table>
        <![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;

  // Plain-text fallback
  const textLines: string[] = [
    'VIBES OF EGYPT — TRAVEL & TOURS',
    'Discover Egypt. Experience More.',
    '====================================================',
    "You've Received a New Travel Inquiry!",
    'A new visitor has submitted an inquiry through the Vibes of Egypt website.',
    '',
    'CUSTOMER INFORMATION',
    '----------------------------------------------------',
    ...visibleFields.map((f) => `${f.label}: ${f.value}`),
  ];

  if (visibleJourneyFields.length > 0) {
    textLines.push(
      '',
      journeySectionTitle.toUpperCase(),
      '----------------------------------------------------',
      ...visibleJourneyFields.map((f) => `${f.label}: ${f.value}`)
    );
  }

  if (hasMessage) {
    textLines.push(
      '',
      messageSectionTitle.toUpperCase(),
      '----------------------------------------------------',
      trimmedMessage
    );
  }

  textLines.push(
    '',
    `Reply to Customer: ${safeReplyEmail}`,
    '----------------------------------------------------',
    `${BRAND_LINKS.websiteDisplay} | This is an automated notification sent from your Vibes of Egypt website.`
  );

  return {
    subject: emailSubject,
    html,
    text: textLines.join('\n'),
    replyTo: safeReplyEmail,
  };
}
