export interface IconButtonProps {
	className?: string;
	icon: ReactNode;
	label: string;
	disabled?: MuiButtonProps["disabled"];
	onClick?: MouseEventHandler<HTMLButtonElement>;
}

export const IconButton = (props: IconButtonProps) => (
		<MuiButton
			className={clsx("iconButton__root", props.className)}
			aria-label={props.label}
			disabled={props.disabled}
			onClick={props.onClick}
		>
			{props.icon}
		</MuiButton>
	);
