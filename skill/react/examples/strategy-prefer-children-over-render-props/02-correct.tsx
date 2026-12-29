// component/ui/panel/panel-root.tsx
import {clsx} from "clsx";

export interface PanelRootProps {
	children: ReactNode;
}

export const PanelRoot = (props: PanelRootProps) => <section className={clsx("panel__root")}>{props.children}</section>;
