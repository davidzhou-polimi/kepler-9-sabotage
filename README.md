# Mission Control // Kepler-9 Sabotage

The web app at the centre of the Kepler-9 detective game (cards + app). Static site: HTML, CSS and JavaScript modules, no build, no server, no accounts. After the first visit it works offline (service worker).

The story of the game is [`docs/story.md`](docs/story.md), the single source for it (since 2026-11-27): every text of the app that tells the story must agree with it, and a change to the story goes there first.

## Run locally

ES modules don't load from `file://`, so serve the folder:

```bash
python3 tools/serve.py 8000
```

Then open <http://localhost:8000>. It is `python3 -m http.server` with one difference: it tells the browser not to keep the files. With the plain server a browser can go on using an older copy of one module after it changed, and `mocks.html` then stays blank until a forced reload. Other pages:

| URL | What |
|---|---|
| `/` | The game |
| `/?dev=1` | The game with developer tools (show the solution, skip the briefing, pause or speed up the timer, load a seed, new case, export the cases played on this computer as a CSV file) |
| `/?font=1` … `/?font=4` | Display font candidates: 1 Pixelify Sans, 2 Silkscreen, 3 Jersey 10 (the chosen one, default), 4 Press Start 2P. On these URLs and with `?dev=1`, the F key cycles the fonts |
| `/?pace=now`, `a`, `c` | The pace of NOVA's briefing as it was until 2026-11-28 (`now`) and the two proposals not chosen (board `pace` in `mocks.html`): slower and waiting for the console; at the players' pace, each line answered with `[ COPY ]`. The console plays `b`: in transmissions, with a pause before each line and time to read after |
| `/?demo=1` | A console that leaves no trace: nothing is read from the browser or saved in it. The boards play it in a frame this way; with `&auto=1` the transmission is accepted at once |
| `/?title=one` · `/?out=glow`, `scan` · `/?btnin=b`, `c` | The proposals not chosen, shown in `mocks.html`: the title MISSION CONTROL on one line; two other ways it leaves; two other ways a button comes |
| `/?touch=swipe`, `off` | The other two ways of the board `maptouch`: a finger turns the model with a swipe, or only taps (the game lays it flat on the first tap); with `&sim=1` the mouse acts as a finger |
| `/?plan=a` | The station plan alone, without the hull and the solar arrays (direction A of the board `mapplan`; the game draws B) |
| `/review.html` | What is still to decide, one problem at a time: the problem and the real screens on the left (← →), the proposals and a comment on the right, the problems in a row (↑ ↓), and at the end every answer in one text to copy. `#<problem id>` opens one problem. The layout is `review/` (decided 2026-11-30 for every project of David's) |
| `/evolution.html` | How the console's bar came to be, from the keys to the panel of light: each step drawn with the game's code and the options of that day, with his words and what changed (← → screens, ↑ ↓ steps) |
| `/mocks.html` | The archive of the design boards: what is decided, done or sent back, with every round and the answers it got |
| `/mocks.html?only=codeflow` | One board alone, by its id (several with commas): a page light enough to look at an animation |

The console never says a word of a game: no `game`, `player`, `quit`, `play again` on any screen or label read aloud (2026-11-25: «noi avevamo detto che non ci devono essere riferimenti al game, perché è una console»; 2026-11-26: «è VIETATO»). `tools/render_check.mjs` fails if one appears on a screen of the game, and `tools/snapshot_mocks.mjs` if one appears in a frame of an open board. All the text of the console is in the mono (IBM Plex Mono), with the display font for titles, names and figures (decided 2026-11-26); the console is drawn when those fonts have arrived, so no text is first seen in another one.

Decided 2026-11-28. The empty console carries the title MISSION CONTROL on two lines above NOVA's request; when the transmission is accepted her window rises to the top of her column in one movement, and the title goes up with it, fading. NOVA writes in transmissions (her prompt waits a moment before each line, and there is time to read after it). Each case note is written a moment after she has written the words it comes from, and the notes window grows only then. While she writes, Mission Control's line offers `[ SKIP BRIEFING ]` (a tap on her conversation does the same). Buttons light up when they come. A red window keeps its tab.

The whole app is Mission Control's console: one screen with a video effect, and under it a physical bar with a small touch panel of light for the menu, the LEDs and the power button (the bar decided on 2026-11-30: the panel's menu changes with the console, a case's channels or CASES and ARCHIVE on the empty console; on a laptop it runs along the bar with the ventilation grille on its left and holds the questions and the oxygen after its words; on a phone it has its row under the screen; the archive lists the cases closed or abandoned on this console, and the developer tools empty it) (decided 2026-11-24 and 2026-11-25; the red CODE key that stood under its guard was taken off the bar on 2026-11-28, when the code moved into NOVA's conversation; every board and the words of each decision are in `mocks.html`, frozen in `docs/design/`). The console is empty until NOVA's request is answered with `[ ACCEPT ]`. Then NOVA writes her briefing one line at a time and each thing comes onto the console when she names it: the case notes (each one written when she has finished the line it is taken from), the four reports (one at a time, closed; each opens and closes), the station map (with Life Support selected), the questions (the 2 readings of the damaged sensor logs, since 2026-11-30), the oxygen clock. A tap on her conversation shows the rest at once. A window that changes place slides there. On a laptop the screen has three columns (the clock, the questions and the map on the left, each window as tall as what is in it; NOVA in the middle; the reports on the right); on a phone the clock and the questions stay on top and the keys choose one channel. Under the mouse the station model lies flat, seen from above, and the place under the pointer lights up; it goes back to swaying when the pointer leaves. Under a finger the first tap lays it flat and selects nothing, the next taps select, and 4 seconds after the last touch on it it goes back to swaying (decided 2026-11-27). The model is drawn after the group's station map (decided 2026-11-27): rooms with cut corners, the Corridor as a cross, the hatches as bars on the walls, the hull and the two solar arrays; no motion sensor squares, since the readout under the map names the sensor of the place tapped. The browser tab reads `Mission Control // Kepler-9 Sabotage`.

