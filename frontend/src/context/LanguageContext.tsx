import React, { createContext, useContext, useEffect, useState } from 'react';

export type Language = 'English' | 'Hindi' | 'Kannada';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('annasetu-language');

    if (
      saved === 'English' ||
      saved === 'Hindi' ||
      saved === 'Kannada'
    ) {
      return saved;
    }

    return 'English';
  });

  const setLanguage = (newLanguage: Language) => {
    setLanguageState(newLanguage);
    localStorage.setItem('annasetu-language', newLanguage);
  };

  useEffect(() => {
    document.documentElement.lang =
      language === 'Hindi'
        ? 'hi'
        : language === 'Kannada'
          ? 'kn'
          : 'en';
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      'useLanguage must be used inside LanguageProvider'
    );
  }

  return context;
};