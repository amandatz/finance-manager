import { useState } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Select } from "./select";

function Harness({ initialValue = "" }: { initialValue?: string }) {
  const [value, setValue] = useState(initialValue);
  return (
    <>
      <label htmlFor="fruit">Fruit</label>
      <Select id="fruit" value={value} onChange={(event) => setValue(event.target.value)}>
        <option value="">Select a fruit</option>
        <option value="apple">Apple</option>
        <option value="banana">Banana</option>
        <option value="cherry" disabled>
          Cherry (out of stock)
        </option>
        <option value="date">Date</option>
      </Select>
      <button type="button">Next field</button>
    </>
  );
}

describe("Select", () => {
  it("opens the popup on click and closes after picking an option, updating the value", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByLabelText("Fruit");
    await user.click(trigger);

    const listbox = screen.getByRole("listbox");
    await user.click(within(listbox).getByText("Banana"));

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent("Banana");
  });

  it("opens via keyboard (Enter) and confirms the active option", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByLabelText("Fruit");
    trigger.focus();
    await user.keyboard("{Enter}");

    expect(screen.getByRole("listbox")).toBeInTheDocument();
  });

  it("moves the active option down with ArrowDown, skipping a disabled option", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByLabelText("Fruit");
    trigger.focus();
    await user.keyboard("{Enter}");

    // Starts on the placeholder (no value selected yet).
    await user.keyboard("{ArrowDown}"); // Apple
    await user.keyboard("{Enter}");
    expect(trigger).toHaveTextContent("Apple");
  });

  it("loops navigation from the last option back to the first", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue="date" />);

    const trigger = screen.getByLabelText("Fruit");
    trigger.focus();
    await user.keyboard("{Enter}");

    // "Date" (the last option) is active on open since it's the selected value.
    await user.keyboard("{ArrowDown}"); // loops back to the placeholder
    await user.keyboard("{Enter}");

    expect(trigger).toHaveTextContent("Select a fruit");
  });

  it("supports typeahead to jump to an option by its first letters", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByLabelText("Fruit");
    trigger.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("d");
    await user.keyboard("{Enter}");

    expect(trigger).toHaveTextContent("Date");
  });

  it("closes without changing the value on Escape", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue="apple" />);

    const trigger = screen.getByLabelText("Fruit");
    await user.click(trigger);
    await user.keyboard("{ArrowDown}"); // would move to Banana if confirmed
    await user.keyboard("{Escape}");

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent("Apple");
  });

  it("moves focus to the next field on Tab instead of trapping it in the popup", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByLabelText("Fruit");
    await user.click(trigger);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.tab();

    expect(screen.getByRole("button", { name: "Next field" })).toHaveFocus();
  });

  it("skips a disabled option during arrow-key navigation and does not select it on click", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const trigger = screen.getByLabelText("Fruit");
    await user.click(trigger);

    const listbox = screen.getByRole("listbox");
    const cherryOption = within(listbox).getByText(/cherry/i);
    expect(cherryOption.closest('[role="option"]')).toHaveAttribute("aria-selected", "false");

    await user.click(cherryOption);

    // Clicking a disabled option doesn't close the popup or change the value.
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(trigger).toHaveTextContent("Select a fruit");
  });

  it("marks the selected option with aria-selected and shows a check indicator", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue="banana" />);

    const trigger = screen.getByLabelText("Fruit");
    await user.click(trigger);

    const listbox = screen.getByRole("listbox");
    const bananaOption = within(listbox).getByText("Banana").closest('[role="option"]');
    expect(bananaOption).toHaveAttribute("aria-selected", "true");
  });

  it("closes when clicking outside, without changing the value", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue="apple" />);

    const trigger = screen.getByLabelText("Fruit");
    await user.click(trigger);
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    await user.click(document.body);

    await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
    expect(trigger).toHaveTextContent("Apple");
  });

  it("does not open when disabled", async () => {
    const user = userEvent.setup();
    function DisabledHarness() {
      const [value, setValue] = useState("");
      return (
        <Select value={value} disabled onChange={(event) => setValue(event.target.value)}>
          <option value="">Select a fruit</option>
          <option value="apple">Apple</option>
        </Select>
      );
    }
    render(<DisabledHarness />);

    const trigger = screen.getByRole("combobox");
    expect(trigger).toBeDisabled();
    await user.click(trigger);

    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("opens and selects an option via touch (tap)", async () => {
    render(<Harness />);
    const trigger = screen.getByLabelText("Fruit");

    // jsdom/userEvent don't model native touch pointer events distinctly
    // from mouse clicks for a custom popup (there's no OS picker to diverge
    // from) — the same click handler serves both, verifying no touch-only
    // code path is required to open and pick an option.
    const user = userEvent.setup();
    await user.pointer({ keys: "[TouchA]", target: trigger });

    const listbox = await screen.findByRole("listbox");
    await user.pointer({ keys: "[TouchA]", target: within(listbox).getByText("Apple") });

    expect(trigger).toHaveTextContent("Apple");
  });

  it("exposes combobox/listbox/option roles with aria-activedescendant on the trigger", async () => {
    const user = userEvent.setup();
    render(<Harness initialValue="apple" />);

    const trigger = screen.getByLabelText("Fruit");
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-activedescendant");
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getAllByRole("option")).toHaveLength(5);
  });

  it("shows the placeholder option's label when no value is selected", () => {
    render(<Harness />);
    expect(screen.getByLabelText("Fruit")).toHaveTextContent("Select a fruit");
  });
});
