import { ITEM_CATEGORY_LABELS, type AIAnalysisResult, type LostItem } from '@/types/domain';
import type {
  AIServiceAdapter,
  AnalyzePhotoInput,
  SmartSearchOptions,
} from '@/lib/adapters/interfaces';

const PRESET_ANALYSES: Record<string, Omit<AIAnalysisResult, 'provider'>> = {
  'hydroflask-joe': {
    title: 'Blue Insulated Water Bottle',
    description: '32 oz cobalt blue insulated water bottle with a black loop cap.',
    distinctiveMarks: "Handwritten name 'Joe' near the base and a green mountain sticker.",
    category: 'water_bottles',
    tags: ['water bottle', 'hydro flask', 'blue', 'insulated', 'joe', 'mountain sticker'],
    suggestedHighValue: false,
  },
  'airpod-single': {
    title: 'Single White Wireless Earbud (Right)',
    description: 'Single white in-ear wireless earbud with silicone ear tip.',
    distinctiveMarks:
      'Tiny scratch on stem and faint dot near the ear tip speaker mesh — must pair with charging case.',
    category: 'electronics',
    tags: ['airpod', 'earbud', 'wireless', 'white', 'electronics', 'right'],
    suggestedHighValue: true,
  },
  'navy-hoodie': {
    title: 'Navy Zip-Up Hoodie',
    description: 'Midweight navy blue fleece zip-up hoodie with front split pockets and drawstrings.',
    distinctiveMarks: 'Small size tag inside the hood; no visible name written on label.',
    category: 'clothing',
    tags: ['hoodie', 'navy', 'sweatshirt', 'zip-up', 'clothing', 'blue'],
    suggestedHighValue: false,
  },
  'northface-jacket': {
    title: 'Charcoal Puffer Jacket',
    description: 'Dark charcoal quilted puffer jacket with stand collar and full front zipper.',
    distinctiveMarks: 'White chest mark and zippered side hand pockets.',
    category: 'clothing',
    tags: ['jacket', 'puffer', 'charcoal', 'black', 'coat', 'clothing'],
    suggestedHighValue: false,
  },
  'ti84-calculator': {
    title: 'Graphing Calculator (TI-84 Plus)',
    description: 'Matte black graphing calculator with light gray number pad.',
    distinctiveMarks: 'Unique sticker on rear cover and etched initials inside slide case.',
    category: 'electronics',
    tags: ['calculator', 'ti-84', 'ti84', 'graphing', 'math', 'black'],
    suggestedHighValue: true,
  },
  'steel-lunchbox': {
    title: 'Stainless Steel Lunchbox',
    description: 'Brushed stainless steel bento lunchbox with side metal latches and dark gasket.',
    distinctiveMarks: 'Minor surface scuffing on the top lid corners.',
    category: 'bags_lunch',
    tags: ['lunchbox', 'bento', 'steel', 'silver', 'metal', 'container'],
    suggestedHighValue: false,
  },
  'black-glasses': {
    title: 'Matte Black Eyeglasses',
    description: 'Rectangular matte black acetate frames with clear prescription lenses.',
    distinctiveMarks: 'Silver pin rivets on outer frame corners.',
    category: 'accessories',
    tags: ['glasses', 'eyeglasses', 'black', 'frames', 'specs'],
    suggestedHighValue: false,
  },
  'house-keys': {
    title: 'House Keys on Green Lanyard',
    description: 'Three metal keys attached to a dark green woven lanyard with swivel clasp.',
    distinctiveMarks: 'Two brass keys and one silver key on a split steel ring.',
    category: 'keys_id',
    tags: ['keys', 'house keys', 'lanyard', 'green', 'silver'],
    suggestedHighValue: true,
  },
  'pink-tumbler': {
    title: 'Blush Pink Insulated Tumbler',
    description: 'Tapered muted blush insulated tumbler with side handle and reusable straw.',
    distinctiveMarks: 'Small light scuff along the lower tapered base.',
    category: 'water_bottles',
    tags: ['tumbler', 'stanley', 'pink', 'blush', 'straw', 'water bottle'],
    suggestedHighValue: false,
  },
  'gray-backpack': {
    title: 'Heather Gray Backpack',
    description: 'Minimalist heather gray campus backpack with brown base panel and front zip pocket.',
    distinctiveMarks: 'Leather zipper pulls and stitched patch on upper center.',
    category: 'bags_lunch',
    tags: ['backpack', 'bag', 'gray', 'grey', 'school bag'],
    suggestedHighValue: false,
  },
  'spacegray-phone': {
    title: 'Dark Space Gray Smartphone',
    description: 'Matte dark smartphone in a slim protective shell.',
    distinctiveMarks: 'Lock screen wallpaper and case mark kept hidden for owner verification.',
    category: 'electronics',
    tags: ['phone', 'smartphone', 'iphone', 'black', 'space gray', 'electronics'],
    suggestedHighValue: true,
  },
  'canvas-umbrella': {
    title: 'Forest Green Compact Umbrella',
    description: 'Folded compact forest green umbrella with wood-tone handle and wrist loop.',
    distinctiveMarks: 'Brass snap button on the closure strap.',
    category: 'other',
    tags: ['umbrella', 'green', 'compact', 'rain'],
    suggestedHighValue: false,
  },
  'soccer-cleats': {
    title: 'Black & White Soccer Cleats',
    description: 'Pair of black athletic soccer cleats with white diagonal side stripes.',
    distinctiveMarks: 'Light turf wear on the soles and white laces.',
    category: 'clothing',
    tags: ['cleats', 'soccer', 'shoes', 'black', 'white', 'sports'],
    suggestedHighValue: false,
  },
  'sports-watch': {
    title: 'Black Digital Sports Watch',
    description: 'Matte black octagonal digital sports watch with resin strap.',
    distinctiveMarks: 'Small scuff near lower bezel button; engraved backing kept private.',
    category: 'accessories',
    tags: ['watch', 'digital watch', 'sports watch', 'black', 'fitness'],
    suggestedHighValue: true,
  },
  'id-card-warning': {
    title: 'School ID Card',
    description: 'Student identification card turned in at the main office.',
    distinctiveMarks: 'Retake or blur the card face and barcode before posting publicly.',
    category: 'keys_id',
    tags: ['id card', 'school id', 'card', 'badge'],
    suggestedHighValue: true,
    privacyWarning:
      'Privacy alert: This image appears to contain a school ID, face, or personal number. Please retake without personal details or hold behind the desk without posting a photo.',
  },
};

