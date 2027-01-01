---
layer: full
readWhen: 스토어에 파생 판단을 둘 때
---

# 파생 판단을 스토어에 올리는 기준

파생 판단은 여러 화면이 반복해 쓸 때만 스토어에 올립니다.
`undefined`로 시작하고 채워지기 전에는 읽는 화면을 그리지 않습니다.

파생 판단은 여러 화면, 메뉴, 라우트 가드가 반복해서 쓸 때만 스토어로 올립니다.
단일 화면에서 한두 번 읽는 쿼리 필드는 복제하지 않습니다.
파생이 아닌 전역 값은 8.2가 정합니다.

| 작업 | 기준 |
| --- | --- |
| 도메인 판별 | 초기화, 레이아웃 등 한 경계에 모읍니다. 화면은 `permissionStore.canEditProduct` 같은 결과만 읽습니다 |
| 스토어 채우기 | 소유자가 분명한 경계의 `useEffect`에서 처리합니다. 쿼리에는 `onSuccess` 같은 성공 콜백이 없기 때문입니다 |
| 채워지기 전 렌더 | 판단을 읽는 화면은 판단이 채워진 뒤에 렌더합니다. 이펙트는 커밋 뒤에 돌기 때문입니다. 라우트 프레임은 판단이 `undefined`인 동안 자식 라우트를 그리지 않습니다 |
| 스토어의 초기값 | 판단은 `undefined`로 시작합니다. `false`로 시작하면 아직 모르는 상태와 권한이 없는 상태를 구분하지 못합니다 |
| 이펙트 예외 근거 | comment 3.3에 따라 공유 이유를 남깁니다. 8.1의 예외이기 때문입니다 |
| 이펙트의 스토어 접근 | 선택자로 `set` 함수만 꺼내고 값 의존성은 그대로 적습니다. 스토어 객체 전체에 의존하면 `set`마다 다시 실행됩니다 |

참고: [Redux 가이드: 상태는 최소로](https://redux.js.org/style-guide/#keep-state-minimal-and-derive-additional-values),
[Redux 가이드: 상태가 있을 자리](https://redux.js.org/style-guide/#evaluate-where-each-piece-of-state-should-live).

**Incorrect 1 (개별 화면이 도메인을 판별하고 스토어에 저장합니다):**

```ts
// page/product-detail/product-detail-page.tsx
const setCanEditProduct = usePermissionStore((state) => state.setCanEditProduct);
const canEditProduct = responseProductGetItemSuspense.data.ownerId === session.userId;

useEffect(function shareEditPermission() {
	setCanEditProduct(canEditProduct);
}, [setCanEditProduct, canEditProduct]);
```

**Correct 1 (화면은 스토어에 채워진 결과만 참조합니다):**

```ts
const permissionStore = usePermissionStore();

if (permissionStore.canEditProduct) {
	// ...
}
```

**Incorrect 2 (스토어 전체에 의존하는 이펙트가 `set`마다 다시 실행됩니다):**

```ts
// page/root-frame.tsx
const permissionStore = usePermissionStore();

useEffect(function shareEditPermission() {
	permissionStore.setCanEditProduct(responseAccessBootstrapSuspense.data.capabilities.includes("product:edit"));
}, [permissionStore, responseAccessBootstrapSuspense.data]);
```

**Correct 2 (초기화 경계에서 스토어를 채우고 스토어에서는 `set` 함수만 선택합니다):**

```ts
// page/root-frame.tsx
const setCanEditProduct = usePermissionStore((state) => state.setCanEditProduct);

// -----------------------------------------------------------------------------------------------------------------------------------------
// 수정 권한의 저장
//
// @exception  여러 화면에서 같은 권한을 조회하므로, 렌더링 중에 계산하지 않고 스토어에 한 번 저장합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
useEffect(function shareEditPermission() {
	setCanEditProduct(responseAccessBootstrapSuspense.data.capabilities.includes("product:edit"));
}, [setCanEditProduct, responseAccessBootstrapSuspense.data]);
```

**Correct (같은 라우트 프레임이 판단이 채워진 뒤에 자식 라우트를 그립니다):**

```tsx
// page/root-frame.tsx
const canEditProduct = usePermissionStore((state) => state.canEditProduct);

<main className={clsx("rootFrame__main")}>{canEditProduct !== undefined && <Outlet />}</main>;
```
