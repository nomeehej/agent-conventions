// component/ui/panel/panel.tsx
import {PanelFooter} from "@/component/ui/panel/panel-footer";
import {PanelHeader} from "@/component/ui/panel/panel-header";
import {PanelRoot} from "@/component/ui/panel/panel-root";

export const Panel = {
	Root: PanelRoot,
	Header: PanelHeader,
	Footer: PanelFooter,
} as const;
