# Reading a trading rule in Anthropic’s Rattle

[Home](../README.md) · [Native setup](guide.md#native-rattle-build) · [Rattle language guide](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/docs/GUIDE.md)

Start with [policy.rt](../src/policy.rt). It contains three functions written in plain Rattle. Each states a small, testable rule as a postcondition in AnTT.

| Function | Accepted input | Excluded input |
| --- | --- | --- |
| `fresh` | Earnings age 0 through 4 calendar days | Day 5 onward |
| `timely` | Filing lag 0 through 44 days | Day 45 onward |
| `may_short` | Model indices 4 and 5 | Every other index |

In `ensures { result ≡ ltb age 5 }`, the expression `ltb age 5` is a Boolean less-than test. The contract asks the checker to establish that the returned Boolean agrees with it for every valid age. The [proof configuration](../proofs/Lib.antt) selects the standard automatic tactic.

## Follow a leap day

1. [The input reader](../src/input.rt) converts calendar dates to ordinal days. Its boundary test supplies a February 28, 2024 filing.
2. February 29 counts. March 3 is day four, so the miss still contributes −1. March 4 is day five. A duplicate announcement for the same quarter cannot restart the clock.
3. [Portfolio construction](../src/portfolio.rt) can turn a qualifying miss into a short. [The simulator](../src/engine.rt) uses the preceding session’s signal at the following close.

Run `make test` and look for `filing_boundaries`. The compatibility path uses rustc on generated copies of the source with Rattle annotations removed. It exercises concrete dates. It cannot prove that every age behaves correctly.

## What a native check can cover

[Build the pinned compiler and run the native tests](guide.md#native-rattle-build). The native path requests proof checks through Bazel. These checks are pending. Even successful proofs of the three contracts would leave separate questions about input accuracy, date conversion, portfolio accounting, and whether a strategy makes money.

Most of the application uses [Rattle’s Rust dialect](https://github.com/anthropics/rattle/blob/3237c1496bb7566637d2bacf51c67d8c984d4e56/rattle/tests/dialect/README.md). To read the code in execution order, start at [main.rt](../src/main.rt), then follow [input.rt](../src/input.rt), [portfolio.rt](../src/portfolio.rt) and [engine.rt](../src/engine.rt). [market.rt](../src/market.rt) handles historical price preparation.
