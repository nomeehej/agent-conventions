---
layer: full
readWhen: 섹션에 레이어를 놓을 때
---

# 감싸는 frame 없이 섹션 바로 아래 master 배치

master는 감싸는 frame 없이 섹션 바로 아래에 두고 이름 글자를 따로 그리지 않습니다.

감싸는 frame이 있으면 레이어 목록을 한 단계 더 펼쳐야 합니다.
섹션 바로 아래에서 master를 찾는 검사도 깨집니다.
섹션 안 레이어는 레이어 목록 위에서부터 아래 차례로 둡니다.

| 차례 | 레이어 | 내용 |
| --- | --- | --- |
| 1 | master | set이나 단독 component. 본 부품이 먼저 |
| 2 | 보조 master | `.select/option`처럼 다른 master 안에서만 쓰는 부품 |
| 3 | `_labels / <이름>` | 행렬 이름표와 선 |
| 4 | `_note / dated` | 노트가 있을 때만 |
| 5 | `_header` | 묶음 이름, 부품 이름, 코드 경로, Storybook 경로와 story 수 |

master 이름 글자는 따로 두지 않습니다.
Figma가 섹션 바로 아래 master 위에 이름을 그려 주므로 같은 자리에 두면 겹쳐 보입니다.

**Incorrect 1 (master를 frame으로 감싸고 이름 글자와 이름표를 직접 그립니다):**

```markdown
❖ select
  Section  select
    Frame  select block
      Text   select
      select
      Frame  labels
        Text  Size
        Text  State
```

**Correct 1 (master가 섹션 바로 아래 맨 위에 있고 문서용 레이어가 차례로 뒤따릅니다):**

```markdown
❖ select
  Section  select
    select                 Size × Value × State
    .select/option
    _labels / select       _Matrix 인스턴스
    _header                component/ui, select, src/component/ui/select/select.tsx,
                           component/ui/select, story 6
```
