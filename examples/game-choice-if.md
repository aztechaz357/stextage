<!-- state: Budget=48000, Customer satisfaction=50 -->
# Sandwich shop

Choose how to handle the lunch rush based on your current budget.

## How will you prepare for the morning?

You can spend part of your budget before opening. Hiring a worker costs 48,000.

- [Fix the sign](#fixed-the-sign)
- [Open as is](#opened-as-is)

<!-- scene: warn -->
<!-- effect: Budget-=1, Customer satisfaction+=5 -->
<!-- next: #how-will-you-handle-the-lunch-rush -->
## Fixed the sign

The small repair left your budget at 47,999.

<!-- scene: clear -->
<!-- next: #how-will-you-handle-the-lunch-rush -->
## Opened as is

Your budget is still 48,000.

## How will you handle the lunch rush?

A long queue has formed. What will you do?

- [Hire a part-time worker](#hire) <!-- if: Budget >= 48000 -->
- [Keep the current staff](#keep-the-current-staff)

<!-- scene: clear -->
<!-- effect: Budget-=48000, Customer satisfaction+=20 -->
<!-- next: #closing-after-lunch -->
## Hire

The new worker helped shorten the queue.

<!-- scene: ending -->
<!-- effect: Customer satisfaction-=10 -->
## Keep the current staff

You avoided extra payroll costs. Some customers left because of the wait.

<!-- scene: ending -->
## Closing after lunch

You made it through the lunch rush.
