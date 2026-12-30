# ADR-0004: Appliance optimiser method

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

The design follows the optimiser on [AgileBuddy](https://agilebuddy.uk/tools/optimiser), an independent site for Octopus customers. That includes the "Preferred", "Best (<6h)", "Best (<12h)" and "Best" results, the allowed time slots, and delay timers that count to the start or the finish. The code was written separately.

The owner wants to know how many hours to delay starting the washing machine and dishwasher so they run at the lowest cost. Both appliances take 4 hours per cycle.

- Appliance delay timers usually work in whole hours, counted from when you press start. Some timers count to the start of the cycle, some to the end.
- A 4-hour cycle cannot fit fully inside a 3-hour Cosy window, so part of a run is often at a higher rate.
- Some appliances should only run at certain times of day (for example, not during the morning).

## Decision

- Try every whole-hour delay from 0 up to the appliance's maximum delay, counted from the current time. For timers that count to the end, start from the smallest delay that is not shorter than the run time.
- For each option, work out a **time-weighted average price** over the whole run, from the published price periods. Leave out any option that runs past the last published price.
- Show four results for each appliance:
  - **Preferred:** the cheapest option that is fully inside the allowed times of day. The allowed times are checked every 5 minutes through the run.
  - **Best (<6h)** and **Best (<12h):** the cheapest option with a delay of up to 6 or 12 hours, ignoring allowed times.
  - **Best:** the cheapest option up to the maximum delay, ignoring allowed times.
- If two options cost the same, choose the earlier one.
- Show the result as "Delay start by N hours", with the clock times. If the user enters a power rating in kW, also show the cost and the saving compared with starting now.
- Save the appliance list in the browser's `localStorage`. Check every saved field before use (see ADR-0007).

## Consequences

- The advice matches how real appliance timers are set.
- The delay depends on the time the page is viewed. The user must set the timer soon after looking.
- The cost assumes the appliance uses the same power for the whole cycle. Real appliances use most of their power while heating, so the actual cost can be different.
- The appliance list is kept separately in each browser.

## Alternatives considered

- **Delays in 30-minute steps:** more exact, but most appliance timers cannot be set like this.
- **Model each appliance's power use over its cycle:** more accurate, but it needs data that most users do not have.
