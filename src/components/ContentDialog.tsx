"use client";
import React, { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function ContentDialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const overflow = document.body.style.overflow;
    dialog.current?.showModal();
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; previous?.focus(); };
  }, []);
  return <dialog ref={dialog} className="modal content-dialog" aria-labelledby="content-dialog-title" onCancel={e => { e.preventDefault(); onClose(); }}>
    <button type="button" className="modal-close icon-button" aria-label="Close preview" onClick={onClose}><X/></button>
    <h2 id="content-dialog-title">{title}</h2>{children}
  </dialog>;
}
