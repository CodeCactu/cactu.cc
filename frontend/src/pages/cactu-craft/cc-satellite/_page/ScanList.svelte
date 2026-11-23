<script lang="ts">
  import { createTranslator, defaultLanguage } from "@fet/translation"
  import { formatScanDate } from "./scanDate"
  import translation from "./_translation"
  import classes from "./ScanList.module.css"
  import type { CactuSatelliteScan } from "@fet/backends/cactu"

  /** Each scan as a card with the outline of its stations' circles; the image itself loads only in the viewer */
  let { scans, onOpen }:{
    scans: CactuSatelliteScan[]
    onOpen: (scan:CactuSatelliteScan) => void
  } = $props()

  const t = createTranslator( translation )
  const numberFormat = new Intl.NumberFormat( defaultLanguage )
</script>

<ul class={classes.list}>
  {#each scans as scan (scan.id)}
    <li>
      <button class={[ classes.card, scan.hidden && classes.isHidden ]} onclick={() => onOpen( scan )}>
        <svg class={classes.preview} viewBox="0 0 {scan.width} {scan.height}" aria-hidden="true">
          <rect class={classes.bounds} width={scan.width} height={scan.height} />
          {#each scan.circles as circle, index (index)}
            <circle class={classes.circle} cx={circle.x - scan.origin.x} cy={circle.z - scan.origin.z} r={circle.radius} />
          {/each}
        </svg>

        <span class={classes.world}>{scan.world}</span>
        <span class={classes.date}>{formatScanDate( scan )}</span>

        <span class={classes.badges}>
          <span class={classes.badge}>{t( `labels.kinds.${scan.kind}` )}</span>
          {#if scan.hidden}<span class={[ classes.badge, classes.isHiddenBadge ]}>{t( `labels.hidden` )}</span>{/if}
        </span>

        <span class={classes.size}>{t( `labels.size`, { width:numberFormat.format( scan.width ), height:numberFormat.format( scan.height ) } )}</span>
      </button>
    </li>
  {/each}
</ul>
