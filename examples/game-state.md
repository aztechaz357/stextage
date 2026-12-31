<!-- state: Budget=100000, Customer satisfaction=50 -->
# Sandwich shop

You're running a sandwich shop by the station.

## We're short-staffed!

A long queue forms at lunchtime. What will you do?

- [Hire a part-time worker](#hire)
- [Keep the current staff](#keep-the-current-staff)

<!-- scene: warn -->
<!-- effect: Budget-=48000, Customer satisfaction+=20 -->
## Hire

The queue got shorter, but payroll costs went up.

<!-- scene: ending -->
<!-- effect: Customer satisfaction-=10 -->
## Keep the current staff

You avoided extra payroll costs. Some customers left because of the wait.

<!-- scene: ending -->
## Closing after lunch

The new worker helped you get through the lunch rush.
