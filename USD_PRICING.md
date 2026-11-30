# USD → VND source pricing

Telegram source intake, Telegram edits, original-text publishing and document suggestions accept USD amounts, US$/USD/$ prefixes, Vietnamese đô la, and USD/m². All published numeric prices use VND (million VND for total prices), retaining the period and per-m² basis. Deposits, transfer terms and internal fees stay outside the public rent parser.

Rates come from the free daily Currency API public USD feed (jsDelivr with Cloudflare Pages fallback). No API key, paid AI call or posting fee is required. Fetches have a five-second timeout per feed, share in-flight work and cache for one hour. Quotes over 72 hours old, invalid dates and implausible rates are rejected. A missing quote returns a retriable 503 rather than silently posting USD as VND. Daily reference rates can differ from a bank's retail rate.

Private `currencyConversion` stores rate, quote date, source URL and conversion timestamp alongside the unchanged original source. New posts and explicit price edits use the latest available quote; published VND prices do not fluctuate automatically. Public descriptions and sharing use converted VND values. The conversion rounds to whole VND; per-m² totals follow the existing area × unit-rate calculation.

Verification: `node tests/usd-pricing.mjs`, plus existing rent/transfer, sale/dual and source automation regressions. Tests replace external fetches; they do not send Telegram messages or publish records.
