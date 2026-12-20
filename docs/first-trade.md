# From five analyst votes to 396 shares

[Home](../README.md) · [Sample input](../examples/fund.txt) · [Execution code](../src/engine.rt)

On January 5, the [fictional tape](../examples/fund.txt) gives AAA positive votes from all five investors and an earnings beat. BBB gets negative votes and a miss. The fund starts with $100,000. No shares change hands until the January 6 close.

## Where 64.47% comes from

Each strategy gets a quarter of the capital. These are its weights before the fund applies risk limits.

| Strategy | AAA | BBB | Why |
| --- | ---: | ---: | --- |
| Deep Value | 100% | 0% | AAA is the only eligible long. |
| Earnings Drift | 50% | −50% | A beat and a miss have equal conviction. |
| Fundamental L/S | 50% | −50% | One name qualifies on each side. |
| Inflections | 57.89% | −42.11% | AAA scores 0.55. BBB’s eligible short score is −0.40. |

For Inflections, Lynch votes −0.60 on BBB and Druckenmiller votes −0.80. Both count in the average, but only Druckenmiller can supply negative short evidence. The short score is −0.80 divided by two. Had Lynch abstained, the score would be −0.80. [Read the blending rule](../src/portfolio.rt).

Averaging the four rows gives **64.47% AAA and −35.53% BBB**. The position cap cuts AAA to 40%. The unused allocation stays in cash.

## From targets to fills

At the next close, AAA trades at $101. The engine truncates $40,000 divided by $101 to **396 shares**. BBB trades at $49. The engine sells 725 BBB shares short first, then buys AAA. The modeled fill prices are approximately $48.84 and $101.18.

The fund finishes that session with $95,333.84 cash. Add the long position and subtract the short liability to get $99,804.84 in net asset value.

## Why removing costs changes more than one line

With the 40% cap, the final NAV is $97,532.59 and modeled costs total $659.41. Adding those costs back gives $98,192.00. Rerunning with zero costs gives **$98,184.00**.

That $8 difference comes from the path the fund takes. Each rebalance uses the current equity, so earlier costs can change later whole-share orders. A cost-free run can hold different quantities. On January 7 the cost-free run shorts 757 BBB shares versus 755 with costs. Compare the two in the [offline replay](../examples/replay.html).

To reproduce both runs from the repository root after `make demo`, use

```sh
sed 's/^cost .*/cost 0 0 0 0.005/' examples/fund.txt > build/free.txt
build/aihf backtest examples/fund.txt
build/aihf backtest build/free.txt
```

The minimum trade threshold stays at 0.5%. Only the spread, commission and impact coefficient change. Regenerate all 40 scenarios with `node tools/replay.mjs` after building the CLI. Node is optional for the rest of the project.
