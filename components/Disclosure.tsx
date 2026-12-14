"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * Collapsible detail with a real button, aria-expanded/aria-controls and a
 * height animation done with grid-template-rows. Closed content is not
 * focusable, so a keyboard user never tabs into something they cannot see.
 */
export default function Disclosure({
  label,
  hideLabel = "Hide detail",
  children,
}: {
  label: string;
  hideLabel?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className="disclosure" data-open={open}>
      <button type="button" className="disclosure-btn" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span aria-hidden="true" className="disclosure-mark">{open ? "−" : "+"}</span>
        {open ? hideLabel : label}
      </button>
      <div className="disclosure-body" id={id}>
        <div className="disclosure-inner">{children}</div>
      </div>
    </div>
  );
}
