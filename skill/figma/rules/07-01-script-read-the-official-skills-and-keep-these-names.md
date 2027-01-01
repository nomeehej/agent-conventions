---
layer: full
readWhen: 공식 기본값과 부딪힐 때
---

# `use_figma` 전 공식 skill 읽기와 이 skill 이름, 구조의 우선 적용

`use_figma` 전에 공식 `figma-use`, `figma-generate-library`를 읽어 `skillNames`에 넘기되,
이름, variant 상한, 동시 쓰기처럼 부딪히면 이 스킬이 앞서고 Code Connect는 만들지 않습니다.

Plugin API 문법과 작업 단계는 공식 skill을 따릅니다.
아래 항목은 이 skill이 앞섭니다.
공식 skill에서도 파일에 이미 있는 규칙을 따르라고 합니다.

| 항목 | 공식 skill 기본 | 이 skill |
| --- | --- | --- |
| 부품 이름 | PascalCase `Button` | 코드 이름 kebab-case `button` |
| 내부 부품 | `_Parent/Sub` | `.select/option`. `_`는 문서용 부품 |
| 페이지 이름 | 맨 이름이나 이모지 | 채도 없는 기호 하나 |
| variant 상한 | 30개를 넘으면 나눔 | 축이 독립이면 한 set. 모양이 행렬을 깨면 나눕니다 |
| 여러 페이지 쓰기 | `figma-use`는 페이지마다 `use_figma`를 동시에 부름 | 쓰기는 한 번에 하나. 읽기만 동시에 부릅니다 |
| Code Connect | 라이브러리 전체 범위 | 범위 밖. Storybook design 링크가 코드와 잇습니다 |

- 변수 scope 지정, Web 코드 문법, primitive 별칭, 아이콘 `INSTANCE_SWAP`은 공식 skill과 같습니다.
- `use_figma`를 부를 때마다 `skillNames`에 읽은 공식 skill 이름(`figma-use,figma-generate-library`)을 넘깁니다.
  MCP 리소스로 읽었으면 `resource:`를 붙입니다. `skillNames`는 로깅 인자입니다.
- 쓰기 차례는 7.2가 정합니다.

참고: [Figma 도움말: MCP용 Figma skill](https://help.figma.com/hc/en-us/articles/39166810751895).

**Incorrect 1 (공식 skill의 기본 이름을 그대로 써서 파일 규칙과 어긋납니다):**

```markdown
페이지     Buttons
master     Button
보조 부품  _Button/Spinner
variant    Size=Medium, Style=Primary, State=Default
나눔       variant 135개라 Button Primary, Button Neutral, Button Danger로 나눔
```

**Correct 1 (Plugin API는 공식 skill대로 쓰고 이름은 이 파일 규칙을 따릅니다):**

```markdown
페이지     ❖ button
master     button, loading-button
보조 부품  .button/spinner
variant    Color=Primary, Variant=Fill, Size=Medium, State=Default
나눔       button은 축이 독립인 135개라 한 set, 폭이 다른 Loading만 loading-button
```
