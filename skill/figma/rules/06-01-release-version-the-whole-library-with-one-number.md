---
layer: brief
---

# 라이브러리 전체의 단일 버전 번호

버전은 라이브러리에 `DS 1.1.0` 하나이며 가장 큰 변경을 따라 `Breaking`(삭제, 개명)은 major, `Added`는 minor,
`Fixed`(모양)는 patch입니다.
`Docs`만이면 번호를 받지 않습니다.

부품마다 번호를 두지 않습니다.
Figma publish는 파일 하나를 한 번에 올리고 라이브러리에는 번호를 적는 칸이 없기 때문입니다.

릴리스 번호는 그 릴리스 줄 가운데 가장 큰 변경 종류를 따릅니다.

| 종류 | 변경 | 1.0.0에서 |
| --- | --- | --- |
| `Breaking` | 부품, 속성, 값을 지우거나 이름을 바꿈. 쓰던 인스턴스가 깨지거나 값이 풀림 | 2.0.0 |
| `Added` | 새 부품, 속성, 값. 쓰던 화면은 그대로 | 1.1.0 |
| `Fixed` | 모양만 바꿈. 색, 간격, 글꼴, 아이콘 | 1.0.1 |
| `Docs` | Read me, 예시, 노트 | 그대로 |

`Docs`만 든 `다음` 칸은 publish할 것이 없어 번호를 받지 않고 열어 둡니다.
그 칸에 다음 `Breaking`, `Added`, `Fixed` 줄이 생겨 번호를 받을 때 `Docs` 줄도 함께 실립니다.
표기는 `DS 1.1.0`입니다. `v`나 가운뎃점을 붙이지 않습니다.

참고: [Figma 도움말: 라이브러리 publish](https://help.figma.com/hc/en-us/articles/360025508373),
[Figma 도움말: 버전 기록](https://help.figma.com/hc/en-us/articles/360038006754).

**Incorrect 1 (부품마다 번호를 달아 어느 번호끼리 맞는지 알 수 없습니다):**

```markdown
❖ button        button v1.2
❖ select        select 1.0.3
❖ order-table   order-table 2.1 (button 1.1, select 1.0.2 기준)
```

**Correct 1 (릴리스 하나에 번호 하나를 붙이고 가장 큰 종류로 번호를 정합니다):**

```markdown
DS 1.0.0 → DS 1.1.0  2026-11-20
  loading-button  Added  새 master
  select          Fixed  Hover 테두리 border/hover
  ¶ Read me       Docs   노트 쓰는 법 문단
```
