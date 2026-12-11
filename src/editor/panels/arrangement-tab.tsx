"use client";

import { Puck } from "@puckeditor/core";
import {
  type DragEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import type { BlockType } from "@/domain/invitation/block-schemas";
import { useEditorChrome, useEditorTheme, usePuck } from "../editor-chrome";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronIcon,
  CopyIcon,
  GripIcon,
  TrashIcon,
} from "../editor-icons";
import { PanelSection } from "./panel-ui";

const ZONE = "root:default-zone";

/** One path per section type, drawn in the row's icon tile. */
const BLOCK_ICON_PATHS: Readonly<Record<BlockType, string>> = {
  cover: "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5",
  text: "M5 6h14M5 10h14M5 14h10M5 18h7",
  couple:
    "M12 20s-7-4.4-8.7-8.8C2.2 8 4.2 5 7.3 5c1.9 0 3.4 1 4.7 2.6C13.3 6 14.8 5 16.7 5c3.1 0 5.1 3 4 6.2C19 15.6 12 20 12 20Z",
  event: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  countdown: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  gallery: "M3 5h18v14H3zM3 15l5-5 4 4 3-3 6 6M15.5 9.5h.01",
  video: "M3 6h18v12H3zM10 9.5v5l4.5-2.5z",
  story: "M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h5",
  gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0",
  rsvp: "M5 12l4 4 10-10",
  wishes: "M4 5h16v11H9l-5 4z",
};

function BlockIcon({ type }: { readonly type: BlockType | undefined }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brand-soft text-ink"
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={type ? BLOCK_ICON_PATHS[type] : BLOCK_ICON_PATHS.text} />
      </svg>
    </span>
  );
}

/** On/off switch: a hidden section keeps its content but guests do not see it. */
function VisibilitySwitch({
  label,
  visible,
  onChange,
}: {
  readonly label: string;
  readonly visible: boolean;
  readonly onChange: (visible: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={visible}
      aria-label={`Tampilkan ${label}`}
      title={visible ? "Tampil" : "Disembunyikan"}
      onClick={() => onChange(!visible)}
      className="group relative inline-flex h-11 w-16 shrink-0 items-center rounded-full border-2 border-ink bg-muted transition-colors aria-checked:bg-brand"
    >
      <span className="sr-only">{visible ? "On" : "Off"}</span>
      <span
        aria-hidden="true"
        className="absolute left-0.5 size-7 rounded-full border-2 border-ink bg-surface transition-transform group-aria-checked:translate-x-7"
      />
    </button>
  );
}

const ROW_ACTION =
  "inline-flex size-11 items-center justify-center rounded-md text-ink-soft hover:bg-muted hover:text-ink disabled:opacity-30";

/** Move, duplicate and remove; only with arrange rights. */
function RowActions({
  label,
  index,
  count,
  onMove,
  onDuplicate,
  onRemove,
}: {
  readonly label: string;
  readonly index: number;
  readonly count: number;
  readonly onMove: (to: number) => void;
  readonly onDuplicate: () => void;
  readonly onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-1 border-b border-line bg-paper px-2 py-1">
      <button
        type="button"
        aria-label={`Naikkan ${label}`}
        disabled={index === 0}
        onClick={() => onMove(index - 1)}
        className={ROW_ACTION}
      >
        <ArrowUpIcon />
      </button>
      <button
        type="button"
        aria-label={`Turunkan ${label}`}
        disabled={index === count - 1}
        onClick={() => onMove(index + 1)}
        className={ROW_ACTION}
      >
        <ArrowDownIcon />
      </button>
      <span className="flex-1" />
      <button
        type="button"
        aria-label={`Duplikat ${label}`}
        onClick={onDuplicate}
        className={ROW_ACTION}
      >
        <CopyIcon />
      </button>
      <button
        type="button"
        aria-label={`Hapus ${label}`}
        onClick={onRemove}
        className={`${ROW_ACTION} hover:text-danger`}
      >
        <TrashIcon />
      </button>
    </div>
  );
}

interface RowDrag {
  readonly draggable?: boolean;
  readonly onDragStart?: (event: DragEvent) => void;
  readonly onDragOver?: (event: DragEvent) => void;
  readonly onDrop?: (event: DragEvent) => void;
  readonly onDragEnd?: () => void;
}

function SectionRow({
  label,
  type,
  index,
  isOpen,
  isVisible,
  isDropTarget,
  canArrange,
  drag,
  onToggleOpen,
  onVisibleChange,
  actions,
}: {
  readonly label: string;
  readonly type: BlockType | undefined;
  readonly index: number;
  readonly isOpen: boolean;
  readonly isVisible: boolean;
  readonly isDropTarget: boolean;
  readonly canArrange: boolean;
  readonly drag: RowDrag;
  readonly onToggleOpen: () => void;
  readonly onVisibleChange: (visible: boolean) => void;
  readonly actions: ReactNode;
}) {
  return (
    <li
      data-index={index}
      {...drag}
      className={`overflow-hidden rounded-lg border-2 bg-surface ${isOpen ? "border-ink shadow-hard-sm" : "border-line"} ${isDropTarget ? "ring-2 ring-brand" : ""} ${isVisible ? "" : "opacity-60"}`}
    >
      <div className="flex items-center gap-2 py-1.5 pr-2 pl-1.5">
        {canArrange ? (
          <span
            aria-hidden="true"
            title="Geser untuk memindahkan"
            className="cursor-grab text-ink-soft"
          >
            <GripIcon />
          </span>
        ) : null}
        <BlockIcon type={type} />
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggleOpen}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 text-left text-sm font-medium"
        >
          <span className="truncate">{label}</span>
          <span
            aria-hidden="true"
            className={`text-ink-soft transition-transform ${isOpen ? "rotate-180" : ""}`}
          >
            <ChevronIcon />
          </span>
        </button>
        <VisibilitySwitch
          label={label}
          visible={isVisible}
          onChange={onVisibleChange}
        />
      </div>
      {isOpen ? (
        <div className="border-t-2 border-ink">
          {actions}
          <div className="editor-inline-fields">
            <Puck.Fields />
          </div>
        </div>
      ) : null}
    </li>
  );
}

