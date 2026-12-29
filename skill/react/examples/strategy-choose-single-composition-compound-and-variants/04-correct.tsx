// component/widget/profile-dialog/profile-dialog-root.tsx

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

	return (
		<ProfileDialogContext value={{isBodyOpen, toggleBody}}>
			<section className={clsx("profileDialog__root")}>{props.children}</section>
		</ProfileDialogContext>
	);
};
