<script lang="ts">
	import { trendOption } from '../charts/options';
	import type { Series } from '../schemas';
	import { CATEGORY_INFO, formatDhaka, seriesSummary } from '../view';
	import { aqiCategory } from '../aqi';
	import Chart from './Chart.svelte';

	let { series }: { series: Series } = $props();

	let range = $state<'h24' | 'd7'>('h24');
	let asTable = $state(false);
	const points = $derived(series[range]);
	const summary = $derived(seriesSummary(points));
</script>

<section aria-labelledby="trend">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h2 id="trend" class="text-lg font-semibold">Trend</h2>
		<div class="flex gap-2 text-sm">
			{#each [['h24', '24 hours'], ['d7', '7 days']] as const as [key, name] (key)}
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
				{asTable ? 'View as chart' : 'View as table'}
			</button>
		</div>
	</div>
	<p class="my-2 text-sm text-zinc-600">{summary}</p>
	{#if asTable}
		<div class="max-h-72 overflow-auto">
			<table class="w-full text-left text-sm">
				<thead>
					<tr><th>Dhaka time</th><th>PM2.5 (µg/m³)</th><th>AQI</th><th>Category</th></tr>
				</thead>
				<tbody>
					{#each points as p (p.ts)}
						<tr class="border-t border-zinc-100">
							<td>{formatDhaka(p.ts)}</td>
							<td>{p.pm25}</td>
							<td>{p.aqi}</td>
							<td>{CATEGORY_INFO[aqiCategory(p.aqi)].label}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<Chart option={trendOption(points)} label={summary} height="18rem" />
	{/if}
</section>
