// component/ui/panel/panel.tsx
import {PanelBody} from "@/component/ui/panel/panel-body";
import {PanelHeader} from "@/component/ui/panel/panel-header";
import {PanelRoot} from "@/component/ui/panel/panel-root";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패널의 공개 부품
//
// [!code ++]
// @constraint  사용처에서 내용을 조립하는 부품만 공개하며, 내부의 래퍼는 공개하지 않습니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const Panel = {
	Root: PanelRoot,
	Header: PanelHeader,
	Body: PanelBody,
} as const;
