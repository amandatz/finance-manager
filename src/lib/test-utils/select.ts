import { screen, waitFor, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import { expect } from "vitest";

/** Opens the combobox trigger and picks the option with the given accessible text. */
export async function selectOption(
  user: ReturnType<typeof userEvent.setup>,
  trigger: HTMLElement,
  optionText: string | RegExp,
) {
  await user.click(trigger);
  const listbox = screen.getByRole("listbox");
  await user.click(within(listbox).getByText(optionText));
}

/**
 * The custom Select's options only exist in the DOM while the popup is
 * open — unlike the native `<select>`'s `<option>`s, which stayed mounted
 * even closed. Tests that used to wait for an option's text to appear
 * (e.g. `findByText("Main Checking")`) must instead wait for a signal that
 * doesn't depend on the popup being open, such as the trigger no longer
 * being disabled once its options finished loading.
 */
export async function waitForComboboxEnabled(label: string | RegExp) {
  await waitFor(() => expect(screen.getByLabelText(label)).not.toBeDisabled());
}

/**
 * The custom Select's trigger is a `<button>`, not an `<input>`/`<select>`,
 * so jest-dom's `toHaveValue()` doesn't apply to it — the selected option's
 * label (or the placeholder `<option value="">`'s label, when no real
 * option is selected) is rendered as the trigger's text content instead.
 */
export function expectComboboxText(trigger: HTMLElement, text: string) {
  expect(trigger).toHaveTextContent(text);
}
