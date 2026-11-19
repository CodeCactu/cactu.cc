<script module lang="ts">
  const CODE_LENGTH = 8
</script>

<script lang="ts">
  import { createTranslator } from "@fet/translation"
  import { Button, TextField } from "@fet/controls"
  import { describeLoginFailure } from "./describeLoginFailure"
  import translation from "./_translation"
  import classes from "./LoginDialog.module.css"
  import Dialog from "./Dialog.svelte"
  import type { LoginFailure } from "./Session"

  let { id, discordUri, isLoggedIn, loginAttempt, onDiscord, onCode, onClose }:{
    id: string
    discordUri: undefined | string
    isLoggedIn: boolean
    loginAttempt: undefined | Promise<unknown> | LoginFailure
    onDiscord: () => void
    onCode: (code:string) => void
    onClose: () => void
  } = $props()

  const t = createTranslator( translation )

  let dialog = $state<HTMLDialogElement>()
  let code = $state( `` )

  const isBusy = $derived( loginAttempt instanceof Promise )
  const failureText = $derived( !loginAttempt || loginAttempt instanceof Promise ? null : describeLoginFailure( loginAttempt ) )

  $effect( () => {
    if (isLoggedIn) dialog?.close()
  } )

  function typeCode( event:Event & { currentTarget: HTMLInputElement } ) {
    const input = event.currentTarget
    const isTyped = event instanceof InputEvent && event.inputType === `insertText`
    const charactersBeforeCaret = Math.min( normalizeCode( input.value.slice( 0, input.selectionStart ?? undefined ) ).length, CODE_LENGTH )
    const caret = charactersBeforeCaret <= 4 ? charactersBeforeCaret : charactersBeforeCaret + 1

    code = normalizeCode( input.value ).slice( 0, CODE_LENGTH )
    input.value = formatCode( code )
    input.setSelectionRange( caret, caret )

    if (code.length === CODE_LENGTH && !isTyped && !isBusy) onCode( code )
  }

  function submitCode( event:SubmitEvent ) {
    event.preventDefault()
    if (code.length < CODE_LENGTH || isBusy) return

    onCode( code )
  }

  function close() {
    code = ``
    onClose()
  }

  function normalizeCode( text:string ) {
    return text.toUpperCase().replaceAll( /[^0-9A-Z]/g, `` )
  }

  function formatCode( typedCode:string ) {
    return typedCode.length <= 4 ? typedCode : `${typedCode.slice( 0, 4 )}-${typedCode.slice( 4 )}`
  }
</script>

<Dialog {id} title={t( `headings.login` )} bind:element={dialog} onClose={close}>
  <Button href={discordUri} icon="login" onclick={onDiscord}>{t( `actions.loginWithDiscord` )}</Button>

  <p class={classes.divider}>{t( `labels.or` )}</p>

  <form class={classes.codeForm} onsubmit={submitCode}>
    <label class={classes.label} for="{id}-code">{t( `labels.botCode` )}</label>
    <p class={classes.hint} id="{id}-hint">{t( `phrases.botCodeHint` )}</p>

    <div class={classes.codeRow}>
      <TextField
        class={classes.codeInput}
        font="code"
        id="{id}-code"
        type="text"
        value={formatCode( code )}
        placeholder="XXXX-XXXX"
        autocomplete="one-time-code"
        autocapitalize="characters"
        spellcheck="false"
        aria-describedby="{id}-hint {id}-failure"
        aria-invalid={!!failureText}
        oninput={typeCode}
      />
      <Button variant="quiet" type="submit" disabled={code.length < CODE_LENGTH || isBusy} aria-busy={isBusy}>{t( `actions.loginWithCode` )}</Button>
    </div>

    <p class={classes.failure} id="{id}-failure" role="alert">{failureText ?? ``}</p>
  </form>
</Dialog>
