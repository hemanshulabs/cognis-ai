import type { SanitizedPromptContext } from "../shared/types";
import type { LlmAdapterResult } from "./provider";

/**
 * Deterministic localized fallback templates across en / hi / ta.
 * Interpolates strictly from verified SanitizedPromptContext values.
 */
export function renderDeterministicTemplate(ctx: SanitizedPromptContext): LlmAdapterResult {
  const titleMap: Record<SanitizedPromptContext["action"], string> = {
    LOW_BALANCE_BILL_ALERT: "Upcoming Bill & Balance Alert",
    LARGE_SPEND_VERIFY: "Large Transaction Verification",
    AUTOPAY_SETUP_NUDGE: "Simplify Upcoming Bill Payments",
    SALARY_SWEEP_SAVINGS: "Smart Savings Opportunity",
    FD_TOPUP_OFFER: "Fixed Deposit Top-Up Option",
    SPEND_BUDGET_INSIGHT: "Monthly Spend Check-In",
  };

  return {
    title: titleMap[ctx.action],
    text: `Balance ${ctx.balanceFormatted}; event ${ctx.eventAmountFormatted}.`,
    source: "template",
  };
}
