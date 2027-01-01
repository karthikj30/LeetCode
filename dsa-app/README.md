# DSA Easy

Learn data structures and algorithms in Python from zero, in easy English. A web app that also works on a phone and without internet.

- **Today and Plan:** 30 days, 2 hours a day, with a tick box for every step.
- **Learn:** 39 DSA topics and 21 Python chapters. Each topic goes: idea, animation, lesson, memory trick and flashcards, quiz, practice.
- **Watch:** 68 step-by-step animations. Every step shows a picture, one easy sentence and the Python line. You can type in your own numbers.
- **Practice:** all 417 LeetCode questions of the books, each with an easy explanation, its own animation and tests that run in the browser. A list of all 753 questions, 190 flashcards, 154 quiz questions, 4 self-tests.
- **Together:** two people sign in and connect with a code. They see each other's progress, answer each other's "I don't understand this", share notes and messages, and watch videos in a Google Meet call.
- **Books:** the four PDF books, with a reader.

The app works without an account; then the progress stays on the device. Only after signing in, the progress, the shared notes and the messages are saved online. There is no tracking.

## Run it

Start the small test server and open http://localhost:8123

```bash
npm install
```

```bash
node tests/serve.mjs 8123
```

## Switch on the login

The login switches itself on as soon as the site has the keys. On Vercel:

1. Install [Clerk](https://vercel.com/marketplace/clerk) from the Vercel Marketplace and connect it to this project.
2. Install [Neon](https://vercel.com/marketplace/neon) (the database) and connect it to this project.
3. Deploy again.

Vercel puts the keys into the project by itself (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`). Never write them into a file of this repo. The tables are made at the first visit. Without an own domain Clerk runs in its development mode: free, up to 100 accounts.

With an own domain, add the address of the Clerk login (`https://clerk.your-domain`) to `script-src` and `connect-src` in `vercel.json`.

**Google Meet.** The first call asks once for a Meet link and keeps it as the room for both. To let the app make the meetings by itself, Clerk needs own Google keys: make an OAuth client in the Google Cloud Console, switch on the Google Meet REST API, and put the client ID, the secret and the scope `https://www.googleapis.com/auth/meetings.space.created` into the Google connection in the Clerk Dashboard ([guide](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google)).

## Server addresses

All of them need a signed-in person, except `config`.

| Address | What it does |
|---|---|
| `GET /api/config` | Is the login switched on? |
| `GET /api/all` | Own progress, the partner's progress, and everything that is new |
| `POST /api/save` | Saves the own progress |
| `POST /api/profile` | Name and picture |
| `POST /api/create`, `join`, `newcode`, `leave` | The code for two people |
| `POST /api/put`, `drop` | Messages, answers, reactions, "not clear" marks, shared notes, "I am in the call" |
| `POST /api/meet`, `room` | The Google Meet room |
| `POST /api/erase` | Deletes everything that is saved online about this person |

## Check it

`tools/build_questions.py` builds the explanations and animations of the 417 questions from `tools/` and checks every solution with known answers and random numbers. `tests/check_animations.py` runs the Python code of the other 68 animations. `tests/check_app.cjs` opens the app in Chromium (needs Playwright), presses every kind of button and checks all screens, links, questions and offline use. `tests/check_api.mjs` calls every server address the right way and the wrong way. `tests/check_together.cjs` lets two people use the app at the same time.

```bash
tests/all.sh postgresql://postgres@127.0.0.1:5432/test
```

After adding or removing a file, write the offline list again:

```bash
python3 tests/make_files_list.py
```

## Where things are

| Folder | What |
|---|---|
| `public/js/viz` | The animations. Each one has its Python code with easy words for every line |
| `public/js` | `app.js` screens, `player.js` animation player, `question.js` and `auto.js` question animations, `practice.js`, `pair.js` the page Together, `together.js` login and saving online, `reader.js` books, `store.js` progress |
| `public/data` | Lessons, questions, plan, quiz |
| `public/books` | The four PDFs |
| `public/vendor` | PDF.js and Pyodide, not changed |
| `api`, `lib` | The server part |
| `tools` | Builds the 417 questions |

## Made by others

- [PDF.js](https://mozilla.github.io/pdf.js/) 6.5.438 by Mozilla, Apache License 2.0 (`public/vendor/pdfjs/LICENSE`)
- [Pyodide](https://pyodide.org) 314.0.8, Mozilla Public License 2.0 (`public/vendor/pyodide/LICENSE`). It contains Python from the Python Software Foundation
- [Atkinson Hyperlegible Next and Mono](https://www.brailleinstitute.org/freefont/) by the Braille Institute, SIL Open Font License 1.1 (`public/fonts/OFL.txt`)

The lessons name their sources. Question names belong to the sites that they link to.
