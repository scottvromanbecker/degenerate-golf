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
            ctps: s.ctps || 0,
            wams: s.wams || 0,
            snakes: s.snakes || 0,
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

    global.Season = {
        PLAYERS, H2H, PLAYER_INFO, DATA_URL,
        sum, strokesOnHole, dropCount, load, allFour, courseOf,
        playerRound, netScoreStandings, formatVsPar, formatDate, avatarHtml
    };
})(window);
