# Prompts for the game's sounds

The effects come from Sound generation in ChatGPT (GPT-6.3 Astra, December 2026). There was no API for it then, so each batch was asked for in a chat, downloaded as a zip and put in the bank with `python3 source/sound-model.py WAV_FOLDER VERSION`.

Every batch began with the same rules: only Sound generation and no code synthesis, 48 kHz WAV, close, dry and natural recordings of real materials, no music, voices, echo or background, one hit per file with an immediate start, and takes that differ slightly.

To replace one sound, ask for it by its name below with a sharper description and run the script on a folder that holds only the new files. The other sounds keep the takes they have, but each run encodes them again. For a larger change, run it on the original files of every batch.

Nathan preferred the older chop, mine and dig, and called the new footsteps garbage (2026-12-24). The older chop, mine, dig, timber, earth, snow, sand, rock, plank and splash are in the bank, are built by `source/foley.py`, and should not be replaced before Nathan has heard the new take. Leave their files out of the folder when you run the script on the original files. The rejected steps were bright and gritty: most of a step on grass lay above 600 Hz, where the older one is a low, soft thud around 100 to 400 Hz.

## What made a difference

- Say what the sound must not be. "No plinking drops" kept the rain from sounding like puddles.
- "A boot stepping into a shallow stream" gave a thud. "Clearly watery with splashing droplets and very little thud" gave water.
- Close recordings carry more hiss than an ear hears. `SOFTER` in the script rounds that off, and `SHARP` moves the blow to the start of the file.
- Listen to a change before release. Levels can be measured, realism can't.

## Names

- Tools: crack (last blow through the trunk), ore, shatter, digrock (gravel), stone, joint (beam knocked into a post), pickup, swing, sling, rifle, bolt, latch
- Steps: earth, snow, sand, rock, plank, splash (all older takes)
- Body: stroke (swimming), land
- Large: treefall (leaves first, a thud, then a long settling), boom, bigboom, thunder, rumble, touchdown (ship landing legs)
- Loops of the land: rain, stream, fire, with spark and drip on top
- Animals: call-howl, call-roar and the others in `CALLS`, one animal each
- Steady textures: loop-breeze, loop-engine and the others in the script. Ask for "one continuous texture with an even level and no single event that stands out".
