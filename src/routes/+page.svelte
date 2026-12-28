<script lang="ts">
	import { onMount } from 'svelte';
	import HeatmapChart from '../lib/components/HeatmapChart.svelte';
	import NowCard from '../lib/components/NowCard.svelte';
	import TrendChart from '../lib/components/TrendChart.svelte';
	import LangToggle from '../lib/components/LangToggle.svelte';
	import ProfilePicker from '../lib/components/ProfilePicker.svelte';
	import ShareButton from '../lib/components/ShareButton.svelte';
	import { describes, type Profile } from '../lib/advice';
	import { DICTIONARIES, type Lang } from '../lib/i18n';
	import { PREVIEW_PATH, SITE_URL } from '../lib/site';
	import { loadPrefs, savePrefs, type Prefs } from '../lib/prefs';
	import type { Advice, AirData } from '../lib/schemas';
	import { isStale, loadAdvice, loadData } from '../lib/view';

	const REFRESH_MS = 10 * 60 * 1000;

	let data = $state.raw<AirData>();
	let advice = $state.raw<Advice>();
	let failed = $state(false);
	let saved = $state(false);
	let now = $state.raw(new Date());
	let refreshedAt = 0;
	let lastRun = 0;
	let prefs = $state.raw<Prefs>({ lang: 'en', profile: 'general' });
	// Derived so that a profile change does not reach the charts and rebuild them.
	const lang = $derived(prefs.lang);
	const t = $derived(DICTIONARIES[lang]);

	// Advice written for another reading would contradict the numbers beside it.
	const summary = $derived(
		data && advice && describes(advice, data.latest) ? advice[lang][prefs.profile] : undefined
	);

	const stale = $derived(!!data && isStale(data.latest.updatedAt, now));

	const status = $derived(data ? (saved ? t.savedCopy : '') : failed ? t.unavailable : t.loading);

	function choose(change: Partial<Prefs>) {
		prefs = { ...prefs, ...change };
		savePrefs(() => localStorage, prefs);
	}

	$effect(() => {
		document.documentElement.lang = lang;
	});

	async function refresh() {
		const run = ++lastRun;
		now = new Date();
		refreshedAt = now.getTime();
		const adviceLoaded = loadAdvice();
		try {
			const loaded = await loadData();
			if (run !== lastRun) return;
			({ data, saved } = loaded);
			failed = false;
			const newAdvice = await adviceLoaded;
			if (run === lastRun) advice = newAdvice;
		} catch {
			if (run !== lastRun) return;
			failed = true;
			// Whatever is on the page is now an earlier copy, wherever it came from.
			saved = true;
		}
	}

	// An installed app is resumed far more often than it is reloaded.
	function wake() {
		if (document.hidden) return;
		now = new Date();
		if (saved || failed || now.getTime() - refreshedAt > REFRESH_MS) void refresh();
	}

	// Fetched in the browser: loading at prerender time would freeze the data into the build.
	onMount(() => {
		prefs = loadPrefs(() => localStorage, navigator.language);
		void refresh();
		const timer = setInterval(wake, REFRESH_MS);
		return () => clearInterval(timer);
	});
</script>

<svelte:head>
	<title>{t.title}</title>
	<meta name="description" content={t.description} />
	<!-- Social sites read the prerendered page, so these stay in English. -->
	<meta property="og:type" content="website" />
	<meta property="og:url" content="{SITE_URL}/" />
	<meta property="og:title" content={DICTIONARIES.en.title} />
	<meta property="og:description" content={DICTIONARIES.en.description} />
	<meta property="og:image" content="{SITE_URL}{PREVIEW_PATH}" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="{DICTIONARIES.en.title}. {DICTIONARIES.en.tagline}" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<svelte:window ononline={refresh} />
<svelte:document onvisibilitychange={wake} />

<main class="mx-auto flex max-w-2xl flex-col gap-8 p-4 sm:p-8">
	<header class="flex flex-col gap-4">
		<div class="flex flex-wrap items-start justify-between gap-2">
			<h1 class="text-3xl font-semibold">{t.title}</h1>
			<LangToggle {lang} onchange={(choice: Lang) => choose({ lang: choice })} />
		</div>
		<p class="text-zinc-600">{t.tagline}</p>
		<ProfilePicker
			{lang}
			profile={prefs.profile}
			onchange={(profile: Profile) => choose({ profile })}
		/>
	</header>

	<!-- Always in the page, because screen readers only announce changes to a region they know. -->
	<p role="status" class="empty:absolute">{status}</p>

	<!-- Holds the space while loading, so the footer does not jump when the data arrives. -->
	<div class={['flex flex-col gap-8', !data && !failed && 'min-h-screen']}>
		{#if data}
			{#if stale}
				<p role="alert" class="rounded-md border border-amber-500 bg-amber-50 p-3">
					⚠ {t.outdated}
				</p>
			{/if}
			<NowCard latest={data.latest} {lang} profile={prefs.profile} {summary}>
				{#if !stale}
					<ShareButton
						latest={data.latest}
						{lang}
						profile={prefs.profile}
						onstale={() => (now = new Date())}
					/>
				{/if}
			</NowCard>
			<TrendChart series={data.series} {lang} />
			<HeatmapChart heatmap={data.heatmap} {lang} />
		{/if}
	</div>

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
