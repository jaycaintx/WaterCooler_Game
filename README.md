# Water Cooler — deploy on Netlify

Six small games for a recurring remote team meeting. One person opens a room,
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

## Test it locally first (free)

Deploys cost credits; local testing costs nothing. Do your fiddling here and
deploy once when it's right.

**Option A - the real thing.** Runs your actual serverless function, exactly as
Netlify will:

```bash
npx netlify-cli dev
```

**Option B - no Netlify login needed.** A tiny stand-in server included in this
project:

```bash
npm run dev
```

Either way, open the address it prints (`localhost:8888` for A, `localhost:8899`
for B) in **several browser windows** and join the same room code from each one.
That is a full multiplayer rehearsal on one laptop.

Two things to know about Option B: rooms are held in memory and vanish when you
stop the server, and `dev-server.mjs` is a copy of the real function's logic - if
you ever edit `netlify/functions/room.mjs`, use Option A instead so you're
testing the genuine article.

Use ordinary windows rather than tabs of the same window, since a backgrounded
tab deliberately stops polling.

---

## Using it

1. Someone picks a game and clicks **Start a room**.
2. They read the 4-character code out loud, or click **copy invite link** and
   paste it in chat — that link drops people straight into the right room.
3. Everyone joins with their name. The board updates for the whole group within
   about a second while answers are landing, easing off while people talk.

In **Pulse Check**, whoever started the room runs it: only they see Reveal and
Next question. Everyone else just answers. After three questions a room map
appears, showing which pairs keep picking the same answer.

**Favorite Things** works the same way. The host picks a category — vacation,
food, best thing under $50, or Dealer's choice, where everyone names their own
subject — and everyone types a one-line favorite. The host then shuffles the
speaking order and runs a shared countdown, one turn each at 60, 90, 120 or 180
seconds, with Pause and +30 seconds to hand. Every screen in the room shows the
same clock, read from the server's time rather than each laptop's, so nobody
sees a different number.

Codes leave out the confusing characters (no O/0, no I/1), so reading them over
a call works.

---

## The six games

| Game | Shape | Good for |
| --- | --- | --- |
| Pulse Check | One question, everyone answers, the spread appears | Warm-up, 3 min |
| Two Truths, Team Edition | Three statements each, the team hunts the lie | Getting to know people |
| Debate Roulette | Random topic, two volunteers, the room votes | Energy, low stakes |
| Crowd Trivia | Everyone writes a question, then everyone gets quizzed | Team lore |
| Empathy Draft | Rank a hard workplace scenario privately, then compare | The serious end |
| Favorite Things | Everyone names a favorite, then shares it on a timer | Keeping a round on time |

The question banks, debate topics, favorite-thing categories, and scenarios are
plain arrays near the top
of `public/index.html` — add your own team's material there. Anything you add
shows up on the next deploy.

---

## How it works

```
public/index.html          the whole game — one file, no build step, no framework
netlify/functions/room.mjs the only backend: read and write one room
dev-server.mjs             local stand-in for the above, for testing offline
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

Browsers poll on a sliding scale: every 0.9s while the board is moving, 2.5s
after twelve quiet seconds, 6s once nothing has happened for forty-five. Any
move resets it to fast, a backgrounded tab stops polling entirely, and returning
to the tab fetches immediately. That roughly halves the request volume of a
meeting versus polling at a fixed rate.

## Housekeeping

Rooms live in Blobs until deleted. They are tiny (a few KB). To wipe them out,
delete the `watercooler` blob store from the Netlify dashboard, or just leave
them — old codes are effectively unfindable.

**On Netlify's free plan** (300 credits a month, a hard cap — the site pauses
rather than billing you): seven groups meeting weekly for 30 minutes comes to
roughly 85 credits of gameplay. The line item that catches people out is
**deploys, at 15 credits each** — twenty pushes spends the whole allowance
before anyone plays. Test locally, commit in batches, and watch the usage meter
in the Netlify dashboard.

There is no authentication. Anyone with the URL and a room code can join, so
treat it as public: fine for pineapple-on-pizza, not the place for anything
confidential.
