# Degenerate Golf Games

Static site tracking golf bets between four players. Pushing to `main` publishes the live site.

- `index.html`: the leaderboard. The Money – Year-Long (season bets if the year ended today),
  The Money – Daily (round games, already paid out, season to date), and every year-long bet.
- `stats.html`: Season Stats. By Round (full card, game rows, money breakdown per round), By Player,
  By Hole, and Money (round-game ledger), with filters and sorting.
- `scorecard.html`: "How to Mark the Card" reminder with an illustrated example card (linked from the
  leaderboard's top banner). Update it whenever the card-marking rules below change.
- `assets/season.js`: ALL scoring logic, shared by both pages. Change rules here only.
- `assets/site.css`, `assets/avatars.js`: shared styles and player photos.
- `data/rounds-2027.json`: the season's rounds. The only file that changes when a round is entered.

## Players

| Key in data | Full name        | Letter on scorecard |
|-------------|------------------|---------------------|
| `Becker`    | Scott Becker     | B                   |
| `Murph`     | Jonathan Murphy  | M                   |
| `Higgins`   | Colin Higgins    | C                   |
| `Arguello`  | Bryan Arguello   | A                   |

The user is Scott Becker; he keeps the card.

## Handicap strokes (two different methods)

- **Full handicap** (each player's own handicap, hardest holes first by stroke index): Net Score pot,
  Best 18 Composite, Hole-by-Hole Battle, and the stats page's net view.
- **Off the low man** (low handicap plays at 0, others get the difference, by stroke index):
  Bel-Air (all four) and the Becker–Murph Nassau (Murph gets the difference from Becker).

## Year-long bets (stakes in `STAKES` in `index.html`)

- **Net Score**, $250, all four. Each round's net vs par (gross − handicap − par); lowest season total wins.
  Only rounds all four play together count. Each player's worst round is dropped from the 2nd round on,
  their worst two once 10+ rounds have been played. Drops apply only to this bet (`dropCount`).
- **WAMs & Snakes**, $125, all four. +1 per WAM made, −1 per 3-putt (a 4-putt is also −1). Highest total wins.
- **Win / Loss Record**, $125, all four. Decided by the **Bel-Air main 18-hole match** only (not the
  half-stake bets). Winners W, losers L, a halved match is a T for all four. Best winning % wins (T = half a win).
- **CTPs**, $100, Becker vs Murph. Count of par 3s won in their side game (from the par 3 marks).
- **Best 18 Composite**, $100, Becker vs Murph. Lowest net score on each hole all year, Santa Ana only.
- **Hole-by-Hole Battle**, $50/hole, Becker vs Murph. Cumulative net per hole across Santa Ana rounds.
- **Birdies & Eagles**, no money. Gross.

## Round games (paid after each round; The Money – Daily)

- **Par 3 CTP**, $5 a man per par 3 (winner +$15, others −$5). If nobody hits the green it rolls to the
  next par 3 (worth double, triple...). If the last par 3 goes unclaimed, that money disappears.
  Reading the marks on a par 3: only Becker or only Murph marked → that player wins both the four-person
  CTP and the Becker–Murph side CTP. Becker/Murph plus Higgins/Arguello marked → Higgins/Arguello wins the
  four-person CTP, the marked Becker/Murph wins the side CTP. Only Higgins/Arguello → they win the
  four-person CTP, no side winner. No marks → nobody on the green.
- **Snake**, separate front and back pots. Each starts at $20, +$5 per 3-putt (4-putt counts the same).
  The most recent 3-putter holds it; players who 3-put on the same hole share it. Settled after #9 / #18:
  the whole pot goes from holders to non-holders. The bigger side each pays/receives pot ÷ its size,
  rounded to the nearest $5 (halves round up); the smaller side settles the total.
  1 holder, $50 → others get $15 each. 2 holders, $50 → $25 each. 3 holders, $50 → each pays $15.
  Nobody 3-putts → nothing paid. All four share → nothing paid.
- **WAM**, one pot, starts at $0, +$5 per WAM. The most recent WAM maker holds it (never shared; if two
  WAMs on one hole, the circled player holds it). The holder after #18 collects the pot from EACH other player.
- **Bel-Air**, 2v2 match play, team low net per hole, off the low man. $60 a man to the winning team;
  halved holes don't carry. When a match is closed out (up more holes than remain), a new bet at half the
  stake starts for the remaining holes ($30, then $15...).
- **Nassau**, Becker vs Murph only, off the low man: $20 front, $20 back, $40 overall. Within each nine, a new
  full ($20) press starts whenever the MOST RECENT bet in that nine goes 2 down. The overall is never pressed.
- **Higgins–Arguello side bet**: not on the card. Always ask after each round.

## Reading the scorecard

- Each player's row: letter, then handicap, then hole scores. Circled scores are birdies.
- **X in the top right corner of a hole** = that player 3-putted.
- **Team row** (directly under the players): the two team initials (Becker + partner) give the Bel-Air teams;
  the hole entries are the running match status from Becker's team's side (−1 = 1 down, blank = halved,
  "—" = all square).
- **M row** (bottom): Becker–Murph Nassau status from Becker's side, presses stacked (e.g. "+3 / +1").
- **Bottom rows**: par 3 CTP winners and WAMs (who made them; circled = holder when two on one hole).
- Date: the day the user sends the photo, unless the card or the user says otherwise.

## Entering a round from a scorecard photo

1. Read the card carefully (zoom in). Check each nine adds up to the written OUT / IN / TOT.
2. Work everything out yourself from the scores and marks, and compare with the card's Team and M rows.
   Always double-check the user's math across the board.
3. **Ask the user questions ONE AT A TIME and wait for each answer before asking the next.** Ask about
   anything unclear, unreadable or not matching your numbers. Always ask whether Colin and Bryan had a side
   bet, and if so who won and how much.
4. Add the round to `data/rounds-2027.json` (format below). Run the page in a browser and check the round's
   money breakdown, then commit and push to `main`.
5. Tell the user the day's money by player and game, and what changed in the year-long standings
   (including any Net Score drops).

Rounds sent as practice don't go into the season data.

## Round data format

```json
{
  "date": "2027-03-14",
  "course": "Santa Ana Country Club",
  "tees": "IV",
  "counts": true,
  "players": {
    "Becker":   { "handicap": 1,  "gross": [18 scores], "threePutts": [7] },
    "Murph":    { "handicap": 6,  "gross": [18 scores], "threePutts": [] },
    "Higgins":  { "handicap": 10, "gross": [18 scores], "threePutts": [11, 14] },
    "Arguello": { "handicap": 10, "gross": [18 scores], "threePutts": [] }
  },
  "par3": { "4": ["Becker"], "9": [], "12": ["Murph", "Higgins"], "14": ["Arguello"], "17": ["Murph"] },
  "wams": [ { "hole": 6, "players": ["Murph"] }, { "hole": 11, "players": ["Becker", "Arguello"], "holder": "Arguello" } ],
  "belAir": { "teams": [["Becker", "Higgins"], ["Murph", "Arguello"]] },
  "sideBets": [ { "winner": "Higgins", "loser": "Arguello", "amount": 20 } ],
  "notes": ""
}
```

- `par3`: one entry per par 3, listing every player marked on that hole (`[]` = nobody on the green).
- `threePutts`: hole numbers with an X for that player (always include it, even empty).
- `"nassau": false` if Becker and Murph didn't play their Nassau. `"counts": false` keeps a round on file
  without counting it. Omit `sideBets` if Colin and Bryan had no side bet.
- The Win / Loss result, CTP counts, WAMs and snakes are all calculated from these fields. Don't add totals.