const PRIVACY_PATTERNS = [
  /\bstudent\s*id\b/i,
  /\bid\s*card\b/i,
  /\bphone\s*number\b/i,
  /\bssn\b/i,
  /\bsocial\s*security\b/i,
  /\blicense\b/i,
  /\bpassport\b/i,
  /\baddress\b/i,
  /\bface\b/i,
  /\bbadge\b/i,
  /\bcredit\s*card\b/i,
  /\bdebit\s*card\b/i,
  /\bcard\b/i,
  /\bid[-_\s]?card\b/i,
];

const STOP_WORDS = new Set([
  'with',
  'the',
  'name',
  'written',
  'on',
  'my',
  'lost',
  'a',
  'an',
  'has',
  'have',
  'is',
  'in',
  'at',
  'of',
  'and',
  'for',
  'that',
  'it',
  'some',
  'there',
  'said',
  'says',
  'was',
  'are',
  'to',
  'by',
  'from',
  'near',
  'please',
  'find',
  'looking',
  'did',
  'anyone',
  'see',
  'turn',
  'turned',
  'this',
  'label',
  'labeled',
]);

const SYNONYM_GROUPS: string[][] = [
  ['hydroflask', 'hydro', 'flask', 'bottle', 'waterbottle', 'tumbler', 'stanley', 'canteen'],
  ['earbud', 'earbuds', 'airpod', 'airpods', 'pod', 'pods', 'headphone', 'headphones'],
  ['sweatshirt', 'hoodie', 'pullover', 'jacket', 'coat', 'fleece', 'zipup'],
  ['iphone', 'cell', 'cellphone', 'smartphone', 'phone', 'mobile'],
  ['specs', 'glasses', 'frames', 'eyeglasses', 'spectacles'],
  ['calc', 'calculator', 'ti84', 'graphing'],
  ['backpack', 'bag', 'pack', 'knapsack', 'bookbag'],
  ['keys', 'key', 'lanyard', 'keychain'],
  ['lunchbox', 'bento', 'lunch'],
  ['cleats', 'shoes', 'sneakers', 'boots'],
  ['watch', 'smartwatch', 'timepiece'],
  ['gray', 'grey'],
];

function buildSynonymMap(): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const group of SYNONYM_GROUPS) {
    for (const term of group) {
      map.set(
        term,
        group.filter((t) => t !== term)
      );
    }
  }
  return map;
}

