import React, { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { translateText } from '../services/translationService';

const translationCache = new Map<string, string>();

const SKIP_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'INPUT',
  'TEXTAREA',
  'SELECT',
  'OPTION',
  'CODE',
  'PRE'
]);

const shouldSkip = (text: string) => {
  const value = text.trim();

  if (!value) return true;

  if (value.length < 2) return true;

  if (/^[\d\s.,₹%+\-/:()]+$/.test(value)) {
    return true;
  }

  if (/^[\w.+-]+@[\w.-]+\.\w+$/.test(value)) {
    return true;
  }

  if (/^\+?\d[\d\s-]{7,}$/.test(value)) {
    return true;
  }

  if (/^(TXN|RD|FPS|DSO|PDS)[-_A-Z0-9]+$/i.test(value)) {
    return true;
  }

  return false;
};

export const AIWebsiteTranslator: React.FC = () => {
  const { language } = useAuth();

  const originalTextMap = useRef(
    new WeakMap<Text, string>()
  );

  const translating = useRef(false);

  useEffect(() => {
    if (language === 'English') {
      return;
    }

    let cancelled = false;

    const translateNode = async (node: Text) => {
      const parent = node.parentElement;

      if (!parent) return;

      if (SKIP_TAGS.has(parent.tagName)) {
        return;
      }

      if (parent.closest('[data-no-translate="true"]')) {
        return;
      }

      let original = originalTextMap.current.get(node);

      if (!original) {
        original = node.nodeValue?.trim() || '';

        if (!shouldSkip(original)) {
          originalTextMap.current.set(node, original);
        }
      }

      if (!original || shouldSkip(original)) {
        return;
      }

      const cacheKey = `${language}:${original}`;

      if (translationCache.has(cacheKey)) {
        const translated = translationCache.get(cacheKey);

        if (
          translated &&
          node.nodeValue?.trim() !== translated
        ) {
          node.nodeValue = translated;
        }

        return;
      }

      try {
        const translated = await translateText(
          original,
          language as 'Hindi' | 'Kannada'
        );

        if (cancelled) return;

        translationCache.set(
          cacheKey,
          translated
        );

        if (node.isConnected) {
          node.nodeValue = translated;
        }
      } catch (error) {
        console.error(
          'Translation failed:',
          original,
          error
        );
      }
    };

    const scanPage = async () => {
      if (translating.current) return;

      translating.current = true;

      try {
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT
        );

        const nodes: Text[] = [];

        let current: Node | null;

        while ((current = walker.nextNode())) {
          const node = current as Text;
          const parent = node.parentElement;

          if (!parent) continue;

          if (SKIP_TAGS.has(parent.tagName)) {
            continue;
          }

          if (
            parent.closest(
              '[data-no-translate="true"]'
            )
          ) {
            continue;
          }

          const text =
            node.nodeValue?.trim() || '';

          if (!shouldSkip(text)) {
            nodes.push(node);
          }
        }

        /*
         * Translate in small batches.
         * This prevents hundreds of simultaneous
         * Gemini requests.
         */
        const batchSize = 1;

        for (
          let i = 0;
          i < nodes.length;
          i += batchSize
        ) {
          if (cancelled) break;

          const batch = nodes.slice(
            i,
            i + batchSize
          );

          await Promise.all(
            batch.map((node) =>
              translateNode(node)
            )
          );
        }
      } finally {
        translating.current = false;
      }
    };

    const timer = window.setTimeout(
      scanPage,
      500
    );

    /*
     * React changes the DOM when:
     * - navigating pages
     * - opening/closing sections
     * - changing dashboard tabs
     * - loading API data
     */
    const observer =
      new MutationObserver(() => {
        if (!translating.current) {
          window.setTimeout(
            scanPage,
            150
          );
        }
      });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    return () => {
      cancelled = true;

      window.clearTimeout(timer);

      observer.disconnect();
    };
  }, [language]);

  return null;
};