---
layer: full
readWhen: 칸과 줄을 그릴 때
---

# 변경 기록을 `¶ Changelog` 한 곳으로 제한

master를 고치면 `¶ Changelog`의 `다음` 칸에 범위, 종류, 내용 한 줄을 더하고 부품 페이지에는 이력을 두지 않습니다.

부품별 이력은 Changelog에서 부품 이름으로 찾고 그림 차이는 Dev Mode의 버전 비교로 봅니다.
버전과 날짜는 릴리스 칸 제목에만 씁니다.

| 칸 | 쓰는 내용 |
| --- | --- |
| 범위 | 부품 이름. 글자에 그 ❖ 섹션 링크를 겁니다 |
| 종류 | `Breaking`, `Added`, `Fixed`, `Docs` |
| 내용 | 바뀐 내용 한 줄 |

- 코드 칸은 두지 않습니다. 코드를 고칠지는 개발이 정합니다.
- 줄과 칸은 ✱ utility의 Changelog 문서용 부품 인스턴스로 그립니다.
- 종류를 선택하는 기준은 6.1이 정합니다.

참고: [Figma 도움말: 업데이트 받기](https://help.figma.com/hc/en-us/articles/360039234193),
[Figma 도움말: 버전 기록](https://help.figma.com/hc/en-us/articles/360038006754).

**Incorrect 1 (부품 페이지마다 이력을 두고 Changelog는 비어 있습니다):**

```markdown
❖ select
  Section  select
    select
    _aside 이력       11-05 Disabled 추가, 11-12 Hover 테두리 바꿈

❖ date-picker
  Section  date-picker
    date-picker
    _aside 이력       11-06 Size 정리

¶ Changelog
  (비어 있음)
```

**Correct 1 (고친 것을 `다음` 칸에 한 줄씩 남기고 범위에 섹션 링크를 겁니다):**

```markdown
¶ Changelog
  다음
    select           Fixed   Hover 테두리를 border/hover로         범위 글자 → ❖ select 섹션
    loading-button   Added   제출 중 버튼 master                   범위 글자 → ❖ button 섹션
  DS 1.0.0  2026-11-06
    date-picker      Added   Size Small, Large
    select           Added   State Disabled 제안
```
