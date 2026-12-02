
"use client";
import { useLang } from "@/lib/LanguageContext";

const OPTIONS = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "pa", label: "ਪੰਜਾਬੀ" },
] as const;

export function LanguageSwitcher() {
  const { lang, setLang } = useLang();

  return (
    <div className="flex gap-1.5" role="group" aria-label="Language">
      {OPTIONS.map((o) => (
        <button
          key={o.code}
          type="button"
          onClick={() => setLang(o.code)}
          className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold transition ${
            lang === o.code
              ? "border-forest-pine bg-forest-mint/40 text-forest-pine"
              : "border-gray-200 text-gray-600 hover:border-forest-sage dark:border-navy-700 dark:text-gray-300"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}