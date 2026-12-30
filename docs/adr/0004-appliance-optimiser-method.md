# ADR-0004: Appliance optimiser method

- **Status:** Accepted
- **Date:** 2026-12-29

## Context

The design uses ideas from the optimiser on [AgileBuddy](https://agilebuddy.uk/tools/optimiser), an independent site for Octopus customers. These ideas are:

- the "Preferred", "Best (<6h)", "Best (<12h)" and "Best" results
- the allowed time slots
- delay timers that count to the start or to the end of the cycle

The code is new.

The owner wants to know the delay that gives the lowest cost for the washing machine and the dishwasher. One cycle of each appliance takes 4 hours.

- Usually, the delay timer of an appliance uses whole hours. The delay starts when you push the start button. Some timers count to the start of the cycle. Other timers count to the end.
- A 4-hour cycle cannot fully fit in a 3-hour Cosy window. Thus, part of the run often has a higher price.
- Some appliances must run only at some times of the day. For example, a user can prevent runs during the morning.

## Decision

- The optimiser tries each whole-hour delay, from 0 hours to the maximum delay of the appliance. Each delay starts at the current time. If the timer counts to the end, the smallest delay is the run time.
- For each option, the optimiser calculates the **time-weighted average price** for the full run. It uses the published price periods. If a run continues after the last published price, the optimiser does not use that option.
- The optimiser shows four results for each appliance:
  - **Preferred:** the lowest-cost option that is fully in the allowed times of day. The optimiser does a check of the allowed times at 5-minute intervals during the run.
  - **Best (<6h)** and **Best (<12h):** the lowest-cost option with a delay of not more than 6 or 12 hours. These results do not use the allowed times.
  - **Best:** the lowest-cost option up to the maximum delay. This result does not use the allowed times.
- If two options have the same cost, the optimiser uses the earlier option.
- The optimiser shows the result as "Delay start by N hours", with the clock times. If the user gives a power in kW, it also shows the cost. It also shows the saving, compared with a start now.
- The site keeps the list of appliances in `localStorage`. It does a check of each saved field before it uses the field (see ADR-0007).

## Consequences

- The result agrees with the controls on real appliance timers.
- The delay changes with the time when the user looks at the page. Thus the user must set the timer soon after they look.
- The cost calculation uses the same power for the full cycle. Real appliances use most of their power when they heat water. Thus the real cost can be different.
- Each browser keeps its own list of appliances.

## Alternatives considered

- **Delays in 30-minute steps:** these are more accurate. But you cannot set most appliance timers in this way.
- **A model of the power that each appliance uses during its cycle:** this is more accurate. But most users do not have the necessary data.
