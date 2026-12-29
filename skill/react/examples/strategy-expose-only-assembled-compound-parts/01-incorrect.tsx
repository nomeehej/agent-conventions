// component/ui/panel/panel.tsx
import {PanelBody} from "@/component/ui/panel/panel-body";
import {PanelHeader} from "@/component/ui/panel/panel-header";
// [!code error]
import {PanelHeaderInner} from "@/component/ui/panel/panel-header-inner";
import {PanelRoot} from "@/component/ui/panel/panel-root";
// [!code error]
import {PanelSpacer} from "@/component/ui/panel/panel-spacer";

export const Panel = {
	Root: PanelRoot,
	Header: PanelHeader,
// [!code error]
	HeaderInner: PanelHeaderInner,
// [!code error]
	Spacer: PanelSpacer,
	Body: PanelBody,
} as const;
