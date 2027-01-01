import {clsx} from "clsx";

import "@/page/loans/loans-page.css";

import type {MouseEventHandler} from "react";

// -----------------------------------------------------------------------------------------------------------------------------------------
// LoansPage 컴포넌트의 프롭스
//
// onReturn  반납 버튼이 눌린 대출의 ID와 함께 호출됩니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export interface LoansPageProps {
	loans: {id: string; bookTitle: string; loanedAt: string; dueDate: string; isOverdue: boolean}[];
	onReturn: (loanId: string) => void;
}

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 화면
//
// @desc  대출 목록을 표로 표시하며, 대출마다 반납 버튼을 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const LoansPage = (props: LoansPageProps) => {
	// ---------------------------------------------------------------------------------------------------------------------------------------
	// 대출 화면의 핸들러
	//
	// handleReturnButtonClick  누른 행의 대출을 반납합니다.
	// ---------------------------------------------------------------------------------------------------------------------------------------
	const handleReturnButtonClick =
		(loanId: string): MouseEventHandler<HTMLButtonElement> =>
		(_event) =>
			props.onReturn(loanId);

	return (
		<table className={clsx("loansPage__table")}>
			<thead>
				<tr>
					<th className={clsx("loansPage__headCell")}>책</th>
					<th className={clsx("loansPage__headCell")}>빌린 날</th>
					<th className={clsx("loansPage__headCell")}>반납일</th>
					<th className={clsx("loansPage__headCell")}>처리</th>
				</tr>
			</thead>
			<tbody>
				{props.loans.map((loan) => (
					<tr key={loan.id}>
						<td className={clsx("loansPage__cell")}>{loan.bookTitle}</td>
						<td className={clsx("loansPage__cell")}>{loan.loanedAt}</td>
						<td className={clsx("loansPage__cell")}>{loan.dueDate}</td>
						<td className={clsx("loansPage__cell")}>
							<button type="button" className={clsx("loansPage__returnButton")} onClick={handleReturnButtonClick(loan.id)}>
								반납
							</button>
						</td>
					</tr>
				))}
			</tbody>
		</table>
	);
};
