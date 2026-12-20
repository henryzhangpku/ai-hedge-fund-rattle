# CLI and data reference

[Back to AI Hedge Fund in Rattle](../README.md) · [Trace the first trade](first-trade.md)

A daily backtesting and paper trading CLI based on
[AI Hedge Fund 2.7.2](https://github.com/virattt/ai-hedge-fund/tree/4b9a91e472baa05fe7c6fed0804fee8370b2fdb0).
For education and research. It has no broker connection and places no real trades.

The engine, accounting, file parsing and ledger are in `src/*.rt`. Most modules use
[Rattle's Rust dialect](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tests/dialect/README.md).
`policy.rt` uses plain Rattle and AnTT contracts for the filing window and short permissions.
Optional shell adapters use curl and jq. No Python is required.

## Run on macOS or Linux

With Rust 1.89+ (edition 2024), Make, a POSIX shell and jq for the mock tests, run

```sh
make test
make demo
build/aihf preview examples/fund.txt practice.ledger
build/aihf paper examples/fund.txt practice.ledger
```

This compatibility build strips the dialect markers and contracts into temporary Rust
sources under `build/` and compiles the same function bodies with overflow checks.
It tests behavior only. The five fictional sessions start at $100,000 and finish at
$97,532.59 with $659.41 in modeled costs. No keys or network calls are involved.

## Native Rattle build

The compatibility tests pass on macOS and Ubuntu. Native compilation, contract checks and tests also passed on Ubuntu x86-64.
Follow [Rattle's toolchain instructions](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/README.md)
on Linux x86-64 with AVX2, 32 GiB RAM, gcc, Rustup and Bazelisk installed as bazel.
The compiler bootstrap can take several hours. Run from this directory.

```sh
git clone https://github.com/anthropics/rattle .rattle
git -C .rattle checkout 3237c1496bb7566637d2bacf51c67d8c984d4e56
(cd .rattle/antt && rustup target add x86_64-unknown-linux-musl)
(cd .rattle/rattle && ./bootstrap.sh)
make native-test
bazel-bin/aihf backtest examples/fund.txt
```

The Bazel module expects the Rattle checkout at `.rattle`. The native target requests
the default proof checks. No formal correctness or safety claim is made.

## Daily workflow

Start with [the example](../examples/fund.txt). Each completed session supplies closing
prices and information for the next session. The first day establishes the baseline.
The next close determines execution prices and equity. The previous session supplies
the signal, factor model, liquidity and volatility. Supply only data known by each cutoff.
A rebalance occurs every N supplied sessions, starting on the second. Targets are
rounded toward zero to whole shares. Sells precede buys. The no-trade band skips
small adds. Trims, flips and closes remain eligible. Market impact uses the square
root of participation. A drawdown stop liquidates regardless of the volume cap
and stays in cash. Risk limits apply to targets. Partial fills, costs and rounding
can make realized weights differ.

- `backtest DATA` prints the complete replay, including convictions, normalized
  weights, clamps, orders, fills, NAV and benchmark. Volatility and zero-rate Sharpe
  use 252 sessions per year. Redirect stdout to save a report.
- `preview DATA LEDGER` shows the next unrecorded day. `paper DATA LEDGER` records
  exactly one session when you type `APPROVE`. Repeat for each new completed day.
- `halt DATA LEDGER` and `resume DATA LEDGER` pause and resume the paper fund.
  The lock serializes commands, including while an approval prompt is open.
  Cancel the prompt before halting. The data argument is unused for these two commands.

Use a separate ledger per fund and append new days to the data file. The program
replays and compares the entire approved prefix, then replaces the ledger via a
synced temporary file. Preserve historical lines, the mandate and the build used
for a given ledger. Formatting changes may invalidate replay. A stale `.tmp` after
a crash blocks further writes until inspected. Back up the ledger separately.
This local replay check cannot detect a clean truncation or coordinated data edits.

## Input format

Whitespace separates fields. Blank lines and whole-line comments beginning with
`#` are ignored. Dates are YYYYMMDD. Fractions use 0.10 for 10%.

```text
fund capital interval deepValue earningsDrift fundamentalLS inflections
risk position gross net sector beta volatility halve stop advFraction clip|scale
cost halfSpreadBps commissionPerShare impactCoefficient minimumAddFraction
day date benchmarkClose annualBenchmarkVol
TICKER close ADV dailyVol sectorId beta annualResidualVol period filed surprise Buffett Munger Graham Lynch Druckenmiller
```

Use the same sorted, unique tickers on every day. Sector 0 means unknown, 1–255
identify sectors. Use `- - -` for no new earnings or supply an 8-K report period,
filing date and BEAT, MISS or MEET. The engine ignores duplicates for the same
period after the earliest qualifying filing, drops lags of 45 days or more and
uses surprises through age four calendar days. Each analyst vote is signed confidence
from -1 to 1. Zero votes neutral and `-` abstains.

The four strategy weights are relative capital shares. Deep Value doubles Graham's
vote alongside Buffett and Munger. Earnings Drift trades earnings surprises.
Fundamental L/S uses all five investor views and goes flat without both sides.
Inflections combines Lynch and Druckenmiller. Only Druckenmiller and earnings drift
can initiate shorts. Each strategy targets unit gross before blending.

Position and gross limits must be positive. Zero disables any other numeric risk
limit. The engine applies position, net, sector, beta, volatility, drawdown halving
and gross caps in order. `clip` caps names individually and reduces the heavier
side for net exposure. `scale` preserves proportions. No removed capital is redistributed.

## Import daily prices and AI opinions

`prepare` accepts aligned files with three whitespace-separated columns per row,
`YYYYMMDD close volume`, oldest first, without headers. Provide at least 61 rows.
The first 60 are warmup. Each output session uses trailing 20-day average volume
and daily log-return volatility plus a 60-return benchmark regression, adjusted
beta and annualized residual volatility. The generated tape starts with unknown
sectors, no filings and abstentions. Add those observations before expecting trades.

```sh
build/aihf prepare examples/header.txt benchmark.tsv AAA aaa.tsv BBB bbb.tsv > daily.txt
```

For a local CSV with Date, Close and Volume headers, run `tools/prices aaa.csv > aaa.tsv`. Supply one file per symbol and one for the benchmark. Use YYYY-MM-DD or YYYYMMDD dates and plain decimal numbers without thousands separators. The importer accepts simple comma-separated columns and sorts by date.

The [browser demo](https://henryzhangpku.github.io/ai-hedge-fund-rattle-demo/) and `make demo` use bundled data. Neither requires external data, a model, or API credentials.

For optional fresh analyst opinions, run a local chat completions server at `http://127.0.0.1:11434/v1/chat/completions`. Set `AIHF_PORT` for another port and export `AIHF_MODEL` with the name of an installed model. Each snapshot goes to that local server in five requests. Use point-in-time data.

```sh
mkdir -p snapshots
cp examples/snapshot.txt snapshots/20260105-AAA.txt
tools/enrich examples/fund.txt snapshots > scored.txt 2> reasoning.log
build/aihf backtest scored.txt
```

Only matching YYYYMMDD-TICKER.txt files trigger requests. Missing snapshots leave
the row unchanged. Failed or invalid model responses abstain. Keep the scored
file for repeatable replay. `tools/analysts examples/snapshot.txt` scores one file.

## Scope and attribution

The upstream MIT license covers the adapted strategies and five prompts. The
personas are fictional approximations with no endorsement. This port replaces the
interactive TUI and YAML builder with files and commands. It omits intraday
scheduling, adaptive scorecards, automatic fundamentals and filing retrieval,
provider-specific SDKs, wallet payments and the upstream hash-chained ledger format.
The adapters have been tested with fixtures only. The research compiler is a preview.

## Browser build

Install the Rust target with `rustup target add wasm32-unknown-unknown`, then run `make web`. Serve `web/public` over HTTP. This directory is the complete standalone distribution. It includes the demo tape, compiled WebAssembly, MIT attribution, images and static page assets. The browser build uses the compatibility mode with no contracts. Its only inputs are bounded numeric controls. Share links store those controls in the URL fragment. The CSV export is generated locally.

Run `node web/check.mjs` after building to compare the WebAssembly calculations against the CLI.
