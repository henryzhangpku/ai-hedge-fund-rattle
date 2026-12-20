# AI Hedge Fund in Rattle

![A neon rattlesnake woven from market chart lines. Five AI analysts, four strategies, one replay.](docs/assets/cover.png)

An independent port of [Virat Singh’s AI Hedge Fund](https://github.com/virattt/ai-hedge-fund) to [Anthropic’s Rattle](https://github.com/anthropics/rattle). Backtest LLM trading strategies, inspect each simulated fill, and paper trade from the terminal. The demo runs offline with recorded votes. **No Python, API keys, or brokerage account required.**

**[Launch the free browser demo](https://henryzhangpku.github.io/ai-hedge-fund-rattle-demo/)** · [Offline replay](#try-the-replay) · [Run the CLI](#run-the-cli) · [Trace a trade](docs/first-trade.md) · [Explore Rattle](#explore-rattle) · [Full guide](docs/guide.md)

## Try the replay

**Five analysts weigh in. The portfolio wants 64.47% in one stock. Would you allow it?**

[Download the interactive backtest](https://github.com/henryzhangpku/ai-hedge-fund-rattle/raw/refs/heads/main/examples/replay.html) and open the saved HTML file in your browser. If GitHub shows source, select **Download raw file**. The file contains all 40 runs and works offline.

[![Five fictional trading sessions. With a 40% position cap the fund closes at $97,532.59 against a $103,000 benchmark. Download the interactive replay.](docs/assets/replay.png)](https://github.com/henryzhangpku/ai-hedge-fund-rattle/raw/refs/heads/main/examples/replay.html)

Switch the position cap from **40% to 20%**. On these five fictional sessions, maximum drawdown falls from 4.48% to 2.41%. Now turn off costs. Why does the ending balance change by a different amount than the trading costs you removed?

[Follow the arithmetic from votes to shares →](docs/first-trade.md)

## Run the CLI

With Rust 1.89+ and Make on macOS or Linux, run the same experiment from source.

```sh
git clone https://github.com/henryzhangpku/ai-hedge-fund-rattle.git
cd ai-hedge-fund-rattle
make demo
```

```text
return -2.47% | benchmark 3.00% | max drawdown 4.48% | annual vol 35.76% | costs 659.41
```

The [sample data](examples/fund.txt) uses two fictional stocks and $100,000 in simulated cash. Each decision uses the prior session’s signals. The next close sets the fill reference price.

| What you want to do | Where to start |
| --- | --- |
| Backtest your own market data | [Import daily prices and calculate risk factors](docs/guide.md#import-daily-prices-and-ai-opinions) |
| Ask five LLM analysts for opinions | [Read the prompts](prompts) and [score a snapshot](docs/guide.md#import-daily-prices-and-ai-opinions) |
| Approve a paper trade and replay the ledger | [Paper trading commands](docs/guide.md#daily-workflow) |
| Compare portfolio construction rules | [Edit strategy weights and limits](docs/guide.md#input-format) |

## How the AI trading strategies work

The five simulated analysts use prompts inspired by Buffett, Munger, Graham, Lynch and Druckenmiller. A separate earnings signal tracks post-earnings announcement drift (PEAD). The [portfolio engine](src/portfolio.rt) combines them in four ways.

| Strategy | Decision rule |
| --- | --- |
| Deep Value | Double Graham’s vote alongside Buffett and Munger. Hold long positions only. |
| Earnings Drift | Buy after a qualifying earnings beat or short after a miss. |
| Fundamental L/S | Use all five analysts. Split gross exposure equally between longs and shorts, or hold cash if one side is missing. |
| Inflections | Combine Lynch and Druckenmiller. Only Druckenmiller can initiate a short. |

The [execution engine](src/engine.rt) sizes whole-share orders, sells before buying, and models spread, commissions and market impact. [Inspect the first rebalance](docs/first-trade.md) to see how those rules interact.

## Explore Rattle

What does a four-day earnings window mean at the boundary? This function in [`src/policy.rt`](src/policy.rt) states the rule as an AnTT contract.

```text
#[total]
pub fn fresh(age: usize) -> bool
    ensures { result ≡ ltb age 5 }
{
    age < 5
}
```

Age four qualifies. Age five expires. [The Rattle walkthrough](docs/rattle.md) connects this contract to a leap-year test and explains the two build paths.

| Build | Status |
| --- | --- |
| `make test` · Rust compatibility | Unit and integration tests passed on macOS and Ubuntu. Requires jq for the adapter fixtures. |
| `make native-test` · [Native Rattle](docs/guide.md#native-rattle-build) | Linux x86-64 with AVX2. Native build, contract checks and tests passed on Ubuntu. |

Most modules use Rattle’s Rust dialect. The compatibility build removes contracts and tests the function bodies. No formal verification claim is made.

## Scope and credits

For research and education only. The CLI never sends real orders. The fictional results illustrate the mechanics of a backtest and offer no evidence of future returns. Optional analyst scoring uses a local model.

Adapted from [AI Hedge Fund 2.7.2](https://github.com/virattt/ai-hedge-fund/tree/4b9a91e472baa05fe7c6fed0804fee8370b2fdb0) under the [MIT license](LICENSE). This project is independent of Anthropic, the original authors, and the investors represented by the prompts. [See what differs from upstream](docs/guide.md#scope-and-attribution).

If you’re comparing strategies, **star this repo** to keep the replay handy. [Open an issue](https://github.com/henryzhangpku/ai-hedge-fund-rattle/issues/new) with a rule or edge case you’d like to test.

---

Part of [Awesome Rattle Finance](https://github.com/henryzhangpku/awesome-rattle-finance) · [Explore the free browser labs](https://henryzhangpku.github.io/awesome-rattle-finance/)