/**
 * "Susunan": every section in order. A row opens its fields right there; the switch hides
 * a section from guests without losing its content. With arrange rights, rows can be
 * dragged (or moved with the arrow buttons), duplicated and removed, and new sections
 * dragged in from the list below.
 */
export function ArrangementTab() {
  const { components, entitlements } = useEditorChrome();
  const { theme, update } = useEditorTheme();
  const content = usePuck((s) => s.appState.data.content);
  const selectedIndex = usePuck((s) => s.appState.ui.itemSelector?.index);
  const dispatch = usePuck((s) => s.dispatch);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const hidden = new Set(theme.hiddenBlocks);
  const canArrange = entitlements.canArrange;

  // A section picked in the preview scrolls into view here.
  useEffect(() => {
    if (selectedIndex === undefined) return;
    listRef.current
      ?.querySelector(`[data-index="${selectedIndex}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selectedIndex]);

  const select = (index: number | null) =>
    dispatch({
      type: "setUi",
      ui: { itemSelector: index === null ? null : { index, zone: ZONE } },
    });
  const move = (from: number, to: number) => {
    if (to < 0 || to >= content.length || from === to) return;
    dispatch({
      type: "reorder",
      sourceIndex: from,
      destinationIndex: to,
      destinationZone: ZONE,
    });
    if (selectedIndex === from) select(to);
  };
  const setVisible = (id: string, visible: boolean) =>
    update({
      hiddenBlocks: visible
        ? theme.hiddenBlocks.filter((hiddenId) => hiddenId !== id)
        : [...theme.hiddenBlocks, id],
    });
  const endDrag = () => {
    setDragFrom(null);
    setDropAt(null);
  };
  const dragFor = (index: number): RowDrag =>
    canArrange
      ? {
          draggable: true,
          onDragStart: (event) => {
            event.dataTransfer.effectAllowed = "move";
            setDragFrom(index);
          },
          onDragOver: (event) => {
            if (dragFrom === null) return;
            event.preventDefault();
            setDropAt(index);
          },
          onDrop: (event) => {
            event.preventDefault();
            if (dragFrom !== null) move(dragFrom, index);
            endDrag();
          },
          onDragEnd: endDrag,
        }
      : {};

  return (
    <div className="text-ink">
      <p className="border-b border-line px-4 py-3 text-sm text-ink-soft">
        Buka bagian untuk mengubah isinya. Matikan untuk menyembunyikannya dari
        tamu tanpa menghapus isi.
      </p>
      {content.length === 0 ? (
        <p className="p-4 text-sm text-ink-soft">Belum ada bagian.</p>
      ) : (
        <ol
          ref={listRef}
          aria-label="Bagian undangan"
          className="space-y-2 p-3"
        >
          {content.map((item, index) => {
            const component = components.find((c) => c.key === item.type);
            const label = component?.label ?? item.type;
            const id = String(item.props.id);
            const isOpen = selectedIndex === index;
            return (
              <SectionRow
                key={id}
                label={label}
                type={component?.type}
                index={index}
                isOpen={isOpen}
                isVisible={!hidden.has(id)}
                isDropTarget={dropAt === index && dragFrom !== index}
                canArrange={canArrange}
                drag={dragFor(index)}
                onToggleOpen={() => select(isOpen ? null : index)}
                onVisibleChange={(visible) => setVisible(id, visible)}
                actions={
                  canArrange ? (
                    <RowActions
                      label={label}
                      index={index}
                      count={content.length}
                      onMove={(to) => move(index, to)}
                      onDuplicate={() =>
                        dispatch({
                          type: "duplicate",
                          sourceIndex: index,
                          sourceZone: ZONE,
                        })
                      }
                      onRemove={() => {
                        select(null);
                        dispatch({ type: "remove", index, zone: ZONE });
                      }}
                    />
                  ) : null
                }
              />
            );
          })}
        </ol>
      )}
      {canArrange ? (
        <PanelSection title="Tambah bagian" defaultOpen={false}>
          <p className="text-sm text-ink-soft">
            Seret ke pratinjau, di posisi yang diinginkan.
          </p>
          <Puck.Components />
        </PanelSection>
      ) : null}
    </div>
  );
}
