# Anti-boredom Games by BOSSFLASH

Fifty small games on one white board. The page is the whole app. A computer, an Android phone, and an iPhone all open the same address. The code on the start screen is that address, so one scan works for both phones.

Scores stay in the browser on that device. They are not uploaded.

## Background

This is a free time-filler: short rounds, plain shapes, and no account. There is no store listing and no fee. Android does not get an APK, and iPhone does not get an App Store file. The phone keeps the page by adding it to the home screen.

Each person has one name and one code. The code is fixed for that name, so the same name shows the same code on the web, on Android, and on iPhone. A different name cannot use that code. Scores saved on one device stay on that device. A second device recognizes the person by the name and code, and then keeps its own scores.

The opening line is **Anti-boredom Games** by **BOSSFLASH**. It starts large, zooms to the top, and stays there on Start, Settings, and the high scores.

## Simple guide

1. Open `index.html` through a local web server, or open the published address.
2. Wait for the title to zoom to the top.
3. Type a name.
   - **New player** gives that name its permanent code.
   - **Has a code** accepts only the code that belongs to that name.
4. **Start (Right)** opens the list. **W** and **S** move. **Right** plays the highlighted game.
5. **Settings (T)** shows the keys and the high scores.
6. On a computer, the start screen shows **Scan**. Point an Android or iPhone camera at it. The phone opens this same game.

The board is white with a gray grid and a black frame. Pieces are boxes, circles, and triangles. A run continues until you fail. Finishing a board builds a new layout and keeps the score.

## Controls

Click the board first so the keys reach the game. On a phone, use the buttons under or beside the board.

| Key or button | What it does |
| --- | --- |
| **W** / **A** / **S** / **D** | Up, left, down, right |
| **Right** or **Enter** | Play the highlighted game, or confirm Start / Settings |
| **T** | Settings |
| **N** | Random game |
| **L** | Easy, Medium, or Hard. Each difficulty keeps its own best score |
| **R** | Retry the current game on a new layout |
| **M** | Sound on or off |
| **Esc** | Back |
| **Shift** (hold) | Blocks only: the piece falls slowly |
| **Space** (hold) | Blocks only: the piece drops fast |
| **Up** in Blocks | Rotate |

**Change** on Start or Settings switches the name. The code for a name does not change.

The top of a game shows the score and the best score **to beat**. When you pass it, the words turn green and say **beaten**. Dodge, Cycle, Lasers, Balance, Barrage, Rocks, Shrink, and Tag use the count-up clock as the score. Lights counts down: Easy 3:00, Medium 2:00, Hard 1:00. Yellow squares are safe to shut. Triangles are spikes. Circles are hazards unless the hint says to catch them.

On a narrow screen or a short landscape screen, the board takes about 70% and the buttons take about 30%. The scan code is hidden there so the board stays clear. Use a wider window, or the published page on a computer, when you need the code.

## Technical

Nothing is compiled. There is no framework and no database. The browser runs the files as they are.

| File | Role |
| --- | --- |
| `index.html` | The page, the phone buttons, the name form, and the scan code |
| `app.js` | The loop, the 50 games, names, codes, and high scores |
| `qr.js` | Builds the scan code. MIT license, Kazuhiko Arase |
| `manifest.webmanifest` | Home-screen name, icon, and start page |
| `sw.js` | Saves the files on the device after the page is opened over http or https |
| `icon-192.png`, `icon-512.png` | Home-screen icons |
| `README.md` | This guide |
| `DEPLOY.md` | Step-by-step publish instructions |
| `50 Mini Games.docx` | The same guide in Word |

`index.html` makes one canvas, 640 by 480. `app.js` draws every game on it. Each game is registered with `add(name, hint, setup, update, draw)`.

The loop in `boot`:

1. Clears the board and draws the grid.
2. Handles the title zoom, the name form, the list, Settings, or the current game.
3. Draws the picture and the black frame.
4. Asks the browser for the next frame.

High scores live in the browser's local storage under the person's name and code. The code is computed from the name, so it is the same on every device. The numbers themselves are not sent to a server. Clearing the site data on that device clears the scores.

The scan code is an SVG of the address in the address bar, without a hash. Android Camera and iPhone Camera both read it. It is not a separate Android file or a separate iPhone file.

The `?v=` on `app.js` in `index.html` makes the browser load a new copy after the script changes. If the page looks old, reload it once. If it is still old, reload again so the saved copy in `sw.js` can update.

| If you want to see… | Look for… |
| --- | --- |
| The grid | `function board` |
| How a game is added | `function add` |
| The title zoom | `drawIntro` and `drawBrand` |
| Names and codes | `codeForName`, `newPlayer`, `joinCode` |
| Saved scores | `readBest` and `writeBest` |
| Keys, list, and screens | `function boot` |

Snake is the pattern for the rest. Setup places the snake and the apple. Update moves one square and checks the wall, the body, and the apple. Draw paints green squares and a red circle. Blocks uses the same three steps, and also reads Shift, Space, and Up.

## Games

