# Winter Forge assets

The active manifest contains 23 recordings. Fourteen additions use full MP3s from Kevin MacLeod’s Incompetech catalog, re-encoded at 112 kbps. The manifest lists ISRCs when available, track and recording URLs, terms, duration and both source and distribution digests. The older recordings removed during refinement are outside the release asset directory. [Music licensing](https://incompetech.com/music/royalty-free/licenses/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The built-in OpenAI image generation tool created the original expedition and boss illustrations. These are packaged as `public/winter/expedition.jpg` and `public/winter/frost-warden.jpg`. The generated PNGs were converted to JPEG for local builds.

## Prompts

**Expedition** · A single wide, high oblique view over a snowy Christmas village, its clockwork gift workshop, a luminous ice cavern and an aurora summit with a fractured crystal core. A winding route connects the four locations. Midnight indigo, aurora violet, icy blue, snow-white highlights and warm festival lights. Painterly fantasy realism with an unobstructed twilight sky for interface text and distinct landmarks at thumbnail size. No text or HUD.

**Frost Warden** · A towering armored ice guardian with midnight-blue crystals and a violet core at a snowy stone shrine. The teal and violet aurora, cracked armor and drifting snow suggest a musical crescendo. Wide 2:1 view from a slightly low angle with a quiet lower third for interface lanes. Painterly fantasy realism, distant festive lights, and no text or HUD.

## Validation

The active catalog contains 23 distinct JPEG scenes composed from the original game paintings and individual foreground elements such as the clock, circuit relay, cavern arch, armor, concert lights and village roofs. Regenerate them with `python scripts/prepare-winter-art.py` and Pillow. Runtime playback has no image-processing dependency.

Automated checks verified recording digests and durations, independent campaign song IDs, and valid difficulty charts. These checks establish technical integration. Instrumentation and chart density are documented in the playlist and test evidence. Human assessment of soundtrack quality and chart musicality remains open.
