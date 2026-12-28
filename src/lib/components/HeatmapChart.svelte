<script lang="ts">
	import { AQI_CATEGORIES } from '../aqi';
	import { heatmapOption } from '../charts/options';
	import type { Heatmap } from '../schemas';
	import { DICTIONARIES, hourLabel, num, type Lang } from '../i18n';
	import { CATEGORY_INFO, heatmapSummary } from '../view';
	import Chart from './Chart.svelte';

	let { heatmap, lang }: { heatmap: Heatmap; lang: Lang } = $props();
	const t = $derived(DICTIONARIES[lang]);

	let asTable = $state(false);
	const summary = $derived(heatmapSummary(heatmap.cells, lang));
</script>

<section aria-labelledby="best">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<h2 id="best" class="text-lg font-semibold">{t.bestTime}</h2>
		<button
			type="button"
			id="best-view"
			aria-labelledby="best-view best"
			class="rounded-md border px-3 py-1 text-sm"
			onclick={() => (asTable = !asTable)}
		>
			{asTable ? t.viewChart : t.viewTable}
		</button>
	</div>
	<p class="my-2 text-sm text-zinc-600">
		{t.heatmapIntro}
		{summary}
	</p>
	{#if asTable}
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard users need focus to scroll it) -->
		<div role="group" aria-labelledby="best" tabindex="0" class="max-h-96 overflow-auto">
			<table class="text-right text-sm">
				<thead>
					<tr>
						<th scope="col" class="pr-3 text-left">{t.hour}</th>
						{#each t.daysShort as day (day)}<th scope="col" class="px-2">{day}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each { length: 24 }, hour (hour)}
						<tr class="border-t border-zinc-100">
							<th scope="row" class="pr-3 text-left font-normal">{hourLabel(lang, hour)}</th>
							{#each heatmap.cells as day, i (i)}
								{const value = $derived(day[hour].pm25)}
								<td class="px-2">{value === null ? t.noData : num(lang, value)}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<Chart option={heatmapOption(heatmap.cells, lang)} label={summary} height="16rem" />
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
					{t.categories[category]}
				</li>
			{/each}
			<li>{t.blankCell}</li>
		</ul>
	{/if}
</section>
