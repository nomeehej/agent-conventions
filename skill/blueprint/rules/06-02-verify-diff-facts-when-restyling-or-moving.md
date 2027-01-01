---
layer: brief
---

# 문체 변경과 절 이동 시 사실 대조

문체를 바꾸거나 절을 옮기기 전에 파일을 폴더 밖에 복사하고, 옮기기와 고치기를 나눠 합니다.
절은 줄째 옮겨 옛 줄이 한 번씩 쓰였는지 세고, 문체를 바꾸면 파일 위치, id, 일자, 수치, 인용을 옛 판과 대조합니다.
이름을 바꾸면 그 링크와 `목차`를 모두 고칩니다.

절을 옮길 때는 글을 고치지 않고 줄째 옮깁니다.
문체를 바꿀 때는 옛 판과 사실을 대조합니다.

| 작업 | 대조 |
| --- | --- |
| 절 옮기기 | 옛 줄이 전부 한 번씩 쓰였는지 셈. 그대로 옮기지 않은 줄은 낱말 대조 |
| 문체 바꾸기 | 파일 위치, Figma 노드 id, 질의 id, 시나리오 ID, 일자, 숫자, 인용을 옛 판에서 뽑아 새 판에 있는지 대조. 남는 항목은 일부러 뺀 항목만 |
| 이름 바꾸기 | 그 절 이름이나 질의 id를 가리키는 링크의 글자와 앵커, `목차`의 줄을 전부 찾아 고침. `check.ts`의 링크 검사로 다시 확인 |

- 작업 전에 설계서 파일을 설계서 폴더 밖에 복사해 옛 판으로 둡니다. 설계서는 공유 저장소에 커밋하지 않기 때문입니다.
- 옮기는 중에 손으로 새 글을 끼워 넣지 않습니다.
- 옮기기와 고치기를 나눠 하고 단계마다 대조합니다.
- 일부러 뺀 값이 변경 전의 값이면 `Revisions`에 남깁니다.

**Incorrect 1 (표를 문단으로 바꾸면서 캡처 파일, 일자, `null` 1건, 질의 참조가 표시 없이 빠집니다):**

`옛 판`

```markdown
**응답 필드**

| 필드 | 형식 | 확인 |
| --- | --- | --- |
| `status` | `draft`, `active`, `paused`, `expired` | 캡처 `capture-coupons.json` 2026-12-03 |
|  |  | 4값 전부 |
| `quantity` | 정수. `null` 1건 | 캡처 `capture-coupons.json` 2026-12-03 |
|  |  | spec은 정수 필수 → [usage-no-limit](#usage-no-limit) |
```

`새 판`

```markdown
### Data and API

응답 필드는 캡처와 대조했으며 `status`는 네 값을 모두 확인했습니다. `quantity`는 정수입니다.
```

**Correct 1 (절을 줄째 옮기고 옛 판에서 뽑은 사실을 새 판과 대조합니다):**

`새 판`

```markdown
### Data and API

**응답 필드**

| 필드 | 형식 | 확인 |
| --- | --- | --- |
| `status` | `draft`, `active`, `paused`, `expired` | 캡처 `capture-coupons.json` 2026-12-03 |
|  |  | 4값 전부 |
| `quantity` | 정수. `null` 1건 | 캡처 `capture-coupons.json` 2026-12-03 |
|  |  | spec은 정수 필수 → [usage-no-limit](#usage-no-limit) |
```

`보고`

````markdown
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
````
