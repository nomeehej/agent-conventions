// [!code error]
export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	icon: ReactNode;
}

export const IconButton = (props: IconButtonProps) => {
	return (
// [!code error]
		<MuiButton {...props}>
			{props.icon}
// [!code error]
			{props.children}
		</MuiButton>
	);
};
