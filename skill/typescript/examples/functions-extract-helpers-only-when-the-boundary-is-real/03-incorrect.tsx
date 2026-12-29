// page/profile/profile-page.tsx
// [!code error]
import {getNextPage} from "@/page/profile/_function/get-next-page";

const handleNextPageButtonClick: MouseEventHandler<HTMLButtonElement> = (_event) => {
// [!code error]
	setPage((previous) => getNextPage(previous, pageCount));
};
