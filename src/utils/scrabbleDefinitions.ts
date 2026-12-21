export interface WordDefinition {
  word: string;
  partOfSpeech: string;
  definition: string;
  source: 'dictionaryapi' | 'wiktionary';
}

const defCache = new Map<string, WordDefinition | null>();

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

export async function lookupScrabbleDefinition(rawWord: string): Promise<WordDefinition | null> {
  const word = rawWord.trim().toLowerCase();
  if (!word) return null;
  if (defCache.has(word)) return defCache.get(word) ?? null;

  // 1. Primary: Free Dictionary API
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    if (res.ok) {
      const data = await res.json();
      const meaning = data?.[0]?.meanings?.[0];
      const def = meaning?.definitions?.[0]?.definition;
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
  } catch {
    // fall through to Wiktionary
  }

  // 2. Fallback: Wiktionary (covers obscure 2-letter / ENABLE1 words)
  try {
    const res = await fetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(word)}`);
    if (res.ok) {
      const data = await res.json();
      const enEntry = data?.en?.[0];
      const rawDef = enEntry?.definitions?.[0]?.definition;
      if (rawDef) {
        const result: WordDefinition = {
          word: word.toUpperCase(),
          partOfSpeech: enEntry.partOfSpeech || '',
          definition: stripHtml(rawDef),
          source: 'wiktionary',
        };
        defCache.set(word, result);
        return result;
      }
    }
  } catch {
    // ignore network errors
  }

  defCache.set(word, null);
  return null;
}