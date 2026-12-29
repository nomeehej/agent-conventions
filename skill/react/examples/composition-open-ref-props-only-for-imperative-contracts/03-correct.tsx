export interface StatusBadgeProps {
	label: string;
}

export const StatusBadge = (props: StatusBadgeProps) => <span>{props.label}</span>;
