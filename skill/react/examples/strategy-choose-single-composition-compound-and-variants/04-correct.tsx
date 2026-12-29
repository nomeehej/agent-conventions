// component/widget/profile-dialog/profile-dialog-root.tsx

// ----------------------------------------------------------------------------------------
// 대화상자 접힘 상태
//
// 대화상자 부품이 나눠 읽습니다. toggleBody는 헤더가 호출합니다.
// ----------------------------------------------------------------------------------------
interface ProfileDialogContextValue {
	isBodyOpen: boolean;
	toggleBody: () => void;
}

export const ProfileDialogContext = createContext<ProfileDialogContextValue | null>(null);

export interface ProfileDialogRootProps {
	children: ReactNode;
}

export const ProfileDialogRoot = (props: ProfileDialogRootProps) => {
	const [isBodyOpen, setIsBodyOpen] = useState(true);

	const toggleBody = () => {
		setIsBodyOpen((previous) => !previous);
	};

	// 공개 이름은 2단계와 같습니다. 상태를 읽는 부품만 useContext를 더합니다.
	return (
		<ProfileDialogContext value={{isBodyOpen, toggleBody}}>
			<section className={clsx("profileDialog__root")}>{props.children}</section>
		</ProfileDialogContext>
	);
};
