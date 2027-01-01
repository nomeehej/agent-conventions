import {clsx} from "clsx";
import {Suspense} from "react";

import {LoanListSkeleton} from "@/page/loans/loan-list-skeleton";
import {LoanListSection} from "@/page/loans/loan-list-section";
import "@/page/loans/loans-page.css";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 대출 화면
//
// @desc  화면의 제목과 대출 목록을 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const LoansPage = () => (
	<main className={clsx("loansPage__root")}>
		<h1 className={clsx("loansPage__title")}>대출</h1>
		<div className={clsx("loansPage__list")}>
			<Suspense fallback={<LoanListSkeleton />}>
				<LoanListSection />
			</Suspense>
		</div>
	</main>
);
