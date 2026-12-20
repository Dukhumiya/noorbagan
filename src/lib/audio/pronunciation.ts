/**
 * How a line is sent to the voice. The text on screen never changes: only the copy
 * that is spoken is rewritten, so Islamic phrases are pronounced with their long vowels.
 */

/** [written, spoken], longest first so a long phrase wins over a word inside it. */
export const SPEAK_AS: readonly (readonly [written: string, spoken: string])[] = [
  ["সাল্লাল্লাহু আলাইহি ওয়াসাল্লাম", "সাল্লাল্লা-হু আলাইহি ওয়া সাল্লাম"],
  ["ওয়া আলাইকুমুস সালাম", "ওয়া আলাইকুমুস্‌ সালা-ম"],
  ["জাযাকাল্লাহু খাইরান", "জাযা-কাল্লা-হু খাইরান"],
  ["আসসালামু আলাইকুম", "আস্‌সালা-মু আলাইকুম"],
  ["আস্তাগফিরুল্লাহ", "আস্‌তাগ্‌ফিরুল্লা-হ"],
  ["আলহামদুলিল্লাহ", "আল্‌হাম্‌দুলিল্লা-হ"],
  ["সুবহানাল্লাহ", "সুব্‌হা-নাল্লা-হ"],
  ["ইনশাআল্লাহ", "ইন্‌শা-আল্লা-হ"],
  ["মাশাআল্লাহ", "মা-শা-আল্লা-হ"],
  ["বিসমিল্লাহ", "বিস্‌মিল্লা-হ"],
  ["কুরআন", "কুর্‌আন"],
  ["সালাত", "সালা-ত"],
];

const NUMBER_WORDS: readonly string[] = [
  "শূন্য",
  "এক",
  "দুই",
  "তিন",
  "চার",
  "পাঁচ",
  "ছয়",
  "সাত",
  "আট",
  "নয়",
  "দশ",
  "এগারো",
  "বারো",
  "তেরো",
  "চৌদ্দ",
  "পনেরো",
  "ষোলো",
  "সতেরো",
  "আঠারো",
  "উনিশ",
  "বিশ",
  "একুশ",
  "বাইশ",
  "তেইশ",
  "চব্বিশ",
  "পঁচিশ",
  "ছাব্বিশ",
  "সাতাশ",
  "আটাশ",
  "ঊনত্রিশ",
  "ত্রিশ",
  "একত্রিশ",
  "বত্রিশ",
  "তেত্রিশ",
  "চৌত্রিশ",
  "পঁয়ত্রিশ",
  "ছত্রিশ",
  "সাঁইত্রিশ",
  "আটত্রিশ",
  "ঊনচল্লিশ",
  "চল্লিশ",
  "একচল্লিশ",
  "বিয়াল্লিশ",
  "তেতাল্লিশ",
  "চুয়াল্লিশ",
  "পঁয়তাল্লিশ",
  "ছেচল্লিশ",
  "সাতচল্লিশ",
  "আটচল্লিশ",
  "ঊনপঞ্চাশ",
  "পঞ্চাশ",
  "একান্ন",
  "বায়ান্ন",
  "তিপ্পান্ন",
  "চুয়ান্ন",
  "পঞ্চান্ন",
  "ছাপ্পান্ন",
  "সাতান্ন",
  "আটান্ন",
  "ঊনষাট",
  "ষাট",
  "একষট্টি",
  "বাষট্টি",
  "তেষট্টি",
  "চৌষট্টি",
  "পঁয়ষট্টি",
  "ছেষট্টি",
  "সাতষট্টি",
  "আটষট্টি",
  "ঊনসত্তর",
  "সত্তর",
  "একাত্তর",
  "বাহাত্তর",
  "তিয়াত্তর",
  "চুয়াত্তর",
  "পঁচাত্তর",
  "ছিয়াত্তর",
  "সাতাত্তর",
  "আটাত্তর",
  "ঊনআশি",
  "আশি",
  "একাশি",
  "বিরাশি",
  "তিরাশি",
  "চুরাশি",
  "পঁচাশি",
  "ছিয়াশি",
  "সাতাশি",
  "আটাশি",
  "ঊননব্বই",
  "নব্বই",
  "একানব্বই",
  "বিরানব্বই",
  "তিরানব্বই",
  "চুরানব্বই",
  "পঁচানব্বই",
  "ছিয়ানব্বই",
  "সাতানব্বই",
  "আটানব্বই",
  "নিরানব্বই",
  "একশো",
];

const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const WRITTEN = new RegExp(SPEAK_AS.map(([written]) => escape(written)).join("|"), "g");
const SPOKEN = new Map(SPEAK_AS.map(([written, spoken]) => [written, spoken]));

/** Bangla or Latin digits as a spoken Bangla number; numbers above 100 are left as they are. */
function numberWord(digits: string): string {
  const latin = digits.replace(/[০-৯]/g, (digit) => String(BANGLA_DIGITS.indexOf(digit)));
  return NUMBER_WORDS[Number(latin)] ?? digits;
}

/** The text a voice is asked to say for a line shown on screen. */
export function speakable(text: string): string {
  return text
    .replace(WRITTEN, (written) => SPOKEN.get(written) ?? written)
    .replace(/[0-9০-৯]+/g, numberWord)
    .replace(/[«»]/g, "")
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * How an Arabic text on screen is sent to the Arabic voice when the glyph alone cannot be
 * read aloud: a digit is said as its number word, a bare letter or joining form as the
 * letter's name, a mark as the mark's name, an unvowelled word with its vowels.
 * Every other Arabic text is sent exactly as written. A teacher reviews this table too.
 */
export const ARABIC_SPEAK_AS: Readonly<Record<string, string>> = {
  "١": "وَاحِد",
  "٢": "اِثْنَان",
  "٣": "ثَلَاثَة",
  "٤": "أَرْبَعَة",
  "٥": "خَمْسَة",
  "٦": "سِتَّة",
  "٧": "سَبْعَة",
  "٨": "ثَمَانِيَة",
  "٩": "تِسْعَة",
  "١٠": "عَشَرَة",
  "ب": "بَاء",
  "بـ": "بَاء",
  "ـبـ": "بَاء",
  "ـب": "بَاء",
  "ت": "تَاء",
  "ع": "عَيْن",
  "ا د ذ ر ز و": "أَلِف، دَال، ذَال، رَاء، زَاي، وَاو",
  "بْ": "سُكُون",
  "بّ": "تَشْدِيد",
  "بيت": "بَيْت",
  "قلم": "قَلَم",
};

/** The text the Arabic voice is asked to say for an Arabic text shown on screen. */
export function arabicSpeakable(text: string): string {
  const shown = text.replace(/\s+/g, " ").trim();
  return ARABIC_SPEAK_AS[shown] ?? shown;
}
