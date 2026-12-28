<script lang="ts">
	import { trendOption } from '../charts/options';
	import type { Series } from '../schemas';
	import { DICTIONARIES, formatDhaka, num, type Lang } from '../i18n';
	import { seriesSummary } from '../view';
	import { aqiCategory } from '../aqi';
	import Chart from './Chart.svelte';

	let { series, lang }: { series: Series; lang: Lang } = $props();
	const t = $derived(DICTIONARIES[lang]);

	let range = $state<'h24' | 'd7'>('h24');
	let asTable = $state(false);
	const points = $derived(series[range]);
	const summary = $derived(seriesSummary(points, lang));
</script>

<section aria-labelledby="trend">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h2 id="trend" class="text-lg font-semibold">{t.trend}</h2>
		<div class="flex flex-wrap gap-2 text-sm">
			{#each [['h24', t.range24h], ['d7', t.range7d]] as const as [key, name] (key)}
				<button
					type="button"
					class="rounded-md border px-3 py-1 aria-pressed:bg-zinc-900 aria-pressed:text-white"
					aria-pressed={range === key}
					onclick={() => (range = key)}
				>
					{name}
				</button>
			{/each}
			<button
				type="button"
				class="rounded-md border px-3 py-1"
				onclick={() => (asTable = !asTable)}
			>
				{asTable ? t.viewChart : t.viewTable}
			</button>
		</div>
	</div>
	<p class="my-2 text-sm text-zinc-600">{summary}</p>
	{#if asTable}
		<div class="max-h-72 overflow-auto">
			<table class="w-full text-left text-sm">
				<thead>
					<tr><th>{t.dhakaTime}</th><th>PM2.5 (µg/m³)</th><th>AQI</th><th>{t.category}</th></tr>
				</thead>
				<tbody>
					{#each points as p (p.ts)}
						<tr class="border-t border-zinc-100">
							<td>{formatDhaka(lang, p.ts)}</td>
							<td>{num(lang, p.pm25)}</td>
							<td>{num(lang, p.aqi)}</td>
							<td>{t.categories[aqiCategory(p.aqi)]}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<Chart option={trendOption(points, lang)} label={summary} height="18rem" />
	{/if}
</section>
