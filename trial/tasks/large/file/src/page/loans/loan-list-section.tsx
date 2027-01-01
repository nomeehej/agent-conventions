import {clsx} from "clsx";

import {useGetLoanListSuspense} from "@/service/loan";
import "@/page/loans/loan-list-section.css";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 목록 영역
//
// @desc  대출 목록을 표로 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const LoanListSection = () => {
	const responseLoanListSuspense = useGetLoanListSuspense();

	return (
		<table className={clsx("loanListSection__table")}>
			<thead>
				<tr>
					<th className={clsx("loanListSection__headCell")}>책</th>
					<th className={clsx("loanListSection__headCell")}>회원</th>
					<th className={clsx("loanListSection__headCell")}>반납일</th>
				</tr>
			</thead>
			<tbody>
				{responseLoanListSuspense.data.items.map((loan) => (
					<tr key={loan.id}>
						<td className={clsx("loanListSection__cell")}>{loan.bookTitle}</td>
						<td className={clsx("loanListSection__cell")}>{loan.memberName}</td>
						<td className={clsx("loanListSection__cell")}>{loan.dueDate}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
};
