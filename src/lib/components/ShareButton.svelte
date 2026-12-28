<script lang="ts">
	import type { Profile } from '../advice';
	import { DICTIONARIES, type Lang } from '../i18n';
	import type { Latest } from '../schemas';
	import { cardContent, cardFileName } from '../share/content';
	import { renderCard } from '../share/draw';
	import { isStale } from '../view';

	let {
		latest,
		lang,
		profile,
		onstale
	}: { latest: Latest; lang: Lang; profile: Profile; onstale: () => void } = $props();
	const t = $derived(DICTIONARIES[lang]);

	const png = (parts: BlobPart[], name: string) => new File(parts, name, { type: 'image/png' });
	// The button only exists once the data has loaded, so this never runs while prerendering.
	const canShare = navigator.canShare?.({ files: [png([], 'card.png')] }) ?? false;

	let busy = $state(false);
	let failed = $state(false);

	function save(file: File) {
		const url = URL.createObjectURL(file);
		const link = document.createElement('a');
		link.href = url;
		link.download = file.name;
		link.click();
		// Some browsers read the file after the click returns.
		setTimeout(() => URL.revokeObjectURL(url), 60_000);
	}

	async function share() {
		// A second share while the menu is open would throw.
		if (busy) return;
		failed = false;
		// The page may have been open for hours since it last checked.
		if (isStale(latest.updatedAt)) return onstale();
		busy = true;
		try {
			const file = png([await renderCard(cardContent(latest, lang))], cardFileName(latest));
			if (canShare) await navigator.share({ files: [file] });
			else save(file);
		} catch (error) {
			// AbortError means that the visitor closed the share menu.
			failed = !(error instanceof DOMException && error.name === 'AbortError');
		} finally {
			busy = false;
		}
	}
</script>

<div class="mt-4 text-sm">
	<button
		type="button"
		class="rounded-md border px-3 py-1 aria-disabled:opacity-60"
		aria-disabled={busy}
		onclick={share}
	>
		{canShare ? t.shareImage : t.saveImage}
	</button>
	{#if profile !== 'general'}
		<p class="mt-2 text-zinc-600">{t.shareGeneral}</p>
	{/if}
	<p role="status" class="mt-2 empty:mt-0">{failed ? t.shareFailed : ''}</p>
</div>