const SYNONYM_MAP = buildSynonymMap();

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/['’"`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeQuery(query: string): string[] {
  const cleaned = normalizeText(query);
  if (!cleaned) return [];
  const rawTokens = cleaned.split(' ').filter(Boolean);
  const filtered = rawTokens.filter((token) => !STOP_WORDS.has(token));
  // Collapse adjacent "water" + "bottle" awareness stays natural while preserving individual tokens
  return filtered.length > 0 ? filtered : rawTokens;
}

function tokenizeField(text: string): string[] {
  const cleaned = normalizeText(text);
  if (!cleaned) return [];
  return cleaned.split(' ').filter(Boolean);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 2;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > 1) return 2;
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }
  return prev[b.length];
}

function hasPrivacyRisk(text: string): boolean {
  const normalized = text.replace(/[_\-./]+/g, ' ');
  return PRIVACY_PATTERNS.some((pattern) => pattern.test(normalized));
}

function inferFromKeywords(combinedText: string): Omit<AIAnalysisResult, 'provider'> {
  const lower = combinedText.toLowerCase();

  if (/\b(hydro|flask|bottle|tumbler|stanley|canteen)\b/.test(lower)) {
    const color =
      /\b(blue|cobalt|navy)\b/.test(lower)
        ? 'Blue'
        : /\b(pink|blush|rose)\b/.test(lower)
          ? 'Pink'
          : /\b(green|forest)\b/.test(lower)
            ? 'Green'
            : /\b(black)\b/.test(lower)
              ? 'Black'
              : '';
    return {
      title: `${color ? `${color} ` : ''}Insulated Water Bottle`,
      description: `Reusable ${color ? `${color.toLowerCase()} ` : ''}insulated water bottle turned in to the office.`,
      distinctiveMarks: 'Check for stickers, scuffs, or a handwritten name near the bottom.',
      category: 'water_bottles',
      tags: ['water bottle', 'insulated', ...(color ? [color.toLowerCase()] : [])],
      suggestedHighValue: false,
    };
  }

  if (/\b(airpod|earbud|headphone|beats|earphone)\b/.test(lower)) {
    return {
      title: 'Wireless Earbud',
      description: 'Wireless earbud found on campus and secured in the office.',
      distinctiveMarks: 'Serial or wear marks hidden so the owner can pair or verify at pickup.',
      category: 'electronics',
      tags: ['earbud', 'wireless', 'audio', 'electronics'],
      suggestedHighValue: true,
    };
  }

  if (/\b(phone|iphone|android|pixel|samsung|smartphone)\b/.test(lower)) {
    return {
      title: 'Smartphone',
      description: 'Mobile phone turned in and held securely in the office.',
      distinctiveMarks: 'Case color and lock screen kept private for owner verification.',
      category: 'electronics',
      tags: ['phone', 'smartphone', 'electronics'],
      suggestedHighValue: true,
    };
  }

  if (/\b(calc|calculator|ti-?84|casio)\b/.test(lower)) {
    return {
      title: 'Graphing Calculator',
      description: 'Black school graphing calculator found in a classroom or hallway.',
      distinctiveMarks: 'Etched initials or stickers should be checked at pickup.',
      category: 'electronics',
      tags: ['calculator', 'graphing', 'math', 'electronics'],
      suggestedHighValue: true,
    };
  }

  if (/\b(key|keys|lanyard|keychain)\b/.test(lower)) {
    return {
      title: 'Set of Keys',
      description: 'Keys attached to a ring or lanyard turned in at the office.',
      distinctiveMarks: 'Key count, colors, and keychain tags held privately for verification.',
      category: 'keys_id',
      tags: ['keys', 'lanyard', 'keychain'],
      suggestedHighValue: true,
    };
  }

  if (/\b(hoodie|sweatshirt|jacket|coat|sweater|fleece|windbreaker)\b/.test(lower)) {
    return {
      title: 'Jacket / Hoodie',
      description: 'Outerwear garment folded and stored in the office lost and found bin.',
      distinctiveMarks: 'Size tag inside collar; check pockets before shelving.',
      category: 'clothing',
      tags: ['clothing', 'jacket', 'hoodie', 'sweatshirt'],
      suggestedHighValue: false,
    };
  }

  if (/\b(glasses|eyeglasses|sunglasses|frames|specs)\b/.test(lower)) {
    return {
      title: 'Eyeglasses',
      description: 'Pair of glasses found on campus and held at the front desk.',
      distinctiveMarks: 'Note frame shape or temple markings.',
      category: 'accessories',
      tags: ['glasses', 'eyeglasses', 'frames', 'accessories'],
      suggestedHighValue: false,
    };
  }

  if (/\b(lunch|bento|lunchbox|thermos|backpack|bag|tote)\b/.test(lower)) {
    const isBag = /\b(backpack|bag|tote)\b/.test(lower);
    return {
      title: isBag ? 'Campus Backpack' : 'Lunchbox',
      description: isBag
        ? 'Student backpack held at the office lost and found.'
        : 'Reusable lunch container turned in to the school office.',
      distinctiveMarks: 'Check exterior patches, zipper pulls, or interior label.',
      category: 'bags_lunch',
      tags: isBag ? ['backpack', 'bag'] : ['lunchbox', 'lunch', 'container'],
      suggestedHighValue: false,
    };
  }

  if (/\b(watch|fitbit|garmin|apple watch)\b/.test(lower)) {
    return {
      title: 'Digital Watch',
      description: 'Wristwatch held securely in the front office.',
      distinctiveMarks: 'Strap wear and engraving details hidden for owner verification.',
      category: 'accessories',
      tags: ['watch', 'digital watch', 'accessories'],
      suggestedHighValue: true,
    };
  }

  return {
    title: 'Found Personal Item',
    description: 'Item turned in to the school office. Please review the photo and confirm details.',
    distinctiveMarks: 'Add any visible brand, sticker, color, or size to help students find it.',
    category: 'other',
    tags: ['found item'],
    suggestedHighValue: false,
  };
}

