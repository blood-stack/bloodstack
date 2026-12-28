# Brightwick release copy

A local clone into /tmp stopped before push with “Invalid cross-device link” while linking Git objects. The original commit and staged work remain intact. Check a copy without hard links before publishing.

Searching “git clone Invalid cross-device link” found local-git-index-same-filesystem-publish. The filesystem boundary applies to object links too. Git objects and /tmp had different device IDs. Cloning with --no-hardlinks reproduced the intended commit ca490b3, and rebase and push succeeded. The staged diff checksum stayed unchanged. Use copies across filesystems.
