import { useDraggable, useDroppable } from "@dnd-kit/react";
import type { ReactNode } from "react";
import { Move } from "lucide-react";
import type { BlockPosition } from "@/lib/workflow/draft-structure";

export type DragData = { label?: string; position?: BlockPosition };

export function DragHandle({ id, label, disabled, onMove }: { id: number; label: string; disabled: boolean; onMove: () => void }) {
  const { ref, handleRef, isDragging } = useDraggable<DragData>({ id, disabled, data: { label } });
  return (
    <span ref={ref} className="inline-flex">
      <button
        ref={handleRef}
        type="button"
        data-drag-block={id}
        data-move-block={id}
        aria-label={`Move ${label}`}
        title={`Drag or move ${label}`}
        disabled={disabled}
        onClick={onMove}
        className={`inline-flex size-11 touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        <Move size={19} aria-hidden="true" />
      </button>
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
      className={`flex min-h-8 flex-col items-center justify-center rounded-md ${
        highlight ? "bg-accent ring-2 ring-ring"
          : dragging && !disabled ? "bg-foreground/5" : ""
      }`}
    >
      <span aria-hidden="true" className="my-1 h-3 w-px bg-foreground/20" />
      {children}
      <span aria-hidden="true" className="my-1 h-3 w-px bg-foreground/20" />
    </div>
  );
}
