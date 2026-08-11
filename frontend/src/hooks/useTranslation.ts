import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { translateText } from '../services/translationService';

export const useTranslation = () => {
  const { language } = useAuth();

  const [translations, setTranslations] = useState<Record<string, string>>(
    {}
  );

  const t = (text: string): string => {
    return translations[text] || text;
  };

  useEffect(() => {
    setTranslations({});
  }, [language]);

  const translate = async (text: string): Promise<string> => {
    if (language === 'English') {
      return text;
    }

    if (translations[text]) {
      return translations[text];
    }

    const result = await translateText(
      text,
      language as 'English' | 'Hindi' | 'Kannada'
    );

    setTranslations((previous) => ({
      ...previous,
      [text]: result
    }));

    return result;
  };

  return {
    language,
    t,
    translate
  };
};