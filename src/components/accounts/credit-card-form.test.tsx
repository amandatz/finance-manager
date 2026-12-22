import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/auth/api-error";
import { createCreditCard, listFinancialAccounts, updateCreditCard } from "@/lib/accounts/accounts-client";
import { expectComboboxText, selectOption } from "@/lib/test-utils/select";
import type { CreditCard, FinancialAccount } from "@/types/accounts";
import { CreditCardForm } from "./credit-card-form";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
}));

vi.mock("@/lib/accounts/accounts-client", () => ({
  createCreditCard: vi.fn(),
  updateCreditCard: vi.fn(),
  listFinancialAccounts: vi.fn(),
}));

const createMock = vi.mocked(createCreditCard);
const updateMock = vi.mocked(updateCreditCard);
const listAccountsMock = vi.mocked(listFinancialAccounts);

function card(overrides: Partial<CreditCard> = {}): CreditCard {
  return {
    id: "card-1",
    cardType: 0,
    brand: "Visa",
    creditLimit: 5000,
    statementClosingDay: 10,
    paymentDueDay: 20,
    settlementAccountId: null,
    color: 0,
    ownerUserIds: ["user-1"],
    currentDebt: 0,
    isActive: true,
    createdAt: "2026-10-25T12:00:00Z",
    updatedAt: null,
    ...overrides,
  };
}

function account(overrides: Partial<FinancialAccount> = {}): FinancialAccount {
  return {
    id: "acc-1",
    name: "Main Checking",
    type: 1,
    institutionName: "Itaú",
    ownerUserIds: ["user-1"],
    isActive: true,
    createdAt: "2026-10-25T12:00:00Z",
    updatedAt: null,
    ...overrides,
  };
}

async function selectCardType(user: ReturnType<typeof userEvent.setup>, label: "Credit" | "Debit" | "Prepaid") {
  await user.click(screen.getByRole("button", { name: label }));
}

async function fillValidCredit(user: ReturnType<typeof userEvent.setup>) {
  await selectCardType(user, "Credit");
  await waitForAccountsLoaded();
  await user.type(screen.getByLabelText(/credit limit/i), "5000");
  await user.type(screen.getByLabelText(/statement closing day/i), "10");
  await user.type(screen.getByLabelText(/payment due day/i), "20");
}

/** Waits for `listFinancialAccounts()` to resolve — before a type is chosen there's no account `<select>` to query yet. */
async function waitForAccountsLoaded() {
  await waitFor(() => expect(listAccountsMock).toHaveBeenCalled());
}

