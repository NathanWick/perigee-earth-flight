# Sound review for No Man’s Craft

The sound specialist checks whether the listener could actually hear each event, how far away it is, and whether the volume, pitch and timing match the physical action. Verify with headphones and speakers when possible. Browser measurements establish signal levels and scheduling. They cannot establish how natural the mix feels to a player.

## What determines the sound

- The audio scheduler in `public/flight.js` uses the flight controller’s final movement inputs. Manual burns require both a drive command and a positive throttle. Launch, orbital transfer, return, sunset cruise and the safety flare read their own simulated throttle. A drifting ship can still have a fading visual throttle. It has no sustained drive audio. Hold, walking, personal flight and landed states have no idle motor.
- The slipstream uses speed and the engine's local air density. Surface elevation contributes near the ground. Walking falls include vertical motion. The suit’s flight speed already includes it. Speed alone produces no wind on Luna, Mercury or in space. A powered spacecraft still transmits drive vibration to the pilot through its hull.
- Exterior sound covers air, weather, rivers, the village bells, campfires, distant chopping and wildlife ambience. Shelter softens and filters that mix. A rock ceiling or submersion closes it. Local tools, footsteps, impacts, quakes, swim sounds and drips use the separate effects path. A damped first reflection gives cave sounds depth. Submersion rolls off high frequencies.
- Climate follows the renderer. Rivers use shore distance from the live flow simulation. Field calls use light, region and elevation, with sparser calls in arid terrain. These are ambient phrases, not tracking signals for individual animals. The four nearest visible fire fixtures provide campfire proximity.
- Contact timing follows the gait and impact events. The same terrain material query used by the inspector selects hard ground, soft earth, sand, snow and timber sounds. Water adds splashes. Building and excavation cues fire on successful edits.
- One stereo noise loop and one hull oscillator supply the continuous layers. Short effects end individually. Both buses reach one master with peak compression. The master fades out on mute, pause, the full map and the travel camera. Browser activation and the saved sound preference stay in the existing world system.

## Acceptance checks

Run `node source/test-sounds.mjs` and `node source/test-walk-camera.mjs`. Then check a fresh browser session with sound enabled.

1. Lift off, accelerate and release all movement. The motor cuts out while wind follows speed. Look around without moving the ship. The sound should remain stable. Let gravity take over and listen for the actual terminal flare and a single touchdown.
2. Repeat in thin air, an airless location and orbit. Check personal flight, including a vertical descent. No acceleration command should mean no manual burn.
3. Walk across soft soil, rock, sand, snow and a wooden platform. Enter water, dive, then surface. Enter a cave during rain or music. Listen for a clean separation between outside sources and local sounds. Return outside and check recovery.
4. Try chopping, placing timber, digging from the air and approaching a lit campfire. Pause during a sound, open the map, move between worlds and toggle mute repeatedly. Listen for clicks, lingering loops and stacked copies of the same event.
5. During a busy scene, monitor the master waveform, browser audio load and frame time. Keep the number of continuous sources fixed. Route future effects through the appropriate bus. Keep game state, inventory, AI response and saved data independent of whether the listener has enabled sound.
