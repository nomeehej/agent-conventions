---
layer: full
readWhen: 속성 이름, 슬롯을 정할 때
---

# 인스턴스에서 바뀌는 부분에 맞춘 속성 종류 선택

모양이 바뀌는 축만 `VARIANT`이고 글자는 `TEXT`, 켜기는 `BOOLEAN`(레이어를 숨기지 않음), 아이콘은 `INSTANCE_SWAP`,
자유 내용은 `SLOT`입니다.

속성 종류는 인스턴스에서 바뀌는 부분에 맞춰 선택합니다.
아이콘마다 variant를 만들지 않습니다.

| 바뀌는 부분 | 속성 | 이름 |
| --- | --- | --- |
| 글자 | `TEXT` | `Label`, `Value text`, `Placeholder text` |
| 켜고 끄는 부분 | `BOOLEAN` | 부분 이름. `Suffix`, `Helper` |
| 같은 부분의 켜기와 글자 | `BOOLEAN`과 `TEXT` 한 짝 | `Suffix`와 `Suffix text` |
| 아이콘처럼 인스턴스 하나를 다른 부품으로 바꿔 끼우는 자리 | `INSTANCE_SWAP` | `Icon` |
| 다른 부품을 끼우는 자리. 내용의 개수와 종류가 자유로움 | `SLOT` | `Body`, `Actions` |
| 크기, 색, 상태처럼 모양이 바뀌는 축 | `VARIANT` | 3.1의 이름 |

- 켜고 끌 레이어는 인스턴스에서 숨기지 않고 `BOOLEAN`에 묶습니다.
- 슬롯 안 레이어에는 컴포넌트 속성을 걸 수 없습니다.
- 컴포넌트 최상위 레이어에는 슬롯 속성을 걸 수 없습니다.
- 숨긴 레이어와 슬롯 안 인스턴스를 스크립트로 읽는 방법은 7.3이 정합니다.

참고: [Figma 도움말: 컴포넌트 속성](https://help.figma.com/hc/en-us/articles/5579474826519),
[Figma 도움말: 슬롯](https://help.figma.com/hc/en-us/articles/38231200344599),
[Figma 문서: SLOT 속성 추가](https://developers.figma.com/docs/plugins/updates/2026/06/10/update/).

**Incorrect 1 (아이콘과 단위 글자를 variant 축으로 만들어 조합마다 variant가 늘어납니다):**

```js
const textField = await figma.getNodeByIdAsync(textFieldSetId);
const base = textField.defaultVariant;

for (const icon of ["Search", "Calendar", "Clock"]) {
	for (const suffix of ["On", "Off"]) {
		const variant = base.clone();

		textField.appendChild(variant);
		variant.name = `Size=Medium, Icon=${icon}, Suffix=${suffix}, State=Default`;
	}
}
```

**Correct 1 (아이콘은 `INSTANCE_SWAP`, 단위는 `BOOLEAN`과 `TEXT` 한 짝으로 내놓습니다):**

```js
const textField = await figma.getNodeByIdAsync(textFieldSetId);
const searchIcon = await figma.getNodeByIdAsync(searchIconId);
const iconKey = textField.addComponentProperty("Icon", "INSTANCE_SWAP", searchIcon.id);
const suffixKey = textField.addComponentProperty("Suffix", "BOOLEAN", false);
const suffixTextKey = textField.addComponentProperty("Suffix text", "TEXT", "단위");

for (const variant of textField.children) {
	const icon = variant.findOne((node) => node.name === "Icon");
	const suffix = variant.findOne((node) => node.name === "Suffix");

	icon.componentPropertyReferences = {...icon.componentPropertyReferences, mainComponent: iconKey};
	suffix.componentPropertyReferences = {...suffix.componentPropertyReferences, visible: suffixKey, characters: suffixTextKey};
}
```
