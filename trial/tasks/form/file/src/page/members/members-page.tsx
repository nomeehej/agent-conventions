import {clsx} from "clsx";
import {Suspense} from "react";

import {ErrorBoundary} from "@/component/ui/error-boundary/error-boundary";
import {MemberListSkeleton} from "@/page/members/member-list-skeleton";
import {MemberListSection} from "@/page/members/member-list-section";

import "./members-page.css";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 회원 화면
//
// @desc  화면의 제목과 회원 목록을 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const MembersPage = () => (
	<main className={clsx("membersPage__root")}>
		<h1 className={clsx("membersPage__title")}>회원</h1>
		<div className={clsx("membersPage__list")}>
			<ErrorBoundary
				fallback={
					<p className={clsx("membersPage__listError")} role="alert">
						회원 목록을 불러오지 못했습니다.
					</p>
				}
			>
				<Suspense fallback={<MemberListSkeleton />}>
					<MemberListSection />
				</Suspense>
			</ErrorBoundary>
		</div>
	</main>
);
