"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Icon, type IconName } from "../Icon";
import { input, label as labelClass } from "./styles";

const edge = 8;
const gap = 6;
const maxPanelHeight = 288;

export function DropdownPanel({ anchor, id, role, labelledBy, alignEnd = false, minWidth = 0, focusFirst = false, onDismiss, children }: {
  anchor: RefObject<HTMLButtonElement | null>;
  id: string;
  role: "group" | "listbox";
  labelledBy: string;
  alignEnd?: boolean;
  minWidth?: number;
  focusFirst?: boolean;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const trigger = anchor.current;
    const panel = ref.current;
    if (!trigger || !panel) return;

    function position() {
      if (!trigger || !panel) return;
      const bounds = trigger.getBoundingClientRect();
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = window.innerHeight;
      const width = Math.min(Math.max(bounds.width, minWidth), viewportWidth - 2 * edge);
      const alignRight = alignEnd !== (getComputedStyle(trigger).direction === "rtl");
      const left = Math.min(Math.max(edge, alignRight ? bounds.right - width : bounds.left), viewportWidth - width - edge);
      panel.style.width = width + "px";
      const below = viewportHeight - bounds.bottom - gap - edge;
      const above = bounds.top - gap - edge;
      const openAbove = below < Math.min(panel.scrollHeight + 2, maxPanelHeight) && above > below;
      panel.style.left = left + "px";
      panel.style.maxHeight = Math.max(0, Math.min(maxPanelHeight, openAbove ? above : below)) + "px";
      panel.style.top = openAbove ? "auto" : bounds.bottom + gap + "px";
      panel.style.bottom = openAbove ? viewportHeight - bounds.top + gap + "px" : "auto";
    }

    function reposition(event: Event) {
      if (event.target !== panel) position();
    }

    function dismissOutside(event: Event) {
      if (event.target instanceof Node && !trigger?.contains(event.target) && !panel?.contains(event.target)) onDismiss();
    }

    panel.showPopover?.();
    position();
    if (focusFirst) panel.querySelector<HTMLElement>("a[href], button:not(:disabled)")?.focus({ preventScroll: true });
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, { capture: true, passive: true });
    return () => {
      panel.hidePopover?.();
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [anchor, alignEnd, minWidth, focusFirst, onDismiss]);

  return <div ref={ref} id={id} role={role} aria-labelledby={labelledBy} popover="manual"
    className="fixed inset-auto z-[60] m-0 grid gap-0.5 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-1 text-slate-900 shadow-xl [&>button]:w-full [&>form>fieldset>button]:w-full">
    {children}
  </div>;
}

export type DropdownOption<Value extends string> = {
  value: Value;
  label: string;
  disabled?: boolean;
  icon?: IconName;
  iconClassName?: string;
  lang?: string;
};

export function Dropdown<Value extends string>({ label, hideLabel, name, options, value, defaultValue, onChange, disabled = false, className = "" }: {
  label: string;
  hideLabel?: boolean;
  name?: string;
  options: readonly DropdownOption<Value>[];
  value?: Value;
  defaultValue?: Value;
  onChange?: (value: Value) => void;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [localValue, setLocalValue] = useState(defaultValue ?? options.find((option) => !option.disabled)?.value);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [highlighted, setHighlighted] = useState<Value>();
  const search = useRef({ text: "", time: 0 });
  const selected = options.find((option) => option.value === (value ?? localValue));
  const enabled = options.filter((option) => !option.disabled);
  const activeIndex = options.findIndex((option) => option.value === highlighted);
  const expanded = open && !disabled;
  const listId = id + "-options";
  const labelId = id + "-label";

  useEffect(() => {
    if (expanded && activeIndex >= 0) document.getElementById(listId + "-" + activeIndex)?.scrollIntoView({ block: "nearest" });
  }, [expanded, activeIndex, listId]);

  function show() {
    setHighlighted(selected && !selected.disabled ? selected.value : enabled[0]?.value);
    setOpen(true);
  }

  function choose(option: DropdownOption<Value>) {
    if (option.disabled) return;
    setLocalValue(option.value);
    onChange?.(option.value);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (expanded && (key === "Escape" || key === "Tab")) {
      if (key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
      }
      setOpen(false);
      return;
    }
    if (key === "Enter" || key === " ") {
      event.preventDefault();
      const active = options[activeIndex];
      if (expanded && active) choose(active);
      else show();
      return;
    }
    const current = enabled.findIndex((option) => option.value === (expanded ? highlighted : selected?.value));
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) {
      event.preventDefault();
      const last = enabled.length - 1;
      const next = key === "Home" ? 0 : key === "End" ? last : key === "ArrowDown"
        ? Math.min(last, current + 1)
        : current < 0 ? last : Math.max(0, current - 1);
      setHighlighted(enabled[expanded || key === "Home" || key === "End" || current < 0 ? next : current]?.value);
      setOpen(true);
      return;
    }
    if (key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
    const prefix = (event.timeStamp - search.current.time < 600 ? search.current.text : "") + key.toLocaleLowerCase();
    search.current = { text: prefix, time: event.timeStamp };
    const match = enabled.find((option) => option.label.toLocaleLowerCase().startsWith(prefix));
    if (match) {
      event.preventDefault();
      setHighlighted(match.value);
      setOpen(true);
    }
  }

  return <div className={labelClass + " " + className}>
    <span id={labelId} className={hideLabel ? "sr-only" : undefined}>{label}</span>
    {name && <input type="hidden" name={name} value={selected?.value ?? ""} disabled={disabled} />}
    <button ref={trigger} type="button" role="combobox" aria-labelledby={labelId} aria-haspopup="listbox"
      aria-expanded={expanded} aria-controls={expanded ? listId : undefined}
      aria-activedescendant={expanded && activeIndex >= 0 ? listId + "-" + activeIndex : undefined}
      className={input + " flex items-center gap-2 bg-white text-start disabled:cursor-not-allowed disabled:opacity-50"}
      disabled={disabled || enabled.length === 0} onKeyDown={navigate} onClick={() => expanded ? setOpen(false) : show()}>
      {selected?.icon && <Icon name={selected.icon} className={"size-4 " + (selected.iconClassName ?? "")} />}
      <span lang={selected?.lang} className="min-w-0 flex-1 truncate">{selected?.label ?? "Unavailable"}</span>
      <Icon name="chevron" className={"size-4 text-slate-500 " + (expanded ? "rotate-180" : "")} />
    </button>
    {expanded && <DropdownPanel anchor={trigger} id={listId} role="listbox" labelledBy={labelId} onDismiss={close}>
      {options.map((option, index) => <div key={option.value} id={listId + "-" + index} role="option"
        aria-selected={option === selected} aria-disabled={option.disabled}
        className={"flex min-h-11 items-center gap-2 rounded-lg px-2.5 py-2 text-sm sm:min-h-9 " +
          (option.disabled ? "cursor-not-allowed text-slate-400" : "cursor-pointer hover:bg-slate-100 ") +
          (index === activeIndex ? "bg-slate-100 font-semibold" : "")}
        onMouseDown={(event) => event.preventDefault()} onClick={() => choose(option)}>
        {option.icon && <Icon name={option.icon} className={"size-4 " + (option.iconClassName ?? "")} />}
        <span lang={option.lang} className="min-w-0 flex-1 [overflow-wrap:anywhere]">{option.label}</span>
        {option === selected && <Icon name="check" className="size-4 text-teal-700" />}
      </div>)}
    </DropdownPanel>}
  </div>;
}
