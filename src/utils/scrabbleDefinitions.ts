export interface WordDefinition {
  word: string;
  partOfSpeech: string;
  definition: string;
  source: 'dictionaryapi' | 'wiktionary' | 'datamuse';
}

const defCache = new Map<string, WordDefinition | null>();

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const POS_MAP: Record<string, string> = {
  n: 'noun',
  v: 'verb',
  adj: 'adjective',
  adv: 'adverb',
  u: '',
};

export async function lookupScrabbleDefinition(rawWord: string): Promise<WordDefinition | null> {
  const word = rawWord.trim().toLowerCase();
  if (!word) return null;
  if (defCache.has(word)) return defCache.get(word) ?? null;

  let networkError = false;

  // 1. Primary: Free Dictionary API
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    if (res.ok) {
      const data = await res.json();
      for (const entry of data ?? []) {
        for (const meaning of entry?.meanings ?? []) {
          for (const d of meaning?.definitions ?? []) {
            const def = typeof d?.definition === 'string' ? d.definition.trim() : '';
            if (def) {
              const result: WordDefinition = {
                word: word.toUpperCase(),
                partOfSpeech: meaning.partOfSpeech || '',
                definition: def,
                source: 'dictionaryapi',
              };
              defCache.set(word, result);
              return result;
            }
          }
        }
      }
    }
  } catch {
    networkError = true;
  }

  // 2. Fallback: Wiktionary (check English first, then Scots for ENABLE1 dialect words)
  try {
    const res = await fetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word)}`);
    if (res.ok) {
      const data = await res.json();
      const buckets = [
        ...(Array.isArray(data?.en) ? data.en : []),
        ...(Array.isArray(data?.sco) ? data.sco : []),
      ];
      for (const entry of buckets) {
        for (const d of entry?.definitions ?? []) {
          const clean = typeof d?.definition === 'string' ? stripHtml(d.definition) : '';
          if (clean) {
            const result: WordDefinition = {
              word: word.toUpperCase(),
              partOfSpeech: entry.partOfSpeech || '',
              definition: clean,
              source: 'wiktionary',
            };
            defCache.set(word, result);
            return result;
          }
        }
      }
    }
  } catch {
    networkError = true;
  }

  // 3. Fallback: Datamuse (WordNet + Wiktionary index, exact word match only)
  try {
    const res = await fetch(
      `https://api.datamuse.com/words?sp=${encodeURIComponent(word)}&md=d&max=5`
    );
    if (res.ok) {
      const data = await res.json();
      const exact = (data ?? []).find(
        (item: { word?: string; defs?: string[] }) =>
          item?.word?.toLowerCase() === word && Array.isArray(item.defs) && item.defs.length > 0
      );
      if (exact) {
        const [rawPos, ...rest] = exact.defs[0].split('\t');
        const def = rest.join(' ').trim();
        if (def) {
          const result: WordDefinition = {
            word: word.toUpperCase(),
            partOfSpeech: POS_MAP[rawPos] ?? rawPos ?? '',
            definition: def,
            source: 'datamuse',
          };
          defCache.set(word, result);
          return result;
        }
      }
    }
  } catch {
    networkError = true;
  }

  if (!networkError) defCache.set(word, null);
  return null;
}
