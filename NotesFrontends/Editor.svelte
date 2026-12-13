<script>
  let focus = $state(false);
</script>
<input id="title" maxlength="100" />
<textarea id="body" maxlength="15890" spellcheck="false"></textarea>
<button aria-pressed={focus} onclick={() => focus = !focus}>Svelte · <span class="focus-label"></span></button>
