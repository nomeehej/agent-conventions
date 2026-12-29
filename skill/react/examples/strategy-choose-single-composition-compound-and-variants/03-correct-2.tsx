// component/widget/profile-dialog/profile-dialog-root.tsx
import {clsx} from "clsx";

export interface ProfileDialogRootProps {
	children: ReactNode;
}

export const ProfileDialogRoot = (props: ProfileDialogRootProps) => <section className={clsx("profileDialog__root")}>{props.children}</section>;
