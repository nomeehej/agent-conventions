// 이 파일은 build가 HTML에 그대로 넣는다. 탭 전환, 거르기, 모두 펼치기, 현재 절 표시만 한다.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// hidden="until-found"는 안 보이게 하되 페이지 안 찾기(Ctrl+F)로는 찾아진다.
const setHidden = (element, off) => (off ? element.setAttribute("hidden", "until-found") : element.removeAttribute("hidden"));

const useScope = (value) => {
	for (const scope of $$(".scope")) setHidden(scope, scope.dataset.scope !== value);
};

const useView = (scope, value) => {
	const layout = $(".layout", scope);
	if (!layout) return;
	layout.dataset.mode = value === "all" ? "all" : "tab";
	for (const panel of $$(".panel[data-view]", scope)) setHidden(panel, value !== "all" && panel.dataset.view !== value);
};

const keepTabsInView = (scope) => {
	const layout = $(".layout", scope);
	const top = $(".top");
	const stuck = (getComputedStyle(top).position === "sticky" ? top.offsetHeight : 0) + $(".viewtabs", scope).offsetHeight;
	const target = layout.getBoundingClientRect().top + window.scrollY - stuck;
	if (window.scrollY > target) window.scrollTo({top: target});
};

document.addEventListener("change", (event) => {
	const input = event.target;
	if (input.name === "scope") useScope(input.value);
	if (input.name === "view") {
		const scope = input.closest(".scope");
		useView(scope, input.value);
		keepTabsInView(scope);
	}
});

// 찾기로 숨은 탭 안의 글이 걸리면 그 탭을 연다.
document.addEventListener("beforematch", (event) => {
	const scope = event.target.closest(".scope");
	const panel = event.target.closest(".panel[data-view]");
	if (scope) $(`input[name=scope][value="${scope.dataset.scope}"]`).checked = true;
	if (scope && panel) {
		$(`input[name=view][value="${panel.dataset.view}"]`, scope).checked = true;
		useView(scope, panel.dataset.view);
	}
	if (scope) useScope(scope.dataset.scope);
});

document.addEventListener("click", (event) => {
	const button = event.target.closest("[data-expand]");
	if (!button) return;
	const details = $$("details", $(button.dataset.expand));
	const open = details.some((item) => !item.open);
	for (const item of details) item.open = open;
	button.textContent = open ? "모두 접기" : "모두 펼치기";
});

// 거르기. 줄마다 data-<키>가 있고 라디오 값이 그 속성의 낱말 하나와 맞으면 남긴다.
for (const box of $$("[data-filter]")) {
	const items = $$("[data-item]", box);
	const apply = () => {
		const want = Object.fromEntries($$("[data-key]", box).map((set) => [set.dataset.key, $("input:checked", set).value]));
		let shown = 0;
		for (const item of items) {
			const match = Object.entries(want).every(([key, value]) => value === "" || (item.dataset[key] ?? "").split(" ").includes(value));
			item.hidden = !match;
			if (match) shown += 1;
		}
		for (const group of $$("[data-group]", box)) group.hidden = !$("[data-item]:not([hidden])", group);
		$("[data-count]", box).textContent = `${shown}건`;
		$("[data-empty]", box).hidden = shown > 0;
	};
	box.addEventListener("change", apply);
	apply();
}

// 이 페이지 목록에서 지금 읽는 절을 표시한다.
const links = new Map($$(".toc a[href^='#sec-']").map((link) => [link.getAttribute("href").slice(1), link]));
const spy = new IntersectionObserver(
	(entries) => {
		for (const entry of entries) {
			if (!entry.isIntersecting) continue;
			for (const link of links.values()) link.removeAttribute("aria-current");
			links.get(entry.target.id)?.setAttribute("aria-current", "true");
		}
	},
	{rootMargin: "-140px 0px -70% 0px"},
);
for (const id of links.keys()) {
	const target = document.getElementById(id);
	if (target) spy.observe(target);
}

// 탭 막대는 JS가 켜졌을 때만 보인다.
document.documentElement.classList.add("js");
