<script lang="ts">
	// Placeholder. TODO (M3): Now card, trend chart and heatmap (SPEC.md section 3).
	const sections = ['Now card', 'Trend chart', 'Best-time heatmap', 'Advice'];
</script>

<svelte:head>
	<title>Dhaka Air Planner</title>
	<meta
		name="description"
		content="Hourly air quality for Dhaka, with the best times to go outside."
	/>
</svelte:head>

<main class="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-8">
	<h1 class="text-3xl font-semibold">Dhaka Air Planner</h1>
	<p class="text-zinc-600">Hourly air quality for Dhaka and the best times to go outside.</p>
	<ul class="list-inside list-disc text-sm text-zinc-500">
		{#each sections as s (s)}
			<li>{s} (coming soon)</li>
		{/each}
	</ul>
</main>
