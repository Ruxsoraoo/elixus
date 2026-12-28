# Nexilixis

**Every sector of the pharmaceutical industry, connected.**

Nexilixis (nexus + elixir) is a pharmaceutical knowledge platform. It follows a medicine from research to the pharmacy shelf and shows how each process depends on the others, with the document that carries every link.

## Version 1

- **Lifecycle map**: 13 processes in 5 phases (Discover, Develop, Approve and monitor, Deliver and sell, End of life) and 71 rated links. Click a process to see what it affects and what affects it, plus the full connection matrix.
- **Process pages**: steps, GxP, official rules, key documents, dependencies both ways, library items and a quiz.
- **New process: In silico discovery (docking & AI)**: virtual screening, co-folding models, FDA–EMA good AI practice principles, the rentosertib case.
- **Problems from practice** (phase 2): 10 real problems traced across the map with fixes, plus a FEFO self-check for pharmacies.
- **New process: End of life (disposal & environment)**: expired stock, household returns, environmental and animal welfare rules.
- **History and problems today** on every process page, plus a [History](#history) timeline of 20 turning points.
- **Documents index**: every document, where it is produced and which links it carries.
- **Search** across processes, steps, documents, rules, links and the library (press `/` to focus it).
- Library, Learn (progress saved in the browser), Practice (impact checker, scenarios) and About.

Out of scope for now: accounts, the Uzbekistan regulatory layer, AI features.

## Run it

It is a static site with no build step. Open `index.html` in a browser, or serve the folder:

```
python3 -m http.server 8000
```

## Publish on GitHub Pages

Settings → Pages → Source: *Deploy from a branch* → Branch: `main`, folder `/ (root)`. The site appears at `https://<user>.github.io/elixus/`.

## Edit the content

All content lives in `js/data.js`:

| Key | What it holds |
|---|---|
| `stages` | Processes: `[id, name, short description]`, in lifecycle order |
| `phases` | Which phase each process belongs to |
| `content` | Per process: plain summary, steps, GxP, documents, rules, quiz (and optional facts, case study, history: past events and today's problems) |
| `links` | `[from, to, strength 1–3, effect, carried by (document)]` |
| `library` | `[type, title, source, [process ids], GxP, URL]` |
| `paths` | Learning paths and modules |
| `problems` | Problems from practice: title, story, path of process ids, fixes, documents, tool |
| `fefo` | FEFO self-check questions and the tip shown for a "No" |

Separate several carrier documents in a link with commas; each one becomes its own entry in the documents index.

## Status

Content is a first draft for review and is not regulatory advice. Link strengths are expert judgement, to be tested on public cases. Figures in the In silico discovery page come from a December 2026 SWOT analysis and should be checked against the original sources before quoting.
