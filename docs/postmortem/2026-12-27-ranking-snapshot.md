# Ranking capture stopped on a changed checkout

Chrome stopped before saving images when the checkout diverged from the live HTML at 18:39 EST. A concurrent domain update changed the canonical and social metadata. The original response matched 9074345 byte for byte.

A viewport-only capture then saved just 54 pixels of the first group and rejected the next group outside the viewport. Searches for “Playwright HTML mismatch deployed checkout” and “Clipped area is either empty or outside the resulting image” returned unrelated artwork and Maim guidance.

For this handoff, pin the served HTML and use full-page coordinates. At 18:40 EST the new domain matched dd46a66 byte for byte. Chrome confirmed all 18 index links in section order. Seven PNGs covered the opening and six groups of three sections at 1280 px wide. These checks cover the site at capture time only.
