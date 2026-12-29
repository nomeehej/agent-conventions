- 옮긴 절: `Data and API`를 줄째 이동. 옛 판 35줄 모두 새 판에 한 번씩
- 사실 대조 명령

```bash
tmp=$(mktemp -d)
cp docs/design/coupon-list.md "$tmp/before.md"
pattern='`[^`]+`|\[[^]]+\]\([^)]+\)|[0-9]+:[0-9]+|[A-Z]{3}-[0-9]{3}|[0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9,]+(건|개|열|줄)'
grep -oE "$pattern" "$tmp/before.md" | sort -u > "$tmp/old.txt"
grep -oE "$pattern" docs/design/coupon-list.md | sort -u > "$tmp/new.txt"
comm -23 "$tmp/old.txt" "$tmp/new.txt"
```

- 빠진 사실: 없음