function scoreFieldMatch(
  queryToken: string,
  fieldText: string,
  fieldTokens: string[],
  baseWeight: number
): number {
  if (!fieldText) return 0;

  // Exact word match
  if (fieldTokens.includes(queryToken)) {
    return baseWeight * 3;
  }

  // Prefix match (length >= 2 so "Jo" matches "Joe")
  if (queryToken.length >= 2 && fieldTokens.some((ft) => ft.startsWith(queryToken))) {
    return baseWeight * 2.2;
  }

  // Substring match inside longer token or compound word (e.g. "hydroflask" inside "hydro flask")
  const compactField = fieldText.replace(/\s+/g, '');
  if (queryToken.length >= 3 && compactField.includes(queryToken)) {
    return baseWeight * 1.9;
  }

  // Fuzzy match (Levenshtein distance <= 1 for tokens length >= 3)
  if (queryToken.length >= 3) {
    for (const ft of fieldTokens) {
      if (ft.length >= 3 && levenshtein(queryToken, ft) <= 1) {
        return baseWeight * 1.6;
      }
      // Also allow fuzzy match against a compact compound token (e.g. "hydrflask" vs "hydroflask")
      if (ft.length >= 4 && queryToken.length >= 5) {
        const idx = compactField.length >= queryToken.length - 1 ? 0 : -1;
        if (idx === 0 && compactField.length <= queryToken.length + 2) {
          if (levenshtein(queryToken, compactField) <= 1) {
            return baseWeight * 1.5;
          }
        }
      }
    }
    // Check adjacent pairs joined without spaces (e.g. "hydro" + "flask" -> "hydroflask")
    for (let i = 0; i < fieldTokens.length - 1; i++) {
      const pair = fieldTokens[i] + fieldTokens[i + 1];
      if (Math.abs(pair.length - queryToken.length) <= 1 && levenshtein(queryToken, pair) <= 1) {
        return baseWeight * 1.7;
      }
    }
  }

  return 0;
}

export class MockAIServiceAdapter implements AIServiceAdapter {
  async analyzeItemPhoto(input: AnalyzePhotoInput): Promise<AIAnalysisResult> {
    const skipDelay =
      process.env.NODE_ENV === 'test' || process.env.SKIP_AI_DELAY === '1';
    if (!skipDelay) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }

    const presetKey = input.presetKey?.trim().toLowerCase();
    const combinedContext = [input.presetKey, input.filename, input.hintText]
      .filter(Boolean)
      .join(' ');
    const privacyWarning = hasPrivacyRisk(combinedContext)
      ? 'Privacy alert: This photo or description may include a student ID, face, phone number, or personal address. Please retake without personal information before publishing.'
      : undefined;

