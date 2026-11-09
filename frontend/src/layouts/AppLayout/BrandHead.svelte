<script lang="ts">
  import { shownCharacter } from "@fet/characters"
  import { BRAND } from "@fet/brand"
  import classes from "./BrandHead.module.css"
</script>

<a class={classes.brandHead} href={shownCharacter.linkTo( `/` )} tabindex="-1" aria-hidden="true" data-frame="brand">
  <img class={classes.signet} src={BRAND.signet.src} alt="" style:width="{BRAND.signet.width}px" style:height="{BRAND.signet.height}px" />
  <img class={classes.wordmark} src={BRAND.wordmark.src} alt="" style:width="{BRAND.wordmark.width}px" style:height="{BRAND.wordmark.height}px" />
</a>
