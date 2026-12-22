# agent-desk

A live HTML page where a coding agent puts the decisions it needs from you.

Questions in a terminal are short and often hard to judge. On the desk, each
question comes with its background, a drawing, explained terms, and the options
side by side with pros, cons and a recommendation. You pick an option and send
it back to the agent, or ask for a clearer explanation.

## Status

Early prototype. It runs as a [Claude](https://claude.ai) artifact and is used
from Claude Code. New questions appear on the open page without a reload.
Sending an answer back to the agent has not been tested yet.

## How it works

1. The agent writes a question to the page's database, in `decisions/<id>`.
2. The open page shows it.
3. Your click saves the answer in `answers/<id>` and sends it to the agent's
   session as an artifact comment.
4. The agent does the work and sets the question to `done`. It moves to the list
   of settled decisions, with the outcome.

## Files

| File | Content |
|---|---|
| `index.html` | the whole page: HTML, CSS and JavaScript, no build step |
| `example-question.json` | one question in the format the page expects |

## Set up

You need Claude Code with access to Claude artifacts. Ask it to:

1. Publish `index.html` as a new artifact.
2. Declare these capabilities for it:

   ```json
   {
     "db": { "rules": [{ "path": "", "read": "admin", "write": "admin" }] },
     "comments": {}
   }
   ```

3. Watch the artifact, so that your answers wake the session.
4. Write `example-question.json` to `decisions/example` to try it.

Opened as a local file, the page has no database and shows only a notice.

## Data format

**`decisions/<id>`**, written by the agent. See `example-question.json`.

| Field | Meaning |
|---|---|
| `project`, `question`, `background`, `why` | plain text |
| `status` | `open` or `done` |
| `createdAt`, `settledAt` | ISO timestamps |
| `picture`, `pictureAlt` | an SVG as a string, shown as an image, and its text alternative |
| `terms` | list of `term` and `meaning` |
| `options` | list of `key`, `label`, `what`, `pros`, `cons`, and optionally `picture` and `pictureAlt` |
| `recommended`, `recommendWhy` | the `key` of the recommended option, and the reason |
| `multi` | `true` if several options can be picked |
| `outcome` | what was done, once the question is `done` |

**`answers/<id>`**, written by the page: `kind` (`answer` or `explain`),
`picks` (option keys), `note` and `at`.
