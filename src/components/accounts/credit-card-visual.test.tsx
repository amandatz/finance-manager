import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CreditCardVisual, CreditCardVisualSkeleton } from "./credit-card-visual";

describe("CreditCardVisual", () => {
  it("shows the brand, limit, and due day when provided", () => {
    render(
      <CreditCardVisual brand="Visa" creditLimit={5000} paymentDueDay={10} settlementAccountName="Main Checking" />,
    );

    expect(screen.getByText("Visa")).toBeInTheDocument();
    expect(screen.getByText("$5,000.00")).toBeInTheDocument();
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Settles to Main Checking")).toBeInTheDocument();
  });

  it('shows "Credit card" as a generic placeholder when brand is null', () => {
    render(<CreditCardVisual brand={null} creditLimit={800} paymentDueDay={5} settlementAccountName={null} />);

    expect(screen.getByText("Credit card")).toBeInTheDocument();
  });

  it('shows "No settlement account" neutrally when there is no settlement account', () => {
    render(<CreditCardVisual brand="Visa" creditLimit={5000} paymentDueDay={10} settlementAccountName={null} />);

    expect(screen.getByText("No settlement account")).toBeInTheDocument();
  });

  it("shows em dashes for missing limit/due day (empty form preview)", () => {
    render(<CreditCardVisual brand={null} creditLimit={null} paymentDueDay={null} settlementAccountName={null} />);

    expect(screen.getAllByText("—")).toHaveLength(2);
  });

  it("hides the masked card number from assistive tech", () => {
    render(<CreditCardVisual brand="Visa" creditLimit={5000} paymentDueDay={10} settlementAccountName={null} />);

    const maskedNumber = screen.getByText("•••• •••• •••• ••••");
    expect(maskedNumber).toHaveAttribute("aria-hidden", "true");
  });

  it("applies the Graphite gradient by default", () => {
    render(<CreditCardVisual brand="Visa" creditLimit={5000} paymentDueDay={10} settlementAccountName={null} />);

    const visual = screen.getByTestId("credit-card-visual");
    expect(visual.style.backgroundImage).toBe("var(--gradient-credit-card-graphite)");
  });

  it("applies the gradient matching the given color", () => {
    render(
      <CreditCardVisual brand="Visa" creditLimit={5000} paymentDueDay={10} settlementAccountName={null} color={4} />,
    );

    const visual = screen.getByTestId("credit-card-visual");
    expect(visual.style.backgroundImage).toBe("var(--gradient-credit-card-emerald)");
  });

  it("renders actions when provided", () => {
    render(
      <CreditCardVisual
        brand="Visa"
        creditLimit={5000}
        paymentDueDay={10}
        settlementAccountName={null}
        actions={<button aria-label="Actions for Visa">...</button>}
      />,
    );

    expect(screen.getByRole("button", { name: "Actions for Visa" })).toBeInTheDocument();
  });

  it("shows no type badge and the billing row for Credit (default)", () => {
    render(<CreditCardVisual brand="Visa" creditLimit={5000} paymentDueDay={10} settlementAccountName={null} />);

    expect(screen.queryByText("Debit")).not.toBeInTheDocument();
    expect(screen.queryByText("Prepaid")).not.toBeInTheDocument();
    expect(screen.getByText("Limit")).toBeInTheDocument();
    expect(screen.getByText("Due day")).toBeInTheDocument();
  });

  it('shows a "Debit" badge, hides the billing row, and labels the footer "Debits {account}"', () => {
    render(
      <CreditCardVisual
        brand="Visa"
        creditLimit={null}
        paymentDueDay={null}
        settlementAccountName="Main Checking"
        cardType={1}
      />,
    );

    expect(screen.getByText("Debit")).toBeInTheDocument();
    expect(screen.queryByText("Limit")).not.toBeInTheDocument();
    expect(screen.queryByText("Due day")).not.toBeInTheDocument();
    expect(screen.getByText("Debits Main Checking")).toBeInTheDocument();
  });

  it("renders no footer for Debit before an account is linked", () => {
    render(
      <CreditCardVisual brand="Visa" creditLimit={null} paymentDueDay={null} settlementAccountName={null} cardType={1} />,
    );

    expect(screen.queryByText(/debits/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/no settlement account/i)).not.toBeInTheDocument();
  });

  it('shows a "Prepaid" badge, hides the billing row, and omits the footer entirely', () => {
    render(
      <CreditCardVisual brand="VR" creditLimit={null} paymentDueDay={null} settlementAccountName={null} cardType={2} />,
    );

    expect(screen.getByText("Prepaid")).toBeInTheDocument();
    expect(screen.queryByText("Limit")).not.toBeInTheDocument();
    expect(screen.queryByText(/settlement|debits|linked/i)).not.toBeInTheDocument();
  });
});

describe("CreditCardVisualSkeleton", () => {
  it("renders a presentational skeleton", () => {
    render(<CreditCardVisualSkeleton />);

    const skeletons = document.querySelectorAll('[role="presentation"]');
    expect(skeletons.length).toBeGreaterThan(0);
  });
});
