import {clsx} from "clsx";

import {useGetMemberListSuspense} from "@/service/member";

import "./member-list-section.css";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 회원 목록 영역
//
// @desc  회원 목록을 표로 표시합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const MemberListSection = () => {
	const responseMemberListSuspense = useGetMemberListSuspense();

	return (
		<table className={clsx("memberListSection__root")}>
			<thead>
				<tr>
					<th className={clsx("memberListSection__headCell")}>이름</th>
					<th className={clsx("memberListSection__headCell")}>이메일</th>
					<th className={clsx("memberListSection__headCell")}>전화번호</th>
				</tr>
			</thead>
			<tbody>
				{responseMemberListSuspense.data.items.map((member) => (
					<tr key={member.id}>
						<td className={clsx("memberListSection__cell")}>{member.name}</td>
						<td className={clsx("memberListSection__cell")}>{member.email}</td>
						<td className={clsx("memberListSection__cell")}>{member.phone}</td>
					</tr>
				))}
			</tbody>
		</table>
	);
};
