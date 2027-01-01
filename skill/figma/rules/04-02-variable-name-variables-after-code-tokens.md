---
layer: full
readWhen: 변수를 만들거나 바꿀 때
---

# 변수의 역할 경로 이름, scope, Web 코드 문법

semantic 변수는 역할 경로(`text/`)로 짓고 값은 모든 모드의 primitive 별칭, scope는 쓰임새만,
Web 코드 문법은 코드의 `var(--app-…)` 이름 그대로입니다.

semantic 변수 이름은 쓰임새를 첫 마디로 둔 역할 경로입니다.
경로는 `text/`, `border/`, `bg/`, `fill/`, `icon/`, `action/`, `effect/`, `chart/`입니다.
값은 primitive 변수의 별칭이고 semantic 컬렉션에 모드가 여럿이면 모든 모드에 별칭을 겁니다.
`ALL_SCOPES`로 두지 않습니다.
Web 코드 문법에는 코드에 있는 토큰 이름을 적고 Figma 이름에서 지어내지 않습니다.

| 경로 | scope |
| --- | --- |
| `text/` | `TEXT_FILL` |
| `border/` | `STROKE_COLOR` |
| `bg/`, `fill/` | `FRAME_FILL`, `SHAPE_FILL` |
| `icon/` | `SHAPE_FILL` |
| `action/` | 그 변수가 쓰이는 곳만. `FRAME_FILL`, `SHAPE_FILL`, `TEXT_FILL`, `STROKE_COLOR` 가운데 선택합니다 |
| `effect/` | `EFFECT_COLOR` |
| `chart/` | 그 변수가 쓰이는 곳만. `SHAPE_FILL`, `STROKE_COLOR`, `TEXT_FILL` 가운데 선택합니다 |
| primitive | 비웁니다. publish에서도 숨깁니다 |

Figma 문서에서는 줄임말보다 온전한 낱말을 권합니다.
다만 `bg/`는 짧은 경로를 쓰기로 한 우리 선택입니다.

참고: [Figma 도움말: 변수 만들기와 관리](https://help.figma.com/hc/en-us/articles/15145852043927),
[Figma 도움말: 토큰, 변수, 스타일](https://help.figma.com/hc/en-us/articles/18490793776023).

**Incorrect 1 (값을 직접 넣고 scope와 Web 코드 문법을 비워 둡니다):**

```js
const colors = await figma.variables.getLocalVariableCollectionsAsync();
const color = colors.find((collection) => collection.name === "color");
const surface = figma.variables.createVariable("Surface White", color, "COLOR");

surface.setValueForMode(color.defaultModeId, {r: 1, g: 1, b: 1, a: 1});
```

**Correct 1 (역할 경로, primitive 별칭, scope, 코드 토큰 이름을 함께 답니다):**

```js
const colors = await figma.variables.getLocalVariableCollectionsAsync();
const color = colors.find((collection) => collection.name === "color");
const variables = await figma.variables.getLocalVariablesAsync("COLOR");
const white = variables.find((variable) => variable.name === "common/white");
const surface = figma.variables.createVariable("bg/surface", color, "COLOR");

for (const mode of color.modes) {
	surface.setValueForMode(mode.modeId, figma.variables.createVariableAlias(white));
}

surface.scopes = ["FRAME_FILL", "SHAPE_FILL"];
surface.setVariableCodeSyntax("WEB", "var(--app-color-surface)");
```
