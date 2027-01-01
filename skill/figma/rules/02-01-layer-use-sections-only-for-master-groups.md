---
layer: brief
---

# 섹션 용도를 개발에 넘기는 master 묶음으로 제한

섹션은 개발에 넘기는 master 묶음에만 쓰고 예시, 목차, 안내, 토큰 견본은 frame에 둡니다.
❖ 페이지에는 섹션 하나와 `examples` frame만 둡니다.

Ready for dev는 섹션, frame, 컴포넌트에 표시할 수 있습니다.
이 skill은 섹션 단위로 표시하기로 정했습니다.
그래서 섹션이면 개발에 넘길 대상으로 보입니다.

| 놓는 대상 | 틀 | 이름 |
| --- | --- | --- |
| master와 그 이름표, 노트, `_header` | 섹션. ❖ 페이지마다 하나 | 부품 이름. `select` |
| story 조합 예시 | frame | `examples`. 합친 코드 부품은 `examples/<부품>` |
| 목차 카드, 안내, 토큰 견본 | frame | 내용을 나타내는 이름 |

❖ 페이지 바로 아래에는 그 섹션과 예시 frame만 둡니다.
master가 없는 섹션은 만들지 않습니다.

참고: [Figma 도움말: 섹션](https://help.figma.com/hc/en-us/articles/9771500257687),
[Figma 도움말: Dev Mode 상태](https://help.figma.com/hc/en-us/articles/26781702258583).

**Incorrect 1 (예시와 안내까지 섹션으로 만들어 개발에 넘길 대상처럼 보입니다):**

```markdown
❖ select
  Section  select
    select
  Section  examples
    OpenWithManyOptions
  Section  사용법
    선택 상자 쓰는 법
```

**Correct 1 (master 묶음만 섹션이고 예시는 frame입니다):**

```markdown
❖ select
  Section  select
    select
    .select/option
    _labels / select
    _header
  Frame    examples
    _header
    OpenWithManyOptions
    _captions
```
