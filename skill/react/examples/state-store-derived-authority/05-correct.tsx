// page/root-frame.tsx
const canEditProduct = usePermissionStore((state) => state.canEditProduct);

<main className={clsx("rootFrame__main")}>{canEditProduct !== undefined && <Outlet />}</main>;
