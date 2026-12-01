import React from "react";

/**
 * El nivel de línea: negrita, cursiva, código y enlaces.
 *
 * Sale del `MarkdownText` original sin cambiarle la gramática — los tests de
 * caracterización la fijan— con **un cambio deliberado**: el código inline ya
 * no usa `font-mono`. El rediseño retiró esa familia (los metadatos van en
 * versalitas de la misma grotesca), así que un `font-mono` aquí pedía una
 * fuente que ya no se carga y caía al fallback del sistema.
 */

/**
 * El enlace tolera UN espacio entre `]` y `(` solo para los esquemas internos:
 * el modelo a veces escribe `[Nombre] (task:uuid)` y salía el uuid crudo.
 * En un enlace normal ese espacio sigue rompiéndolo, como en GFM.
 */
const INLINE =
  /(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(_([^_]+)_)|(`([^`]+)`)|(\[([^\]]+)\](?: (?=\((?:task|project|note):))?\(([^)\s]+)\))/g;

/** Esquemas internos: `[Nombre](task:uuid)` no es un enlace, es un objeto. */
const ENTITY = /^(task|project|note):(.+)$/;

export interface InlineOptions {
  /**
   * Convierte `[Nombre](task:uuid)` en algo clicable. Si no se pasa, esos
   * enlaces se degradan a texto plano — nunca a un `href` roto.
   */
  renderEntity?: (
    type: "task" | "project" | "note",
    id: string,
    label: string,
    key: string
  ) => React.ReactNode;
}

/**
 * El mismo texto sin marcas, para donde no cabe estilo (cabeceras de tabla,
 * metadatos, cifras, títulos truncados): `**HOY**` → `HOY`,
 * `[Nombre](task:uuid)` → `Nombre`. Antes esos sitios pintaban la celda tal
 * cual y salían los asteriscos y los uuids. Espejo en móvil.
 */
export function plainInline(text: string): string {
  return text.replace(new RegExp(INLINE.source, "g"), (...m: (string | undefined)[]) =>
    plainInline(m[2] ?? m[4] ?? m[6] ?? m[8] ?? m[10] ?? "")
  );
}

export function renderInline(
  keyPrefix: string,
  text: string,
  options: InlineOptions = {}
): React.ReactNode[] {
  const { renderEntity } = options;
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  // Regex propio por llamada: la negrita y la cursiva se renderizan de forma
  // recursiva (Loop escribe `**[Nombre](task:uuid)**` y el enlace salía crudo),
  // y un `lastIndex` compartido se pisaría entre niveles.
  const re = new RegExp(INLINE.source, "g");
  let m: RegExpExecArray | null;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const key = `${keyPrefix}-${i++}`;

    if (m[2] !== undefined) {
      nodes.push(<strong key={key}>{renderInline(key, m[2], options)}</strong>);
    } else if (m[4] !== undefined) {
      nodes.push(<em key={key}>{renderInline(key, m[4], options)}</em>);
    } else if (m[6] !== undefined) {
      nodes.push(<em key={key}>{renderInline(key, m[6], options)}</em>);
    } else if (m[8] !== undefined) {
      nodes.push(
        <code
          key={key}
          className="rounded-sm bg-line-08 px-1 py-0.5 text-[0.9em]"
        >
          {m[8]}
        </code>
      );
    } else if (m[10] !== undefined) {
      const label = m[10];
      const href = m[11];
      const entity = ENTITY.exec(href);
      if (entity) {
        const type = entity[1] as "task" | "project" | "note";
        const rendered = renderEntity?.(type, entity[2], label, key);
        // Sin resolutor o sin resolver: texto plano. Un enlace que no lleva a
        // ningún sitio es peor que no tener enlace.
        nodes.push(rendered ?? <React.Fragment key={key}>{label}</React.Fragment>);
      } else {
        nodes.push(
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="text-accent underline"
          >
            {label}
          </a>
        );
      }
    }
    last = re.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}
