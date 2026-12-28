<script lang="ts">
	import { onMount } from 'svelte';
	import HeatmapChart from '../lib/components/HeatmapChart.svelte';
	import NowCard from '../lib/components/NowCard.svelte';
	import TrendChart from '../lib/components/TrendChart.svelte';
	import LangToggle from '../lib/components/LangToggle.svelte';
	import ProfilePicker from '../lib/components/ProfilePicker.svelte';
	import type { Profile } from '../lib/advice';
	import { DICTIONARIES, type Lang } from '../lib/i18n';
	import { loadPrefs, savePrefs, type Prefs } from '../lib/prefs';
	import type { AirData } from '../lib/schemas';
	import { isStale, loadData } from '../lib/view';

	let data = $state.raw<AirData>();
	let failed = $state(false);
	let prefs = $state.raw<Prefs>({ lang: 'en', profile: 'general' });
	const t = $derived(DICTIONARIES[prefs.lang]);

	function choose(change: Partial<Prefs>) {
		prefs = { ...prefs, ...change };
		savePrefs(() => localStorage, prefs);
	}

	$effect(() => {
		document.documentElement.lang = prefs.lang;
	});

	// Fetched in the browser: loading at prerender time would freeze the data into the build.
	onMount(async () => {
		prefs = loadPrefs(() => localStorage, navigator.language);
		try {
			data = await loadData();
		} catch {
			failed = true;
		}
	});
</script>

<svelte:head>
	<title>{t.title}</title>
	<meta name="description" content={t.description} />
</svelte:head>

<main class="mx-auto flex max-w-2xl flex-col gap-8 p-4 sm:p-8">
	<header class="flex flex-col gap-4">
		<div class="flex flex-wrap items-start justify-between gap-2">
			<h1 class="text-3xl font-semibold">{t.title}</h1>
			<LangToggle lang={prefs.lang} onchange={(lang: Lang) => choose({ lang })} />
		</div>
		<p class="text-zinc-600">{t.tagline}</p>
		<ProfilePicker
			lang={prefs.lang}
			profile={prefs.profile}
			onchange={(profile: Profile) => choose({ profile })}
		/>
	</header>

	{#if data}
		{#if isStale(data.latest.updatedAt)}
			<p role="alert" class="rounded-md border border-amber-500 bg-amber-50 p-3">
				⚠ {t.outdated}
			</p>
		{/if}
		<NowCard latest={data.latest} lang={prefs.lang} profile={prefs.profile} />
		<TrendChart series={data.series} lang={prefs.lang} />
		<HeatmapChart heatmap={data.heatmap} lang={prefs.lang} />
	{:else if failed}
		<p role="alert">{t.unavailable}</p>
	{:else}
		<p>{t.loading}</p>
	{/if}

	<footer class="border-t border-zinc-200 pt-4 text-sm text-zinc-600">
		<p><strong>{t.disclaimer}</strong></p>
		<p class="mt-2">
			{t.dataLabel}
			<a class="underline" href="https://openaq.org" rel="external">OpenAQ</a>
			{t.openAqCredit}
			{t.and}
			<a class="underline" href="https://open-meteo.com" rel="external">Open-Meteo</a>
			{t.openMeteoCredit}
		</p>
	</footer>
</main>