describe("CreditCardForm", () => {
  beforeEach(() => {
    pushMock.mockClear();
    createMock.mockReset();
    updateMock.mockReset();
    listAccountsMock.mockReset();
    listAccountsMock.mockResolvedValue([account()]);
  });

  describe("card type selector (creation)", () => {
    it("starts with no type selected and no fields rendered", async () => {
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      expect(screen.queryByTestId("credit-card-visual")).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/^brand/i)).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /create credit card/i })).toBeDisabled();
    });

    it("reveals Credit fields once Credit is selected", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");

      expect(screen.getByTestId("credit-card-visual")).toBeInTheDocument();
      expect(screen.getByLabelText(/^brand/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/credit limit/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/statement closing day/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/payment due day/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/settlement account/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /create credit card/i })).not.toBeDisabled();
    });

    it("marks the fields region aria-live only on the first reveal, not on later type switches", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");
      expect(screen.getByTestId("card-type-fields")).toHaveAttribute("aria-live", "polite");

      await selectCardType(user, "Debit");
      expect(screen.getByTestId("card-type-fields")).not.toHaveAttribute("aria-live");

      await selectCardType(user, "Prepaid");
      expect(screen.getByTestId("card-type-fields")).not.toHaveAttribute("aria-live");
    });

    it("reveals only Debited account (required) for Debit, hiding billing fields", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Debit");

      expect(screen.queryByLabelText(/credit limit/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/statement closing day/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/payment due day/i)).not.toBeInTheDocument();
      const accountField = screen.getByLabelText(/debited account/i);
      expect(accountField).toBeInTheDocument();
      expect(screen.getByText(/this account is debited every time you use the card/i)).toBeInTheDocument();
    });

    it("reveals only Brand and Card color for Prepaid, hiding billing fields and account", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Prepaid");

      expect(screen.getByLabelText(/^brand/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/credit limit/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/statement closing day/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/payment due day/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/settlement account/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/debited account/i)).not.toBeInTheDocument();
    });

    it("clears Credit-only field values when switching from Credit to Debit", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await fillValidCredit(user);
      await selectCardType(user, "Debit");
      await selectCardType(user, "Credit");

      expect(screen.getByLabelText(/credit limit/i)).toHaveValue(null);
      expect(screen.getByLabelText(/statement closing day/i)).toHaveValue(null);
      expect(screen.getByLabelText(/payment due day/i)).toHaveValue(null);
    });

    it("keeps Brand and Card color values when switching between types", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");
      await user.type(screen.getByLabelText(/^brand/i), "Visa");
      await user.click(screen.getByRole("radio", { name: "Violet" }));

      await selectCardType(user, "Debit");

      expect(screen.getByLabelText(/^brand/i)).toHaveValue("Visa");
      expect(screen.getByRole("radio", { name: "Violet" })).toHaveAttribute("aria-checked", "true");
    });

    it("keeps a selected account when switching from Credit (optional) to Debit (required)", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");
      await selectOption(user, screen.getByLabelText(/settlement account/i), "Main Checking");

      await selectCardType(user, "Debit");

      expectComboboxText(screen.getByLabelText(/debited account/i), "Main Checking");
    });

    it("clears the selected account when switching to Prepaid", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");
      await selectOption(user, screen.getByLabelText(/settlement account/i), "Main Checking");

      await selectCardType(user, "Prepaid");
      await selectCardType(user, "Debit");

      expectComboboxText(screen.getByLabelText(/debited account/i), "Select an account");
    });
  });

  describe("creation payload per type", () => {
    it("creates a Credit card with cardType 0 and a single POST call", async () => {
      createMock.mockResolvedValueOnce(card());
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await fillValidCredit(user);
      await user.type(screen.getByLabelText(/^brand/i), "Visa");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      await waitFor(() => {
        expect(pushMock).toHaveBeenCalledWith("/dashboard/accounts/cards");
      });
      expect(createMock).toHaveBeenCalledTimes(1);
      expect(createMock).toHaveBeenCalledWith({
        cardType: 0,
        creditLimit: 5000,
        statementClosingDay: 10,
        paymentDueDay: 20,
        brand: "Visa",
        settlementAccountId: null,
        color: 0,
      });
    });

    it("creates a Debit card with cardType 1, null billing fields, and the selected account", async () => {
      createMock.mockResolvedValueOnce(card({ cardType: 1, creditLimit: null, statementClosingDay: null, paymentDueDay: null, settlementAccountId: "acc-1" }));
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Debit");
      await selectOption(user, screen.getByLabelText(/debited account/i), "Main Checking");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      await waitFor(() => {
        expect(pushMock).toHaveBeenCalledWith("/dashboard/accounts/cards");
      });
      expect(createMock).toHaveBeenCalledWith({
        cardType: 1,
        creditLimit: null,
        statementClosingDay: null,
        paymentDueDay: null,
        brand: undefined,
        settlementAccountId: "acc-1",
        color: 0,
      });
    });

    it("creates a Prepaid card with cardType 2, null billing fields, and no account", async () => {
      createMock.mockResolvedValueOnce(card({ cardType: 2, creditLimit: null, statementClosingDay: null, paymentDueDay: null, settlementAccountId: null }));
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Prepaid");
      await user.type(screen.getByLabelText(/^brand/i), "VR");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      await waitFor(() => {
        expect(pushMock).toHaveBeenCalledWith("/dashboard/accounts/cards");
      });
      expect(createMock).toHaveBeenCalledWith({
        cardType: 2,
        creditLimit: null,
        statementClosingDay: null,
        paymentDueDay: null,
        brand: "VR",
        settlementAccountId: null,
        color: 0,
      });
    });
  });

  describe("client-side validation", () => {
    it("blocks submit with an inline error when closing day equals due day for Credit, without calling the API", async () => {
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");
      await user.type(screen.getByLabelText(/credit limit/i), "5000");
      await user.type(screen.getByLabelText(/statement closing day/i), "10");
      await user.type(screen.getByLabelText(/payment due day/i), "10");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(
        await screen.findByText(/payment due day must be different from the statement closing day/i),
      ).toBeInTheDocument();
      expect(createMock).not.toHaveBeenCalled();
    });

    it("blocks submit with an inline error for an invalid Credit limit", async () => {
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");
      await user.type(screen.getByLabelText(/statement closing day/i), "10");
      await user.type(screen.getByLabelText(/payment due day/i), "20");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(await screen.findByText(/enter an amount greater than 0/i)).toBeInTheDocument();
      expect(createMock).not.toHaveBeenCalled();
    });

    it("blocks submit with an inline error for a Credit day outside 1-31", async () => {
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");
      await user.type(screen.getByLabelText(/credit limit/i), "5000");
      await user.type(screen.getByLabelText(/statement closing day/i), "40");
      await user.type(screen.getByLabelText(/payment due day/i), "20");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(await screen.findByText(/enter a day between 1 and 31/i)).toBeInTheDocument();
      expect(createMock).not.toHaveBeenCalled();
    });

    it("blocks submit for Debit without an account selected, before calling the API", async () => {
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Debit");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(await screen.findByText(/choose an account to debit on every purchase/i)).toBeInTheDocument();
      expect(createMock).not.toHaveBeenCalled();
    });
  });

  describe("server-side error mapping", () => {
    it("maps a field-validation 400 (errors shape) to the matching inline field", async () => {
      createMock.mockRejectedValueOnce(
        new ApiError("One or more validation errors occurred.", 400, {
          CreditLimit: ["'Credit Limit' must be greater than '0'."],
        }),
      );
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await fillValidCredit(user);
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(await screen.findByText(/credit limit.*must be greater than.*0/i)).toBeInTheDocument();
      expect(pushMock).not.toHaveBeenCalled();
    });

    it("maps a plain-shape 400 with propertyName to the Payment due day field", async () => {
      createMock.mockRejectedValueOnce(
        new ApiError("PaymentDueDay must be different from StatementClosingDay.", 400, undefined, "paymentDueDay"),
      );
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      // Client-side validation would normally catch this, but we still cover
      // the race-condition path the design calls out explicitly.
      await selectCardType(user, "Credit");
      await user.type(screen.getByLabelText(/credit limit/i), "5000");
      await user.type(screen.getByLabelText(/statement closing day/i), "10");
      await user.type(screen.getByLabelText(/payment due day/i), "15");
      // Force a value collision only at submit-time by editing after validation would pass.
      await user.clear(screen.getByLabelText(/payment due day/i));
      await user.type(screen.getByLabelText(/payment due day/i), "11");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(
        await screen.findByText(/payment due day must be different from the statement closing day/i),
      ).toBeInTheDocument();
    });

    it("maps a plain-shape 400 for an invalid Credit settlement account and resets the select", async () => {
      createMock.mockRejectedValueOnce(
        new ApiError(
          "SettlementAccountId does not reference an existing account.",
          400,
          undefined,
          "settlementAccountId",
        ),
      );
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await fillValidCredit(user);
      await selectOption(user, screen.getByLabelText(/settlement account/i), "Main Checking");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(
        await screen.findByText(/this account is no longer available\. choose another one or leave it blank\./i),
      ).toBeInTheDocument();
      expectComboboxText(screen.getByLabelText(/settlement account/i), "No settlement account");
    });

    it("maps a plain-shape 400 for an invalid Debit account without resetting the field (account stays required)", async () => {
      createMock.mockRejectedValueOnce(
        new ApiError(
          "SettlementAccountId does not reference an existing account.",
          400,
          undefined,
          "settlementAccountId",
        ),
      );
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Debit");
      await selectOption(user, screen.getByLabelText(/debited account/i), "Main Checking");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(
        await screen.findByText(/this account is no longer available\. choose another one\./i),
      ).toBeInTheDocument();
      expectComboboxText(screen.getByLabelText(/debited account/i), "Main Checking");
    });

    it("shows a generic error banner on network/permission failure", async () => {
      createMock.mockRejectedValueOnce(new ApiError("Not found.", 404));
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await fillValidCredit(user);
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      expect(await screen.findByRole("alert")).toHaveTextContent(/something went wrong/i);
    });
  });

  it("sends a single POST when the submit button is double-clicked rapidly", async () => {
    createMock.mockResolvedValueOnce(card());
    const user = userEvent.setup();

    render(<CreditCardForm />);
    await waitForAccountsLoaded();

    await fillValidCredit(user);

    const submitButton = screen.getByRole("button", { name: /create credit card/i });
    fireEvent.click(submitButton);
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/dashboard/accounts/cards");
    });
    expect(createMock).toHaveBeenCalledTimes(1);
  });

  describe("editing (type locked)", () => {
    it("shows the card type as a locked block, not an interactive toggle group", async () => {
      render(<CreditCardForm card={card({ cardType: 1 })} />);
      await waitForAccountsLoaded();

      expect(screen.queryByRole("group", { name: /card type/i })).not.toBeInTheDocument();
      expect(screen.getAllByText("Debit").length).toBeGreaterThanOrEqual(1);
      expect(
        screen.getByText(/can't be changed\. delete and recreate the card to change its type\./i),
      ).toBeInTheDocument();
    });

    it("pre-fills the form when editing a Credit card and saves via a single PUT call without cardType", async () => {
      updateMock.mockResolvedValueOnce(card({ creditLimit: 6000 }));
      const user = userEvent.setup();

      render(<CreditCardForm card={card()} />);
      await waitForAccountsLoaded();

      expect(screen.getByLabelText(/^brand/i)).toHaveValue("Visa");
      expect(screen.getByLabelText(/credit limit/i)).toHaveValue(5000);

      const limitInput = screen.getByLabelText(/credit limit/i);
      await user.clear(limitInput);
      await user.type(limitInput, "6000");
      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(pushMock).toHaveBeenCalledWith("/dashboard/accounts/cards");
      });
      expect(updateMock).toHaveBeenCalledTimes(1);
      const [id, payload] = updateMock.mock.calls[0];
      expect(id).toBe("card-1");
      expect(payload).not.toHaveProperty("cardType");
      expect(payload).toEqual({
        creditLimit: 6000,
        statementClosingDay: 10,
        paymentDueDay: 20,
        brand: "Visa",
        settlementAccountId: null,
        color: 0,
      });
    });

    it("pre-fills a Debit card for editing with the required account and no billing fields", async () => {
      render(
        <CreditCardForm
          card={card({
            cardType: 1,
            creditLimit: null,
            statementClosingDay: null,
            paymentDueDay: null,
            settlementAccountId: "acc-1",
          })}
        />,
      );
      await waitForAccountsLoaded();

      expect(screen.queryByLabelText(/credit limit/i)).not.toBeInTheDocument();
      await waitFor(() => expectComboboxText(screen.getByLabelText(/debited account/i), "Main Checking"));
    });

    it("saves a Debit card edit requiring a non-empty account", async () => {
      updateMock.mockResolvedValueOnce(
        card({ cardType: 1, creditLimit: null, statementClosingDay: null, paymentDueDay: null, settlementAccountId: "acc-1" }),
      );
      const user = userEvent.setup();

      render(
        <CreditCardForm
          card={card({
            cardType: 1,
            creditLimit: null,
            statementClosingDay: null,
            paymentDueDay: null,
            settlementAccountId: "acc-1",
          })}
        />,
      );
      await waitForAccountsLoaded();

      await user.click(screen.getByRole("button", { name: /save changes/i }));

      await waitFor(() => {
        expect(updateMock).toHaveBeenCalledWith(
          "card-1",
          expect.objectContaining({ settlementAccountId: "acc-1", creditLimit: null }),
        );
      });
    });

    it('opens in "No settlement account" when editing a Credit card whose settlement account is archived', async () => {
      listAccountsMock.mockResolvedValueOnce([]);

      render(<CreditCardForm card={card({ settlementAccountId: "archived-acc" })} />);

      await waitFor(() => {
        expectComboboxText(screen.getByLabelText(/settlement account/i), "No settlement account");
      });
    });
  });

  describe("card color", () => {
    it("defaults Card color to Graphite and reflects it in the preview gradient once a type is chosen", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();
      await selectCardType(user, "Credit");

      const graphiteSwatch = screen.getByRole("radio", { name: "Graphite" });
      expect(graphiteSwatch).toHaveAttribute("aria-checked", "true");

      const preview = screen.getByTestId("credit-card-visual");
      expect(preview.style.backgroundImage).toBe("var(--gradient-credit-card-graphite)");
    });

    it("selects a different color and updates the live preview gradient", async () => {
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();
      await selectCardType(user, "Credit");

      await user.click(screen.getByRole("radio", { name: "Violet" }));

      expect(screen.getByRole("radio", { name: "Violet" })).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole("radio", { name: "Graphite" })).toHaveAttribute("aria-checked", "false");
      const preview = screen.getByTestId("credit-card-visual");
      expect(preview.style.backgroundImage).toBe("var(--gradient-credit-card-violet)");
    });

    it("submits the selected color", async () => {
      createMock.mockResolvedValueOnce(card());
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();

      await selectCardType(user, "Credit");
      await user.click(screen.getByRole("radio", { name: "Rose" }));
      await user.type(screen.getByLabelText(/credit limit/i), "5000");
      await user.type(screen.getByLabelText(/statement closing day/i), "10");
      await user.type(screen.getByLabelText(/payment due day/i), "20");
      await user.click(screen.getByRole("button", { name: /create credit card/i }));

      await waitFor(() => {
        expect(createMock).toHaveBeenCalledWith(expect.objectContaining({ color: 5 }));
      });
    });

    it("pre-selects the card's saved color when editing", async () => {
      render(<CreditCardForm card={card({ color: 2 })} />);
      await waitForAccountsLoaded();

      expect(screen.getByRole("radio", { name: "Teal" })).toHaveAttribute("aria-checked", "true");
    });

    it("only the selected color swatch is tabbable, others are removed from tab order", async () => {
      const user = userEvent.setup();
      render(<CreditCardForm />);
      await waitForAccountsLoaded();
      await selectCardType(user, "Credit");

      expect(screen.getByRole("radio", { name: "Graphite" })).toHaveAttribute("tabIndex", "0");
      expect(screen.getByRole("radio", { name: "Violet" })).toHaveAttribute("tabIndex", "-1");
      expect(screen.getByRole("radio", { name: "Teal" })).toHaveAttribute("tabIndex", "-1");
    });

    it("moves color selection with arrow keys and keeps roving tabindex in sync", async () => {
      const user = userEvent.setup();

      render(<CreditCardForm />);
      await waitForAccountsLoaded();
      await selectCardType(user, "Credit");

      screen.getByRole("radio", { name: "Graphite" }).focus();
      await user.keyboard("{ArrowRight}");

      expect(screen.getByRole("radio", { name: "Violet" })).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole("radio", { name: "Violet" })).toHaveAttribute("tabIndex", "0");
      expect(screen.getByRole("radio", { name: "Violet" })).toHaveFocus();
      expect(screen.getByRole("radio", { name: "Graphite" })).toHaveAttribute("tabIndex", "-1");

      await user.keyboard("{ArrowLeft}");

      expect(screen.getByRole("radio", { name: "Graphite" })).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole("radio", { name: "Graphite" })).toHaveFocus();
    });

    it("wraps arrow-key navigation from the last swatch to the first", async () => {
      render(<CreditCardForm card={card({ color: 5 })} />);
      await waitForAccountsLoaded();

      screen.getByRole("radio", { name: "Rose" }).focus();
      await userEvent.setup().keyboard("{ArrowRight}");

      expect(screen.getByRole("radio", { name: "Graphite" })).toHaveAttribute("aria-checked", "true");
      expect(screen.getByRole("radio", { name: "Graphite" })).toHaveFocus();
    });
  });
});
