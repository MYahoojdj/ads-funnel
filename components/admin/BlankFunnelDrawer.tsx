"use client";

import { useState } from "react";
import { Modal } from "./WorkspaceUI";
import { button } from "./styles";
import type { ReactNode } from "react";

export function BlankFunnelDrawer({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" aria-haspopup="dialog" className={button} onClick={() => setOpen(true)}>
        Start from scratch
      </button>
      {open && <Modal title="Create a blank funnel" onClose={() => setOpen(false)}>
        {children}
      </Modal>}
    </>
  );
}
