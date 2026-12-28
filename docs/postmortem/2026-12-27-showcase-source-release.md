# Source release on an orphan branch

Git refused to remove nine staged paths while preparing a source snapshot for a project link. The candidate tree stayed unchanged. No original files or branches were lost and no unreviewed material was uploaded.

An orphan checkout has no parent commit. Git sees every indexed path as a new addition and protects it from removal. The prior incident lookup about whitespace checks and the scanner cache fix do not apply.

Using `git rm --cached` excluded only the reviewed paths and retained their working copies. The tree matched the reviewed tree ID. All 91 source files matched the tested archive byte for byte. The staged diff check and the full privacy check passed. Compare the tree this way for future source snapshots.
