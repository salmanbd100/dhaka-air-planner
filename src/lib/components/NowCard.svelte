<script lang="ts">
	import type { Snippet } from 'svelte';
	import { LEVEL_SYMBOLS, levelFor, type Profile } from '../advice';
	import { DICTIONARIES, formatDhaka, num, type Lang } from '../i18n';
	import type { Latest } from '../schemas';
	import { CATEGORY_INFO, verdictFor } from '../view';

	let {
		latest,
		lang,
		profile,
		summary,
		children
	}: {
		latest: Latest;
		lang: Lang;
		profile: Profile;
		summary?: string;
		children?: Snippet;
	} = $props();
	const t = $derived(DICTIONARIES[lang]);
	const info = $derived(CATEGORY_INFO[latest.category]);
	const level = $derived(levelFor(latest.category, profile));
</script>

<section aria-labelledby="now" class="rounded-xl border border-zinc-200 p-5">
	<h2 id="now" class="text-sm font-medium text-zinc-600">{t.latest}</h2>
	<p class="mt-2 text-5xl font-semibold">
		{num(lang, latest.pm25)} <span class="text-lg font-normal text-zinc-600">µg/m³ PM2.5</span>
	</p>
	<p
		class="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium"
		style:background={info.colour}
		style:color={info.ink}
	>
		<span aria-hidden="true">{info.symbol}</span>
		{t.categories[latest.category]} · AQI {num(lang, latest.aqi)}
	</p>
	<div aria-live="polite">
		<p class="mt-3 text-xl font-semibold">
			<span aria-hidden="true">{LEVEL_SYMBOLS[level]}</span>
			{verdictFor(latest.category, profile, lang)}
		</p>
		<p class="mt-1">{t.advice[profile][latest.category]}</p>
		{#if summary}
			<p class="mt-3">{summary}</p>
			<p class="mt-1 text-sm text-zinc-600">{t.aiLabel}</p>
		{/if}
	</div>
	<p class="mt-3 text-sm text-zinc-600">
		{formatDhaka(lang, latest.updatedAt)}
		{t.dhakaTime}{t.fullStop}
		{latest.source === 'OpenAQ' ? t.sourceOpenAq : t.sourceOpenMeteo}
		{t.indicative}
	</p>
	{@render children?.()}
</section>
