import { HttpException } from '@nestjs/common';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { createHmac, timingSafeEqual } from 'crypto';

export type VembleCaptionLanguage =
  | 'darija-latin'
  | 'darija-arabic'
  | 'french'
  | 'arabic-msa';

export interface BrandVoiceProfile {
  brandName: string;
  tone: string;
  deliveryNote: string;
  ctaStyle: string;
  forbiddenWords: string;
}

export const DEFAULT_BRAND_VOICE: BrandVoiceProfile = {
  brandName: '',
  tone: 'Warm, direct social-commerce',
  deliveryNote: 'Livraison 58 wilayas · Paiement à la livraison (COD)',
  ctaStyle: 'DM "PRIX" ou commente pour commander',
  forbiddenWords: '',
};

export class BrandVoiceDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  brandName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  deliveryNote?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  ctaStyle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  forbiddenWords?: string;
}

export class GenerateAiCaptionDto {
  @IsIn(['darija-latin', 'darija-arabic', 'french', 'arabic-msa'])
  language!: VembleCaptionLanguage;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  topic?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  draftText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  platform?: string;
}

export class ClientApprovalDecisionDto {
  @IsString()
  @MaxLength(128)
  token!: string;

  @IsIn(['approve', 'changes'])
  decision!: 'approve' | 'changes';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  clientName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export function signApprovalToken(postId: string, orgId: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is required');
  }
  return createHmac('sha256', secret)
    .update(`vemble-approve:${orgId}:${postId}`)
    .digest('hex')
    .slice(0, 32);
}

export function verifyApprovalToken(
  postId: string,
  orgId: string,
  token?: string
): boolean {
  if (typeof token !== 'string' || token.length !== 32) {
    return false;
  }
  try {
    const expected = signApprovalToken(postId, orgId);
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(token, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function captionToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const paragraphs = escaped
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`);
  return paragraphs.length ? paragraphs.join('') : '<p></p>';
}

function stripForbidden(text: string, forbiddenWords?: string): string {
  if (!forbiddenWords?.trim()) return text;
  const words = forbiddenWords
    .split(',')
    .map((w) => w.trim())
    .filter(Boolean);
  let out = text;
  for (const word of words) {
    const re = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    out = out.replace(re, '').replace(/\s{2,}/g, ' ');
  }
  return out.trim();
}

function stripHtmlSimple(html?: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDemoCaption(params: {
  language: VembleCaptionLanguage;
  topic: string;
  platform?: string;
  brandVoice: BrandVoiceProfile;
}): string {
  const { language, topic, platform, brandVoice } = params;
  const brand = brandVoice.brandName ? `${brandVoice.brandName} · ` : '';
  const delivery =
    brandVoice.deliveryNote || DEFAULT_BRAND_VOICE.deliveryNote;
  const cta = brandVoice.ctaStyle || DEFAULT_BRAND_VOICE.ctaStyle;
  const plat = (platform || '').toLowerCase();

  let tags = '#algerie #dz';
  if (plat.includes('tiktok')) tags = '#algerie #dz #pourtoi #fyp';
  else if (plat.includes('youtube')) tags = '#algerie #dz #shorts';
  else if (plat.includes('instagram')) tags = '#algerie #dz #instadz #shoppingdz';

  let caption = '';
  if (language === 'darija-latin') {
    caption = [
      `${brand}${topic} 🔥`,
      `Quality top w finition mli7a — kima t7ebbha l'clientèle DZ.`,
      `🚚 ${delivery}`,
      `📩 ${cta}`,
      tags,
    ].join('\n\n');
  } else if (language === 'darija-arabic') {
    caption = [
      `${brand}${topic} 🔥`,
      `جودة عالية وتفاصيل شابة — وصلناكم الجديد اللي تستناو فيه.`,
      `🚚 ${delivery}`,
      `📩 ${cta}`,
      '#الجزائر #ديزاد #تسوق',
    ].join('\n\n');
  } else if (language === 'french') {
    caption = [
      `${brand}${topic} ✨`,
      `Sélection soignée, stock disponible dès maintenant.`,
      `🚚 ${delivery}`,
      `📩 ${cta}`,
      tags,
    ].join('\n\n');
  } else {
    caption = [
      `${brand}${topic} ✨`,
      `تشكيلة مختارة بعناية وجاهزة للطلب الآن.`,
      `🚚 ${delivery}`,
      `📩 ${cta}`,
      '#الجزائر #تسوق_إلكتروني',
    ].join('\n\n');
  }

  return stripForbidden(caption, brandVoice.forbiddenWords);
}

const LANGUAGE_GUIDES: Record<VembleCaptionLanguage, string> = {
  'darija-latin':
    'Natural Algerian Darija written in Latin script (Arabizi) mixed lightly with French commerce terms.',
  'darija-arabic':
    'Natural Algerian Darija written in Arabic script, warm and readable.',
  french: 'Crisp, natural Algerian/MENA boutique French.',
  'arabic-msa': 'Clean, modern Standard Arabic tailored for social commerce.',
};

export async function generateVembleCaption(params: {
  language: VembleCaptionLanguage;
  topic?: string;
  draftText?: string;
  platform?: string;
  brandVoice: BrandVoiceProfile;
}): Promise<{ caption: string; html: string; mode: 'live' | 'demo' }> {
  const topic =
    params.topic?.trim() ||
    stripHtmlSimple(params.draftText) ||
    'Nouvelle sélection disponible cette semaine';

  // Only call a live AI provider when explicitly configured for Vemble via AI_API_KEY
  // (avoids accidentally picking up unrelated host-level keys or incurring unintended cost).
  const apiKey = (process.env.AI_API_KEY || '').trim();

  if (!apiKey) {
    const caption = buildDemoCaption({
      language: params.language,
      topic,
      platform: params.platform,
      brandVoice: params.brandVoice,
    });
    return {
      caption,
      html: captionToHtml(caption),
      mode: 'demo',
    };
  }

  const baseUrl = (
    process.env.AI_BASE_URL || 'https://api.openai.com/v1'
  ).replace(/\/$/, '');

  const model = process.env.AI_MODEL || 'gpt-4o-mini';

  const systemPrompt = [
    'You are Vemble, a concise social-commerce copywriter for Algerian and MENA sellers.',
    `Language style: ${LANGUAGE_GUIDES[params.language]}`,
    params.platform ? `Target platform: ${params.platform}` : '',
    params.brandVoice.brandName
      ? `Brand name: ${params.brandVoice.brandName}`
      : '',
    `Tone: ${params.brandVoice.tone}`,
    `Delivery note: ${params.brandVoice.deliveryNote}`,
    `Call to action: ${params.brandVoice.ctaStyle}`,
    params.brandVoice.forbiddenWords
      ? `Never use these words: ${params.brandVoice.forbiddenWords}`
      : '',
    'IMPORTANT: Never invent prices, percentages, or discounts that are not explicitly present in the user topic/draft.',
    'Return ONLY the final social post caption text with clean spacing and 2-4 relevant hashtags.',
  ]
    .filter(Boolean)
    .join('\n');

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      max_tokens: 380,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: topic },
      ],
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new HttpException(
      `AI caption provider failed (HTTP ${response.status}). No credit was charged.`,
      502
    );
  }

  const data: any = await response.json();
  const raw = String(data?.choices?.[0]?.message?.content || '').trim();
  if (!raw) {
    throw new HttpException(
      'AI caption provider returned an empty caption. No credit was charged.',
      502
    );
  }

  const caption = stripForbidden(raw, params.brandVoice.forbiddenWords);
  return {
    caption,
    html: captionToHtml(caption),
    mode: 'live',
  };
}
