# ADR-0006: How the tariff comparison calculates costs

- **Status:** Accepted
- **Date:** 2026-12-30

## Context

The tariff comparison on [AgileBuddy](https://agilebuddy.uk/tools/comparison) uses the customer's own smart meter data. This site uses the same idea. AgileBuddy does not publish its method. Thus the method below is new.

The comparison shows what the customer would pay on other tariffs. It uses the last week, month, 3 months, 6 months and year.

- Many tariffs start during a comparison period. In December 2026, Cosy 12M Fixed, Octopus 12M Fixed and the current Tracker version were all less than one month old.
- The prices of variable tariffs change during the year. The Agile price changes every half hour. The Tracker price changes every day.
- A customer can ask two different questions: "What would I have paid?" and "What will I pay from now?"

## Decision

- **Periods:** the comparison uses the last 7, 30, 91, 182 and 365 full UK days. Each period stops at the last full day of meter data. A full day has 46 or more half-hour readings. (A day when the clocks change has 46 or 50.)
- **Tariffs:** the comparison shows these tariffs:
  - the customer's own tariff
  - Cosy, Cosy 12M Fixed, Flexible Octopus and Octopus 12M Fixed
  - Agile and Tracker
  - Go and Snug

  The table tells the user which tariffs need special equipment: a heat pump, an electric vehicle or storage heaters.
- **Two calculation methods.** The user selects one with a switch.
  - **Prices at the time:** the comparison uses the rate that applied at the time of each half-hour reading. It uses the standing charge that applied on each day. If a tariff has no price for part of a period, the table shows "Launched DATE" for that period. It does not show a partial total.
  - **Today's prices:** the comparison uses today's rate for the same half hour of the day. It uses today's standing charge for each day. Agile and Tracker have no fixed daily pattern. Thus they always use the prices at the time.
- **The customer's own tariff:** the comparison uses the customer's tariff agreements. For each half hour, it uses the agreement that applied at that time.
- The comparison calculates only single-rate (`E-1R-`) tariffs. It does not include two-rate (Economy 7) agreements. The page tells the user this.
- The costs include VAT. The comparison adds the standing charge for each day in the period. The page shows the number of days with missing readings.

## Consequences

- The comparison answers the two questions of the customer. The page gives a clear name to each method.
- With "Prices at the time", the comparison can show new tariffs only for short periods.
- The costs do not include discounts, Saving Sessions or other credits. Thus they can be different from the real bills. The page tells the user this.
- The comparison adds standing charges on days with missing readings. But it cannot add unit costs for those days. Thus all totals are lower than the real bills.
- This difference is approximately the same for each tariff, but not exactly the same. The missing electricity use has a different cost on each tariff. The page shows the number of missing days. Thus users can see if the difference is important.

## Alternatives considered

- **Use only today's prices:** this method cannot give a correct cost for Agile or Tracker.
- **Use the nearest known price for missing periods:** we did not use this method. The figures would look accurate, but they would be estimates.
