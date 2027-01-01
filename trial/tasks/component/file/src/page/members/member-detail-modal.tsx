import {clsx} from "clsx";
import {useId} from "react";

import "@/page/members/member-detail-modal.css";

import type {MouseEventHandler} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// MemberDetailModal 컴포넌트의 프롭스
//
// onClose  모달이 닫힌 뒤에 호출됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface MemberDetailModalProps {
	memberId: string;
	memberName: string;
	onClose: () => void;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 회원 상세 모달
//
// @desc  회원의 이름과 닫기 버튼을 모달로 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const MemberDetailModal = (props: MemberDetailModalProps) => {
	const titleId = useId();

	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 회원 상세의 핸들러
	//
	// handleCloseButtonClick  모달을 닫습니다.
	// showModalOnMount        처음 표시될 때 모달로 엽니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	const handleCloseButtonClick: MouseEventHandler<HTMLButtonElement> = (event) => {
		event.currentTarget.closest("dialog")?.close();
	};

	const showModalOnMount = (dialog: HTMLDialogElement | null) => {
		if (dialog !== null && !dialog.open) dialog.showModal();
	};

	return (
		<dialog ref={showModalOnMount} className={clsx("memberDetailModal__root")} aria-labelledby={titleId} onClose={props.onClose}>
			<h2 id={titleId} className={clsx("memberDetailModal__title")}>
				{props.memberName}
			</h2>
			<button type="button" className={clsx("memberDetailModal__closeButton")} onClick={handleCloseButtonClick}>
				닫기
			</button>
		</dialog>
	);
};
