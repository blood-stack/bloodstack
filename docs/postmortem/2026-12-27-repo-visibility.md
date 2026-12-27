# Repository visibility check

The GitHub wrapper rejected `repo view --json` with VALIDATION_ERROR. The incident lookup yielded no applicable fix. The wrapper prints visibility by default. Running `gh-axi repo view blood-stack/bloodstack-site` confirmed public visibility and main as the default branch. Use the default output for future checks.

## Release check

Git refused the rebase because the index contained unrelated staged changes. No matching incident was found. The fetched upstream was already an ancestor. A temporary index populated from HEAD let Git confirm main was up to date while preserving the staged changes.
