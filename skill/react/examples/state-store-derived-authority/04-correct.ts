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