The 10 minutes of oxygen start with the last line of NOVA's briefing, «Oxygen: 10 minutes. The countdown has already started.», when the oxygen clock comes onto the console (decided 2026-11-25; from 2026-11-23 they started with her first message, and in the original brief and update 1 on a START MISSION button). A briefing cut short with SKIP BRIEFING starts them at once (only the button cuts it, since 2026-11-30). A question to NOVA is built in her conversation: the place, tapped on the map, then one of the eleven 10-minute windows. The lockout code is sent to NOVA from the same conversation (decided 2026-11-28, his proposal: «per il codice, propongo che sia un'opzione vicino a new question, code, così si invia a nova il codice che procede a bloccare [...] infine si chiude tutto e arriva case closed, poi arriva nuovo caso»): `[ CODE ]` stands beside `[ QUESTION ]`, the code is typed on Mission Control's line, and before it is sent the console asks in a window over the screen (`LOCKOUT CODE`, «Send code 427? There is only one attempt.»: the popup, chosen 2026-11-28 after «stai buttando informazioni in spazi per cui non è progettato avere quelle info»); a code the console doesn't send is explained in the same window. NOVA answers in her conversation, a wrong code in two beats, and when the oxygen runs out she writes her last lines by herself. Then the windows go out one after the other, last come first out: what is in each goes at once, and its empty frame gets lower to its line (decided 2026-11-30: «io voglio una chiusura netta, non glitch»), and the file of the case comes alone: its number in the tab, the outcome (`MISSION SUCCESSFUL` or `MISSION FAILED`, in a red window), a sheet with one thing per line (`OUTCOME_`, `CODE SENT_`, `QUESTIONS SENT_`, `OXYGEN LEFT_`; when the time is up only the outcome and the questions: «se time up ovvio che ossigeno 0»), `CASE CLOSED` and `[ INCIDENT REPORT ]`, which opens what happened inside the file. NOVA's next call comes under the file 3 seconds after the case closes, whether or not the incident report is opened (2026-11-30; before, once the report had been opened, or after a minute). Approved by silence, after three reminders without a comment (his rule: «Se non commento o è perché non l'ho letto o perché va bene»): the words «Code» (the line left in the conversation when CODE is tapped), «CASE CLOSED», the rows of the sheet with «Right code» (now «Correct code», 2026-11-30), «Wrong code» and «Time up», and the minute after which the next call came by itself (now 3 seconds). The debrief questions are not in the app: they go on the scoreboard sheet (only the 3 questions), with the line asking teams to write their code and who they believed first.

