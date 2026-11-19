"""
Builds public/cactu-craft/full-skins.json: the catalog heads whose skin has a body, not only a head.
The heads page (/cactu-craft/cc-heads) uses it for its "full skins only" filter and for the band's mannequins.

A body counts when its visible front is drawn, not filled: more than one or two flat colors (a signature written on a flat
fill, an editor's transparency checkerboard and a "missing texture" pattern all fail), and it is not a placeholder:
creators often give every head they make the same signature or stock body (the default Steve), so a front repeated on
many heads is ignored. A series of creatures sharing their body (villagers in different hats) keeps it.

Every texture is downloaded once (about 40 minutes for the whole catalog); its measurements are cached in skin-cache.json
beside this script (not committed), so a rerun after the catalog or the thresholds change checks only the new heads.
Needs Pillow.
Usage: python tools/index_skins.py [catalog-url]
"""

import hashlib
import io
import json
import sys
import urllib.request
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from PIL import Image

DEFAULT_CATALOG_URL = "https://raw.githubusercontent.com/TheSilentPro/heads/main/heads.json"
TEXTURE_URL = "https://textures.minecraft.net/texture/"
USER_AGENT = "minecraft-heads-indexer"

HERE = Path( __file__ ).parent
OUTPUT_FILE = HERE.parent / "public" / "cactu-craft" / "full-skins.json"
CACHE_FILE = HERE / "skin-cache.json"

# The site matches textures by this many leading characters, which keeps the index small.
TEXTURE_PREFIX_LENGTH = 12

# Front faces of the right leg, the body and the right arm, with their second layer below them: x, y, width, height.
BODY_FRONTS = [ ( 4, 20, 4, 12 ), ( 20, 20, 8, 12 ), ( 44, 20, 4, 12 ) ]
OVERLAY_OFFSET = 16

# A body has to cover the front faces almost fully, and not be a filler: one color, or two (text on a flat fill, a
# checkerboard) covering nearly all of it
MIN_COVERAGE = 0.9
MAX_DOMINANT_COLOR_SHARE = 0.9
MAX_TWO_COLORS_SHARE = 0.95

# A front shared by this many different textures is suspect: a placeholder, unless all its heads are creatures, a series of
# one character in different hats or colors. Shared by the larger number, it is a placeholder anyway
SUSPECT_SHARED_BODIES = 3
PLACEHOLDER_SHARED_BODIES = 60
CREATURE_CATEGORIES = { "Humans", "Humanoid", "Monsters", "Animals" }

WORKERS = 32


def main():
    # Head names use any alphabet, which a Windows console's code page cannot always print
    sys.stdout.reconfigure( encoding="utf-8", errors="replace" )

    catalog_url = sys.argv[ 1 ] if len( sys.argv ) > 1 else DEFAULT_CATALOG_URL
    heads = json.loads( download( catalog_url ) )
    textures = sorted({ head[ "texture" ] for head in heads if isinstance( head.get( "texture" ), str ) })

    # Entries from older versions of the cache (verdicts, not measurements) are checked again
    cache = json.loads( CACHE_FILE.read_text() ) if CACHE_FILE.exists() else {}
    missing = [ texture for texture in textures if not isinstance( cache.get( texture ), dict ) ]
    print( f"{len( textures )} textures, {len( missing )} to check", flush=True )

    check_textures( missing, cache )

    checked = { texture: cache[ texture ] for texture in textures if isinstance( cache.get( texture ), dict ) }
    front_uses = Counter( skin[ "front" ] for skin in checked.values() )
    print_shared_fronts( heads, checked, front_uses )

    placeholders = find_placeholder_fronts( heads, checked, front_uses )
    full_skins = sorted({
        texture[ :TEXTURE_PREFIX_LENGTH ] for texture, skin in checked.items()
        if is_body_drawn( skin ) and skin[ "front" ] not in placeholders
    })

    index = json.dumps({ "prefixLength":TEXTURE_PREFIX_LENGTH, "textures":full_skins }, separators=( ",", ":" ))
    OUTPUT_FILE.write_text( index )
    print( f"{len( full_skins )} full skins saved to {OUTPUT_FILE.name}" )


