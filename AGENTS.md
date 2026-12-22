# Agent Instructions

Guidance for AI coding agents working in this repository.

## Project

A live HTML page on which a coding agent asks its user for decisions and
explains them. `index.html` is the whole page, in plain HTML, CSS and
JavaScript. `desk.mjs` is the local server and the agent's commands, in plain
Node.js without dependencies. There is no build step and there are no tests.
`README.md` describes the commands and the data format: update it when they
change.

To try a change, set `AGENT_DESK_DIR` and `AGENT_DESK_PORT` to a temporary
folder and another port, so that the user's real desk stays untouched.

This repository is public. Never commit real questions and answers.

Text from a question goes into the page as text, never as markup. The server
listens only on 127.0.0.1 and checks the `Host` and `Origin` headers: keep both.

## Asking the user

Whenever you need a decision or an approval from the user, ask on the decision
desk: load the `decision-desk` skill. This includes questions you would write as
normal text at the end of a reply.

## Git Workflow

This repository follows a continuous commit-and-push workflow:

- **Commit every change as soon as it is complete.** Don't batch unrelated
  changes together or let finished work sit uncommitted — each logical change
  gets its own commit with a clear, descriptive message.
- **Push immediately after every commit.** The remote is the source of truth;
  local work should never be more than one commit ahead of it.
