---
layer: full
readWhen: 반투명 칠을 다룰 때
---

# master 색, 간격, 모서리, 글자, 효과의 변수와 스타일 연결

색, 간격, 모서리는 변수, 글자와 효과는 스타일에 묶고 색은 semantic `color` 변수만 씁니다.
토큰에 없는 간격, 모서리는 숫자로 둡니다.

primitive 컬렉션은 semantic 변수의 별칭 원본으로만 두고 master에 직접 묶지 않습니다.

| 값 | 묶는 곳 |
| --- | --- |
| 칠하기, 테두리 색 | semantic 색 변수 |
| 간격, 안쪽 여백, 모서리 | 수 변수. 토큰에 없는 값(15, 21)은 숫자 그대로 둡니다 |
| 글자 | 글자 스타일. 글꼴과 굵기는 스타일 안의 변수 |
| 그림자, 링 | 효과 스타일 |
| 토큰이 되는 반투명 칠 | 알파가 든 색 변수 |
| 그때그때의 반투명 칠 | 색 칸 레이어의 레이어 투명도 |

변수에 묶인 칠하기는 칠하기 투명도가 그려지지 않고 변수 값의 알파만 씁니다.
변수 이름과 scope는 4.2가 정합니다.

참고: [Figma 도움말: 변수, 컬렉션, 모드](https://help.figma.com/hc/en-us/articles/14506821864087),
[Figma 도움말: 토큰, 변수, 스타일](https://help.figma.com/hc/en-us/articles/18490793776023).

**Incorrect 1 (색, 모서리, 글자 크기를 값으로 직접 넣습니다):**

```js
const box = variant.findOne((node) => node.name === "Box");
const value = variant.findOne((node) => node.name === "Value");

box.fills = [{type: "SOLID", color: {r: 1, g: 1, b: 1}}];
box.strokes = [{type: "SOLID", color: {r: 0.81, g: 0.83, b: 0.85}}];
box.cornerRadius = 4;
value.fontSize = 14;
```

**Correct 1 (semantic 변수와 글자 스타일에 묶습니다):**

```js
const variables = await figma.variables.getLocalVariablesAsync();
const surface = variables.find((variable) => variable.name === "bg/surface");
const border = variables.find((variable) => variable.name === "border/control");
const radius = variables.find((variable) => variable.name === "radius/control");
const textStyles = await figma.getLocalTextStylesAsync();
const body = textStyles.find((style) => style.name === "body-14/regular");
const box = variant.findOne((node) => node.name === "Box");
const value = variant.findOne((node) => node.name === "Value");

box.fills = [figma.variables.setBoundVariableForPaint(box.fills[0], "color", surface)];
box.strokes = [figma.variables.setBoundVariableForPaint(box.strokes[0], "color", border)];

for (const corner of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) {
	box.setBoundVariable(corner, radius);
}

await value.setTextStyleIdAsync(body.id);
```
