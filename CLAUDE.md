# Degenerate Golf Games

Static site tracking a season-long set of golf bets between four players.
Pushing to `main` publishes the live site.

- `index.html`: the leaderboard (bets, standings, money).
- `stats.html`: Season Stats page (every round by date, by player, by hole, with filters and sorting).
- `assets/season.js`: shared scoring logic used by both pages (net per hole, drop rule, per-round stats).
- `assets/site.css`, `assets/avatars.js`: shared styles and player photos.
- `data/rounds-2027.json`: the season's rounds. The only file that changes when a round is entered.

## Players

| Key in data | Full name        | Letter on scorecard |
|-------------|------------------|---------------------|
| `Becker`    | Scott Becker     | B                   |
| `Murph`     | Jonathan Murphy  | M                   |
| `Higgins`   | Colin Higgins    | C                   |
| `Arguello`  | Bryan Arguello   | A                   |

## Bets (stakes live in `STAKES` in `index.html`)

- **Net Score**, $250, all four. Each round's net vs par (gross − handicap − par). Lowest season total wins.
  Only rounds all four play together count. **Each player's worst round is dropped** (from the 2nd round on),
  and **their worst two once 10 or more rounds have been played**. Drops apply only to this bet.
  See `dropCount` in `assets/season.js`.
- **WAMs & Snakes**, $125, all four. WAM = putt longer than the flagstick (+1), snake = 3-putt (−1). Highest total wins.
- **Win / Loss Record**, $125, all four. Two-vs-two team result each round: winners get a W, losers an L, a tie gives all four a T.
  Best winning percentage wins (a tie counts as half a win).
- **CTPs**, $100, Becker vs Murph. Most closest-to-the-pins wins.
- **Best 18 Composite**, $100, Becker vs Murph. Lowest net score on each hole all year, Santa Ana only.
- **Hole-by-Hole Battle**, $50/hole, Becker vs Murph. Cumulative net per hole across Santa Ana rounds.
- **Birdies & Eagles**, no money. Gross birdies and eagles.

Net per hole uses the player's **full handicap**, with strokes on the hardest holes first by stroke index
(not strokes off the low man).

## Season data

All results come from `data/rounds-2027.json`. The page totals everything from the `rounds` list at load time.
Do not hand-edit totals in `index.html`. Each round looks like:

```json
{
  "date": "2027-03-14",
  "course": "Santa Ana Country Club",
  "tees": "IV",
  "counts": true,
  "players": {
    "Becker": { "handicap": 1, "gross": [18 hole scores], "ctps": 1, "wams": 0, "snakes": 0 }
  },
  "teamResult": { "winners": ["Murph", "Arguello"] },
  "notes": ""
}
```

`teamResult` is `{ "tie": true }` for a tie. Set `"counts": false` to keep a round on file without counting it.

## Entering a round from a scorecard photo

The user sends a photo of the scorecard. Then:

1. Read the card carefully (zoom in). Check each nine's hole scores add up to the written OUT / IN / TOT.
2. Read from the card:
   - Each player's handicap: the first number after their letter.
   - CTPs: the number in the column marked "KP", for Becker and Murph.
   - WAMs and snakes: noted on the far right of each player's row, under the 1901 logo.
   - Birdies: circled scores. Count gross birdies and eagles against par.
   - Date: the day the user sends the photo, unless the card or the user says otherwise.
3. **Ask the user questions ONE AT A TIME and wait for each answer before asking the next.**
   Ask about anything unclear or unreadable. Always ask which two players won the team match,
   as a multiple-choice question where the user picks the two winners, with a way to say it was a tie.
4. Add the round to `data/rounds-2027.json`, check the page in a browser, then commit and push to `main`.
5. Tell the user what changed in the standings and the money (including any Net Score drops).

Rounds sent as practice don't go into the season data.
