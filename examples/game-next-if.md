<!-- state: Customer satisfaction=70 -->
# Sandwich shop

Use customer satisfaction to evaluate the lunch shift.

## How will you handle the lunch rush?

- [Keep the current staff](#kept-the-current-staff)
- [Take orders in the queue](#took-orders-in-the-queue)
- [Call for help](#called-for-help)
- [Take advance orders](#took-advance-orders)

<!-- scene: warn -->
<!-- effect: Customer satisfaction-=1 -->
<!-- next: #closing-review -->
## Kept the current staff

The queue grew and customers waited longer.

<!-- scene: clear -->
<!-- next: #closing-review -->
## Took orders in the queue

Taking orders while customers waited kept service times steady.

<!-- scene: clear -->
<!-- effect: Customer satisfaction+=1 -->
<!-- next: #closing-review -->
## Called for help

A second person took orders, shortening the wait.

<!-- scene: clear -->
<!-- effect: Customer satisfaction+=20 -->
<!-- next: #closing-review -->
## Took advance orders

Preparing advance orders ahead of time shortened the queue at the shop.

<!-- next-if: Customer satisfaction >= 90 #booming-shop -->
<!-- next-if: Customer satisfaction >= 70 #busy-shop -->
<!-- next: #struggling-shop -->
## Closing review

Check the current customer satisfaction and continue to the outcome.

<!-- scene: ending -->
## Booming shop

Customer satisfaction reached 90. Advance orders brought in more lunchtime customers.

<!-- scene: ending -->
## Busy shop

You reached the target of 70. Use the same approach tomorrow.

<!-- scene: ending -->
## Struggling shop

You fell short of the target of 70. Plan for the next lunch rush.
