# AI Hedge Fund in Rattle · Free interactive demo

[![AI Hedge Fund in Rattle](social.png)](https://henryzhangpku.github.io/ai-hedge-fund-rattle-demo/)

**[Run the backtest in your browser →](https://henryzhangpku.github.io/ai-hedge-fund-rattle-demo/)**

An independent browser demo adapted from [Virat Singh’s AI Hedge Fund](https://github.com/virattt/ai-hedge-fund) using [Anthropic’s Rattle language](https://github.com/anthropics/rattle). No installation, signup, data subscription or model API key.

Try a 20% position cap, remove one analyst or switch off trading costs. Follow the trades through five fictional sessions and export your results as CSV. Use **Share run** to send someone the same settings.

## How it works

The four strategies combine recorded analyst opinions and earnings surprises. [Inspect the sample tape](fund.txt). The browser runs a WebAssembly build of the engine’s Rust-compatible function bodies. Rattle contracts are omitted from this build. This repository contains the demo distribution. It makes no external calls to data or model providers.

## Credits

- [virattt/ai-hedge-fund](https://github.com/virattt/ai-hedge-fund) by Virat Singh inspired the analyst framework and supplied the original strategy and portfolio logic, adapted under the [MIT license](LICENSE).
- [anthropics/rattle](https://github.com/anthropics/rattle) by Anthropic provides the programming language and contract system used in the port.
- Independent port and browser demo by [Henry Zhang](https://github.com/henryzhangpku).

No affiliation or endorsement. For education only. The simulator places no real trades.

[Project source](https://github.com/henryzhangpku/ai-hedge-fund-rattle) · [Awesome Rattle Finance](https://github.com/henryzhangpku/awesome-rattle-finance) · [Explore more labs](https://henryzhangpku.github.io/awesome-rattle-finance/)
