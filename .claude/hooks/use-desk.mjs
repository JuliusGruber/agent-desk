// PreToolUse hook on AskUserQuestion: sends the agent to the decision desk instead.
console.log(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    permissionDecision: 'deny',
    permissionDecisionReason: 'Questions to the user go on the decision desk. Load the decision-desk skill and ask there. If the desk itself fails, tell the user so and ask as normal text.',
  },
}));
