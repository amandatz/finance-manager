/**
 * `FinancialAccountType` numeric values — contract is the integer, not enum
 * order in any source (docs/api/008-contas-cartoes.md). There is no
 * `CreditCard` value; cards are a separate resource (`CreditCard` below).
 */
export const FINANCIAL_ACCOUNT_TYPES = [
  { value: 1, label: "Bank" },
  { value: 2, label: "Brokerage" },
  { value: 3, label: "Benefit" },
  { value: 4, label: "Cash" },
  { value: 0, label: "Other" },
] as const;

export type FinancialAccountTypeValue = (typeof FINANCIAL_ACCOUNT_TYPES)[number]["value"];

export interface FinancialAccount {
  id: string;
  name: string;
  type: FinancialAccountTypeValue;
  institutionName: string | null;
  ownerUserIds: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface FinancialAccountRequest {
  name: string;
  type: FinancialAccountTypeValue;
  institutionName?: string;
}

/**
 * `CreditCard.color` numeric values — contract is the integer
 * (docs/api/008-contas-cartoes.md). `Graphite` (0) is the default for any
 * card created before this field existed.
 */
export const CREDIT_CARD_COLORS = [
  { value: 0, label: "Graphite" },
  { value: 1, label: "Violet" },
  { value: 2, label: "Teal" },
  { value: 3, label: "Sapphire" },
  { value: 4, label: "Emerald" },
  { value: 5, label: "Rose" },
] as const;

export type CreditCardColorValue = (typeof CREDIT_CARD_COLORS)[number]["value"];

export function creditCardColorSlug(color: CreditCardColorValue): string {
  return CREDIT_CARD_COLORS.find((option) => option.value === color)?.label.toLowerCase() ?? "graphite";
}

/**
 * `CreditCard.cardType` numeric values — contract is the integer
 * (docs/api/008-contas-cartoes.md). `Credit` (0) is the default for any
 * card created before this field existed. Immutable after creation — not
 * a field on `UpdateCreditCardRequest`.
 */
export const CARD_TYPES = [
  { value: 0, label: "Credit" },
  { value: 1, label: "Debit" },
  { value: 2, label: "Prepaid" },
] as const;

export type CardTypeValue = (typeof CARD_TYPES)[number]["value"];

export interface CreditCard {
  id: string;
  cardType: CardTypeValue;
  brand: string | null;
  creditLimit: number | null;
  statementClosingDay: number | null;
  paymentDueDay: number | null;
  settlementAccountId: string | null;
  color: CreditCardColorValue;
  ownerUserIds: string[];
  currentDebt: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface CreditCardRequest {
  creditLimit: number | null;
  statementClosingDay: number | null;
  paymentDueDay: number | null;
  brand?: string;
  settlementAccountId?: string | null;
  color?: CreditCardColorValue;
}

export interface CreateCreditCardRequest extends CreditCardRequest {
  cardType: CardTypeValue;
}

/**
 * Plain Problem Details body carrying a `propertyName` extension
 * (docs/api/008-contas-cartoes.md, credit card cross-field/settlement
 * errors) — distinct from both `ProblemDetails` (no propertyName) and
 * `ValidationProblemDetails` (`errors` dictionary) in types/auth.ts.
 */
export interface PlainProblemDetailsWithProperty {
  title: string;
  status: number;
  traceId?: string;
  propertyName?: string;
}
