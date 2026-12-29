export interface PanelHeaderProps {
	children: ReactNode;
}

export const PanelHeader = (props: PanelHeaderProps) => <header className={clsx("panel__header")}>{props.children}</header>;
