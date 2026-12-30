import { useEffect, useRef } from "react";
import { ArrowRight, ArrowUpRight, CloseIcon } from "./Icons";

type StartModalProps = {
  open: boolean;
  onClose: () => void;
  standalone?: boolean;
};

export function StartModal({ open, onClose, standalone = false }: StartModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const linkHref = (href: string) => (standalone && href.startsWith("#") ? `/${href}` : href);
  const dialogRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    lastFocused.current = document.activeElement as HTMLElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable || focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      lastFocused.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div ref={dialogRef} className="start-modal" role="dialog" aria-modal="true" aria-labelledby="start-title">
        <button ref={closeRef} type="button" className="modal__close" aria-label="Close" onClick={onClose}>
          <CloseIcon size={19} />
        </button>

        <p className="eyebrow">
          <span className="eyebrow__num">Start here</span> Early preview
        </p>
        <h2 id="start-title">
          Start with <em>better instincts.</em>
        </h2>
        <p className="start-modal__lead">
          No account needed for the preview. Start with the library and see what your agent can learn.
        </p>

        <div className="start-modal__options">
          <a href={linkHref("#library")} className="start-option" onClick={onClose}>
            <span className="start-option__num">01</span>
            <div>
              <h3>Explore the library</h3>
              <p>Browse six creative disciplines and see what your agent can learn.</p>
            </div>
            <ArrowRight size={18} />
          </a>
        </div>

        <div className="start-modal__foot">
          <span>Building something and want to talk first?</span>
          <a href="mailto:hello@palate.studio?subject=Palette%20early%20access">
            hello@palate.studio <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </div>
  );
}
