export interface PanelHeaderProps {
	children: ReactNode;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 패널의 헤더
//
// [!code error]
// children  사용처에서 조립한 제목과 우측 버튼 영역입니다.
//
// @desc  전달된 내용을 패널의 헤더 영역에 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const PanelHeader = (props: PanelHeaderProps) => {
	return <header className={clsx("panel__header")}>{props.children}</header>;
};
