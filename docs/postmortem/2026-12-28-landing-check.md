# Landing link verification

The shared Chrome session showed an unrelated page after clicking landing.
Reading the drawer state there returned a null element. The next snapshot
showed Bloodstack at `#top` with zero scroll offset, so this run could not
establish Back behavior. The automated navigation checks passed in their own
browser.

Lookup for “chrome-devtools-axi shared tab wrong page” found
`ext-playwright-tab-visibility`. That addresses visibility events. Here the
active URL changed between actions in a shared browser. No stored fix matched.
The check relied on shared tab selection. The cause of the switch is unknown.

In a named Chrome session at 390 px, choosing landing from BMOI focused
`#top` at scroll offset 0 and closed the drawer. Back restored `#bmoi` at
offset 16731. Use a separate session for multi-step history checks. No site
change was needed for this verification issue.

The public delivery check then flagged IP addresses in five indexed files.
Lookup for “privacy-gate ip_address public test fixtures” found
`local-privacy-reviewed-content-approvals`. All five matched public commit
`4ad4da0` byte for byte. The addresses were Vercel DNS targets, mocked DNS
answers and Blink rejection cases. Recording those exact paths and content
hashes for the IP category made the index check pass. Future edits require
fresh review. No DNS values or test cases changed.
