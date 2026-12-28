<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import type { ChartOption } from '../charts/options';

	let { option, label, height }: { option: ChartOption; label: string; height: string } = $props();

	const chart: Attachment<HTMLElement> = (node) => {
		const current = option;
		let dispose: (() => void) | undefined;
		let gone = false;
		// Loaded on demand so ECharts does not hold up the first paint.
		void import('../charts/echarts').then(({ init }) => {
			if (gone) return;
			const instance = init(node, undefined, { renderer: 'svg' });
			instance.setOption({ ...current, animation: false });
			const observer = new ResizeObserver(() => instance.resize());
			observer.observe(node);
			dispose = () => {
				observer.disconnect();
				instance.dispose();
			};
		});
		return () => {
			gone = true;
			dispose?.();
		};
	};
</script>

<div role="img" aria-label={label} style:height {@attach chart}></div>
