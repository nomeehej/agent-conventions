---
layer: full
readWhen: 치수를 CSS로 옮길 때
---

# 프레임 폭, 고정 크기, 샘플 문구의 표본 해석

프레임 폭, 고정 크기, 좌표, 샘플 문구는 표본이라 크기는 내용과 부모 폭이 정합니다.
처리 없는 표 칸과 한 줄 라벨의 긴 값은 말줄임과 툴팁이 기본입니다.

Figma 프레임은 한 기기 폭에서 샘플 데이터로 그린 한 장입니다.
라이브러리 master의 `Size`별 치수를 옮기는 경우에는 적용하지 않습니다. 그 치수는 11.4대로 기준값입니다.

| Figma 값 | 코드에서 읽는 뜻 |
| --- | --- |
| 화면 프레임 폭. 1920, 1440 | 기준 폭 하나입니다. 레이아웃은 부모 폭을 따라갑니다 |
| auto layout 없는 고정 `width` | 최소 폭이나 비율의 후보입니다. 내용이 정하는 크기를 먼저 씁니다 |
| 고정 `height` | 대개 샘플 줄 수의 결과입니다. 내용이 높이를 정하게 둡니다 |
| 절대 좌표 `x`, `y` | 배치 순서를 읽는 단서입니다. 옮기는 법은 11.2가 정합니다 |
| 샘플 문구, 숫자 | 실제 값은 이보다 길 수 있습니다. 긴 값의 말줄임과 줄바꿈을 정합니다 |

표 칸과 한 줄 라벨의 긴 값 처리가 Figma에 없으면 한 줄 말줄임과 전체 값 툴팁을 기본으로 합니다.
선택한 처리는 보고의 채운 상태 항목에 적습니다.
화면 폭에 따라 배치가 바뀌면 css 6.4를 따릅니다.

참고: [Figma 문서: 코드를 위한 파일 구조](https://developers.figma.com/docs/figma-mcp-server/structure-figma-file/).

**Incorrect 1 (샘플 문구에 맞춘 칸 폭과 높이를 그대로 옮깁니다):**

```css
.productsPage__nameCell {
	width: 270px;
	height: 54px;
}
```

**Correct 1 (최소 폭만 두고 긴 이름은 한 줄로 줄입니다):**

```css
.productsPage__nameCell {
	min-width: 12rem;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
```
