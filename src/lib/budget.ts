import { formatBudgetGBP } from "@/lib/utils";

export const BUDGET_TYPES = [
  "fixed",
  "negotiable",
  "open_to_offers",
  "not_disclosed",
] as const;

export type BudgetType = (typeof BUDGET_TYPES)[number];

export const DEFAULT_BUDGET_TYPE: BudgetType = "fixed";

export const BUDGET_TYPE_OPTIONS: {
  value: BudgetType;
  label: string;
  description: string;
}[] = [
  {
    value: "fixed",
    label: "Fixed budget",
    description: "Experts see the amount as the project budget.",
  },
  {
    value: "negotiable",
    label: "Negotiable",
    description: "Experts see your guide figure marked as negotiable.",
  },
  {
    value: "open_to_offers",
    label: "Open to offers",
    description: "Experts see “Open to offers” only.",
  },
  {
    value: "not_disclosed",
    label: "Budget not disclosed",
    description: "Experts see “Budget not disclosed” only.",
  },
];

export function isBudgetType(value: unknown): value is BudgetType {
  return (
    typeof value === "string" &&
    (BUDGET_TYPES as readonly string[]).includes(value)
  );
}

/** Normalises a stored value, falling back to fixed. */
export function toBudgetType(value: unknown): BudgetType {
  return isBudgetType(value) ? value : DEFAULT_BUDGET_TYPE;
}

/** Only fixed and negotiable amounts are ever shown to experts. */
export function isBudgetAmountPublic(type: BudgetType): boolean {
  return type === "fixed" || type === "negotiable";
}

export function budgetAmountLabel(type: BudgetType): string {
  switch (type) {
    case "fixed":
      return "Budget amount (£)";
    case "negotiable":
      return "Guide budget (£)";
    default:
      return "Private budget (£)";
  }
}

export function budgetAmountHelp(type: BudgetType): string {
  switch (type) {
    case "fixed":
      return "Required. Shown to experts as the project budget.";
    case "negotiable":
      return "Optional. Shown to experts with “Negotiable”. Leave blank to show just “Negotiable”.";
    default:
      return "Optional. This figure is kept for your records and experts will not see it.";
  }
}

/**
 * The budget text shown on public listings, or null when there is nothing to
 * show (e.g. a legacy fixed task with no amount).
 */
export function formatPublicBudget(
  budget: string | null | undefined,
  budgetType: BudgetType | string | null | undefined
): string | null {
  const type = toBudgetType(budgetType);
  const amount = formatBudgetGBP(budget);
  switch (type) {
    case "fixed":
      return amount;
    case "negotiable":
      return amount ? `${amount} · Negotiable` : "Negotiable";
    case "open_to_offers":
      return "Open to offers";
    case "not_disclosed":
      return "Budget not disclosed";
  }
}

/**
 * Budget text for the task owner's own dashboard: the public label, plus any
 * private amount that the public listing hides.
 */
export function formatOwnerBudget(
  budget: string | null | undefined,
  budgetType: BudgetType | string | null | undefined
): string | null {
  const type = toBudgetType(budgetType);
  const publicLabel = formatPublicBudget(budget, type);
  if (isBudgetAmountPublic(type)) return publicLabel;
  const amount = formatBudgetGBP(budget);
  return amount ? `${publicLabel} (private: ${amount})` : publicLabel;
}
