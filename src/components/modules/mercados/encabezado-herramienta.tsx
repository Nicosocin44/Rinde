/** Título de las páginas de Mercados que no son una solapa (Comparar, Inversores): ahí no se marca ninguna, así que el título dice dónde estás. */
export function EncabezadoHerramienta({ titulo, bajada }: { titulo: string; bajada: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-h2 text-balance">{titulo}</h2>
      <p className="max-w-2xl text-text-2 text-pretty">{bajada}</p>
    </div>
  );
}
