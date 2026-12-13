# roguelike-deckbuilder-game

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/websitedesignidn-dot/roguelike-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/websitedesignidn-dot/roguelike-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall Reliquary** is a roguelike deckbuilder. You are the lantern keeper climbing an
eight-floor reliquary: choose your path up a branching map of fights, elites, events, rests
and shops, and slay the Kiln Warden at the top — or die trying, and the deck remembers.

Combat is turn-based card play. You draw 5 cards a turn with 3 energy; every foe telegraphs
its next move (attack, guard, power-up, hex) above its head, so every block and every point
of damage is a decision. Win a fight and draft 1 of 3 new cards into your deck. There are
24 different cards (attacks, blocks, Burn, Cracked, Might, card draw, energy, exhausts,
powers), 7 kinds of foe plus the Warden, relics from elites and the shop, card upgrades at
rest landings, and strange events along the way. Each run is seeded: `?seed=N` replays the
same climb.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Click a card, then click a foe to strike; click END TURN
when you are done. Keyboard works too: 1–5 play cards, arrow keys / Tab change target,
Enter ends the turn, P pauses, M mutes, R starts a new run after the end screen.

---

<sub>Entered on [make.fun](https://make.fun/?ref=6znvc008&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