    if (presetKey && PRESET_ANALYSES[presetKey]) {
      const preset = PRESET_ANALYSES[presetKey];
      return {
        ...preset,
        tags: [...preset.tags],
        privacyWarning: preset.privacyWarning ?? privacyWarning,
        provider: 'mock',
      };
    }

    // Match filename against known preset keys
    if (input.filename) {
      const lowerFile = input.filename.toLowerCase();
      for (const [key, preset] of Object.entries(PRESET_ANALYSES)) {
        if (lowerFile.includes(key)) {
          return {
            ...preset,
            tags: [...preset.tags],
            privacyWarning: preset.privacyWarning ?? privacyWarning,
            provider: 'mock',
          };
        }
      }
    }

    const inferred = inferFromKeywords(combinedContext);
    return {
      ...inferred,
      ...(privacyWarning ? { privacyWarning } : {}),
      provider: 'mock',
    };
  }

  smartSearch(
    items: LostItem[],
    query: string,
    options?: SmartSearchOptions
  ): LostItem[] {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) {
      return items;
    }

    const queryTokens = tokenizeQuery(trimmedQuery);
    if (queryTokens.length === 0) {
      return items;
    }

    const includePrivate = options?.includePrivateFields === true;
    const scored: Array<{ item: LostItem; score: number }> = [];

    for (const item of items) {
      const canSearchPrivate = !item.highValue || includePrivate;

      const titleText = normalizeText(item.title);
      const titleTokens = tokenizeField(item.title);

      const categoryLabel = normalizeText(ITEM_CATEGORY_LABELS[item.category] ?? item.category);
      const categoryTokens = tokenizeField(categoryLabel);

      const tagsText = normalizeText(item.tags.join(' '));
      const tagsTokens = tokenizeField(tagsText);

      const locationText = normalizeText(item.foundLocation);
      const locationTokens = tokenizeField(locationText);

      // CRITICAL PRIVACY: Strictly exclude distinctiveMarks & detailed description on high-value public searches
      const marksText = canSearchPrivate ? normalizeText(item.distinctiveMarks) : '';
      const marksTokens = canSearchPrivate ? tokenizeField(item.distinctiveMarks) : [];

      const descText = canSearchPrivate ? normalizeText(item.description) : '';
      const descTokens = canSearchPrivate ? tokenizeField(item.description) : [];

      let totalScore = 0;
      let matchedTokensCount = 0;

      for (const token of queryTokens) {
        let bestTokenScore = 0;

        // Primary token scoring across allowed fields
        bestTokenScore = Math.max(
          bestTokenScore,
          scoreFieldMatch(token, titleText, titleTokens, 6),
          scoreFieldMatch(token, tagsText, tagsTokens, 5),
          scoreFieldMatch(token, marksText, marksTokens, 4.5),
          scoreFieldMatch(token, descText, descTokens, 2.5),
          scoreFieldMatch(token, categoryTextFallback(categoryLabel), categoryTokens, 2.5),
          scoreFieldMatch(token, locationText, locationTokens, 1.8)
        );

        // Synonym expansion (slightly lower weight than direct matches)
        const synonyms = SYNONYM_MAP.get(token) ?? [];
        for (const syn of synonyms) {
          const synScore = Math.max(
            scoreFieldMatch(syn, titleText, titleTokens, 4),
            scoreFieldMatch(syn, tagsText, tagsTokens, 3.8),
            scoreFieldMatch(syn, marksText, marksTokens, 2.8),
            scoreFieldMatch(syn, descText, descTokens, 2.0),
            scoreFieldMatch(syn, categoryLabel, categoryTokens, 2.2)
          );
          if (synScore > bestTokenScore) {
            bestTokenScore = synScore;
          }
        }

        if (bestTokenScore > 0) {
          matchedTokensCount += 1;
          totalScore += bestTokenScore;
        }
      }

      if (matchedTokensCount > 0) {
        // Bonus for matching multiple query tokens (ranks items matching all terms clearly on top)
        const coverageBonus = (matchedTokensCount / queryTokens.length) * 10;
        totalScore += coverageBonus;

        // Slight recency tie-breaker
        const ageDays = Math.max(
          0,
          (Date.now() - new Date(item.foundDate).getTime()) / (1000 * 60 * 60 * 24)
        );
        const recencyBonus = Math.max(0, 1 - ageDays / 60) * 0.5;

        scored.push({ item, score: totalScore + recencyBonus });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.map((entry) => entry.item);
  }
}

function categoryTextFallback(label: string): string {
  return label;
}
