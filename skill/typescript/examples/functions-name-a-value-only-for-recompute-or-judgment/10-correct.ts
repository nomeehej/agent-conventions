const submitDraft = async (draft: Draft) => {
// [!code ++]
	const savedRecord = await saveRecord(draft);

	await queryClient.invalidateQueries({queryKey: ["records"]});

// [!code ++]
	return savedRecord;
};
