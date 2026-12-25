# LIFE JOURNEY: game design

One line: a board game about one whole life. Every round is a few years; you never have time for everything, so what you skip matters as much as what you do.

The brief asks for many systems but also says decisions should come before the number of systems. So every system feeds the same three scarce things: **action points (time)**, **money** and **wellbeing**.

## A round

1. **Upkeep** (automatic): rent, living cost, tax, loan interest, pet food; income from rentals, businesses, savings. Stats drift.
2. **Roll**: two dice give *reach*. Any tile within reach may be chosen, not only the exact count. Staying put is allowed.
3. **Landing**: small tiles do one thing (event, fate card, bonus, quest, risk). A place opens its facilities.
4. **Act**: spend AP (6 as standard, fewer when exhausted or ill, more with a good home or vehicle).
5. **End turn**. When everyone is done the market, the economy and the calendar move on.

Age runs from the starting age to 60 across the chosen number of rounds, so a 10-round game and a 50-round game are both a whole life.

Two ways to take turns: one at a time, or *simultaneous planning* (everyone picks a destination and a list of actions, then they resolve in initiative order; whatever became impossible is skipped and said so).

## Where versus anywhere

Anywhere: rest, exercise, wash, freelance, work at your job, meet someone, look after a pet, run your business, invest.
Only at a place with the facility: university, job centre, shop, clinic, property office, business licence, exploring, airport/spaceport. This is why the board matters. Working in the city where your job is gives a performance bonus.

## Five worlds, five feelings

| World | Unlock | What is different |
|---|---|---|
| Thailand | start | cheap living, festivals that help everyone, tourism swings |
| Japan | visa money | high pay, high stress, seasons |
| Global Cities | a degree or real wealth | best pay, harsh tax and rent, exchange rate swings, best investments |
| Mystery Lands | explorer's reputation | almost no salaries; relics, shards as currency, risky exploring |
| Outer Space | space certificate, or a very expensive ticket | oxygen, fuel, energy, data, minerals; colonies |

Money is stored in one unit. Each world has a currency, price level and drifting exchange rate, applied when paying.

## Paths that must all be able to win

Career, study, business, investing, family, exploring, space. The score has eleven capped categories with diminishing returns, so neither money alone nor any single thing wins. Balance is checked by playing hundreds of AI-only games per personality (`npm run balance`).

## Player interaction

Fate cards (kept in hand, played on yourself or a rival), challenges when sharing a tile, gifts, joint fund in co-op. Everything hostile is off when PvP is off.

Co-op: a team has shared goals and a shared fund, and a crisis every few rounds that everyone must chip in for. All goals met by the end: the team wins.

## Look

A toy diorama of islands on a sea, seen from an angle. The interface borrows from travel papers: passport pages, tickets, luggage tags and stamps. No copied art, names or rules text from any existing game; all models and music are made in code for this game.

## Deliberately simple

The board, not menus, is the heart of the game: one screen, sheets on top of it. Interviews are a chance roll with visible odds. Primary and high school are part of your background. Businesses are one card with four numbers, not a spreadsheet.