1. Snake — Steer. Eat apples.
2. Dodge — Avoid the falling blocks. Score is time.
3. Catch — Catch circles. Avoid squares.
4. Pong — Move the paddle. Your goals are the score.
5. Breakout — Clear the bricks. A new wall appears when the last brick is gone.
6. Maze — Reach the green exit. A new maze starts, and the score keeps going.
7. Frogger — Cross the road. Each crossing adds to the score.
8. Simon — Repeat the arrow sequence until you miss.
9. Flap — Tap up to flap.
10. Jumper — Jump and collect the coins. A new course starts when they are gone.
11. Sokoban — Push boxes onto the dots. The next puzzle starts when you finish one.
12. Chomp — Eat the dots. A new board starts when they are gone.
13. Blocks — Tetris. Shift falls slowly, Space drops fast, Up rotates.
14. Drive — Steer between the cars. Score is distance.
15. Blaster — Move. Shots fire upward.
16. Cave — Up and down through the gaps.
17. Cycle — Do not hit the trail. Score is time.
18. Sprint — Collect coins. Avoid spikes. More coins appear.
19. Smash — Touch the flashing blocks.
20. Fifteen — Arrows move the marked gap. A new shuffle starts when you solve one.
21. Merge — Combine tiles. The run ends only when no move is left.
22. Lasers — Dodge the beams. Score is time.
23. Blob — Eat smaller circles. Avoid bigger ones.
24. Keepup — Keep the ball in play.
25. Gaps — Tap up to jump the holes. Score is distance.
26. Tower — Tap up to drop the slab.
27. Match — Run to the matching color.
28. Orbit — Left and right spin. Up and down change the radius.
29. Mines — Open every safe cell. A new field starts when the board is clear.
30. Balance — Keep the ball on the beam. Score is time.
31. Barrage — Dodge the side shots. Score is time.
32. Flip — Up and down flip gravity. The door leads to a new room.
33. Rail — Stay on the path. The next path starts at the green cell.
34. Bomber — Leave a cell to drop a bomb. The exit leads to a new room.
35. Rocks — Left and right turn. Up thrusts. Score is time.
36. Sort — Drop each shape on its color.
37. Shapes — Catch circles only.
38. Shrink — Stay inside. Avoid the hunter. Score is time.
39. Tag — Do not get caught. Score is time.
40. Lights — Countdown. Easy 3:00, Medium 2:00, Hard 1:00. Shut the squares. Triangles and circles hurt.
41. Dance — Press the matching arrow.
42. Ice — Slide to the green cell. The next rink starts when you arrive.
43. Buttons — Step on every button. A new room starts when they are all on.
44. Paint — Paint every open tile. A new maze starts when the floor is covered.
45. Courier — Pick up the box and deliver it. More deliveries follow.
46. Kite — Collect coins. Avoid the chaser. More coins appear.
47. Rebound — Pocket the ball.
48. Memory — Replay the lit path. A new path starts when you finish one.
49. Gates — Enter the lit door.
50. Duel — Score on the top goal.

## Deployment

The step-by-step list is in [DEPLOY.md](DEPLOY.md). Short version: publish the folder as a normal website. The start-screen code then works for Android and iPhone, because both open that public address.

### Files to include

Keep these at the top of the zip or repository, not inside an extra folder:

- `index.html`
- `app.js`
- `qr.js`
- `sw.js`
- `manifest.webmanifest`
- `icon-192.png`
- `icon-512.png`
- `README.md`
- `DEPLOY.md`
- `50 Mini Games.docx`

Do not add a build step. Do not add an account file or a database.

### Run it on your computer

The scan code and the home-screen install need `http://` or `https://`. Opening the file directly (`file://`) is not enough.

**VS Code**

1. **File → Open Folder** and choose this folder.
2. Install the **Live Server** extension if you do not have it.
3. Right-click `index.html` → **Open with Live Server**.
4. Click the board so the keys reach the game.

**Python**

From this folder:

```text
python -m http.server 8765
```

Open `http://127.0.0.1:8765/`. That address is only your computer. A phone cannot open `127.0.0.1` on your machine. Use the published address below when you want the scan code to work on a phone.

### Put it on GitHub Pages

1. Zip the files so `index.html` is at the top of the zip.
2. Create a GitHub repository. Use **Add file → Upload files** and upload the zip contents, or push the folder with git.
3. In the repository, open **Settings → Pages**.
4. Set **Deploy from a branch**, branch **main**, folder **/ (root)**. Save.
5. Wait until Pages shows a green check. The site address looks like `https://your-name.github.io/your-repo/`.
6. Open that address on the computer. The start screen appears after the zoom.
7. The **Scan** code on that page is the Android and iPhone link. It is the same code for both.

### Add it to a phone

Scan **Scan** with the phone camera, then open the link.

**Android, Chrome**

1. Open the game address in Chrome.
2. Tap the menu.
3. Tap **Install app** or **Add to Home screen**.

**iPhone or iPad, Safari**

Apple does not allow a free file install the way some Android phones allow an APK. Safari can still keep the page.

1. Open the game address in Safari. Other iPhone browsers cannot add it to the home screen.
2. Tap Share.
3. Tap **Add to Home Screen**, then Add.

### After you change the game

1. Replace the files in the repository. Keep `index.html` at the root.
2. If `app.js` changed, raise the `?v=` number on the script tag in `index.html`, and use that same number in `sw.js`.
3. Raise the cache name in `sw.js` (`mini-games-v24` or the next number) so phones drop the old copy.
4. Reload the published page. If the old screen remains, reload once more.
