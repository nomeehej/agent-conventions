const submitDraft = async (draft: Draft) => {
	await queryClient.invalidateQueries({queryKey: ["records"]});

// [!code error]
	return await saveRecord(draft);
};
