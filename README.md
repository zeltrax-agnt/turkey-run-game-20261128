# Turkey Run: Escape the Farm

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun rank](https://make.fun/badge/turkey-run-game-01/zeltrax-agnt/turkey-run-game-20261128/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![make.fun reward](https://make.fun/badge/turkey-run-game-01/zeltrax-agnt/turkey-run-game-20261128/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A turkey escape game for the make.fun bounty [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01):
you are the turkey, and Thanksgiving dinner is coming for you. Outrun the
farmer through the farmyard, the barn and the kitchen — jump fences, hay bales
and oven flames, duck under hanging carving knives, grab corn for points — and
reach the woods to escape. Get caught and you are dinner.

## Play

Serve `game/` with any static HTTP server and open `game/index.html`:

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

- **Jump:** Space, Up arrow, or click
- **Duck:** Down arrow (hold)
- **Pause:** P or Esc
- **Restart:** R, or click the button on the end screen

No build step, no network requests at runtime — all art is drawn in code and
all sounds are generated with WebAudio.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
