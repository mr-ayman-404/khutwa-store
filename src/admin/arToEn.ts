/**
 * Offline Arabic → English dictionary translator for the admin product form.
 * Zero external API calls and zero secret keys in frontend code.
 * Matches exact phrases first, then falls back to word-by-word lookup.
 */

const EXACT_PHRASES: readonly [RegExp, string][] = [
  [/صناعة سعودية|صنع في السعودية/g, 'Handcrafted in Saudi Arabia'],
  [/صناعة إيطالية|صناعة ايطالية|صنع في إيطاليا|صنع في ايطاليا/g, 'Made in Italy'],
  [/صناعة إسبانية|صناعة اسبانية|صنع في إسبانيا|صنع في اسبانيا/g, 'Made in Spain'],
  [/صناعة تركية|صنع في تركيا/g, 'Made in Turkey'],
  [/صناعة صينية|صنع في الصين/g, 'Made in China'],
  [/صناعة فيتنامية|صنع في فيتنام/g, 'Made in Vietnam'],
  [/صناعة إندونيسية|صناعة اندونيسية|صنع في إندونيسيا|صنع في اندونيسيا/g, 'Made in Indonesia'],
  [/صناعة برتغالية|صنع في البرتغال/g, 'Made in Portugal'],
  [/صناعة ألمانية|صناعة المانية|صنع في ألمانيا|صنع في المانيا/g, 'Made in Germany'],
  [/صناعة أمريكية|صناعة امريكية|صنع في أمريكا|صنع في امريكا/g, 'Made in USA'],
  [/صناعة هندية|صنع في الهند/g, 'Made in India'],
  [/صناعة مصرية|صنع في مصر/g, 'Made in Egypt'],
  [/جلد بقر طبيعي مدبوغ/g, 'Vegetable-tanned full-grain calfskin'],
  [/جلد بقر طبيعي/g, 'Full-grain leather'],
  [/جلد طبيعي عالي الجودة/g, 'Premium natural leather'],
  [/جلد طبيعي/g, 'Natural leather'],
  [/جلد صناعي/g, 'Synthetic leather'],
  [/جلد شمواه|شامواه|سويد/g, 'Suede'],
  [/قماش شبكي|شبكي/g, 'Breathable mesh'],
  [/مطاط طبيعي/g, 'Natural rubber'],
  [/ميموري فوم/g, 'Memory foam'],
  [/مضاد للانزلاق/g, 'Anti-slip'],
  [/مقاوم للماء/g, 'Water resistant'],
  [/مقاوم للرذاذ/g, 'Splash resistant'],
  [/بدون ربط|بدون أربطة|بدون اربطة/g, 'Slip-on'],
  [/أربطة|اربطة/g, 'Lace-up'],
  [/حذاء شرقي/g, 'Sharqi Sandal'],
  [/حذاء رياضي/g, 'Athletic Sneaker'],
  [/حذاء طبي/g, 'Orthopedic Shoe'],
  [/حذاء رسمي/g, 'Dress Shoe'],
  [/حذاء كاجوال/g, 'Casual Shoe'],
  [/حذاء مدرسي/g, 'School Shoe'],
  [/جزمة عسكرية|بوط عسكري|بوت عسكري/g, 'Tactical Boot'],
  [/رقبة طويلة/g, 'High-top'],
  [/أزرق داكن/g, 'Navy Blue'],
  [/أخضر زيتوني|اخضر زيتوني/g, 'Olive Green'],
  [/رمادي فاتح/g, 'Light Grey'],
  [/رمادي داكن/g, 'Dark Grey'],
  [/أبيض عاجي|ابيض عاجي/g, 'Ivory White'],
  [/بني فاتح/g, 'Light Brown'],
  [/بني داكن/g, 'Dark Brown'],
];

