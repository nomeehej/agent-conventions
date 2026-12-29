# Declare Props Interfaces Above the Component

**Impact: MEDIUM (계약과 구현을 일정한 순서로 읽을 수 있습니다)**

프롭스는 `<컴포넌트 이름>Props`라는 `interface`로 선언하고 해당 컴포넌트 바로 위에 둡니다.
계약을 먼저 읽게 하기 위해서입니다.
프롭스 타입을 파일 맨 위에 따로 두지 않습니다.

| 상황 | 선언과 공개 위치 |
| --- | --- |
| 컴포넌트 | 프롭스 `interface`를 `export`합니다. 파일 하나에 컴포넌트 하나라 사용처는 늘 다른 파일입니다 |
| 합성 부품 | 프롭스 형태가 같아도 부품마다 자기 파일에 `<부품 이름>Props`를 선언합니다 |
| 폴더 밖과 함께 쓰는 계약 | 소유자 `_type` 폴더에 둡니다 |

프롭스의 상자는 `comment/place-put-a-box-on-every-declaration`이 정합니다.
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

> 나머지 예시와 예외는 [full rule](../rules/05-06-composition-declare-props-interface-above-the-component.md)에 있습니다.
