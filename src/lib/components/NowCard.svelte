<script lang="ts">
	import type { Latest } from '../schemas';
	import { CATEGORY_INFO, formatDhaka } from '../view';

	let { latest }: { latest: Latest } = $props();
	const info = $derived(CATEGORY_INFO[latest.category]);
</script>

<section aria-labelledby="now" class="rounded-xl border border-zinc-200 p-5">
	<h2 id="now" class="text-sm font-medium text-zinc-600">Latest reading</h2>
	<p class="mt-2 text-5xl font-semibold">
		{latest.pm25} <span class="text-lg font-normal text-zinc-600">µg/m³ PM2.5</span>
	</p>
	<p
		class="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium"
		style:background={info.colour}
		style:color={info.ink}
	>
		<span aria-hidden="true">{info.symbol}</span>
		{info.label} · AQI {latest.aqi}
	</p>
	<p class="mt-3">{info.advice}</p>
	<p class="mt-3 text-sm text-zinc-600">
		{formatDhaka(latest.updatedAt)} Dhaka time.
		{#if latest.source === 'OpenAQ'}
			Median of low-cost sensors around Dhaka, via OpenAQ.
		{:else}
			A modelled estimate from Open-Meteo, not a measurement.
		{/if}
		AQI is indicative: it applies the US EPA 24-hour scale to one hour.
	</p>
</section>
