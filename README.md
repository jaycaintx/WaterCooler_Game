# The Water Cooler — deploy on Netlify

Seven small games for a recurring remote team meeting. One person opens a room,
reads the 4-character code out on the call, everyone else joins. No accounts, no
signups, no third-party services.

**Nothing to configure.** No API keys, no database to create, no environment
variables. Rooms are stored in Netlify Blobs, which is built into Netlify and
turns on by itself the moment the site deploys.

---

## Deploy it (about 5 minutes)

You need a free Netlify account and Node.js installed. Open a terminal in this
folder and run:

```bash
npm install
npx netlify-cli login      # opens a browser to authorize
npx netlify-cli deploy --prod
```

The first deploy asks a couple of questions — answer them like this:

- **What would you like to do?** → *Create & configure a new project*
- **Team** → whichever team you like
- **Project name** → anything (this becomes `your-name.netlify.app`)
- **Publish directory** → press Enter to accept `public`
- **Functions directory** → press Enter to accept `netlify/functions`

When it finishes it prints a **Website URL**. That's the game. Share it.

### Or deploy from GitHub instead

Push this folder to a GitHub repo, then in Netlify: **Add new site → Import an
existing project → GitHub**, pick the repo, and accept the defaults (they come
from `netlify.toml`). Every push redeploys.

> ⚠️ Do **not** use the drag-and-drop box at app.netlify.com/drop. That path
> skips `npm install`, so the serverless function has no dependencies and every
> room silently fails to save.

---

## Using it

1. Someone picks a game and clicks **Start a room**.
2. They read the 4-character code out loud, or click **copy invite link** and
   paste it in chat — that link drops people straight into the right room.
3. Everyone joins with their name. The board updates for the whole group about
   once a second.

Codes leave out the confusing characters (no O/0, no I/1), so reading them over
a call works.

---

## The seven games

| Game | Shape | Good for |
| --- | --- | --- |
| Pulse Check | One question, everyone answers, the spread appears | Warm-up, 3 min |
| Two Truths, Team Edition | Three statements each, the team hunts the lie | Getting to know people |
| Debate Roulette | Random topic, two volunteers, the room votes | Energy, low stakes |
| Crowd Trivia | Everyone writes a question, then everyone gets quizzed | Team lore |
| Story Chain | One line each until it goes somewhere strange | Pure play, 5 min |
| Prediction Market | Bet play money on real outcomes, settle in public | Ties to actual work |
| Empathy Draft | Rank a hard workplace scenario privately, then compare | The serious end |

The question banks, debate topics, and scenarios are plain arrays near the top
of `public/index.html` — add your own team's material there. Anything you add
shows up on the next deploy.

---

## How it works

```
public/index.html          the whole game — one file, no build step, no framework
netlify/functions/room.mjs the only backend: read and write one room
netlify.toml               publish dir, functions dir
package.json               one dependency, @netlify/blobs
```

Each room is one JSON blob keyed `game:CODE` — for example `pulse:K4MJ`.

- `GET /api/room?key=pulse:K4MJ` returns `{v, state}`
- `POST /api/room` with `{key, v, state}` saves it, but only if `v` still
  matches what the server has

That `v` is a version number, and it is what makes simultaneous play safe. If
two people tap in the same instant, the second write comes back `409`, and the
browser quietly refetches the newer board, replays the move on top of it, and
saves again. Nobody sees anything; nobody's answer gets dropped.

Browsers poll for changes every 1.2 seconds, and pause while the tab is in the
background.

## Housekeeping

Rooms live in Blobs until deleted. They are tiny (a few KB), so a weekly meeting
will not come close to the free tier. To wipe them out, delete the `watercooler`
blob store from the Netlify dashboard, or just leave them — old codes are
effectively unfindable.

There is no authentication. Anyone with the URL and a room code can join, so
treat it as public: fine for pineapple-on-pizza, not the place for anything
confidential.
