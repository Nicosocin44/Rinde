"use client";

import * as Popover from "@radix-ui/react-popover";
import { Ellipsis } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./button";

export type OpcionMenu = { etiqueta: string; icono: ReactNode; onClick: () => void; peligro?: boolean };

/** "⋯": las acciones que se usan de vez en cuando, para que no compitan con la principal. Cada renglón mide 48 px. */
export function MenuOpciones({ etiqueta, opciones }: { etiqueta: string; opciones: OpcionMenu[] }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <Popover.Root open={abierto} onOpenChange={setAbierto}>
      <Popover.Trigger asChild>
        <IconButton aria-label={etiqueta} className="size-11">
          <Ellipsis />
        </IconButton>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={4} collisionPadding={12} className="menu-aparece z-50 w-64 rounded-(--radius-card) border border-border bg-surface p-1.5 shadow-(--shadow-overlay) outline-none">
          <ul>
            {opciones.map((o) => (
              <li key={o.etiqueta}>
                <button
                  type="button"
                  onClick={() => {
                    setAbierto(false);
                    o.onClick();
                  }}
                  className={cn(
                    "flex h-12 w-full items-center gap-3 rounded-(--radius-control) px-3.5 text-left text-[15px] font-medium transition-colors hover:bg-surface-2 [&_svg]:size-[18px] [&_svg]:shrink-0",
                    o.peligro ? "text-loss" : "text-text",
                  )}
                >
                  {o.icono}
                  {o.etiqueta}
                </button>
              </li>
            ))}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
