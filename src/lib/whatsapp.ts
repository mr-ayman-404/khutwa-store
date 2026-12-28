import { WHATSAPP_NUMBER } from '../config/store';
import type { ShoeColour, ShoeProduct } from '../data/types';
import { dictionary, type Lang } from '../i18n/dictionary';

export interface WhatsAppOrderSelection {
  lang: Lang;
  shoe: ShoeProduct;
  colour: ShoeColour;
  sizeEu: number;
}

/**
 * Formatted ordering message (Phase 5) in the visitor's current language:
 * model name, SKU, origin, selected colour, selected size and price —
 * every field shown in the quick-specifications card.
 */
export function buildWhatsAppOrderMessage({ lang, shoe, colour, sizeEu }: WhatsAppOrderSelection): string {
  const { product: p, home } = dictionary[lang];
  const price = `${shoe.priceSar.toLocaleString('en-US')} ${home.currency}`;
  const lines =
    lang === 'ar'
      ? [
          'طلب جديد — خطوة | KHUTWA',
          `${p.specName}: ${shoe.name[lang]}`,
          `${p.skuLabel}: ${colour.sku}`,
          `${p.specOrigin}: ${shoe.origin[lang]}`,
          `${p.specColour}: ${colour.name[lang]}`,
          `${p.specSize}: ${sizeEu} (EU)`,
          `${p.specPrice}: ${price}`,
        ]
      : [
          'New order — KHUTWA | خطوة',
          `${p.specName}: ${shoe.name[lang]}`,
          `${p.skuLabel}: ${colour.sku}`,
          `${p.specOrigin}: ${shoe.origin[lang]}`,
          `${p.specColour}: ${colour.name[lang]}`,
          `${p.specSize}: ${sizeEu} (EU)`,
          `${p.specPrice}: ${price}`,
        ];
  return lines.join('\n');
}

/** Direct WhatsApp deep link with the order pre-filled as the chat text. */
export function buildWhatsAppOrderUrl(selection: WhatsAppOrderSelection): string {
  const text = encodeURIComponent(buildWhatsAppOrderMessage(selection));
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
}

export interface WhatsAppCartLine {
  shoe: ShoeProduct;
  colour: ShoeColour;
  sizeEu: number;
  qty: number;
}

/** Direct WhatsApp deep link for a full shopping bag checkout (guest checkout). */
export function buildWhatsAppCartUrl(lang: Lang, lines: readonly WhatsAppCartLine[]): string {
  const { home, product: p, cart } = dictionary[lang];
  const subtotal = lines.reduce((sum, l) => sum + l.shoe.priceSar * l.qty, 0);
  const formattedTotal = `${subtotal.toLocaleString('en-US')} ${home.currency}`;
  const header =
    lang === 'ar' ? 'طلب جديد (حقيبة التسوق) — خطوة | KHUTWA' : 'New bag order — KHUTWA | خطوة';
  const rows = lines.map((line) => {
    const linePrice = `${(line.shoe.priceSar * line.qty).toLocaleString('en-US')} ${home.currency}`;
    return `- ${line.shoe.name[lang]} · ${line.colour.name[lang]} · ${p.specSize} ${line.sizeEu} (EU) · ×${line.qty} · ${linePrice}`;
  });
  const totalLine = `${cart.subtotal}: ${formattedTotal}`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent([header, '', ...rows, '', totalLine].join('\n'))}`;
}

/** Direct WhatsApp contact link without a product pre-fill. */
export function buildWhatsAppContactUrl(lang: Lang): string {
  const msg =
    lang === 'ar'
      ? 'مرحبًا فريق خطوة، لدي استفسار بخصوص المنتجات.'
      : 'Hello Khutwa team, I have a question about your footwear.';
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}
