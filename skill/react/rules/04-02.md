---
layer: brief
---

# 합성 컴포넌트에서 공개할 부품의 기준

합성의 부품은 사용처가 내용을 끼우거나 공용 컨텍스트와 동작을 쓰는 자리만 공개합니다.
폴더 밖에서는 `Panel.Root` 같은 묶음 객체로만 씁니다.

합성 컴포넌트의 공개 부품은 사용처가 직접 조립해야 하는 영역만 엽니다.

| 영역 | 공개 여부 |
| --- | --- |
| 사용처가 자기 내용을 끼우는 자리(틀, 머리, 본문처럼 위치와 의미가 있는 자리) | 부품 하나로 공개합니다. 부품 자신이 `className`을 얹는 얇은 래퍼여도 같습니다 |
| 공용 컨텍스트나 동작을 직접 쓰는 자리 | 공개합니다 |
| 부품 안쪽에서 자기 DOM을 꾸미기만 하는 래퍼, 사용처가 내용을 넣지 않는 내부 구조 | 공개하지 않습니다 |
| 여백 보정용 DOM | css 3.5에 따라 만들지 않습니다 |

공개 부품은 같은 폴더의 자기 파일에 둡니다.
진입 파일이 묶음 객체 하나로 내보냅니다.
폴더 밖에서는 이 묶음 객체로만 부품을 쓰고 부품 파일을 직접 가져오지 않습니다.
가져오기 경계는 1.4를 따릅니다.

참고: [Hyrum의 법칙](https://www.hyrumslaw.com/).

**Incorrect 1 (내부 구조를 전부 공개해 계약으로 굳힙니다):**

```tsx
// component/ui/panel/panel.tsx
import {PanelBody} from "@/component/ui/panel/panel-body";
import {PanelHeader} from "@/component/ui/panel/panel-header";
import {PanelHeaderInner} from "@/component/ui/panel/panel-header-inner";
import {PanelRoot} from "@/component/ui/panel/panel-root";
import {PanelSpacer} from "@/component/ui/panel/panel-spacer";

export const Panel = {
	Root: PanelRoot,
	Header: PanelHeader,
	HeaderInner: PanelHeaderInner,
	Spacer: PanelSpacer,
	Body: PanelBody,
} as const;
```

**Correct 1 (조립에 필요한 것만 공개합니다):**

```tsx
// component/ui/panel/panel.tsx
import {PanelBody} from "@/component/ui/panel/panel-body";
import {PanelHeader} from "@/component/ui/panel/panel-header";
import {PanelRoot} from "@/component/ui/panel/panel-root";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패널의 공개 부품
//
// @constraint  사용처에서 내용을 조립하는 부품만 공개하며, 내부의 래퍼는 공개하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Panel = {
	Root: PanelRoot,
	Header: PanelHeader,
	Body: PanelBody,
} as const;
```
