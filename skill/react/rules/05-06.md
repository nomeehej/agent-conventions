---
layer: brief
checkedBy: `check.ts --rule 5.6`(같은 파일에 선언한 타입의 이름, 형식, `export`, 위치)
---

# 컴포넌트 바로 위 프롭스 `interface` 선언

프롭스는 `<컴포넌트>Props` `interface`로 컴포넌트 바로 위에서 `export`합니다.

프롭스는 `<컴포넌트 이름>Props`라는 `interface`로 선언하고 해당 컴포넌트 바로 위에 둡니다.
계약을 먼저 읽게 하기 위해서입니다.
프롭스 타입을 파일 맨 위에 따로 두지 않습니다.

| 상황 | 선언과 공개 위치 |
| --- | --- |
| 컴포넌트 | 프롭스 `interface`를 `export`합니다. 파일 하나에 컴포넌트 하나라 사용처는 늘 다른 파일입니다 |
| 합성 부품 | 프롭스 형태가 같아도 부품마다 자기 파일에 `<부품 이름>Props`를 선언합니다 |
| 폴더 밖과 함께 쓰는 계약 | 소유자 `_type` 폴더에 둡니다 |

프롭스의 상자는 comment 1.2가 정합니다.
합성 공개 부품도 선언 위치와 상자의 기준이 같습니다.

참고: [React TypeScript Cheatsheet: 타입과
인터페이스](https://react-typescript-cheatsheet.netlify.app/docs/basic/getting-started/basic_type_example/).

**Incorrect 1 (프롭스를 내보내지 않고 프롭스와 컴포넌트 사이에 상수를 둡니다):**

```tsx
// component/widget/product-status-badge/product-status-badge.tsx
interface ProductStatusBadgeProps {
	status: ProductStatus;
}

const product_status_badge_label = {draft: "초안", active: "판매 중", hidden: "숨김"} as const;

export const ProductStatusBadge = (props: ProductStatusBadgeProps) => {
	return <span className={clsx("productStatusBadge__root")}>{product_status_badge_label[props.status]}</span>;
};
```

**Correct 1 (상수는 파일 위쪽에 두고 프롭스는 컴포넌트 바로 위에서 내보냅니다):**

```tsx
// component/widget/product-status-badge/product-status-badge.tsx
const product_status_badge_label = {draft: "초안", active: "판매 중", hidden: "숨김"} as const;

export interface ProductStatusBadgeProps {
	status: ProductStatus;
}

export const ProductStatusBadge = (props: ProductStatusBadgeProps) => <span className={clsx("productStatusBadge__root")}>{product_status_badge_label[props.status]}</span>;
```

**Incorrect 2 (프롭의 설명을 컴포넌트의 상자에 적어 계약과 떨어집니다):**

```tsx
export interface PanelHeaderProps {
	children: ReactNode;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패널의 헤더
//
// children  사용처에서 조립한 제목과 우측 버튼 영역입니다.
//
// @desc  전달된 내용을 패널의 헤더 영역에 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const PanelHeader = (props: PanelHeaderProps) => {
	return <header className={clsx("panel__header")}>{props.children}</header>;
};
```

**Correct 2 (프롭의 설명을 프롭스의 상자에 적습니다):**

```tsx
// -----------------------------------------------------------------------------------------------------------------------------------------
// PanelHeader 컴포넌트의 프롭스
//
// children  사용처에서 조립한 제목과 우측 버튼 영역입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface PanelHeaderProps {
	children: ReactNode;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패널의 헤더
//
// @desc  전달된 내용을 패널의 헤더 영역에 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const PanelHeader = (props: PanelHeaderProps) => <header className={clsx("panel__header")}>{props.children}</header>;
```
