const [selectedIds, setSelectedIds] = useState<string[]>([]);
const [selectedCount, setSelectedCount] = useState(0);

useEffect(function countSelected() {
	setSelectedCount(selectedIds.length);
}, [selectedIds]);
