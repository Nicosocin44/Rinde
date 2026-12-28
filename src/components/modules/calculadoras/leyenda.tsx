/** La leyenda del gráfico de dos capas, con el valor del punto que se toca a la derecha. */
export function Leyenda({ pone, gana, lectura }: { pone: string; gana: string; lectura: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-chico">
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className="size-2.5 rounded-[3px] bg-text-3/40" /> {pone}
      </span>
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className="size-2.5 rounded-[3px] bg-(--serie)" /> {gana}
      </span>
      <span className="tabular w-full font-semibold sm:ml-auto sm:w-auto">{lectura}</span>
    </div>
  );
}
