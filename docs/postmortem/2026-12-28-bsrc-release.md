# bsrc release checks

Vercel CLI 59.1.3 rejected the upload inspection flag `--dry-run` before any upload.
The memory search for "Vercel CLI unknown option --dry-run" returned npm option ownership.
This command calls Vercel directly. Its deploy help lists `--dry` for the file inventory.
Check that only the static output and routing configuration appear before deploying.

The project still reports no Git link. The Git namespace probe rejected the CLI's team scope.
The connection attempt also failed, so verify the direct production release against Git.

The dry inspection counted 17 site files and vercel.json. Vercel excluded local metadata.
Production reached Ready at `1441485`. The live HTML and catalog.js matched Git byte for byte.
Chrome loaded #bsrc and toggled the counts twice at 320 and 1440 px. Automatic deployment remains unconnected.