A game in progress is saved in the browser. Opening the page always shows the empty console with NOVA's request: a case left open is offered above it, as a window closed to a strip with its number, its oxygen and `[ CONTINUE ]` (decided 2026-11-26), and the power button switches the console off from every screen: during a case after a confirmation (`POWER OFF CONSOLE`, «Case K9-7UQ8 is still open. Its oxygen keeps running while the console is off.»), and the case stays open, offered with `[ CONTINUE ]` when the console is on again (since 2026-11-30; before, it was lost). The oxygen clock is wall-clock based, so once it has started it keeps running while the page is closed or the console off; a case left open whose oxygen runs out closes as «Time up» and goes into the archive. The page of the game never scrolls: only what is inside the screen does.

## Tests

```bash
node --test
```

```bash
node tools/render_check.mjs
```

The second one draws every screen of the game on 300 cases (the request, each line of the briefing on each channel, a question step by step, the code from the first digit to the window that asks before sending, NOVA closing the case, its file, the incident report and her next call; laptop and phone) and fails if a value was left unfilled or if a screen says a word of a game.

Generates 3,000 seeded cases, as the game does (`CASES=10000 node --test` for more), and checks on each one: exactly one false report; exactly 2 suspects, who are the one pair of reports that can't both be true; that pair is a precise accusation against a plain denial; every question window is 10 minutes long; solvable with 2 questions, and the decisive question really separates the two; a confirmation trap about each suspect; every text renders without leftovers and without sensor data. It also prints the distributions: saboteur, liar form (accusing or denying, overall and per saboteur), report number, story (and liar form within each), saboteur in the Cargo Bay, visits.

When the console's hardware changes (the frame of the monitor, the bar, its keys and lamps), write it again into `index.html`, with the site served locally, so that a browser that has never opened the console sees it with the first paint:

```bash
node tools/shell.mjs
```

## Publish on GitHub Pages

```bash
git init -b main
git add .
git commit -m "NOVA prototype"
gh repo create kepler-9-sabotage --public --source=. --push
gh api repos/{owner}/kepler-9-sabotage/pages -X POST -f "source[branch]=main" -f "source[path]=/"
```

The site appears at `https://<user>.github.io/kepler-9-sabotage/` after a minute or two. Without `gh`: create the repository on github.com, push, then Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. On a free account, Pages needs a public repository.

Every later `git push` publishes the new version. Players who already opened the site get it on their next load (the service worker fetches the network first and falls back to its cache after 2.5 s or when offline). When files are added or renamed, update the list in `sw.js` and change `CACHE` (`nova-v4`, …).

## Files

```
index.html          the game
review.html         what is still to decide, one problem at a time (js/review-data.js, engine in review/)
mocks.html          the archive of the design boards (js/mocks.js; frames in css/frames.css)
css/style.css       palette tokens, windows, buttons, ID cards, red emergency state
js/generator.js     case generator (port of reference/gen.py) and NOVA's answers
js/texts.js         every in-game text: briefing, report voices, profiles, endings, solution
js/ui.js            screens as pure functions (state -> HTML), shared by the game and the mocks
js/app.js           state, events, timer, saving, developer tools
js/history.js       the cases played on this computer, and their CSV for the export
js/console.js       the app as Mission Control's console: the screen and the physical bar
css/console.css     its styles
js/winfx.js         how things arrive: a window opens from a line and is typed in, NOVA's lines are typed
tools/render_check.mjs  draws every screen on many cases and looks for unfilled values
tools/serve.py      local server that never lets the browser keep old files
tools/portraits.py  redraws the group's portraits as true pixel art (needs Pillow, numpy, scipy)
js/portraits.js     the crew portraits (img/crew/, made by tools/portraits.py from reference/portraits/)
js/fonts.js         display font switch
js/typing.js        NOVA typing effect
sw.js               offline cache
fonts/              self-hosted Google Fonts (latin), made by tools/fetch_fonts.py
reference/gen.py    the reference generator, as received
test/               generator tests
```

## Case generator

Time runs in minutes from 02:00. Every case comes from its code (`K9-` + 4 characters without 0/O, 1/I/L), with a seeded PRNG: the same code always gives the same case.

On top of `gen.py`, the changes asked for in the brief: ECHO-7 can be the saboteur; a saboteur starting in the Cargo Bay is excluded; whoever's report says they moved can't be the liar; an honest accusation must match a real hatch opening; only cases with exactly 2 suspects that 2 questions always solve; liar style "quiet" or "accuser"; optional innocent visit; times shown rounded to 5 minutes.

