import { useEffect, useRef, useState } from "react";
import { FIGURE_TEMPLATES } from "../document/templates";
import { useDocumentStore } from "../store/document-store";

export function TemplatesMenu() {
  const applyTemplate = useDocumentStore((state) => state.applyTemplate);
  const [isOpen, setIsOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setIsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        data-testid="templates-menu"
        onClick={() => {
          const rect = buttonRef.current?.getBoundingClientRect();
          if (rect) {
            setMenuPosition({ top: rect.bottom + 4, left: rect.left });
          }
          setIsOpen((open) => !open);
        }}
        className={`rounded px-2 py-1 text-xs ${isOpen ? "bg-[#dceceb] text-[#0f6e6b]" : "hover:bg-black/5"}`}
      >
        Templates
      </button>
      {isOpen ? (
        <div
          ref={menuRef}
          data-testid="templates-gallery"
          className="fixed z-30 w-64 rounded-md border border-[#d6d1c7] bg-white p-2 shadow-lg"
          style={{ top: menuPosition.top, left: menuPosition.left }}
        >
          {FIGURE_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              data-testid={`template-${template.id}`}
              onClick={() => {
                applyTemplate(template.id);
                setIsOpen(false);
              }}
              className="mb-1 w-full rounded px-2 py-2 text-left hover:bg-[#f7f4ee]"
            >
              <span className="block text-xs font-semibold text-[#1c1917]">{template.name}</span>
              <span className="block text-[11px] text-[#78716c]">{template.description}</span>
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}
