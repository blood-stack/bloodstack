# Bloodstack redesign brief

The [showcase brief](../prompts/bloodstack-showcase.md) covers the full project inventory, improvements to all nine existing demos and checks for the expanded navigation. The saved text matched the brief and opened in Neovim. The new task launched in a verified Kitty tab and paused during discovery for a recap.

The site is unchanged. The next step is to reconcile the projects against the live index before writing tests. The Vercel project serves the previous site revision and has no Git connection.

## Project ranking handoff

Updated the [ranking prompt](blood-project-ranking-webai-diagnostic.md) for the 18 projects at dd46a66. The public page matched the checked HTML, and Chrome confirmed the section order. The local upload folder contains the prompt, one source summary and seven site captures. Recreate the attachments for a new snapshot. No site order changed.

## Lowercase brightwick

Bloodstack uses lowercase brightwick throughout the showcase. All 20 tests passed. Chrome confirmed the rendered link and heading at 320 and 1920 pixels. Verify the deployed page after publishing.

## Open links in new tabs

All 99 showcase links open in new tabs. The original tab keeps its position and restores focus to the closed drawer button on mobile. The Chrome popup check failed before the change and passed afterward. All 23 unit tests, nine demo interactions and three index layouts passed. Vercel still declined the Git connection. Verify the direct deployment against the pushed files.
