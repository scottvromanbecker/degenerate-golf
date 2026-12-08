// Shared season logic for the leaderboard (index.html) and the stats page (stats.html).
// All results are calculated from data/rounds-2027.json.
(function (global) {
    const PLAYERS = ['Becker', 'Murph', 'Higgins', 'Arguello'];
    const H2H = ['Becker', 'Murph'];

    // Colors are fixed per player (never by rank) so a filter never repaints anyone
    const PLAYER_INFO = {
        Becker:   { fullName: 'Scott Becker',    color: '#257de0' },
        Murph:    { fullName: 'Jonathan Murphy', color: '#f47230' },
        Higgins:  { fullName: 'Colin Higgins',   color: '#00b894' },
        Arguello: { fullName: 'Bryan Arguello',  color: '#f2a600' }
    };

    const DATA_URL = 'data/rounds-2027.json';

    const sum = (arr) => arr.reduce((a, b) => a + b, 0);

    // Strokes a player gets on a hole: full handicap, hardest holes first by stroke index
    function strokesOnHole(handicap, strokeIndex) {
        if (handicap >= 0) {
            return Math.floor(handicap / 18) + (strokeIndex <= handicap % 18 ? 1 : 0);
        }
        // Plus handicap: gives strokes back on the easiest holes
        return strokeIndex > 18 + Math.max(handicap, -18) ? -1 : 0;
    }

    // Net Score pot: drop each player's worst round once there are 2+ rounds,
    // and their worst two once there are 10+ rounds
    function dropCount(roundsPlayed) {
        if (roundsPlayed >= 10) return 2;
        if (roundsPlayed >= 2) return 1;
        return 0;
    }

    async function load(url = DATA_URL) {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const season = await res.json();
        season.rounds = (season.rounds || [])
            .filter(r => r.counts !== false)
            .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
        return season;
    }

    function allFour(round) {
        return PLAYERS.every(p => round.players && round.players[p]);
    }

    // Par and stroke index: a round at another course can carry its own
    function courseOf(season, round) {
        return {
            par: round.par || season.course.par,
            strokeIndex: round.strokeIndex || season.course.strokeIndex
        };
    }

    // Everything about one player's round
    function playerRound(season, round, player) {
        const s = round.players && round.players[player];
        if (!s) return null;
        const { par, strokeIndex } = courseOf(season, round);
        const net = s.gross.map((g, i) => g - strokesOnHole(s.handicap, strokeIndex[i]));
        const grossTotal = sum(s.gross);
        const parTotal = sum(par);
        const mix = { eagles: 0, birdies: 0, pars: 0, bogeys: 0, doubles: 0 };
        s.gross.forEach((g, i) => {
            const d = g - par[i];
            if (d <= -2) mix.eagles++;
            else if (d === -1) mix.birdies++;
            else if (d === 0) mix.pars++;
            else if (d === 1) mix.bogeys++;
            else mix.doubles++;
        });
        return {
            player,
            date: round.date,
            course: round.course,
            tees: round.tees || '',
            handicap: s.handicap,
            par,
            strokeIndex,
            gross: s.gross,
            net,
            grossTotal,
            netTotal: grossTotal - s.handicap,
            parTotal,
            grossVsPar: grossTotal - parTotal,
            netVsPar: grossTotal - s.handicap - parTotal,
            front: sum(s.gross.slice(0, 9)),
            back: sum(s.gross.slice(9)),
            ...yearlyCounts(season, round, player),
            ...mix
        };
    }

    // Net Score pot standings with the worst round(s) dropped
    function netScoreStandings(season) {
        const rounds = season.rounds.filter(allFour);
        const drop = dropCount(rounds.length);
        const players = {};
        PLAYERS.forEach(p => {
            const scores = rounds.map(r => ({ date: r.date, value: playerRound(season, r, p).netVsPar }));
            // Worst = highest net vs par; on a tie, drop the earlier round
            const worstFirst = [...scores].sort((a, b) => b.value - a.value);
            const dropped = new Set(worstFirst.slice(0, drop));
            const kept = scores.filter(s => !dropped.has(s));
            players[p] = {
                scores: scores.map(s => ({ ...s, dropped: dropped.has(s) })),
                dropped: [...dropped],
                total: sum(kept.map(s => s.value)),
                rawTotal: sum(scores.map(s => s.value))
            };
        });
        return { rounds: rounds.length, drop, players };
    }

    function formatVsPar(n) {
        if (n === 0) return 'E';
        return n > 0 ? `+${n}` : `−${Math.abs(n)}`;
    }

    function formatDate(iso, opts = { month: 'short', day: 'numeric' }) {
        return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', opts);
    }

    function avatarHtml(player, cls = 'player-avatar') {
        const url = (global.PLAYER_AVATARS || {})[player];
        return url ? `<img src="${url}" alt="${player}" class="${cls}">` : '';
    }

    // ================================================================
    // ROUND GAMES (paid out after each round)
    // ================================================================

    const GAME_LABELS = {
        ctp: 'Par 3 CTPs',
        snakeFront: 'Snake (front)',
        snakeBack: 'Snake (back)',
        wam: 'WAM',
        belAir: 'Bel-Air',
        nassau: 'Nassau',
        side: 'Higgins–Arguello side bet'
    };

    const zeroMoney = () => Object.fromEntries(PLAYERS.map(p => [p, 0]));

    // Round to the nearest $5, halves round up
    function roundTo5(x) {
        return Math.floor(x / 5 + 0.5 + 1e-9) * 5;
    }

    // Holes (1-based) of a given par
    function holesOfPar(par, n) {
        return par.map((v, i) => (v === n ? i + 1 : null)).filter(Boolean);
    }

    // Strokes for a match where everyone plays off the low man
    function offLowStrokes(round, players) {
        const low = Math.min(...players.map(p => round.players[p].handicap));
        return Object.fromEntries(players.map(p => [p, round.players[p].handicap - low]));
    }

    function matchNet(round, player, strokes, strokeIndex) {
        return round.players[player].gross.map((g, i) => g - strokesOnHole(strokes, strokeIndex[i]));
    }

    // ---------- Par 3 closest to the pin: $5 a man, rolls over ----------
    // round.par3 = { "4": ["Becker"], "9": [], ... }  (marks from the bottom row; [] = nobody on the green)
    function ctpGame(season, round) {
        if (!round.par3) return null;
        const { par } = courseOf(season, round);
        const money = zeroMoney();
        const holes = [];
        const sideWins = { Becker: 0, Murph: 0 };
        const issues = [];
        let carry = 1;
        let carriedFrom = [];

        holesOfPar(par, 3).forEach(hole => {
            const marks = round.par3[String(hole)] || [];
            const h2h = marks.filter(p => H2H.includes(p));
            const others = marks.filter(p => !H2H.includes(p));
            if (h2h.length > 1) issues.push(`#${hole}: both Becker and Murph are marked`);
            if (others.length > 1) issues.push(`#${hole}: both Higgins and Arguello are marked`);

            // Higgins/Arguello mark wins the four-person game; otherwise the Becker/Murph mark does
            const winner = others[0] || h2h[0] || null;
            const side = h2h[0] || null;
            if (side) sideWins[side]++;

            const value = 5 * carry;
            if (winner) {
                PLAYERS.forEach(p => { money[p] += p === winner ? value * 3 : -value; });
                holes.push({ hole, winner, side, value, carriedFrom });
                carry = 1;
                carriedFrom = [];
            } else {
                holes.push({ hole, winner: null, side, value, carriedFrom });
                carriedFrom = [...carriedFrom, hole];
                carry++;
            }
        });

        return { money, holes, sideWins, lostCarry: carriedFrom.length ? 5 * carriedFrom.length : 0, issues };
    }

    // ---------- Snake: front and back pots, $20 + $5 per 3-putt ----------
    // round.players[p].threePutts = [hole numbers marked with an X]
    function snakeGame(round, nine) {
        const holes = nine === 'front' ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : [10, 11, 12, 13, 14, 15, 16, 17, 18];
        const money = zeroMoney();
        let pot = 20;
        let holders = [];
        const events = [];

        holes.forEach(hole => {
            const who = PLAYERS.filter(p => (round.players[p].threePutts || []).includes(hole));
            if (!who.length) return;
            pot += 5 * who.length;
            holders = who;
            events.push({ hole, players: who, pot });
        });

        const h = holders.length;
        const n = PLAYERS.length - h;
        let share = 0;
        if (h > 0 && n > 0) {
            // The bigger side each pays/receives pot ÷ its size (nearest $5); the smaller side settles the total
            share = roundTo5(pot / Math.max(h, n));
            if (n >= h) {
                PLAYERS.forEach(p => { money[p] += holders.includes(p) ? -(share * n) / h : share; });
            } else {
                PLAYERS.forEach(p => { money[p] += holders.includes(p) ? -share : (share * h) / n; });
            }
        }
        return { money, pot, holders, events, share };
    }

    // ---------- WAM: $5 per WAM, holder after 18 collects the pot from each player ----------
    // round.wams = [{ hole, players: [..], holder? }]  (holder = the circled player when two WAMs on one hole)
    function wamGame(round) {
        const money = zeroMoney();
        let pot = 0;
        let holder = null;
        const events = [...(round.wams || [])].sort((a, b) => a.hole - b.hole).map(w => {
            pot += 5 * w.players.length;
            holder = w.holder || w.players[w.players.length - 1];
            return { hole: w.hole, players: w.players, holder, pot };
        });
        if (holder && pot > 0) {
            PLAYERS.forEach(p => { money[p] += p === holder ? pot * 3 : -pot; });
        }
        return { money, pot, holder, events };
    }

    // WAMs each player made (for the year-long WAMs & Snakes bet)
    function wamCounts(round) {
        const c = zeroMoney();
        (round.wams || []).forEach(w => w.players.forEach(p => { if (p in c) c[p]++; }));
        return c;
    }

    // ---------- Bel-Air: 2v2 low net match, off the low man, $60 a man, half-stake bet after a close-out ----------
    // round.belAir = { teams: [[a, b], [c, d]] }
    function belAirGame(season, round) {
        if (!round.belAir || !allFour(round)) return null;
        const { strokeIndex } = courseOf(season, round);
        const [teamA, teamB] = round.belAir.teams;
        const stake = round.belAir.stake || 60;
        const strokes = offLowStrokes(round, PLAYERS);
        const net = Object.fromEntries(PLAYERS.map(p => [p, matchNet(round, p, strokes[p], strokeIndex)]));

        const holeResults = []; // +1 = team A won the hole
        for (let i = 0; i < 18; i++) {
            const a = Math.min(...teamA.map(p => net[p][i]));
            const b = Math.min(...teamB.map(p => net[p][i]));
            holeResults.push(a < b ? 1 : a > b ? -1 : 0);
        }

        const bets = [];
        let bet = { start: 1, stake, status: 0, statuses: [] };
        for (let i = 0; i < 18; i++) {
            bet.status += holeResults[i];
            bet.statuses.push(bet.status);
            const remaining = 17 - i;
            if (remaining > 0 && Math.abs(bet.status) > remaining) {
                bet.end = i + 1;
                bet.closedOut = true;
                bets.push(bet);
                bet = { start: i + 2, stake: bet.stake / 2, status: 0, statuses: [] };
            }
        }
        bet.end = 18;
        bets.push(bet);

        const money = zeroMoney();
        bets.forEach(b => {
            b.winners = b.status > 0 ? teamA : b.status < 0 ? teamB : null;
            if (!b.winners) return;
            PLAYERS.forEach(p => { money[p] += b.winners.includes(p) ? b.stake : -b.stake; });
        });

        // Running status of the main match, from team A's side, like the card's Team row
        let run = 0;
        const running = holeResults.map(r => (run += r));

        return { teamA, teamB, strokes, holeResults, running, bets, money, main: bets[0] };
    }

    // ---------- Nassau, Becker vs Murph: $20 front, $20 back, $40 overall, auto press at 2 down ----------
    function nassauGame(season, round) {
        if (round.nassau === false || !round.players.Becker || !round.players.Murph) return null;
        const { strokeIndex } = courseOf(season, round);
        const amounts = round.nassauAmounts || { front: 20, back: 20, overall: 40 };
        const strokes = offLowStrokes(round, H2H);
        const nb = matchNet(round, 'Becker', strokes.Becker, strokeIndex);
        const nm = matchNet(round, 'Murph', strokes.Murph, strokeIndex);
        const holeResults = nb.map((b, i) => (b < nm[i] ? 1 : b > nm[i] ? -1 : 0)); // +1 = Becker won the hole

        function playNine(startIdx, amount) {
            const bets = [{ start: startIdx + 1, amount, status: 0, statuses: [] }];
            for (let i = startIdx; i < startIdx + 9; i++) {
                bets.forEach(b => { b.status += holeResults[i]; b.statuses.push(b.status); });
                const latest = bets[bets.length - 1];
                const holesLeft = startIdx + 8 - i;
                // A new full press when the most recent bet goes 2 down
                if (Math.abs(latest.status) === 2 && latest.statuses.length && holesLeft > 0 &&
                    (latest.statuses.length < 2 || Math.abs(latest.statuses[latest.statuses.length - 2]) !== 2)) {
                    bets.push({ start: i + 2, amount, status: 0, statuses: [] });
                }
            }
            return bets;
        }

        const front = playNine(0, amounts.front);
        const back = playNine(9, amounts.back);
        const overall = { amount: amounts.overall, status: sum(holeResults) };

        const money = zeroMoney();
        const settle = (status, amount) => {
            if (status === 0) return;
            const w = status > 0 ? 'Becker' : 'Murph';
            const l = w === 'Becker' ? 'Murph' : 'Becker';
            money[w] += amount; money[l] -= amount;
        };
        [...front, ...back].forEach(b => settle(b.status, b.amount));
        settle(overall.status, overall.amount);

        return { strokes, holeResults, front, back, overall, money };
    }

    // ---------- Higgins vs Arguello side bet (asked after each round) ----------
    // round.sideBets = [{ winner, loser, amount }]
    function sideGame(round) {
        if (!round.sideBets || !round.sideBets.length) return null;
        const money = zeroMoney();
        round.sideBets.forEach(b => { money[b.winner] += b.amount; money[b.loser] -= b.amount; });
        return { money, bets: round.sideBets };
    }

    // All round games for one round
    function roundMoney(season, round) {
        const games = {};
        if (allFour(round)) {
            games.ctp = ctpGame(season, round);
            if (PLAYERS.some(p => round.players[p].threePutts)) {
                games.snakeFront = snakeGame(round, 'front');
                games.snakeBack = snakeGame(round, 'back');
            }
            if (round.wams) games.wam = wamGame(round);
            games.belAir = belAirGame(season, round);
        }
        games.nassau = nassauGame(season, round);
        games.side = sideGame(round);
        Object.keys(games).forEach(k => { if (!games[k]) delete games[k]; });

        const totals = zeroMoney();
        Object.values(games).forEach(g => PLAYERS.forEach(p => { totals[p] += g.money[p]; }));
        return { games, totals };
    }

    // Year-long counts from a round's marks (falls back to plain totals if marks weren't recorded)
    function yearlyCounts(season, round, player) {
        const s = round.players[player];
        if (!s) return null;
        const ctp = ctpGame(season, round);
        const ctps = ctp && H2H.includes(player) ? ctp.sideWins[player] : (s.ctps || 0);
        const wams = round.wams ? wamCounts(round)[player] : (s.wams || 0);
        const snakes = s.threePutts ? s.threePutts.length : (s.snakes || 0);
        return { ctps, wams, snakes };
    }

    // Team result for the year-long Win / Loss record: the Bel-Air main match
    function teamResult(season, round) {
        if (round.teamResult) return round.teamResult;
        const b = belAirGame(season, round);
        if (!b) return null;
        return b.main.winners ? { winners: b.main.winners } : { tie: true };
    }

    global.Season = {
        PLAYERS, H2H, PLAYER_INFO, DATA_URL, GAME_LABELS,
        sum, strokesOnHole, dropCount, load, allFour, courseOf,
        playerRound, netScoreStandings, formatVsPar, formatDate, avatarHtml,
        roundTo5, ctpGame, snakeGame, wamGame, belAirGame, nassauGame, sideGame,
        roundMoney, yearlyCounts, teamResult
    };
})(window);
