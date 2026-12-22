// PreToolUse hook on AskUserQuestion: sends the agent to Agent Desk instead.
console.log(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'PreToolUse',
    permissionDecision: 'deny',
    permissionDecisionReason: 'Questions to the user go on Agent Desk. Load the agent-desk skill and ask there. If the desk itself fails, tell the user so and ask as normal text.',
  },
}));
