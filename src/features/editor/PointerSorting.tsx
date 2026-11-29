import { useDraggable, useDroppable } from "@dnd-kit/react";
import type { ReactNode } from "react";
import type { BlockPosition } from "@/lib/workflow/draft-structure";

export type DragData = { label?: string; position?: BlockPosition };

export function DragHandle({ id, label, disabled }: { id: number; label: string; disabled: boolean }) {
  const { ref, handleRef, isDragging } = useDraggable<DragData>({ id, disabled, data: { label } });
  return (
    <span ref={ref} className="inline-flex">
      <span
        ref={handleRef}
        data-drag-block={id}
        aria-hidden="true"
        title={`Drag ${label}`}
        className={`inline-flex touch-none select-none rounded-md border border-foreground/20 px-2 py-1 text-xs font-medium ${
          disabled ? "cursor-default opacity-50" : isDragging ? "cursor-grabbing" : "cursor-grab hover:bg-foreground/5"
        }`}
      >
        Drag
      </span>
    </span>
  );
}

export function DropGap({ id, position, disabled, dragging, children }: {
  id: string;
  position: BlockPosition;
  disabled: boolean;
  dragging: boolean;
  children: ReactNode;
}) {
  const { ref, isDropTarget } = useDroppable<DragData>({ id, disabled, data: { position } });
  const highlight = dragging && !disabled && isDropTarget;

  return (
    <div
      ref={ref}
      data-drop-position={id}
      data-drop-active={highlight || undefined}
      className={`min-h-8 rounded-md ${
        highlight ? "bg-violet-100 ring-2 ring-violet-500 dark:bg-violet-950"
          : dragging && !disabled ? "bg-foreground/5" : ""
      }`}
    >
      {children}
    </div>
  );
}
