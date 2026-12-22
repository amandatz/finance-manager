"use client";
/* eslint-disable react-hooks/refs */
// Every boundary in this file hands a floating-ui ref setter
// (refs.setFloating/setReference) or its derived props (getFloatingProps/
// getReferenceProps, which internally read a ref) across the floating-ui
// context. That's the library's documented, correct API; this rule can't
// distinguish it from a genuine "ref read during render" bug, so it fires
// on effectively every line that touches it.

import {
  Children,
  isValidElement,
  useId,
  useRef,
  useState,
  type OptionHTMLAttributes,
  type ReactNode,
} from "react";
import {
  FloatingPortal,
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useClick,
  useDismiss,
  useFloating,
  useInteractions,
  useListNavigation,
  useRole,
  useTypeahead,
} from "@floating-ui/react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

interface SelectOption {
  value: string;
  label: string;
  disabled: boolean;
}

/**
 * Reads `<option>` children into a flat option list — the only shape every
 * call site uses. Assumes each `<option>`'s children is a plain string
 * (true for every current usage); a non-string child falls back to the
 * option's `value` as the label instead of rendering it.
 */
function readOptions(children: ReactNode): SelectOption[] {
  const options: SelectOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement<OptionHTMLAttributes<HTMLOptionElement>>(child)) return;
    const value = child.props.value;
    options.push({
      value: value != null ? String(value) : "",
      label: typeof child.props.children === "string" ? child.props.children : String(value ?? ""),
      disabled: Boolean(child.props.disabled),
    });
  });
  return options;
}

export interface SelectProps {
  children: ReactNode;
  value: string;
  onChange: (event: { target: { value: string } }) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
  required?: boolean;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-describedby"?: string;
}

export function Select({
  children,
  value,
  onChange,
  disabled,
  id,
  className,
  required,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: SelectProps) {
  const options = readOptions(children);
  const selectedIndex = options.findIndex((option) => option.value === value);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const listRef = useRef<Array<HTMLElement | null>>([]);
  const labelsRef = useRef<Array<string | null>>(options.map((option) => option.label));
  labelsRef.current = options.map((option) => option.label);
  const listboxId = useId();

  const { refs, floatingStyles, context } = useFloating({
    open,
    onOpenChange: (nextOpen) => {
      setOpen(nextOpen);
      if (nextOpen) setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    },
    placement: "bottom-start",
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      flip(),
      shift({ padding: 8 }),
      size({
        apply({ rects, elements }) {
          Object.assign(elements.floating.style, { minWidth: `${rects.reference.width}px` });
        },
      }),
    ],
  });

  const click = useClick(context);
  const dismiss = useDismiss(context);
  const role = useRole(context, { role: "combobox" });
  const listNavigation = useListNavigation(context, {
    listRef,
    activeIndex,
    onNavigate: setActiveIndex,
    virtual: true,
    loop: true,
    disabledIndices: options.reduce<number[]>((acc, option, index) => {
      if (option.disabled) acc.push(index);
      return acc;
    }, []),
  });
  const typeahead = useTypeahead(context, {
    listRef: labelsRef,
    activeIndex,
    onMatch: open ? setActiveIndex : undefined,
    onTypingChange: () => {},
  });

  const { getReferenceProps, getFloatingProps, getItemProps } = useInteractions([
    click,
    dismiss,
    role,
    listNavigation,
    typeahead,
  ]);

  function commit(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange({ target: { value: option.value } });
    setOpen(false);
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if ((event.key === "Enter" || event.key === " ") && open && activeIndex != null) {
      event.preventDefault();
      commit(activeIndex);
    } else if (event.key === "Tab" && open) {
      // Focus stays on the trigger during navigation (aria-activedescendant,
      // not a focus trap) — Tab must close the popup and let focus move on
      // to the next field normally, not leave a stale popup open behind it.
      setOpen(false);
    }
  }

  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  return (
    <span className="relative inline-flex w-full">
      {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- getReferenceProps() below overrides this button's role to "combobox" at runtime (useRole({ role: "combobox" })); the linter only sees the static button role. */}
      <button
        ref={refs.setReference}
        type="button"
        id={id}
        disabled={disabled}
        aria-required={required}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        className={cn(
          "flex h-9 w-full items-center rounded-field border border-input bg-background px-3 pr-9 text-left text-sm text-foreground transition-colors duration-base",
          "hover:border-ring",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive",
          className,
        )}
        {...getReferenceProps({ onKeyDown: handleTriggerKeyDown })}
      >
        <span className={cn("truncate", !selectedOption && "text-muted-foreground")}>
          {/* Falls back to the `<option value="">` placeholder's label — the pattern every call site uses for "no selection yet". A Select with no empty-value option and no match for `value` would render blank here. */}
          {selectedOption?.label ?? options.find((option) => option.value === "")?.label ?? ""}
        </span>
      </button>
      <ChevronDown
        className={cn(
          "pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-transform duration-base",
          open && "rotate-180",
        )}
      />

      {open && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            role="listbox"
            id={listboxId}
            style={floatingStyles}
            {...getFloatingProps()}
            className="z-[var(--z-dropdown)] max-h-72 overflow-auto rounded-card border border-border bg-surface-elevated p-1 shadow-dropdown dark:border-[var(--shadow-elevated-border)]"
          >
            {options.map((option, index) => {
              const isActive = activeIndex === index;
              const isSelected = option.value === value;
              return (
                <div
                  key={`${option.value}-${index}`}
                  ref={(node) => {
                    listRef.current[index] = node;
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-2 text-left text-sm text-foreground transition-colors duration-base",
                    isActive && "bg-accent text-accent-foreground",
                    option.disabled && "pointer-events-none opacity-50",
                  )}
                  {...getItemProps({
                    active: isActive,
                    selected: isSelected,
                    onClick: () => commit(index),
                  })}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected && <Check aria-hidden="true" className="h-4 w-4 shrink-0" />}
                </div>
              );
            })}
          </div>
        </FloatingPortal>
      )}
    </span>
  );
}
