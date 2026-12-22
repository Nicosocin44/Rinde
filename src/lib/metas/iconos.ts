/** El dibujo de cada meta sale de su nombre: la persona no tiene que elegirlo. Si no se reconoce, una bandera. */
export type IconoDeMeta = "viaje" | "auto" | "moto" | "casa" | "estudio" | "compu" | "celular" | "resguardo" | "boda" | "bebe" | "regalo" | "mascota" | "bici" | "compra" | "bandera";

/** En orden: gana la primera que coincide ("anticipo del auto para el viaje" es un auto). Sin tildes y en minúscula. */
const PALABRAS: [IconoDeMeta, RegExp][] = [
  ["resguardo", /\b(emergencias?|colchon|imprevistos?|resguardo|reserva)\b/],
  ["bici", /\b(bici|bicicleta)\b/],
  ["moto", /\bmoto\b/],
  ["auto", /\b(auto|autos|coche|camioneta|0 ?km)\b/],
  ["casa", /\b(casa|depto|departamento|mudanza|mudarme|mudarnos|alquiler|terreno|vivienda|cocina|reforma)\b/],
  ["viaje", /\b(viajes?|viajar|vacaciones|pasajes?|luna de miel|bariloche|brasil|europa|mundial|playa)\b/],
  ["estudio", /\b(estudios?|estudiar|curso|carrera|master|maestria|posgrado|universidad)\b/],
  ["compu", /\b(notebook|compu|computadora|macbook|pc)\b/],
  ["celular", /\b(celular|telefono|iphone)\b/],
  ["boda", /\b(casamiento|boda|anillo|casarnos|casarme)\b/],
  ["bebe", /\b(bebe|hijo|hija|embarazo)\b/],
  ["regalo", /\b(regalos?|cumple|cumpleanos|navidad|15 de)\b/],
  ["mascota", /\b(perro|perra|gato|gata|mascota|veterinaria)\b/],
  ["compra", /\b(zapatillas|ropa|campera|consola|play|tele|heladera|muebles?)\b/],
  ["estudio", /\bfacultad\b/],
];

export function iconoDeMeta(nombre: string): IconoDeMeta {
  const limpio = nombre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return PALABRAS.find(([, r]) => r.test(limpio))?.[0] ?? "bandera";
}
