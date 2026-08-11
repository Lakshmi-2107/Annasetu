import api from './api';

type SupportedLanguage = 'English' | 'Hindi' | 'Kannada';

const cache = new Map<string, string>();

export const translateText = async (
  text: string,
  language: SupportedLanguage
): Promise<string> => {
  if (!text || !text.trim()) {
    return text;
  }

  if (language === 'English') {
    return text;
  }

  const key = `${language}:${text}`;

  const cached = cache.get(key);

  if (cached) {
    return cached;
  }

  try {
    const response = await api.post('/ai/translate', {
      text,
      target_language: language
    });

    const translated = response.data?.translation;

    if (!translated) {
      return text;
    }

    cache.set(key, translated);

    return translated;
  } catch (error) {
    console.error('Translation failed:', error);

    return text;
  }
};