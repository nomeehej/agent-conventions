---
layer: full
readWhen: 공용 컴포넌트의 구조를 정할 때
---

# 공용 컴포넌트의 단일, 합성, 변형 구조 선택

공용 컴포넌트는 단일, `{Root, …}` 객체의 합성, 컨텍스트를 쓰는 합성, 이름 붙인 변형 중 지금 필요한 단계까지만 씁니다.

공용 컴포넌트는 프롭스보다 구조를 먼저 선택하고 현재 필요한 단계까지만 적용합니다.

```mermaid
flowchart LR
	q1{"부품 조립이<br>필요한가?"} -- 아니요 --> r1("단일 컴포넌트")
	q1 -- 예 --> q2{"부품이 같은 상태,<br>동작을 읽는가?"} -- 아니요 --> r2("상태 없는 합성")
	q2 -- 예 --> r3("상태 있는 합성")
```

| 상황 | 구조 |
| --- | --- |
| 부품 조립이 필요 없음 | 단일 컴포넌트 |
| 부품을 조립하고 부품이 같은 상태, 동작을 읽지 않음 | 상태 없는 합성 |
| 부품을 조립하고 부품이 같은 상태, 동작을 읽음 | 상태 있는 합성. `Root`가 상태를 소유해 부품에 컨텍스트로 내립니다 |
| 같은 조합이 이미 여러 사용처에서 반복됨 | 상태 유무와 관계없이 그 조합을 이름 붙인 변형으로 감쌉니다 |

합성 진입 파일은 부품을 `{Root, Header, Body} as const` 객체 하나로 내보냅니다.
컨텍스트 객체는 프로바이더를 렌더하는 `Root` 파일에 선언합니다.
같은 폴더의 부품이 그 객체를 가져옵니다.
상태를 추가해도 사용처의 공개 이름은 유지합니다.

참고: [Kent C. Dodds: 합성 컴포넌트](https://kentcdodds.com/blog/compound-components-with-react-hooks),
[Kent C. Dodds: AHA 프로그래밍](https://kentcdodds.com/blog/aha-programming).

**Incorrect 1 (단일, 합성, 변형을 구분하지 않고 한 컴포넌트에 모두 구현합니다):**

```tsx
export interface ProfileDialogProps {
	isCompact?: boolean;
	showActivity?: boolean;
	showFocus?: boolean;
	dialogTitle?: string;
	renderFooter?: () => ReactNode;
}

export const ProfileDialog = (props: ProfileDialogProps) => {
	return (
		<section className={props.isCompact ? "dialog dialog--compact" : "dialog"}>
			<header>
				<h3>{props.dialogTitle}</h3>
			</header>
			<ProfileSummary />
			{props.showActivity && <ProfileActivityPanel />}
			{props.showFocus && <ProfileFocusPanel />}
			<footer>{props.renderFooter?.()}</footer>
		</section>
	);
};
```

**Correct 1 (1단계. 확장이 필요 없으면 단일 컴포넌트로 둡니다):**

```tsx
export interface ProfileDialogProps {
	title: string;
	profile: Profile;
}

export const ProfileDialog = (props: ProfileDialogProps) => (
		<section className={clsx("profileDialog__root")}>
			<header className={clsx("profileDialog__header")}>
				<h3>{props.title}</h3>
			</header>
			<ProfileSummary profile={props.profile} />
		</section>
	);
```

**Correct (2단계. 사용처가 부품을 조립해야 하면 상태 없는 합성으로 엽니다):**

```text
component/widget/profile-dialog/
├── profile-dialog.tsx                 진입. 부품을 모아 공개
├── profile-dialog-root.tsx           부품마다 자기 파일에 프롭스를 선언
├── profile-dialog-header.tsx
└── profile-dialog-body.tsx
```

```tsx
// component/widget/profile-dialog/profile-dialog-root.tsx
import {clsx} from "clsx";

export interface ProfileDialogRootProps {
	children: ReactNode;
}

export const ProfileDialogRoot = (props: ProfileDialogRootProps) => <section className={clsx("profileDialog__root")}>{props.children}</section>;
```

```tsx
// component/widget/profile-dialog/profile-dialog.tsx
import {ProfileDialogBody} from "@/component/widget/profile-dialog/profile-dialog-body";
import {ProfileDialogHeader} from "@/component/widget/profile-dialog/profile-dialog-header";
import {ProfileDialogRoot} from "@/component/widget/profile-dialog/profile-dialog-root";

export const ProfileDialog = {
	Root: ProfileDialogRoot,
	Header: ProfileDialogHeader,
	Body: ProfileDialogBody,
} as const;
```

**Correct (3단계. 부품이 같은 상태를 읽으면 공개 이름을 그대로 두고 컨텍스트만 더합니다):**

```tsx
// component/widget/profile-dialog/profile-dialog-root.tsx

interface ProfileDialogContextValue {
	isBodyOpen: boolean;
	toggleBody: () => void;
}

export const ProfileDialogContext = createContext<ProfileDialogContextValue | null>(null);

export interface ProfileDialogRootProps {
	children: ReactNode;
}

export const ProfileDialogRoot = (props: ProfileDialogRootProps) => {
	const [isBodyOpen, setIsBodyOpen] = useState(true);

	const toggleBody = () => {
		setIsBodyOpen((previous) => !previous);
	};

	return (
		<ProfileDialogContext value={{isBodyOpen, toggleBody}}>
			<section className={clsx("profileDialog__root")}>{props.children}</section>
		</ProfileDialogContext>
	);
};
```

**Correct (4단계. 같은 조합이 반복되면 이름 붙인 변형으로 감쌉니다):**

```tsx
// component/widget/read-only-profile-dialog/read-only-profile-dialog.tsx

export interface ReadOnlyProfileDialogProps {
	profile: Profile;
}

export const ReadOnlyProfileDialog = (props: ReadOnlyProfileDialogProps) => (
		<ProfileDialog.Root>
			<ProfileDialog.Header>프로필 보기</ProfileDialog.Header>
			<ProfileDialog.Body>
				<ProfileSummary profile={props.profile} />
			</ProfileDialog.Body>
		</ProfileDialog.Root>
	);
```
