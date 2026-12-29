export interface ButtonProps {
	className?: string;
	children?: ReactNode;
	color?: MuiButtonProps["color"];
	disabled?: MuiButtonProps["disabled"];
	onClick?: MouseEventHandler<HTMLButtonElement>;
}
