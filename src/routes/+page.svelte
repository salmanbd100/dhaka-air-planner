<script lang="ts">
	import { onMount } from 'svelte';
	import HeatmapChart from '../lib/components/HeatmapChart.svelte';
	import NowCard from '../lib/components/NowCard.svelte';
	import TrendChart from '../lib/components/TrendChart.svelte';
	import type { AirData } from '../lib/schemas';
	import { isStale, loadData } from '../lib/view';

	let data = $state.raw<AirData>();
	let failed = $state(false);

	// Fetched in the browser: loading at prerender time would freeze the data into the build.
	onMount(async () => {
		try {
			data = await loadData();
		} catch {
			failed = true;
		}
	});
</script>

<svelte:head>
	<title>Dhaka Air Planner</title>
	<meta
		name="description"
		content="Hourly air quality for Dhaka, with the best times to go outside."
	/>
</svelte:head>

<main class="mx-auto flex max-w-2xl flex-col gap-8 p-4 sm:p-8">
	<header>
		<h1 class="text-3xl font-semibold">Dhaka Air Planner</h1>
		<p class="text-zinc-600">Hourly air quality for Dhaka and the best times to go outside.</p>
	</header>

	{#if data}
		{#if isStale(data.latest.updatedAt)}
			<p role="alert" class="rounded-md border border-amber-500 bg-amber-50 p-3">
				⚠ Data may be outdated: the latest reading is more than 6 hours old.
			</p>
		{/if}
		<NowCard latest={data.latest} />
		<TrendChart series={data.series} />
		<HeatmapChart heatmap={data.heatmap} />
	{:else if failed}
		<p role="alert">Air quality data is not available right now. Please try again later.</p>
	{:else}
		<p>Loading air quality data…</p>
	{/if}

	<footer class="border-t border-zinc-200 pt-4 text-sm text-zinc-600">
		<p><strong>General guidance, not medical advice.</strong></p>
		<p class="mt-2">
			Data: <a class="underline" href="https://openaq.org" rel="external">OpenAQ</a>
			(AirGradient sensors; CC BY 4.0 and US Public Domain) and
			<a class="underline" href="https://open-meteo.com" rel="external">Open-Meteo</a>
			(CAMS model data, CC BY 4.0).
		</p>
	</footer>
</main>
