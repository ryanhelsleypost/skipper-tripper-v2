# Skipper Tripper v2

A Disney-first trip planner that also handles other trips. It replaces [skipper](https://github.com/ryanhelsleypost/skipper), which stays live until this one is ready.

`mockup/` is the clickable prototype. Its trips and prices are samples.

## Rules agreed so far

- **Start nearly empty.** A new trip asks for type, name, dates and headcount. Flights, hotel, cruise, car, packing and Fish Extender are added only when needed.
- **No made-up prices.** A cost stays blank until entered. Blanks are counted and left out of totals.
- **Facts carry a date.** Park hours show when they were last checked.
- **Costs are the plan.** Some are paid ahead (airfare, hotel, tickets). Others are set aside for the trip (meals, snacks, merch, Lightning Lane, drinks).
- **Expenses are what gets logged on the trip.** Paid-ahead costs never appear in the logging list. An expense counts against its planned cost.
- **Budget display.** Money left is green in parentheses, down to and including ($0). Past the budget it is red, without parentheses, and shows only the overage. $30 spent against $20 shows red $10.
- **Money screen** shows Budgeted, Actual and Diff.
- **Run of show** puts travel, park hours, rides, meals, plans and expenses on one timeline.

## Still to build

- Sync that two phones can't overwrite, and guest mode
- Copying trips over from the current Skipper, leaving the originals untouched
- Live wait times, personal and emergency info, full Fish Extender
- Run of show: drag to reorder, iPhone export

This repo is public. Never commit names with birth dates, passport or license numbers, medical details or sync codes.
