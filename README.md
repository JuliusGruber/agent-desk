# agent-desk

A live HTML page where a coding agent puts the decisions it needs from you.

Questions in a terminal are short and often hard to judge. On the desk, each
question comes with its background, a drawing, explained terms, and the options
side by side with pros, cons and a recommendation. You pick an option and send
it back to the agent, or ask for a clearer explanation.

## Status

Early prototype. It runs on your own computer, needs only Node.js, and works
with any agent that can run a command and is told when that command ends. It is
tested with Claude Code on Windows.

## How it works

1. The agent runs `node desk.mjs ask <id> <question.json>` in the background.
   This starts the desk server if it is not running yet.
2. The open page shows the question, without a reload.
3. Your click saves the answer, and the waiting command prints it and ends.
   That wakes the agent.
4. The agent does the work and runs `node desk.mjs done <id> "<outcome>"`. The
   question moves to the list of settled decisions.

If no agent is waiting, the answer is saved and the page says so. An agent can
pick it up later with `wait` or `list`.

## Files

| File | Content |
|---|---|
| `desk.mjs` | the server and the commands for the agent |
| `index.html` | the whole page: HTML, CSS and JavaScript, no build step |
| `example-question.json` | one question in the format the page expects |
| `.claude/skills/decision-desk/` | tells the agent how to ask a good question |
| `.claude/hooks/use-desk.mjs` | blocks the question dialog in the terminal and sends the agent to the desk |

## Try it

```
node desk.mjs ask example example-question.json
```

Open http://127.0.0.1:4747, pick an option and send it. The command prints your
answer and ends.

## Commands

| Command | Effect |
|---|---|
| `ask <id> <question.json>` | show the question, wait for the click, print the answer |
| `wait <id>` | wait again, or print an answer that is already saved |
| `done <id> "<outcome>"` | move the question to the settled decisions, and end a command that still waits for it |
| `list` | print all questions and answers |
| `serve` | run the server in the foreground |
| `stop` | stop the server |

To explain a question better, change its JSON file and run `ask` with the same
id again. This removes the earlier answer. An id that is settled, or used by
another project, is refused.

The server keeps running when the agent's session ends. It accepts connections
only from this computer. Questions and answers are JSON files in `~/.agent-desk`.
Set `AGENT_DESK_DIR` and `AGENT_DESK_PORT` to use another folder or port.

## Make the agent use it

This repository uses the desk for itself, with three parts: a rule in
`AGENTS.md` says when to ask on the desk, the skill says how, and the hook in
`.claude/settings.json` catches a forgotten rule. The hook cannot catch a
question that the agent writes as normal text.

## Data format

**`decisions/<id>.json`**, the question from the agent. See `example-question.json`.
The desk itself sets `status`, `createdAt`, `settledAt` and `outcome`.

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

**`answers/<id>.json`**, written when you click: `kind` (`answer` or `explain`),
`picks` (option keys), `note` and `at`.
