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
