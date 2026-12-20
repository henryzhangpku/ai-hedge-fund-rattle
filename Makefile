.PHONY: native compat test demo
native:
	bazel build //:aihf
compat:
	mkdir -p build
	for f in src/*.rt; do sed '/^#!\[dialect(.*)\]/d; /^#\[total\]/d; /^    ensures /d' "$$f" > "build/$$(basename "$$f" .rt).rs"; done
	rustc --edition 2024 -C overflow-checks=yes build/main.rs -o build/aihf
test: compat
	rustc --edition 2024 --test build/main.rs -o build/tests
	build/tests
	sh tests.sh build/aihf
demo: compat
	build/aihf backtest examples/fund.txt
.PHONY: native-test
native-test: native
	bazel test //:aihf_test
	sh tests.sh bazel-bin/aihf

.PHONY: web
web: compat
	cp web/browser.rs build/browser.rs
	printf '\nimpl Book { pub fn browser_summary(&self) -> String { format!("drawdown {:.2} costs {:.2}", self.worst * 100., self.costs) } }\n' >> build/engine.rs
	rustc --edition 2024 --target wasm32-unknown-unknown --crate-type cdylib -A dead_code -C opt-level=s -C strip=symbols -C overflow-checks=yes build/browser.rs -o web/public/engine.wasm
	cp docs/assets/social.png web/public/social.png
	cp examples/fund.txt web/public/fund.txt
	cp LICENSE web/public/LICENSE
