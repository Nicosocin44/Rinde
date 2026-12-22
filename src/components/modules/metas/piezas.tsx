import { Baby, Bike, Car, Flag, Gift, GraduationCap, House, Laptop, Motorbike, PawPrint, Plane, ShieldCheck, ShoppingBag, Smartphone, Gem, type LucideIcon } from "lucide-react";
import { NumberTicker } from "@/components/ui/number-ticker";
import type { EstadoMeta, Meta } from "@/lib/calculos";
import { cn } from "@/lib/cn";
import { dinero, simboloMoneda } from "@/lib/format";
import { avanceEnTexto } from "@/lib/metas/estado";
import { iconoDeMeta, type IconoDeMeta } from "@/lib/metas/iconos";

const ICONOS: Record<IconoDeMeta, LucideIcon> = {
  viaje: Plane,
  auto: Car,
  moto: Motorbike,
  casa: House,
  estudio: GraduationCap,
  compu: Laptop,
  celular: Smartphone,
  resguardo: ShieldCheck,
  boda: Gem,
  bebe: Baby,
  regalo: Gift,
  mascota: PawPrint,
  bici: Bike,
  compra: ShoppingBag,
  bandera: Flag,
};

/** El dibujo de la meta, según su nombre. De línea fina y suelto: sin círculo atrás. */
export function IconoMeta({ nombre, className }: { nombre: string; className?: string }) {
  const Icono = ICONOS[iconoDeMeta(nombre)];
  return <Icono aria-hidden strokeWidth={1.5} className={cn("shrink-0", className)} />;
}

/** Cuánto ocupa cada carácter de la cifra, en `em` (Bricolage 800 con el espaciado de abajo). */
const ANCHO = { digito: 0.57, punto: 0.27, signo: 0.38, separacion: 0.12 } as const;

/**
 * La cifra protagonista. El signo va al 60 % y arriba, del mismo color. El tamaño sale del ancho que hay y de cuántos
 * dígitos tiene: "$ 44" y "$ 12.345.678" entran siempre en un renglón, también a 360 px.
 */
export function CifraGrande({ valor, moneda, maximo = 56, mejorSiBaja = false, className }: { valor: number; moneda: Meta["moneda"]; maximo?: number; mejorSiBaja?: boolean; className?: string }) {
  const signo = simboloMoneda(moneda);
  const texto = dinero(valor, moneda, 0).replace(signo, "").trim();
  const digitos = texto.replace(/\D/g, "").length;
  const em = digitos * ANCHO.digito + (texto.length - digitos) * ANCHO.punto + signo.length * ANCHO.signo + ANCHO.separacion;
  return (
    <span className={cn("@container block", className)}>
      <span className="tabular flex items-start font-display leading-[0.92] font-extrabold tracking-[-0.03em]" style={{ fontSize: `min(${maximo}px, ${(100 / em).toFixed(2)}cqi)` }}>
        <span className="mt-[0.08em] mr-[0.12em] text-[0.56em] leading-none">{signo}</span>
        <NumberTicker texto={texto} valor={mejorSiBaja ? -valor : valor} />
      </span>
    </span>
  );
}

/**
 * El recorrido: un anillo con cuatro hitos y el punto sol donde estás hoy. Al sumar plata, el punto viaja hasta el lugar
 * nuevo y se queda ahí. El número del medio es el mismo que lee el lector de pantalla.
 */
export function Anillo({ estado: e, moneda, className }: { estado: EstadoMeta; moneda: Meta["moneda"]; className?: string }) {
  const T = 256;
  const c = T / 2;
  const r = 104;
  const largo = 2 * Math.PI * r;
  const avance = e.cumplida ? 1 : e.avance;
  const texto = avanceEnTexto(e);
  const cuesta = dinero(e.objetivoHoy, moneda, 0);
  return (
    <svg viewBox={`0 0 ${T} ${T}`} role="img" aria-label={`Llevás el ${texto} de ${cuesta}`} className={cn("block", className)}>
      <circle cx={c} cy={c} r={r} fill="none" stroke="currentColor" strokeOpacity={0.13} strokeWidth={26} />
      <circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth={26}
        strokeLinecap="round"
        transform={`rotate(-90 ${c} ${c})`}
        className="anillo-arco"
        style={{ "--largo": largo, strokeDasharray: largo, strokeDashoffset: largo * (1 - avance) } as React.CSSProperties}
      />
      {[0.25, 0.5, 0.75, 1].map((p) => {
        const a = p * 2 * Math.PI - Math.PI / 2;
        const pasado = avance >= p;
        return p === 1 && e.cumplida ? null : <circle key={p} cx={c + r * Math.cos(a)} cy={c + r * Math.sin(a)} r={4} className={pasado ? "fill-papel" : "fill-tinta"} fillOpacity={pasado ? 1 : 0.55} />;
      })}
      <g className="anillo-punto" style={{ transform: `rotate(${avance * 360}deg)` }}>
        <circle cx={c} cy={c - r} r={19} strokeWidth={5} className="fill-sol stroke-tinta" />
      </g>
      <text x={c} y={c + 9} textAnchor="middle" className={cn("tabular fill-current font-display font-extrabold tracking-[-0.03em]", texto.length > 4 ? "text-[46px]" : "text-[56px]")}>
        {texto}
      </text>
      <text x={c} y={c + 36} textAnchor="middle" className="tabular fill-current text-[15px] font-medium">
        de {cuesta}
      </text>
    </svg>
  );
}

/** El mismo anillo en chico, para la lista. El porcentaje va adentro. */
export function AnilloChico({ estado: e, className }: { estado: EstadoMeta; className?: string }) {
  const r = 32;
  const largo = 2 * Math.PI * r;
  const avance = e.cumplida ? 1 : e.avance;
  const texto = avanceEnTexto(e);
  return (
    <svg viewBox="0 0 80 80" role="img" aria-label={`Llevás el ${texto}`} className={cn("block size-20 shrink-0", className)}>
      <circle cx={40} cy={40} r={r} fill="none" stroke="var(--c-surface-2)" strokeWidth={8} />
      <circle cx={40} cy={40} r={r} fill="none" stroke="currentColor" strokeWidth={8} strokeLinecap="round" transform="rotate(-90 40 40)" style={{ strokeDasharray: largo, strokeDashoffset: largo * (1 - avance) }} />
      <circle cx={40} cy={8} r={6} strokeWidth={2.5} stroke="currentColor" className="fill-sol" transform={`rotate(${avance * 360} 40 40)`} />
      <text x={40} y={45.5} textAnchor="middle" className="tabular fill-current text-[15px] font-semibold tracking-[-0.02em]">
        {texto}
      </text>
    </svg>
  );
}
