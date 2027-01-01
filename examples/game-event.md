<!-- state: Budget=80000, Customers=30 -->
# Sandwich shop

You are running a sandwich shop by the station. Watch for changes as the story unfolds.

## What is your first move?

Lunchtime brings **30 customers/hour**. What will you work on first?

- [Streamline checkout](#streamlined-checkout)
- [Replace the shop sign](#new-shop-sign)

<!-- scene: clear -->
<!-- next: #a-new-building-opens -->
## Streamlined checkout

Fewer mistakes mean your current team handles 30 customers/hour smoothly.

<!-- scene: warn -->
<!-- effect: Budget-=20000 -->
<!-- next: #a-new-building-opens -->
## New shop sign

The shop stands out more, but the sign cost 20,000.

<!-- scene: event -->
<!-- effect: Customers+=20 -->
## A new building opens

One month later, a new office building opens across from the station.

| Metric | Before | After |
| --- | --- | --- |
| Lunchtime traffic | 30 / hour | **50 / hour** |

When you are ready, press Continue to make your next decision.

## How will you handle the extra traffic?

You now expect **50 customers/hour**. What will you do?

- [Hire one part-time worker](#handled-the-rush) <!-- if: Budget >= 60000 -->
- [Keep the current staff](#longer-queues)

<!-- scene: ending -->
<!-- effect: Budget-=60000 -->
## Handled the rush

With the new worker, you served all 50 customers/hour during lunch.

<!-- scene: ending -->
## Longer queues

You saved the budget, but the team could not keep up with 50 customers/hour.
