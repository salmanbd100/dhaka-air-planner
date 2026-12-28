<script lang="ts">
	import { PROFILES, type Profile } from '../advice';
	import { DICTIONARIES, type Lang } from '../i18n';

	let {
		lang,
		profile,
		onchange
	}: { lang: Lang; profile: Profile; onchange: (profile: Profile) => void } = $props();
	const t = $derived(DICTIONARIES[lang]);
</script>

<fieldset>
	<legend class="mb-2 text-sm font-medium text-zinc-600">{t.profileLabel}</legend>
	<div class="flex flex-wrap gap-2 text-sm">
		{#each PROFILES as option (option)}
			<label
				class="cursor-pointer rounded-md border px-3 py-1 has-checked:bg-zinc-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
			>
				<input
					type="radio"
					name="profile"
					class="sr-only"
					value={option}
					checked={profile === option}
					onchange={() => onchange(option)}
				/>
				{t.profiles[option]}
			</label>
		{/each}
	</div>
</fieldset>
