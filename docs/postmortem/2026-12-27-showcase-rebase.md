# Showcase verification changes after rebase

A routine rebase before push replayed the two topic commits and omitted eight files changed only in the unpublished merge. A byte comparison of the touch check stopped release. No incomplete revision was pushed.

The lookup for “git rebase merge commit loses resolution changes rebase-merges” returned a fetch-before-ancestry case. The upstream was already current. The privacy cache fix was unrelated. The pre-rebase commit remained available through Git history. Compare its tree with the rebased tree, recover only the missing paths and rerun verification.

The eight-path binary diff applied cleanly. Both the index and working tree matched the entire pre-rebase tree before these notes were added. The two changed checks also matched the reviewed worker files byte for byte. Keep review changes in an ordinary commit so a linear rebase retains them.