const WORD_DICT: Record<string, string> = {
  // Colours
  أسود: 'Black', اسود: 'Black', فحمي: 'Charcoal',
  أبيض: 'White', ابيض: 'White', عاجي: 'Ivory',
  رمادي: 'Grey', رصاصي: 'Grey', فضي: 'Silver',
  بني: 'Brown', إسبريسو: 'Espresso', اسبريسو: 'Espresso', شوكولاتة: 'Chocolate',
  عسلي: 'Honey', جملي: 'Camel', نحاسي: 'Bronze',
  بيج: 'Beige', رملي: 'Sand', توب: 'Taupe', كاكي: 'Khaki',
  كحلي: 'Navy', أزرق: 'Blue', ازرق: 'Blue', سماوي: 'Sky Blue',
  أحمر: 'Red', احمر: 'Red', عنابي: 'Burgundy', خمري: 'Maroon',
  أخضر: 'Green', اخضر: 'Green', زيتوني: 'Olive', زيتي: 'Olive',
  أصفر: 'Yellow', اصفر: 'Yellow', خردلي: 'Mustard', ذهبي: 'Gold',
  برتقالي: 'Orange', وردي: 'Pink', زهري: 'Pink', بنفسجي: 'Purple',

  // Materials
  جلد: 'Leather', قماش: 'Canvas', نسيج: 'Fabric', قطن: 'Cotton',
  مطاط: 'Rubber', فوم: 'Foam', إسفنج: 'Foam', بلاستيك: 'Synthetic',
  طبيعي: 'Natural', صناعي: 'Synthetic', فاخر: 'Premium', ناعم: 'Soft',

  // Origins
  السعودية: 'Saudi Arabia', سعودي: 'Saudi',
  إيطاليا: 'Italy', ايطاليا: 'Italy',
  إسبانيا: 'Spain', اسبانيا: 'Spain',
  تركيا: 'Turkey', الصين: 'China', فيتنام: 'Vietnam',
  إندونيسيا: 'Indonesia', اندونيسيا: 'Indonesia',
  البرتغال: 'Portugal', ألمانيا: 'Germany', المانيا: 'Germany',
  أمريكا: 'USA', امريكا: 'USA', الهند: 'India', مصر: 'Egypt',

  // Footwear terms
  حذاء: 'Shoe', صندل: 'Sandal', نعال: 'Sandal', شرقي: 'Sharqi',
  رياضي: 'Sport', طبي: 'Orthopedic', رسمي: 'Formal', كاجوال: 'Casual',
  مدرسي: 'School', بوت: 'Boot', بوط: 'Boot', جزمة: 'Boot',
  لوفر: 'Loafer', أوكسفورد: 'Oxford', اوكسفورد: 'Oxford', ديربي: 'Derby',
  سنيكرز: 'Sneaker', رجالي: 'Men', نسائي: 'Women', أطفال: 'Kids', اطفال: 'Kids',
  للرجال: 'for Men', للنساء: 'for Women', للجنسين: 'Unisex',
  مريح: 'Comfortable', خفيف: 'Lightweight', عملي: 'Everyday', أنيق: 'Refined', انيق: 'Refined',
  يومي: 'Daily', للمشي: 'Walking', للجري: 'Running',
  يدوي: 'Handcrafted', نعل: 'Sole', بطانة: 'Lining', مبطن: 'Cushioned', مبطّن: 'Cushioned',
  جديد: 'New', كلاسيك: 'Classic', عصري: 'Modern', تهوية: 'Breathable',
  متين: 'Durable', قابل: 'Suitable', للغسل: 'Washable',
};

const hasArabic = (text: string): boolean => /[\u0600-\u06FF]/.test(text);

export interface AutoTranslationResult {
  text: string;
  /** True when at least one Arabic phrase/word was translated. */
  translated: boolean;
}

/**
 * Translates common Arabic footwear terms/phrases into English.
 * Returns `{ text, translated }` so the UI can flag auto-translated values for review.
 */
export function translateArToEn(input: string): AutoTranslationResult {
  const source = input.trim();
  if (!source || !hasArabic(source)) {
    return { text: '', translated: false };
  }

  let working = source;
  let changed = false;

  for (const [pattern, replacement] of EXACT_PHRASES) {
    const next = working.replace(pattern, replacement);
    if (next !== working) {
      working = next;
      changed = true;
    }
  }

  const tokens = working.split(/(\s+|[\/،,\-·]+)/).map((token) => {
    if (!hasArabic(token)) return token;
    const hit = WORD_DICT[token];
    if (hit) {
      changed = true;
      return hit;
    }
    // Try stripping Arabic definite article "ال"
    if (token.startsWith('ال') && token.length > 3) {
      const bare = token.slice(2);
      if (WORD_DICT[bare]) {
        changed = true;
        return WORD_DICT[bare];
      }
    }
    return token;
  });

  if (!changed) {
    return { text: '', translated: false };
  }

  const cleaned = tokens
    .join('')
    .replace(/\s{2,}/g, ' ')
    .replace(/،/g, ',')
    .trim();

  // Only return if we actually stripped Arabic words or clearly translated key terms
  return { text: cleaned, translated: true };
}
