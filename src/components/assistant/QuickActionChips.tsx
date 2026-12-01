"use client";

import { useTranslations } from "next-intl";

const ACTION_KEYS = [
  "priorities",
  "sleeping",
  "lastWeek",
  "staleIdeas",
] as const;

// El texto que se manda va en el idioma del usuario
// (`assistant.quickActionPrompts`): antes viajaba en inglés y era lo que se
// veía en el chat aunque el botón estuviera en español. Espejo en móvil.
export function QuickActionChips({
  onPick,
  disabled,
}: {
  onPick: (prompt: string) => void;
  disabled?: boolean;
}) {
  const t = useTranslations("assistant.quickActions");
  const prompt = useTranslations("assistant.quickActionPrompts");
  return (
    <div className="flex flex-wrap gap-1.5 px-4 pb-2">
      {ACTION_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onPick(prompt(k))}
          disabled={disabled}
          className="text-[11px] px-2 py-1 rounded-full border border-border text-text-muted hover:text-text hover:border-text-muted hover:bg-surface transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {t(k)}
        </button>
      ))}
    </div>
  );
}
