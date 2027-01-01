# DSA Easy

Learn data structures and algorithms in Python from zero, in easy English. A web app that also works on a phone and without internet.

- **Today and Plan:** 30 days, 2 hours a day, with a tick box for every step.
- **Learn:** 39 DSA topics and 21 Python chapters. Each topic goes: idea, animation, lesson, memory trick and flashcards, quiz, practice.
- **Watch:** 68 step-by-step animations. Every step shows a picture, one easy sentence and the Python line. You can type in your own numbers.
- **Practice:** 45 questions that you solve in the browser with real Python and tests, a list of all 729 questions, 190 flashcards, 154 quiz questions, 4 self-tests.
- **Books:** the four PDF books, with a reader.

Progress stays on the device. There is no account, no server and no tracking.

## Run it

There is nothing to build. Start the small test server and open http://localhost:8123

```bash
python3 tests/serve.py 8123
```

## Check it

`tests/check_animations.py` runs the Python code of every animation with random numbers and compares lines, variables and answers with the animation. `tests/check_app.js` opens the app in Chromium (needs Playwright) and checks all screens, links, animations, the 45 questions, the examples and offline use.

```bash
tests/all.sh
```

After adding or removing a file, write the offline list again:

```bash
python3 tests/make_files_list.py
```

## Where things are

| Folder | What |
|---|---|
| `js/viz` | The animations. Each one has its Python code with easy words for every line |
| `js` | `app.js` screens, `player.js` animation player, `practice.js`, `reader.js` books, `store.js` progress |
| `data` | Lessons, questions, plan, quiz |
| `books` | The four PDFs |
| `vendor` | PDF.js and Pyodide, not changed |

## Made by others

- [PDF.js](https://mozilla.github.io/pdf.js/) 6.5.438 by Mozilla, Apache License 2.0 (`vendor/pdfjs/LICENSE`)
- [Pyodide](https://pyodide.org) 314.0.8, Mozilla Public License 2.0 (`vendor/pyodide/LICENSE`). It contains Python from the Python Software Foundation
- [Atkinson Hyperlegible Next and Mono](https://www.brailleinstitute.org/freefont/) by the Braille Institute, SIL Open Font License 1.1 (`fonts/OFL.txt`)

The lessons name their sources. Question names belong to the sites that they link to.
