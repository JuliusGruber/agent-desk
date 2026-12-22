# Agent Instructions

Guidance for AI coding agents working in this repository.

## Project

A live HTML page on which a coding agent asks its user for decisions and
explains them. `index.html` is the whole page, in plain HTML, CSS and
JavaScript with no build step and no tests. It runs as a Claude artifact and
uses the `db` and `comments` capabilities. `README.md` describes the setup and
the data format: update it when the format changes.

This repository is public. Never commit the link or id of a real desk, or real
questions and answers.

Text from the database goes into the page as text, never as markup.

## Git Workflow

This repository follows a continuous commit-and-push workflow:

- **Commit every change as soon as it is complete.** Don't batch unrelated
  changes together or let finished work sit uncommitted — each logical change
  gets its own commit with a clear, descriptive message.
- **Push immediately after every commit.** The remote is the source of truth;
  local work should never be more than one commit ahead of it.
