# ADR-0006: Tariff comparison pricing method

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The idea of comparing tariffs against the customer's own smart meter data comes from the tariff comparison on [AgileBuddy](https://agilebuddy.uk/tools/comparison). AgileBuddy's method is not public, so the pricing method below was designed separately.

The comparison shows what the customer would have paid on other tariffs over the last week, month, 3 months, 6 months and year.

- Many tariffs launch partway through a comparison period. In December 2026, Cosy 12M Fixed, Octopus 12M Fixed and the current Tracker version had all launched in the previous few weeks.
- Variable tariffs change price during the year. Agile changes every half hour. Tracker changes every day.
- The two questions a customer asks are different: "What would I have paid?" and "What would I pay from now on?"

## Decision

- **Periods:** the last 7, 30, 91, 182 and 365 whole UK days, ending on the last full day of meter data. A full day has at least 46 half-hour readings, because a clock-change day has 46 or 50.
- **Tariffs compared:** the customer's own tariff, Cosy, Cosy 12M Fixed, Flexible Octopus, Octopus 12M Fixed, Agile, Tracker, Go and Snug. Tariffs that need special equipment (a heat pump, an electric vehicle or storage heaters) are labelled.
- **Two pricing methods, chosen with a switch:**
  - **Prices at the time:** each half-hour reading is priced at the rate in force at that time. Standing charges are the charge in force on each day. If a tariff has no price for part of a period, it shows "Launched DATE" for that period, not a partial total.
  - **Today's prices:** each reading is priced at today's rate for the same half hour of the day, and each day at today's standing charge. Agile and Tracker have no fixed daily pattern, so they always use the prices at the time.
- **Your tariff:** priced from the customer's own tariff agreements, using the agreement in force at each half hour.
- Only single-rate (`E-1R-`) tariffs are priced. Two-rate (Economy 7) agreements are left out, and the page says so.
- Costs include VAT. Standing charges are counted for every day in the period. The page shows how many days have missing readings.

## Consequences

- Both customer questions are answered, and each method is clearly labelled.
- Tariffs that launched recently can only be compared for short periods with "Prices at the time".
- Costs do not include discounts, Saving Sessions or other credits, so they can be different from real bills. The page says this.
- Standing charges are counted on days with missing readings, but unit costs are not. This makes all totals lower than real bills. The effect is similar for every tariff, but not exactly the same, because the missing usage would have cost a different amount on each one. The page shows the number of missing days, so users can judge how much this matters.

## Alternatives considered

- **Use today's prices only:** this cannot price Agile or Tracker honestly.
- **Estimate missing periods from the nearest known price:** rejected, because it would show figures that look exact but are guesses.
