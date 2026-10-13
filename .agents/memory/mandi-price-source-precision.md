---
name: Mandi price source precision
description: Constraints of the official daily mandi price feed and how the UI should report its timestamps.
---

Use official data.gov.in AGMARKNET daily price records as reported. The feed provides an arrival date and min/max/modal prices, but not a report time-of-day. Keep the reported date distinct from the app's retrieval timestamp, and do not present predictions, estimates, or stale rows as current quotes.

**Why:** A retrieval timestamp is not the market's report time, and presenting daily data as intraday would overstate the source's precision.

**How to apply:** For mandi-price features, display only records inside the chosen freshness window, preserve the source date and location, and show the retrieval time separately.
