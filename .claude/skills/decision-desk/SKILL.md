---
name: decision-desk
description: Ask the user for a decision on the decision desk, a live local page that explains it. Use when you need a decision or an approval from the user, when the user clicked an answer or says "check the desk", or when the AskUserQuestion dialog was blocked.
---

# Decision desk

The user decides on a page, not in the terminal. The page exists because short
questions with unexplained terms are hard to judge, so the explanation is the
work here, not the form. Run all commands from the repository root.

## Ask

1. Write the question as JSON in your scratchpad folder, never in the
   repository, which is public. `example-question.json` shows every field, and
   "Data format" in `README.md` explains them. Set `project` to the name of the
   project. Done when it passes every point under "A good question".
2. Run `node desk.mjs ask <id> <file>` with `run_in_background: true`. The
   command ends when the user clicks, and that wakes you. Use a short id that
   names the topic, like `storage-format`. One question per decision.
3. Tell the user in one line what is being asked, with the link
   http://127.0.0.1:4747. Continue with work that does not depend on the answer,
   or end your turn.

## When the command ends

Read its output:

- `"kind": "answer"`: `picks` holds the chosen option keys and `note` the user's
  own words. If the note contradicts the pick, the note wins. Do the work, then
  run `node desk.mjs done <id> "<outcome>"` with one sentence on what was done.
- `"kind": "explain"`: the explanation failed. Read the note, rewrite it with
  simpler words, a concrete example and a better picture, and run `ask` again
  with the same id.
- `"kind": "settled"`: the question was closed with `done`. Nothing to do.
- An error: the server stopped. Run `node desk.mjs wait <id>` in the background.

If the user answers in the terminal instead, that counts. Run `done` with the
answer in the outcome.

On "check the desk", or when an earlier session may have left questions, run
`node desk.mjs list` and handle the open ones of this project.

## A good question

A reader who has not seen the code or this conversation can decide from the page
alone:

- **Question**: one short sentence that names the choice.
- **Background**: the situation in two to four plain sentences.
- **Why**: what makes this the user's call and not yours.
- **Picture**: an SVG that shows how the options differ in effect. Give it a
  `viewBox`, dark text and shapes for a white background, and text of 17 or more
  at a width of 960. Check that no label is wider than its box.
- **Terms**: every technical word on the page, explained in one sentence.
- **Options**: two to four real ones. Say what happens to the user with each,
  and give each at least one honest disadvantage.
- **Recommendation**: one option, and the reason that decides it.

If an option changes files outside the repository, publishes, deletes or costs
money, say exactly that in its `what`: the click is the approval for it.
