<script lang="ts">
  import { measureFaintness, measureSpellAge, spell, type SpellMark } from "@fet/pixelWorld"
  import { shownCharacter } from "@fet/characters"
  import classes from "./VoidTrail.module.css"

  type Dot = { x: number, y: number, isCharged: boolean, faintness: number } & SpellMark
  type Particle = { x: number, y: number, velocityX: number, velocityY: number, createdAt: number, life: number }

  const SPACING = 12
  const LIFETIME = 700

  /**
   * A released spell: how long its dots flare, how many particles each dot bursts into and the most of them, and the
   * particles' speed (px per second), life (ms) and how fast they sink
   */
  const RELEASE = { flareTime:140, particlesPerDot:4, maxParticles:320, speed:130, life:1200, gravity:140 }

  let canvas = $state<HTMLCanvasElement>()

  // The pointer leaves a short trail of round dots in the void, which shrink as they fade. They step through the same
  // colours as the trail in the worlds, so a stroke from the void into a world stays one stroke; here they stay smooth, as
  // everything outside the zones does. A fast move is filled in, so the dots never fall apart. While a spell is cast (a
  // press on a world) the dots are bigger, brighter and stay; released, they flare and burst into particles. Shortly after
  // a click they're faint
  $effect( () => {
    const ctx = canvas?.getContext( `2d` )
    if (!canvas || !ctx || matchMedia( `(prefers-reduced-motion: reduce)` ).matches) return

    const target = canvas
    const dots:Dot[] = []
    const particles:Particle[] = []
    const ratio = devicePixelRatio || 1
    let isRunning = true
    let isCharged = false
    let frameId = 0

    const resize = () => {
      target.width = innerWidth * ratio
      target.height = innerHeight * ratio
    }

    // A finger isn't followed between touches: on touch there are only a spell's dots (no plain trail), and a stroke ends when
    // the finger lifts, so the next touch never draws a line from where the last one ended
    let isStrokeEnded = false

    const endTouchStroke = (event:PointerEvent) => {
      if (event.pointerType === `touch`) isStrokeEnded = true
    }

    const addDots = (event:PointerEvent) => {
      if (event.pointerType === `touch` && !spell.isCasting) return

      const now = performance.now()
      const last = isStrokeEnded ? undefined : dots[ 0 ]
      const faintness = spell.isCasting ? 0 : measureFaintness( now )

      isStrokeEnded = false

      isCharged ||= spell.isCasting
      startDrawing()

      if (!last) {
        dots.unshift({ x:event.clientX, y:event.clientY, isCharged:spell.isCasting, faintness, createdAt:now })
        return
      }

      const steps = Math.floor( Math.hypot( event.clientX - last.x, event.clientY - last.y ) / SPACING )

      for (let step = 1;  step <= steps;  step++) {
        dots.unshift({ x:last.x + (event.clientX - last.x) * step / steps, y:last.y + (event.clientY - last.y) * step / steps, isCharged:spell.isCasting, faintness, createdAt:now - (steps - step) * 6 })
      }
    }

    // Every dot of the stroke just released (an earlier one's are already stamped with their release) bursts into particles flying off in any direction, a little upwards on average
    const burstSpell = (time:number) => {
      const chargedDots = dots.filter( dot => dot.isCharged && dot.releasedAt === undefined )
      const count = Math.min( RELEASE.maxParticles, chargedDots.length * RELEASE.particlesPerDot )

      isCharged = false

      for (let index = 0;  index < count;  index++) {
        const dot = chargedDots[ Math.floor( index / count * chargedDots.length ) ]!
        const angle = Math.random() * Math.PI * 2
        const speed = RELEASE.speed * (0.3 + Math.random())

        particles.push({ x:dot.x, y:dot.y, velocityX:Math.cos( angle ) * speed, velocityY:Math.sin( angle ) * speed - RELEASE.speed * 0.4, createdAt:time, life:RELEASE.life * (0.6 + Math.random() * 0.8) })
      }
    }

    const drawParticles = (time:number, ramp:string[]) => {
      for (let index = particles.length - 1;  index >= 0;  index--) {
        const particle = particles[ index ]!
        const age = (time - particle.createdAt) / particle.life

        if (age >= 1) {
          particles.splice( index, 1 )
          continue
        }

        const seconds = (time - particle.createdAt) / 1000
        const travel = seconds * (1 - age / 2)

        ctx.fillStyle = ramp[ Math.min( ramp.length - 1, Math.floor( age * ramp.length ) ) ]!
        ctx.globalAlpha = 1 - age
        ctx.beginPath()
        ctx.arc( particle.x + particle.velocityX * travel, particle.y + particle.velocityY * travel + RELEASE.gravity * seconds * seconds, 1 + (1 - age) * 1.5, 0, Math.PI * 2 )
        ctx.fill()
      }
    }

    const drawFrame = (time:number) => {
      if (!isRunning) return
      if (isCharged && !spell.isCasting) burstSpell( time )

      const ramp = shownCharacter.trailRamp
      const agedDots = dots.map( dot => ({ dot, age:Math.max( 0, dot.isCharged ? measureSpellAge( dot, time ) : (time - dot.createdAt) / LIFETIME ) }) )
      const liveDots = agedDots.filter( ({ age }) => age < 1 )

      dots.splice( 0, dots.length, ...liveDots.map( ({ dot }) => dot ) )

      ctx.setTransform( ratio, 0, 0, ratio, 0, 0 )
      ctx.clearRect( 0, 0, innerWidth, innerHeight )

      for (const { dot, age } of liveDots.toReversed()) {
        const isFlaring = dot.releasedAt !== undefined && time - dot.releasedAt < RELEASE.flareTime
        const strength = isFlaring ? 2.2 : dot.isCharged ? 1.6 : 1 - dot.faintness * 0.6

        ctx.fillStyle = isFlaring ? ramp[ 0 ]! : ramp[ Math.min( ramp.length - 1, Math.floor( age * ramp.length ) ) ]!
        ctx.globalAlpha = Math.min( 1, (1 - age) * 0.4 * strength )
        ctx.beginPath()
        ctx.arc( dot.x, dot.y, (1.5 + (1 - age) * 3.5) * strength, 0, Math.PI * 2 )
        ctx.fill()
      }

      drawParticles( time, ramp )

      // With nothing left to draw (the canvas is clear now) the loop rests until the pointer moves again
      frameId = dots.length || particles.length ? requestAnimationFrame( drawFrame ) : 0
    }

    const startDrawing = () => {
      if (!frameId && isRunning) frameId = requestAnimationFrame( drawFrame )
    }

    resize()
    addEventListener( `resize`, resize )
    addEventListener( `pointermove`, addDots )
    addEventListener( `pointerup`, endTouchStroke )
    addEventListener( `pointercancel`, endTouchStroke )

    return () => {
      isRunning = false
      cancelAnimationFrame( frameId )
      removeEventListener( `resize`, resize )
      removeEventListener( `pointermove`, addDots )
      removeEventListener( `pointerup`, endTouchStroke )
      removeEventListener( `pointercancel`, endTouchStroke )
    }
  } )
</script>

<canvas class={classes.trail} bind:this={canvas} aria-hidden="true"></canvas>
