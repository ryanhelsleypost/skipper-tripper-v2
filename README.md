# Skipper Tripper v2

A Disney-first trip planner that also handles other trips. It replaces [skipper](https://github.com/ryanhelsleypost/skipper), which stays live until this one is ready.

`mockup/` is the clickable prototype. Its trips and prices are samples.

## Rules agreed so far

- **Start nearly empty.** A new trip asks for type, name, dates and headcount. Flights, hotel, cruise, car, packing and Fish Extender are added only when needed.
- **No made-up prices.** A cost stays blank until entered. Blanks are counted and left out of totals.
- **Facts carry a date.** Park hours show when they were last checked.
- **Costs are the plan.** Some are paid ahead (airfare, hotel, tickets). Others are set aside for the trip (meals, snacks, merch, Lightning Lane, excursions).
- **Expenses are what gets logged on the trip.** Paid-ahead costs never appear in the logging list. An expense counts against its planned cost.
- **Budget display.** Money left is green in parentheses, down to and including ($0). Past the budget it is red, without parentheses, and shows only the overage. $30 spent against $20 shows red $10. The Money tab says it in words instead: green "$20 left", red "$10 over".
- **Money** (`js/money.js`) has a summary card, then Overview, Payment plan and Day by day. Spent and what's left stay hidden until something is logged. Days are one line each until opened; today starts open. Pay ahead rows carry small tags (Guess, From Travel, Paid) and the note on one line. A blank cost is a button in the summary.
- **Inputs are iPhone-style selectors by default.** Plus and minus for numbers, wheels for dates and times, switches for on or off, lists for choices. Typing is only for names, notes and exact prices.
- **Every day has a kind:** travel, park, water park, off, cruise or miscellaneous. Its title follows until you name it.
- **Usual meal amounts** are for the whole group, per trip, and carry to the next trip. They fill in every day except cruise days. A meal changed or cleared on its day is left alone.
- **Prices are for the whole group**, Lightning Lane and excursions included. Only the crew tip rate, Palo and the DCL Bus are per person.
- **Transportation is entered once, on the Travel tab.** Flights, rentals and rides show on their day, in the run of show, and add up in Money. Nothing is added for you. Guests never see prices, confirmation numbers, seats, notes or links.
- **Costs are picked from a list** (`COST_PICKS` in `js/places.js`), each starting blank.
- **Phone first, with a real desktop layout.** From 1000px wide the page gets a side menu, a calendar, several columns, and sheets as a panel beside the page. "One column" in the header turns it off on that device. Styles sit under `.wide` in `app.css`; use `isWide()` in code.
- **Each kind of day shows only what it needs.** Travel: that day's transportation. Park: hours, Lightning Lane, meals. Water park: hours and meals. Cruise: what's happening, plus excursions, no meals.
- **Several parks in a day** are `hops` on the day. Travel, embarkation and disembarkation days can take parks too.
- **Park hours start as the usual ones for that month** (2026, in `js/places.js`), shown as "Usually", until someone enters or confirms real ones. Calendar tiles show only short hours by the park's name, like EPCOT (9a–9p), and @ a hop's time; "Usually" and "Checked" are in the day and the run of show.
- **Run of show** puts travel, park hours, rides, meals, plans and expenses on one timeline.

- **Fish Extender only with a cruise.** It has two views: Deliver (one list in ship order) and Gifts (what to get ready, per group). Pasting a sheet again updates rooms instead of adding them twice, and delivered ticks and personal gifts stay.
- **People in a cabin** (`js/fish.js`) each have a name, age, sex, favorites, allergy, celebration and gift, on their own line. Never stick an age to a name. Sex and celebration sync in the cabin's own `more` field, since older versions rewrite `people`. Old cabins are tidied by `cleanGuest` each time they're read, so there's no one-time migration to run twice; None, N/A, No and - are never an allergy.
- **The sheet reader** (`js/signup.js`) takes one row per person or per cabin. A blank cabin number belongs to the cabin above, except right after a repeated header. It always shows what it found before importing.
- **Fish Extender on paper:** a walking sheet by deck, and a gift prep sheet with everyone. Walking order (going up or down) is remembered on each device.
- **No import from the old Skipper.** Trips start fresh here.

- **Restoring a backup never loses changes quietly.** If a trip here differs from the file, it says what would be lost and asks. Guests can't restore over their copy.
- **Costs can carry a note.** Editors only; guests never get it.
- **A round-trip fare** goes on one flight with "Price is for the round trip" on; the flight back then doesn't count as missing a price.
- **Plan opens with a box** of what's left to do (red X, or green tick when done; the name is the link) and where the money stands. Packing joins it two weeks out.
- **Planning checklist** (`js/ahead.js`) works out booking windows and deadlines from the trip's dates, in Eastern time with Pacific beside it. Editors only: never in `guestView`, the printout or the calendar file. Ticks and skips are their own synced records (`marks`), kept by a fixed id. Only near ones join To do: windows from two weeks before to a week after opening, payments from 30 days out, last days from two weeks out. A missed payment shows as overdue; a missed "last day to cancel" just moves to Passed. Rules were checked in December 2026.
- **Parking** is a kind of transportation with a drop-off and a pick-up. It counts under Parking in Money (paid ahead), never under Rides.
- **Your people** (`js/people.js`, `S.folk`) keeps each person's documents and contacts apart from trips, under an id made from the name. Saving someone anywhere updates every trip they're on; naming them on a trip fills theirs in; Forget removes it everywhere. Synced to editors, in the backup file, never in `guestView`, the printout or the calendar. Never put real personal info in this repo.
- **Day planner on big screens** (`js/desk.js`): a day opens across the whole page in two columns of cards, with every day in a strip on top. It uses the same pieces and saving as the phone's day sheet (`SHEETS.day`); change a field there, not here. Anything opened from a day goes back to that day. In sync shows at the foot of the side menu.
- **Payment plan** (`js/plan.js`, `t.sched`): dated payments in their own view under Money, each marked In budget and Paid. A timeline only: it never changes the totals and never connects to a budget app. Not scheduled is worked out one category at a time. A split can step over dates, and two sets with the same name and category can be joined into one numbered run. Kept out of guest views, the printout and the calendar.
- **Memberships** (`S.my`, in `js/people.js`): Castaway Club level, DVC and home resort, set once. A new trip, or a place newly added to one, starts with them; a choice already made on a trip is never replaced. Picking a hotel sets home or any resort by its name.
- **The checklist** keeps Checked off, Skipped and Passed apart, with the date each was marked.
- **Food on a cruise.** Ship meals are in the fare, so a cruise-only trip has no Meals line in Money. A Disney cruise shows "Palo?" instead: a price each times how many are going. Food on a cruise day, such as a stop before boarding or a bite in port, can be added and counts under Meals; an excursion that includes lunch stays under Excursions. There is no drinks line: Excursions is one typed amount for excursions and onboard extras, and it covers the ones priced on cruise days unless those come to more. Older trips had their drinks amount moved into it once (`foldDrinks` in `js/bus.js`, flag `drinksMigrated`, which is always sent first). A synced phone waits to hear from the shared copy before doing it.
- **DCL Bus** (`js/bus.js`) is one line for each direction in `parts.ride`, marked by its own `bus` field `{ dir, n, each }`, with its own Pay ahead line in Money, never under Rides. The $45 rate is Port Canaveral's for 2026; other ports start blank. It can sit beside a rental car or replace it; replacing takes the car's unpaid payments too and keeps what was paid.
- **`js/start.js` loads last** and starts the app.
- **DVC is one fact.** The switch in the planning checklist and the one on a hotel are the same choice (`isDvc` and `wdwStay` in `js/core.js`): turn it on in either place and the other follows. Its check-in sets the checklist dates, booking it ticks the DVC row, and it needs no price. Home resort or any resort is the same choice in both places too.
- **The countdown in the header** (big screens, before the trip) runs from today to the trip with the next four big dates between. Evenly spaced, not to scale. Tapping one opens it in the checklist.
- **The checklist opens from the header** on every screen, except Today during the trip.
- **"Add to this day"** (`js/add.js`) is the one way to add anything to a day: a park or hotel (not at sea or in port), an excursion (cruise days), food, a flight, transportation, or something else. Mostly buttons, little text. The excursion card shows only once a day has one.
- **Move one thing** (`js/move.js`) sends a park, booking, meal, excursion or plan to another date and leaves everything else where it is. A meal landing on one with a place asks first. A park takes its Lightning Lane along.
- **Swapping days**: on a computer, drag a tile by the grip in its corner; anywhere, use Swap with another day inside the day. Parks, Lightning Lane, meals, events and notes trade places. Flights, cars, hotels and a day being a Travel day stay with the date. Cruise days, boarding and leaving included, never take part. An empty day just receives the plans. The message names anything booked for a date. Hours go back to the usual ones, since they belong to a date. No drag on phones. Only fields that already sync are used.
- **The order of the day** (`dayFlow`) is a row of chips at the top of a day. Anything without a time sits where it usually falls and shows no time.
- **Quick Serve or Sit-down** (`js/dining.js`): every meal with a place has the choice on its day. It's worked out from the place (a reservation means sit-down) and saved as `serve` only when picked by hand. Dining breakdown opens from Meals and snacks in Money and from Plan. Its piles always add up to the Meals and snacks total, and it never changes a price. Sit-down meals show Booked or Needs reservation. Never in `guestView`.
- **Saved places for food** (`S.eats`) is a list of names, saved once and picked on any day. It syncs to editors as its own records and is in the backup file, never in `guestView`. Never put real saved places in this repo.
- **DVC points** (`js/points.js`) are worked out night by night for Polynesian studios, from Disney's 2027 and 2028 charts (checked December 2026). The rates match, but the dates differ each year because the top season follows Easter and Thanksgiving. A year or room without a chart shows no number. When Disney puts out a new year, add its dates. `view` is its own field on the hotel line, not inside `stay`. Points and the balance (`pts` in Memberships) never reach guests, the printout or the calendar.
- **New hotel stays** (`js/stays.js`) fill in from the trip: check out on the day you board, the flight home or the last day; 3:00 PM in unless you land after 2:00 PM; 11:00 AM out unless a port arrival or flight is sooner. One line says why when a time isn't the usual. A saved stay is never refilled, and anything picked by hand is left alone.
- **Pre-cruise, Cruise, Post-cruise** labels come from the dates (`legs`), only when there are days on land at both ends. Never stored, no legs to set up.
- **Universal and SeaWorld** (`ORLANDO`): Universal Studios, Islands of Adventure, Epic Universe and SeaWorld can be picked on any Walt Disney World trip, as the park or a hop. They count as park days. No Lightning Lane, evening hours, Disney events or booking windows for them, and no usual hours: those stay blank until set.
- **Park visits** on Plan are counted per park, hops included. Park days shows days/parks: 8 days with two parks each is 8/16. Water parks count only in the tally.
- **The name goes home:** tapping Skipper Tripper opens Plan (Today for guests).
- **The calendar is the whole trip in one run**, never split by month. The heading gives both dates and the nights, the first of a month carries its name, and the first and last days are marked. Edit trip and New trip show the same line live under the date pickers (`tripSpan`).
- **The calendar gives each park its own color** (`TONES`); everything about the cruise is blue and travel is red. A day with several parts, such as off the ship, a park and a flight, is cut top to bottom in the order it happens (`dayParts`).
- **Adding travel** is Flight or Transportation. Transportation asks what you're booking, then what it's for, and fills in the form (`ride` in `js/sheets.js`).
- **Plan lists where you're eating** each day. "Quick service" and "Starbucks" can be picked for any meal instead of a restaurant.
- **Pay-ahead costs** can have a due date and part payments (`pays`, their own synced records). Unpaid ones with a date sort first, and turn up under Still open from 30 days out.
- **PDFs** (`js/pdf.js`) are made on the device from the same HTML that Print uses, then go to the share sheet on phones or to downloads on a computer. iPhones never get `window.print()`: the Home Screen app can ignore it. The writer knows `h1`-`h3`, `p`, `table` and the packing `ul`, so anything new on a printed page needs to be one of those or be added there.
- **Gift cards** (`js/cards.js`) hold full card numbers and security codes, which spend like cash. They live in their own `localStorage` slot on one device and must never be put in `S`, sync, backups, guest copies, printouts, logs or this repo. The one way out is Share on a card, which the person taps themselves. Numbers are masked until asked for, and again when the app goes to the background. Balances aren't counted in trip totals.
- **Personal info** (`info`, one synced record per person) is for editors. It must never go into `guestView`, the printout or the calendar file. Backup files do hold it.
- **Hotels** hold check-in and check-out, room type, confirmation and price (`stay` on the line). Guests get the dates only.
- **Extended Evening Hours** is a switch on Walt Disney World park days, with typed times. Nothing is assumed about who can go.
- **Weather** on Today comes from Open-Meteo, up to 15 days ahead. It gets a resort or port and a date, nothing else.
- **Print and calendar** (`js/out.js`) leave prices out, apart from what's owed on due-date events. Calendar times are floating, so they read as local time everywhere.
- **Cruise days** hold the port (picked or typed), all ashore and all aboard times, a tender switch and the evening's theme. The ship, route, home port, stateroom and port arrival time are under Cruise. Guests see all of it except the stateroom.
- **Any day can carry a note.** Editors only.
- **Ticketed events** (After Hours and parties) are picked on a park day, with a start time and a price for the group, and add up in Event tickets.
- **Estimates give way to real prices.** Flights, Rental car, Rides and Event tickets use the typed estimate until something in Travel or on a park day has a price. Money says so, and says how many still have none.
- **Packing on Today:** before the trip, during it while something is unpacked, and in the last two days with "Start repacking for home", which clears the ticks once (`repack` on the trip).
- **The logo is our own riverboat with a khaki skipper at the wheel:** `logo.svg`, the header picture (`ART` in `js/views.js`), and a close-up for the icons.

## How it's put together

Plain files, no build step. `js/core.js` has the data shape and saving, `js/views.js` the four screens, `js/fish.js` Fish Extender and the sheet reader, `js/out.js` printing, calendar and weather, `js/sheets.js` the slide-up forms, `js/ahead.js` the planning checklist, `js/add.js` adding to a day and saved places, `js/points.js` DVC points, `js/actions.js` buttons, forms and start-up. Every change goes through `change()`, which saves, redraws and allows undo.

Data is saved in the browser under `skipper-tripper-v2`, with a backup file for moving it.

`js/sync.js` is sync and guests. Editors share an `E-` code and sync every trip, field by field, with a time stamp on each field so the later change wins. Guests use a `G-` code for one trip and get a separate copy with no costs, expenses or budgets in it; they can only send back ticks for packing and deliveries. Data sits in the same Firebase database as the older apps, under `ledgers/st2e-*` and `ledgers/st2g-*`. Sample trips never sync.

**Adding a synced field:** put it in `FIELDS_OF` and `cleanTrip`, with a blank default. A blank in a field a phone has never synced is not sent (`noteLocal`), and trips are read back from the synced copy at start-up (`start`). Without both, a phone updating from an older version wipes the new field everywhere, as build 14 did to cost notes. `settle` also remembers values this version merely tidied on arrival, so it never sends those back over details a newer version added. Cost notes sync as `memo` so that phones still on build 14 can't blank them.

**To release:** bump `VERSION` in `js/core.js` and `CACHE` in `sw.js` together, then push to `main`. Open phones offer the update.

## Still to build

- Run of show: drag to reorder

On hold: live wait times.

This repo is public. Never commit names with birth dates, passport or license numbers, medical details or sync codes.
