# Design record

`mocks.html` draws its boards from the live code, so an earlier attempt changes whenever the code changes. The images here are the record: each dated folder freezes every board as it looked that day, one image per board (proposals, choices, the user's answers in their own words).

Freeze a new round after each decision:

```bash
python3 tools/serve.py 8765
```

```bash
node tools/snapshot_mocks.mjs
```

The script drives a local headless Chromium (the one Playwright installs in `~/.cache/ms-playwright`, or `CHROME=/path`) with reduced motion, so animated boards come out still. Output: `docs/design/<today>/NN-<board>.webp`.

## 2026-11-23

First freeze, taken at the end of the day: the boards decided earlier in the day (reset, reports, last minute, buttons, map questions, briefing, font) were captured from that evening's code, so details that changed after their decision show the later version (for example the solution ends with NEW GAME in the buttons board, which was shown with DEBRIEF). From here on, each round is frozen when it is decided.

## 2026-11-24

Hologram map (C) and home (B) decided; captured from a clean copy of the commit that brings them into the game, so the boards show only decided work.

## 2026-11-24-console

Second freeze of the day. Decided: the physical console (B) and the CRT glass, always, over the whole viewport. Their boards carry the corrections asked with the choice. Open: the third console round (the physical console with today's status bar, keys in one row, the power button for QUIT), the windows after the group's game cards, and the Bridge console call.

## 2026-11-24-deck

Third freeze of the day. The third console round goes back with corrections (no monitors around the windows, the video effect off the hardware, a richer physical bar), and the Bridge console call is rejected: both boards carry the words. Open: the fourth round (one screen with today's windows and the physical bar, in three versions), the windows after the game cards, now on that screen, the reports after the crew cards, and the control for the time window of a question. Done: the crew portraits as true pixel art, with the comparison against the pictures received.

## 2026-11-24-choices

Fourth freeze of the day. Decided: the console with the tube and the dark keys (A), the windows with the title in a tab (B), the reports as crew cards with the card first (C), the time line for the time window (A). Open: how the tab windows are decorated after the two cards received (and whether the reports keep a window around them), with everything chosen shown together; the time window free or of fixed length, with the measurement on 3000 cases; the hologram, second round.

## 2026-11-24-nesting

Fifth freeze of the day. Decided: the time window is 10 minutes long and is only moved; the hologram with walls of light and upright names. Open: the tab windows decorated after the cards; the reports without a frame inside a frame; the physical bar without the needle gauge; how the 10-minute window is moved, since the slider was not liked.

## 2026-11-24-terminal

Sixth freeze of the day. Decided: the reports as cards without a window around them; the bar with the lamps, the grille and the plate, the lamps as LEDs (shown as done). Superseded, with the words: the decoration of the tab windows, and the control of the 10-minute window (it goes into the new ASK NOVA). Open: ASK NOVA as a chat in a terminal; what is written under the map; the home as the home of a console, without the words of a game. In the game since this round: lines that start with the prompt mark wrap under their text.

## 2026-11-25

Decided: the window is NOVA ON KEPLER-9 and NIGHT SHIFT is gone everywhere (in the game too); the map inside NOVA's conversation has no projector; on the bar the tape closes round the CODE key and the plate is a metal nameplate. The first terminal chat goes back with the words. Open: the LEDs on the bar, in two drawings with depth (the first try, a flat capsule, was thrown out); how NOVA's channel opens (quiet, or with the whole conversation); what is written under the map; the home as the home of a console.

Later the same day. Decided: the LEDs pushed out like the keys, without their halo; NOVA's channel holding the whole conversation, names aligned on one column, no tab on its window; the map text as a terminal readout, without a legend; each report a window with its tab. The home goes back with the words: it becomes NOVA's request, and the console fills up after it is accepted. Shown as a storyboard: the request, the case notes written as NOVA speaks, the reports attached as lines of text, the QUESTIONS and OXYGEN windows appearing when she names them. Done and to check: buttons with two opposite corners cut, the map readout in the words of a console.

## 2026-11-25-centre

Third freeze of the day; only the four boards that changed or are new (the others are as in `2026-11-25`). Changed with the words: the console's layout on a laptop, with NOVA's channel in the middle column from the start, the meters and under them the map (or the case, or the code) on its left, the reports on its right; before, NOVA stood on the left. Sent back: the closed report (the window's tab squeezed into one line) and the way the text arrives in the combined window effect. Open: what stays under the meters once NOVA has finished (the map, or the case notes); the closed report, in three drawings (a plain strip with cut corners, a line of text, the tab alone); how the text arrives in a window that has opened from a line (printed row by row, lit at once, written by a line of light).

## 2026-11-25-typed

Fourth freeze of the day; only the five boards that changed or are new. Decided: under the meters, once NOVA has finished, the map takes the place of the case notes (A); the closed report is a plain strip with cut corners (A), its + the same square as the − and at the same place, so the strip is 54 px tall; a window opens from a line and what is inside is typed in (D, corrected with the words: text typed letter by letter, a bar loading from left to right, the map coming up as a hologram). Changed with the words: the case notes hold one fact per line, with the name of each note on the left, and the window under the meters ends where NOVA's conversation ends, on any screen. Open: the top edge of NOVA's conversation once it has been scrolled, in three drawings (the text fades under the title, a line under the title, the title on a filled band). The images are still: the typed arrival and the hologram are seen in `mocks.html` with «Riguarda».

## 2026-11-25-game

Fifth freeze of the day; only the six boards that changed or are new. Everything decided so far is in the game: the console that fills up after NOVA's request is accepted, on a laptop and on a phone (the storyboard, now marked as done, with the request offered again when a case was left open). Decided: what scrolls under the title of a window fades out («vai con lo sfumato»). Open, asked on 2026-11-25: the console and its monitor drawn in pixel art; the reports column ending where NOVA's window ends (the gaps grow, or the open reports take the room); the map window when nothing is selected (as tall as its content, Life Support already selected, or the readout at the bottom with the model in the middle); the member's block at the top of a report (the ID and the file on the right, the file as a key, or a sheet of fields).

## 2026-11-25-pace

Sixth freeze of the day; only the nine boards that changed or are new. Decided, with the words: the console and its monitor stay as they are, not in pixel art; the reports column stays as it is, and the windows of the left column become as tall as what is in them («facciamo che anche i pannelli a sinistra hug content, così a destra i report non tocchiamo più e lasciamo così come sono oggi»); the map window fits its content and comes with Life Support selected; in an open report, who it is on the left, the ID and the way to the personnel file on the right. In the game since this freeze, asked for in words: the oxygen starts with the last line of NOVA's briefing; each case note is written when she has finished its line; the reports come one at a time and are named «REPORT 01: MIRA»; a window that changes place slides there; buttons are not typed; under the mouse the station model lies flat and the place under the pointer lights up; the code is typed in the display font; the page of the game no longer scrolls on a phone. Open: NOVA's pace (`02-pace`: its frames play the game itself, so in the image they are empty; open the board), a case left open when the page is opened again, the archive of the closed cases, the font of the long texts.

## 2026-11-25-title

Seventh freeze of the day; only the five boards that are new or changed. Corrected in the game, with the words: NOVA's conversation stands on the same ground as every other window (its body had a darker ground of its own, which ended under the title with a sharp edge and faded when the conversation was scrolled). Open, asked on 2026-11-25: the title MISSION CONTROL on the empty console, on one line or two, and how it leaves when the transmission is accepted; the title of the endings, kept smaller or dropped; the code at the end of the reports column and typed as a terminal line, or in NOVA's conversation. The font board gains the personnel file («Anche il test dei profili dei membri è col font sbagliato»). The new words (the endings, the name of the code, its button, the power-off dialog) are proposed in chat, not in the boards.

## 2026-11-26-cases

Only the fourteen boards that changed or are new. Decided, with the words: the endings without the big title, the case number in the tab of their window and then the outcome («io direi senza titolone [...] non scriverei nova, perché nova ci comunica solo da terminale» · «alla fine del gioco direi case k9-7uq8 e poi l'esito, quindi mission failed o altro»); a case left open as a strip above the new call («perfetto»); every text in the mono of the console. Sent back: the two ways the home title left («non mi piacciono gli effetti di uscita»), and the archive, which showed NEW GAME («è VIETATO») and is drawn again from his idea of the home. Taken further by his proposal: the code, now sent from NOVA's conversation beside NEW QUESTION. In the game since this freeze: the words of a console in place of the words of a game (POWER OFF CONSOLE, INCIDENT REPORT, CLOSE CASE, MISSION FAILED and MISSION SUCCESSFUL), with a check that fails on `game`, `player`, `quit`; the fonts loaded with the page, so no text is first seen in another one («c'è fout quando carico la pagina»); NOVA's first line no longer breaks inside «Kepler-9». Open: the empty console as the cases of the console (the one open and the one calling together, the archive apart), in three drawings; the home title with its lines closer, on one line or two; how it leaves, three fades played on the console itself; NOVA's pace, now played on the whole briefing; how a button comes; the code sent to NOVA, her answer, the windows going out and the file of the case arriving, with the red CODE key kept or dropped; what opens when an archived case is tapped. The frames that play the console itself (`04-titleout2`, `05-pace`) are empty in the images: open the boards.

## 2026-11-27

Only the two boards that are new. Decided, with the words: the station model drawn after the group's STATION MAP, with the hull and the two solar arrays (B), without the motion sensor squares («sì togliamo, usiamo con scafo e pennelli»); the hatches' touch area long along the wall and shallow into the rooms. In the game since this freeze: that model, and the browser tab `Mission Control // Kepler-9 Sabotage` («direi Mission Control // Kepler-9 Sabotage»). Open: on a phone, the model under a finger, after his two ideas: laid flat by the first tap, or turned with a swipe within its own motion, both back to swaying 4 seconds after the last touch. Its frames play the console itself, so in the image they are still: open the board and press «Guarda».

## 2026-11-27-touch

Only the board that changed. Decided, with the words: on a phone the first tap on the station model lays it flat and selects nothing, the next taps select, and 4 seconds after the last touch it goes back to swaying (A: «teniamo quella con tocco dai»; just before, the swipe had been chosen: «i think interactive is better, and you can move with the finger, but movement is limited to how the map usually swings»). In the game since this freeze. The frames play the console itself: open the board and press «Guarda».

## 2026-11-28-tabs

Only the eight boards that changed or are new. Decided, with the words, and in the game: NOVA writes in transmissions («B · A trasmissioni: l'attesa prima, il tempo di leggere dopo, io più o meno riesco a leggere mentre scrive.»); the title MISSION CONTROL always on two lines, smaller on a laptop («B · Sempre su due righe, riduci un po' su desktop però nel mock appare molto grande»); it leaves by fading, and it now leaves together with NOVA's window, which rises to its place in one movement («A · Dissolvenza, però la finestra che va su fa movimenti strani, e non è in sinergia col titolo che se ne va»: measured, the window got narrower on its way to the middle of the screen and rose again half a second later); buttons light up when they come («A · Si accende»). Also in the game, asked for in words: each case note is written a moment after NOVA has written the words it comes from, and the notes window grows only then; Mission Control's line offers SKIP BRIEFING while she writes; a red window keeps its tab and the names of its fields are red. Taken further: the empty console, where he chose the archive on a key of the bar and asked how to come back («però come ritorniamo alla schermata iniziale? proverei anche una finestra con due linguette»). Open: the way back from the archive (two keys, one key with the way back on the screen) or a window with two tabs; the code sent to NOVA, corrected with his words (the code in the terminal's font, the windows closing as they opened, backwards, the file of the case with one thing per line, the new call after the incident report has been opened, the OXYGEN window red when the oxygen has run out, the keys of the bar sharing the row without the red key); what opens when an archived case is tapped, now with the four reports of that case beside its file. The frames that play the console itself (`titleout2`, `pace`) are empty in the images: open the boards.

## 2026-11-28-files

Second freeze of the day; only the four boards that changed or are new, after his second round. Nothing new in the game: every board here is open. Drawn again with the words: the window with two tabs («risolvi quell'orrore della doppia linguetta»: before, two low bumps with a notch between them, the one not chosen under a dark rectangle that did not follow its shape, the names sitting on the line; now the usual window with one tab, wider and as tall as a name, cut in two by a slope, the half not chosen closed by a line, darker, its name dim); the closing of the windows at the end of a case («la chiusura non è coerente con l'apertura, che non fa tutti questi tagli per entrare, ma ha potenziale, però un po' scattoso»: what is written is deleted from the last letter to the first, then the empty window closes into the line of light it opened from; before, what was inside was wiped away in eight slices). New: the question before a code is sent, out of NOVA's conversation («stai buttando informazioni in spazi per cui non è progettato avere quelle info, es. send code 427? lì ci vedo un banner, un popup, sicuramente non testi dove ti pare e piace»), as a window over the screen or as a strip across its top, with the console's refusal of a code in the same place and no note beside SEND CODE; a case of the archive read inside one window («aprendo un caso dall'archivio, la finestra si espande, il titolo deve andarsene, quando chiudo, ritorna» · «non puoi accostare finestra rossa di missione fallita ai report della crew, stona, ed è sbilanciato il layout, devi trovare un altro modo»): the title goes out while the window rises, the four reports are lines inside the file that open in place, and the row opens under itself (A) or the file takes the place of the list (B). The sheet of a case whose time ran out says the outcome and the questions only («se time up ovvio che ossigeno 0»; the row of the code not sent is left out for the same reason, a choice of mine he can take back). The closing and the opening of an archived case are played by a button under their frames: in the images they are still.

## 2026-11-28-trapezoids

Third freeze of the day; only the two boards that changed. The window with two tabs drawn a third time, after his question («perché la doppia linguetta è disegnata così? non basta fare due trapezi adiacenti?»): two trapezoids side by side, the same shape twice, their slopes at 45 degrees as every cut corner, the left slope of the first starting from the left edge of the window; the one chosen open onto the body, the other closed by a line, darker, its name dim. The drawing before it (one tab cut in two by a slope, whose halves were not the same shape) stays in the last two frames of direction C of `inbox2`. The board of the archived case uses the same window, so its frames changed too. Nothing new in the game.

## 2026-11-28-gametabs

Fourth freeze of the day; only the three boards that changed or are new. The two tabs drawn a fourth time («le doppie linguette, non sono fatte come le normali linguette che abbiamo in gioco»). Measured, the tab of every window of the console stands 14 px above the edge of the window, has its corner cut by 12 px on the left and a slope at 45 degrees on the right, and its name is not inside it: it stands where a title stands, 10 px from the top and 16 from the left. The two drawings before were twice as tall, with the name inside and centred, and the trapezoids had a slope on the left too. New board `tabs2`, open: A, each tab is that tab with its measures, as wide as its name, the one not chosen dim (so low a tab can't be closed by a line: the line would run over the letters of its name); B, a variant of mine, the same shape as tall as a name, the names inside, the one not chosen closed by a line. The trapezoids and the tab cut by a slope stay at the end of direction C of `inbox2`. Nothing new in the game.