def check_textures( textures, cache ):
    """Measures textures in parallel, saving the cache now and then so an interrupted run keeps its progress."""
    with ThreadPoolExecutor( WORKERS ) as pool:
        futures = { pool.submit( measure_skin, texture ): texture for texture in textures }

        for done, future in enumerate( as_completed( futures ), 1 ):
            texture = futures[ future ]

            try:
                cache[ texture ] = future.result()
            except Exception as error:
                print( f"Skipping {texture}: {error}" )

            if done % 2000 == 0:
                save_cache( cache )
                print( f"{done}/{len( textures )}", flush=True )

    save_cache( cache )


def find_placeholder_fronts( heads, checked, front_uses ):
    """The fronts repeated on many heads, or on a few heads that are not all creatures."""
    categories = {}

    for head in heads:
        skin = checked.get( head.get( "texture" ) )
        if skin: categories.setdefault( skin[ "front" ], set() ).add( head.get( "category" ) )

    return {
        front for front, uses in front_uses.items()
        if uses >= PLACEHOLDER_SHARED_BODIES or (uses >= SUSPECT_SHARED_BODIES and not categories.get( front, set() ) <= CREATURE_CATEGORIES)
    }


def print_shared_fronts( heads, checked, front_uses ):
    """Lists the most repeated drawn fronts with an example head, to check what counts as a placeholder."""
    examples = {}

    for head in heads:
        skin = checked.get( head.get( "texture" ) )
        if skin and is_body_drawn( skin ): examples.setdefault( skin[ "front" ], head )

    shared = [ ( uses, front ) for front, uses in front_uses.items() if front in examples and uses > 1 ]
    print( "Most repeated drawn fronts:" )

    for uses, front in sorted( shared, reverse=True )[ :15 ]:
        head = examples[ front ]
        print( f"  {uses:6} heads, like #{head[ 'id' ]} {head[ 'name' ]}" )


def is_body_drawn( skin ):
    """Covered almost fully, and not by one or two flat colors."""
    return skin[ "coverage" ] >= MIN_COVERAGE and skin[ "top" ] < MAX_DOMINANT_COLOR_SHARE and skin[ "top" ] + skin[ "second" ] < MAX_TWO_COLORS_SHARE


def measure_skin( texture ):
    """
    The visible body fronts (the second layer where it is opaque, else the base): how much of them is covered, the shares
    of their two most common colors, and a fingerprint of them to find placeholders repeated on many heads
    """
    image = Image.open( io.BytesIO( download( f"{TEXTURE_URL}{texture}" ) ) ).convert( "RGBA" )
    width, height = image.size
    if width != 64 or height not in ( 32, 64 ): return { "coverage":0, "top":1, "second":0, "front":"" }

    has_overlay = height == 64
    pixels = []

    for left, top, face_width, face_height in BODY_FRONTS:
        for y in range( top, top + face_height ):
            for x in range( left, left + face_width ):
                pixel = image.getpixel( ( x, y + OVERLAY_OFFSET ) ) if has_overlay else ( 0, 0, 0, 0 )
                if pixel[ 3 ] < 128: pixel = image.getpixel( ( x, y ) )

                pixels.append( pixel[ :3 ] if pixel[ 3 ] >= 128 else None )

    colors = Counter( pixel for pixel in pixels if pixel )
    covered = sum( colors.values() )
    shares = [ count / covered for _, count in colors.most_common( 2 ) ] if covered else []

    return {
        "coverage": covered / len( pixels ),
        "top": shares[ 0 ] if shares else 1,
        "second": shares[ 1 ] if len( shares ) > 1 else 0,
        "front": hashlib.md5( repr( pixels ).encode() ).hexdigest()[ :16 ],
    }


def download( url, attempts=3 ):
    request = urllib.request.Request( url, headers={ "User-Agent":USER_AGENT } )

    for attempt in range( attempts ):
        try:
            with urllib.request.urlopen( request, timeout=30 ) as response: return response.read()
        except Exception:
            if attempt == attempts - 1: raise


def save_cache( cache ):
    CACHE_FILE.write_text( json.dumps( cache, separators=( ",", ":" ) ) )


if __name__ == "__main__":
    main()
