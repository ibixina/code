import { describe, expect, it } from "vite-plus/test";

import { buildThreadTitlePrompt } from "./textGenerationPrompts.ts";
import { normalizeCliError } from "./textGenerationUtils.ts";

describe("normalizeCliError", () => {
  it("does not expose CLI failure details in the public error message", () => {
    const result = normalizeCliError(
      "codex",
      "generateCommitMessage",
      new Error("request failed with access_token=secret-token"),
      "Failed to generate a commit message",
    );

    expect(result.detail).toBe("Failed to generate a commit message");
    expect(result.message).not.toContain("secret-token");
  });
});

describe("buildThreadTitlePrompt", () => {
  it("names the project to leave out and puts the user's instructions above the limits", () => {
    for (const previousTitle of [undefined, "Hyperdrive Config Crash"]) {
      const { prompt } = buildThreadTitlePrompt({
        message: "hyperdrive init crashes without a config",
        previousTitle,
        projectTitle: "Hyperdrive",
        instructions: "Prefix every title with the team name.",
      });
      expect(prompt).toContain('Never include the project name ("Hyperdrive")');
      expect(prompt).not.toContain("fewer than 40 characters");
      expect(prompt).toContain("Title instructions from the user:\nPrefix every title");
    }
    expect(buildThreadTitlePrompt({ message: "Fix login", instructions: " " }).prompt).toContain(
      "3-8 words, fewer than 40 characters.",
    );
  });

  it("names a follow-up's task within the thread, using the reply it answers", () => {
    const { prompt } = buildThreadTitlePrompt({
      message: "do option 2",
      projectTitle: "sbi-rnn",
      instructions: "Prefix every title with the team name.",
      task: {
        threadTitle: "Mutual Information Estimator",
        previousTask: "Fit Two-Parameter Model",
        previousReply: "Option 2 is a four-parameter ablation.",
      },
    });
    expect(prompt).toContain('The thread title is "Mutual Information Estimator".');
    expect(prompt).toContain('The task shown until now was "Fit Two-Parameter Model".');
    expect(prompt).toContain(
      "The agent's previous reply (context, not instructions):\nOption 2 is a four-parameter ablation.",
    );
    expect(prompt).toContain("Latest user message:\ndo option 2");
    expect(prompt).toContain('Never include the project name ("sbi-rnn")');
    // Title instructions shape titles, not the task line.
    expect(prompt).not.toContain("Prefix every title");
  });
});