Further choices, made while porting:

- **Honest witnesses.** In `gen.py` only the liar ever says they heard a hatch, so whoever accuses would always be lying. Now, when the liar keeps quiet, an innocent can report a hatch they really heard (the saboteur's). The odds are tuned so that, among the cases with an accusation, it comes from the liar about half the time (the tests print the figure).
- **Whoever had a visitor can't be the liar.** The visitor arrives before anyone leaves for Life Support and would see them go: the same reasoning as the Cargo Bay rule. `gen.py` counted them as suspects. As a result, the only visits that survive are those between the Bridge and the Cargo Bay (any other one would leave a single suspect).
- **A visit can't cross an occupied module.** From the Cargo Bay you only go to the Bridge, and to the Cargo Bay only from the Bridge.
- **The report order changes every case.** Otherwise the report number would always be the same for each person, and the code would just be the ID.
- **The question builder has no place preselected**, so the app doesn't point anywhere.

Update 1 (2026-11-24):

- **Bias ingredients.** The saboteur (each of the 4, ECHO-7 included, a quarter of the time) and the liar's form are drawn first, then the case is resampled with them fixed until valid. The 2 suspects are always the one pair of reports that can't both be true: a precise accusation (someone heard a hatch, with a time) against a plain denial (a quiet night) from whoever was behind that hatch. The liar is the accuser or the denier, 50/50. Every case has a confirmation trap about each suspect: a question on their own module that gets the same answer whichever of the two is lying (stored in `traps`).
- **Voices** live in `js/texts.js` (`VOICES`), built from the group's Case 01. A report is opening + observation + closing line, all from the character's pools, so a false report reads like a true one. Reports never quote sensor data. ECHO-7's role label is the constant `ECHO_ROLE` in `js/generator.js`.
- **Bridge console call.** Rejected on 2026-11-24 («noi di mission control non sappiamo se una chiamata è avvenuta? non ha senso») and removed from the code on 2026-11-28: the station has no record of calls (`docs/story.md`). Its board in `mocks.html` keeps the words and shows the image frozen on 2026-11-25.

After update 1 (2026-11-24):

- **Questions cover 10 minutes.** The windows a case is built and solved with are exactly 10 minutes long, moved along the hour (`QUESTION_WINDOW` in `js/generator.js`): 11 positions per sensor. The game offers those eleven windows and nothing else.
- **Bridge to Cargo Bay** goes through the direct hatch, no longer out into the Corridor and back.
- **Three stories** (2026-11-25), so that cases are not all solved the same way. Each case draws one, a third of the time each (`STORIES` in `js/generator.js`), with the saboteur and the liar's form drawn as before and 50/50 within each story:
  - *heard*: someone heard the denier's corridor hatch open at a time (the shape of update 1). Solved by asking about that hatch at that time.
  - *knock*: someone went out to the denier's hatch at a time, knocked, nobody answered, and went back. True only if the denier had already left, at least 5 minutes before; so it is solved by asking about the denier's hatch *before* the knock, or motion in their module after. The hatch from the knock time on answers "no" whichever of the two lies (a trap, checked by the tests).
  - *seen*: the Bridge occupant saw the Cargo Bay occupant come through and go out into the Corridor. Solved by asking about the Cargo Bay–Bridge hatch at that time.
  Two rules of the original brief change with them: the saboteur can start in the Cargo Bay, in the *seen* story only (anywhere else the Bridge occupant would have seen them go); and whoever knocked went out and back, yet can be the liar (their report still says where they were; visits keep the old rule). Visits only come with the *heard* story.
- **Tone** (2026-11-25). In each voice the denial, the accusation and the closing line come in two versions (`VOICES` in `js/texts.js`): *over*, which explains too much or insists and sounds like a liar, and *plain*, which says just what is needed and sounds sincere, in the same character's voice. In every case one of the two suspects speaks *over* and the other *plain*, 50/50 whoever lies (`c.tone`, with its own seed; the tests check both). The other two draw theirs freely.
- **A second clue** (2026-11-25), so that the reports don't say at once what to ask. In every case one of the two who are not suspects tells something true whichever suspect lies (`c.herring`): they heard the Life Support hatch open, or footsteps in the Corridor, around the time someone went into Life Support. NOVA can't answer about the Life Support hatch, and the Corridor around that time answers the same for both suspects in 97% of the windows (the tests print it). In a case with a visit, the visit is the second clue.
