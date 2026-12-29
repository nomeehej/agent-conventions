// ----------------------------------------------------------------------------------------
// 아이콘만 있는 버튼
//
// `icon`과 `label`은 안쪽 컴포넌트에 없는 자기 프롭이므로 모든 프롭을 이름으로 전달합니다.
// ----------------------------------------------------------------------------------------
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
