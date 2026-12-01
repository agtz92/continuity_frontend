/**
 * "¿Lo empezarías de nuevo?" es texto libre (opcional). Antes cualquier texto
 * contaba como "sí": un "No" sacaba la etiqueta "would restart" y sumaba al
 * "N you'd restart" del cementerio. Una respuesta que empieza en negativo
 * (no, nope, nah, never, nunca, jamás, probably not…) cuenta como no.
 *
 * Copia exacta en móvil: `continuity-mobile/src/lib/wouldRestart.ts`.
 */
const NEGATIVE =
  /^(no|nope|nah|never|not really|not again|probably not|definitely not|nunca|jamas|tampoco|para nada|de ninguna manera|ni de broma|creo que no|probablemente no)(\b|$)/;

export function saysWouldRestart(answer: string | null | undefined): boolean {
  const text = (answer ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/^[\s"'“”‘’¡!¿?.,:;-]+/, "");
  if (!text) return false;
  return !NEGATIVE.test(text);
}
