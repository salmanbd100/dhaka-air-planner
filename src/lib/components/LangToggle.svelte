<script lang="ts">
	import { DICTIONARIES, LANGS, type Lang } from '../i18n';

	let { lang, onchange }: { lang: Lang; onchange: (lang: Lang) => void } = $props();

	// Each language is named in its own script, so it can be found from either.
	const NAMES: Record<Lang, string> = { en: 'English', bn: 'বাংলা' };
</script>

<div role="group" aria-label={DICTIONARIES[lang].language} class="flex gap-2 text-sm">
	{#each LANGS as option (option)}
		<button
			type="button"
			lang={option}
			class="rounded-md border px-3 py-1 aria-pressed:bg-zinc-900 aria-pressed:text-white"
			aria-pressed={lang === option}
			onclick={() => onchange(option)}
		>
			{NAMES[option]}
		</button>
	{/each}
</div>
