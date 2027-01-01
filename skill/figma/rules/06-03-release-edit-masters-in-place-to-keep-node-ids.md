---
layer: full
readWhen: 합치기, 지우기, 개명, 값 추가를 할 때
---

# node id를 지키는 master 제자리 수정

master와 variant는 지우고 다시 만들지 않고 제자리에서 고칩니다.
링크가 node id를 가리키므로 스크립트가 실패해도 마찬가지입니다.

다시 만들면 id가 바뀌어 인스턴스가 끊기고 링크도 이미 없어진 노드를 가리킵니다.

릴리스 전에 바뀐 master의 node id가 그대로인지 확인합니다.

| 변경 | 처리 |
| --- | --- |
| 값, 모양, 레이어 | 같은 노드를 고칩니다 |
| 상태나 값 더하기 | 기존 variant를 복제해 같은 set에 넣고 이름을 바꿉니다 |
| master 합치기, 지우기 | `Breaking` 줄을 남기고 Storybook design 링크를 다시 만듭니다 |
| master, variant 이름 바꾸기 | node id는 그대로라 링크의 `node-id`는 유효합니다. `Breaking` 줄을 남기고 story id와 export 이름이 바뀌면 링크 표의 키를 고칩니다 |

- 복제한 variant의 속성 연결은 7.3의 함정 표대로 다시 겁니다.
- 새 값은 속성 패널 순서의 맨 뒤에 붙습니다.
  끝에 오지 않을 값은 함정 표의 속성 값 순서 행대로 옮깁니다.
- 스크립트가 실패해 다시 돌릴 때도 지우고 만드는 길로 우회하지 않습니다.

참고: [addon-designs](https://github.com/storybookjs/addon-designs).

**Incorrect 1 (set을 지우고 다시 만들어 node id가 모두 바뀝니다):**

```js
const button = await figma.getNodeByIdAsync(buttonSetId);
const section = button.parent;

button.remove();
figma.combineAsVariants(buttonVariants.map(drawButtonVariant), section);
```

**Correct 1 (기존 variant를 복제해 같은 set에 크기를 더합니다):**

```js
const button_large_height = 40;
const button = await figma.getNodeByIdAsync(buttonSetId);
const labelKey = Object.keys(button.componentPropertyDefinitions).find((key) => key.startsWith("Label#"));
const mediums = button.children.filter((variant) => variant.name.includes("Size=Medium"));

for (const medium of mediums) {
	const large = medium.clone();
	const label = large.findOne((node) => node.name === "Label");

	button.appendChild(large);
	large.name = medium.name.replace("Size=Medium", "Size=Large");
	large.description = "코드에 없는 제안. 같은 묶음 입력 부품의 Large 높이";
	large.resize(large.width, button_large_height);
	label.componentPropertyReferences = {...label.componentPropertyReferences, characters: labelKey};
}
```
