# Catalog focus check

A supplemental Chrome check stopped at the first project on a 390 px screen. The browser reached #bullet and focused the element with ID bullet. The assertion expected an ID with a leading hash. This left the other 27 destinations unchecked on the first run.

Searches for “Chrome fragment hash activeElement id” and “browser assertion expected value” returned verified fixes for PDF dialog focus and toolbar measurement. Neither applies to this plain anchor. The URL assertion passed before the ID comparison failed.

The check now strips the leading hash before comparing the link fragment with the focused ID. Chrome verified all 28 targets at 390 and 1440 px over the tailnet, including two actions on each new demo. No site fix was needed.
