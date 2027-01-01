import {isTestPath} from "../../check-kit/match.ts";
import type {RuleCheck} from "../../check-kit/rules.ts";
import {isSameName, listExports, toKebabCase} from "./exports.ts";

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모듈 배치 검사의 상수
//
// module_file      모듈 폴더의 파일입니다. 뒤의 묶음은 모듈 폴더를 기준으로 한 경로입니다.
// contract_file    모듈 바로 아래에 두는 파일입니다. `order-note.route.ts`처럼 나눈 파일도 포함됩니다.
// role_suffix      역할 폴더의 이름이 이미 알려 주는 접미사입니다.
// misplaced_query  실행하지 않는 SQL 조각의 폴더에 `_query`라는 이름을 쓴 경로입니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const module_file = /(?:^|\/)module\/[^/]+\/(.+)$/;
const contract_file = /\.(?:route|schema)\.ts$/;
const role_folders = ["_service", "_query", "_function", "_constant", "_type"];
const role_suffix = /\.(?:service|query|function|constant|type)\.tsx?$/;
const misplaced_query = /(?:^|\/)database\/_query\//;

// -----------------------------------------------------------------------------------------------------------------------------------------
// 역할 폴더 파일의 결함 조회
//
// @desc  역할 폴더 안의 폴더, 역할의 접미사, 내보낸 것과 다른 파일 이름을 확인하며, 결함의 문구나 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findRoleFault = (parts: string[], program: Parameters<RuleCheck>[0]["program"], isTest: boolean): string | undefined => {
	const [folder = "", name = ""] = parts;

	if (parts.length > 2) return "역할 폴더 안에는 폴더를 두지 않습니다. 파일을 바로 두고 앞 낱말로 찾습니다. 예: _query/save-order.ts";
	if (role_suffix.test(name)) return "역할 폴더의 파일 이름에는 `.service.ts` 같은 접미사를 붙이지 않습니다. 예: _service/cancel-order.ts";
	if (isTest || folder === "_constant") return undefined;

	const exported = listExports(program);
	const values = exported.filter((entry) => !entry.isType);
	const [only, ...others] = values.length > 0 ? values : exported;
	const [stem = ""] = name.split(".");
	if (only === undefined || others.length > 0 || only.name === "default" || isSameName(stem, only.name)) return undefined;

	return `파일 이름은 내보낸 것의 이름입니다. ${only.name}의 파일은 ${toKebabCase(only.name)}.ts로 바꿉니다`;
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모듈 파일의 결함 조회
//
// @desc  모듈 바로 아래의 파일, 역할이 아닌 폴더, 역할 폴더의 파일을 확인하며, 결함의 문구나 undefined를 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
const findPlaceFault = ({path, program}: Parameters<RuleCheck>[0]): string | undefined => {
	if (misplaced_query.test(path)) return "_query는 모듈 안에만 둡니다. 실행하지 않는 SQL 조각은 database/_sql에 둡니다";

	const [, inside = ""] = module_file.exec(path) ?? [];
	if (inside === "") return undefined;

	const parts = inside.split("/");
	const isTest = isTestPath(inside);

	if (parts.length === 1) {
		if (isTest || contract_file.test(inside)) return undefined;

		return "모듈 바로 아래에는 <모듈>.route.ts, <모듈>.schema.ts와 테스트만 둡니다. 예: module/order/_service/cancel-order.ts";
	}
	if (!role_folders.includes(parts[0] ?? "")) {
		return "모듈의 폴더는 _service, _query, _function, _constant, _type뿐입니다. 예: module/order/_function/get-total.ts";
	}

	return findRoleFault(parts, program, isTest);
};

// -----------------------------------------------------------------------------------------------------------------------------------------
// 모듈 배치의 검사
//
// @desc  모듈의 배치와 파일 이름이 맞지 않는 파일을 첫 줄의 위반으로 반환합니다.
// -----------------------------------------------------------------------------------------------------------------------------------------
export const findFaults: RuleCheck = (file) => {
	const message = findPlaceFault(file);

	return message === undefined ? [] : [{start: 0, message}];
};
