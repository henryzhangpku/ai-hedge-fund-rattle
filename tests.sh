#!/bin/sh
set -eu
ulimit -c 0
bin=$1
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
data=examples/fund.txt
ledger=$tmp/paper
reject() {
    if "$@" >"$tmp/out" 2>&1; then echo "unexpected success: $*" >&2; exit 1; fi
}
"$bin" backtest "$data" >"$tmp/report"
grep -Fq 'shares [396, -725] NAV 99804.84' "$tmp/report"
grep -Fq 'NAV 97532.59' "$tmp/report"
grep -Fq 'costs 659.41' "$tmp/report"
"$bin" preview "$data" "$ledger" >"$tmp/first"
printf 'no\n' | "$bin" paper "$data" "$ledger" >/dev/null
test ! -f "$ledger"
printf 'APPROVE\n' | "$bin" paper "$data" "$ledger" >/dev/null
"$bin" preview "$data" "$ledger" >"$tmp/next"
grep -q 'session 20260106' "$tmp/next"
# Same execution marks, completely different current opinions.
sed '/^day 20260106/,/^day 20260107/s/0.7 0.6 0.8 0.5 0.6/-1 -1 -1 -1 -1/' "$data" >"$tmp/edit"
"$bin" preview "$tmp/edit" "$ledger" >"$tmp/edited"
cmp "$tmp/next" "$tmp/edited"
"$bin" halt "$data" "$ledger"
reject "$bin" paper "$data" "$ledger"
"$bin" resume "$data" "$ledger"
for i in 1 2 3 4; do printf 'APPROVE\n' | "$bin" paper "$data" "$ledger" >/dev/null; done
"$bin" preview "$data" "$ledger" | grep -q 'No new session'
reject "$bin" preview "$tmp/edit" "$ledger"
sed 's/20260105 BEAT/20260106 BEAT/' "$data" >"$tmp/future"
reject "$bin" backtest "$tmp/future"
sed 's/AAA 105 /AAA 25 /' "$data" >"$tmp/crash"
"$bin" backtest "$tmp/crash" >"$tmp/stopped"
grep -q 'STOP liquidate' "$tmp/stopped"
test "$(grep -Fc 'shares [0, 0]' "$tmp/stopped")" = 4
# No API calls. Test the adapter against a local curl stand-in.
cat >"$tmp/curl" <<'MOCK'
#!/bin/sh
jq -e '.messages[0].content | length > 200' >/dev/null || exit 1
jq -nc '{choices:[{message:{content:({signal:"bearish",confidence:65,reasoning:"fixture"}|tojson)}}]}'
MOCK
chmod +x "$tmp/curl"
PATH="$tmp:$PATH" AIHF_KEY=test AIHF_MODEL=test AIHF_URL=test tools/analysts examples/snapshot.txt >"$tmp/votes" 2>"$tmp/log"
grep -q '^-0.65 -0.65 -0.65 -0.65 -0.65 ' "$tmp/votes"
echo "Integration checks passed"
awk 'BEGIN {for(m=1;m<=3;m++) for(d=1;d<=22;d++) print 20260000+m*100+d, 100+m+d%5,10000}' >"$tmp/bars"
"$bin" prepare examples/header.txt "$tmp/bars" AAA "$tmp/bars" >"$tmp/tape"
test "$(grep -c '^day ' "$tmp/tape")" = 6
awk '/^AAA/ { if ($3 != 10000 || $6 != 1 || $7 > 1e-9) exit 1 }' "$tmp/tape"
"$bin" backtest "$tmp/tape" | grep -q 'costs 0.00'
echo 'Market data checks passed'
cp examples/snapshot.txt "$tmp/20260105-AAA.txt"
PATH="$tmp:$PATH" AIHF_KEY=test AIHF_MODEL=test AIHF_URL=test tools/enrich "$data" "$tmp" >"$tmp/enriched" 2>"$tmp/log"
grep -q 'BEAT -0.65 -0.65 -0.65 -0.65 -0.65' "$tmp/enriched"
"$bin" backtest "$tmp/enriched" >"$tmp/report"
echo 'Analyst import passed'
cat >"$tmp/curl" <<'MOCK'
#!/bin/sh
printf '%s\n' '{"prices":[{"time":"2026-01-06","close":101,"volume":250},{"time":"2026-01-05","close":100,"volume":300}]}'
MOCK
PATH="$tmp:$PATH" FINANCIAL_DATASETS_API_KEY=test tools/prices AAA 2026-01-05 2026-01-06 >"$tmp/prices"
printf '20260105\t100\t300\n20260106\t101\t250\n' | cmp - "$tmp/prices"
echo 'Price adapter passed'
