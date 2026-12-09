// "use client";
// import { createContext, useContext, useEffect, useState, ReactNode } from "react";
// import { Lang, TranslationKey, translations } from "./translations";

// type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TranslationKey) => string };
// const LanguageContext = createContext<Ctx | null>(null);

// export function LanguageProvider({ children }: { children: ReactNode }) {
//   const [lang, setLangState] = useState<Lang>("en");

//   useEffect(() => {
//     try {
//       const saved = localStorage.getItem("lang") as Lang | null;
//       if (saved === "en" || saved === "hi" || saved === "pa") setLangState(saved);
//     } catch {}
//   }, []);

//   const setLang = (l: Lang) => {
//     setLangState(l);
//     try { localStorage.setItem("lang", l); } catch {}
//   };

//   const t = (k: TranslationKey) => translations[lang][k];

//   return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
// }

// export function useLang() {
//   const ctx = useContext(LanguageContext);
//   if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
//   return ctx;
// }

"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Lang, TranslationKey, translations } from "./translations";

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TranslationKey) => string };
const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("lang") as Lang | null;
      if (saved === "en" || saved === "hi" || saved === "pa") setLangState(saved);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem("lang", l);
    } catch {
      // Ignore storage access errors
    }
  };

  const t = (k: TranslationKey) => translations[lang][k];

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
}