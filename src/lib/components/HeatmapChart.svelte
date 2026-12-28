<script lang="ts">
	import { AQI_CATEGORIES } from '../aqi';
	import { heatmapOption } from '../charts/options';
	import type { Heatmap } from '../schemas';
	import { CATEGORY_INFO, DAYS, heatmapSummary, hourLabel } from '../view';
	import Chart from './Chart.svelte';

	let { heatmap }: { heatmap: Heatmap } = $props();

	let asTable = $state(false);
	const summary = $derived(heatmapSummary(heatmap.cells));
</script>

<section aria-labelledby="best">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h2 id="best" class="text-lg font-semibold">Best time to go out</h2>
		<button
			type="button"
			class="rounded-md border px-3 py-1 text-sm"
			onclick={() => (asTable = !asTable)}
		>
			{asTable ? 'View as chart' : 'View as table'}
		</button>
	</div>
	<p class="my-2 text-sm text-zinc-600">
		Average PM2.5 by weekday and hour (Dhaka time) over the last 30 days. {summary}
	</p>
	{#if asTable}
		<div class="max-h-96 overflow-auto">
			<table class="text-right text-sm">
				<thead>
					<tr>
						<th class="pr-3 text-left">Hour</th>
						{#each DAYS as day (day)}<th class="px-2">{day.slice(0, 3)}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each { length: 24 }, hour (hour)}
						<tr class="border-t border-zinc-100">
							<th class="pr-3 text-left font-normal">{hourLabel(hour)}</th>
							{#each heatmap.cells as day, i (i)}
								<td class="px-2">{day[hour].pm25 ?? 'no data'}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<Chart option={heatmapOption(heatmap.cells)} label={summary} height="16rem" />
		<ul class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
			{#each AQI_CATEGORIES as category (category)}
				<li class="flex items-center gap-1">
					<span
						class="inline-flex size-4 items-center justify-center rounded-sm text-[0.6rem]"
						style:background={CATEGORY_INFO[category].colour}
						style:color={CATEGORY_INFO[category].ink}
						aria-hidden="true"
					>
						{CATEGORY_INFO[category].symbol}
					</span>
					{CATEGORY_INFO[category].label}
				</li>
			{/each}
			<li>Blank: not enough data</li>
		</ul>
	{/if}
</section>
