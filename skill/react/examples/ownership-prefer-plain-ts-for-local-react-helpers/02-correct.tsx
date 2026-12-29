// page/products/media-upload-panel.tsx
export const MediaUploadPanel = (props: MediaUploadPanelProps) => {
	const [saveErrorMessage, setSaveErrorMessage] = useState<string | null>(null);

	const mutationMediaSave = useMediaSave({
		mutation: {
			onError: (error, _variables, _onMutateResult, _context) => {
				setSaveErrorMessage(toSubmitErrorMessage(error));
			},
		},
	});

	// 요청 본문은 업로드를 확정할 때만 조립하므로 렌더 중에는 계산하지 않습니다.
	const handleSaveButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
		if (mutationMediaSave.isPending) return;

// [!code ++]
		mutationMediaSave.mutate({data: props.files.map((file) => ({name: file.name, size: file.size}))});
	};

	return (
		<Fragment>
			<Button disabled={mutationMediaSave.isPending} onClick={handleSaveButtonClick}>
				저장
			</Button>
			{saveErrorMessage !== null && <p className={clsx("mediaUploadPanel__error")}>{saveErrorMessage}</p>}
		</Fragment>
	);
};
