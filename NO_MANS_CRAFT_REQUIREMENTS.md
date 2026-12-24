# No Man’s Craft
## Game requirements and reference specification

**Baseline** · Playable work branch `work/timber-v74` through preview v130. The historical exported public release was v73. The branch name identifies the starting point. Preview numbers describe working builds and do not imply publication or a Git tag.

**Purpose** · A standalone contract for recreating No Man’s Craft. It defines the experience, world, rules, controls, data that matters to players, known limits and observable acceptance criteria. The reader needs no previous conversation. Exact historical save compatibility additionally requires representative save files and their serialization contract. A product specification alone cannot reproduce the original terrain samples, art, journal encodings or every tuning curve.

### Reading this specification

| Status | Meaning |
|---|---|
| **Implemented** | The baseline has a connected gameplay or UI path. Treat this behavior as required for parity unless explicitly superseded. Presence in the game does not guarantee every combination has been tested. |
| **Partial** | A usable path exists with the stated limitations or a reported failure. Preserve what works and address the named gap. |
| **Planned** | A player request or agreed outcome still awaiting delivery at the baseline. It has no implied date or implementation mandate. |
| **Uncertain** | Evidence conflicts, exact behavior is unverified or a design decision remains open. Do not silently turn it into a requirement. |
| **Legacy** | Historical interface, saved content or dormant experiment. Preserve readable data. Only expose features with a live or explicitly requested user path. |

Unless a paragraph or table row says otherwise, a section inherits its heading status. “Must” describes a required outcome. Numeric values describe baseline tuning, bounds or reference examples as identified. Distances are metres, durations seconds, speeds metres per second and volumes cubic metres unless labelled. Heights above local ground and elevations above a reference level are different readings. IDs are stable within their own catalogues. Target aesthetics and acceptance scenarios describe desired results even where verification is incomplete.

The evidence order is current explicit player intent for the desired experience, live controls and connected game behavior for the baseline, repeatable scenarios for verification, then historical notes for context. An earlier request for a playable checkpoint is a delivery preference. It creates no game mechanic.

### Contents

1. [Identity, promises and play loops](#1-identity-promises-and-play-loops)
2. [Launch, player states and navigation](#2-launch-player-states-and-navigation)
3. [Movement and physical presence](#3-movement-and-physical-presence)
4. [The ship, flight and landing](#4-the-ship-flight-and-landing)
5. [Space, planets and time](#5-space-planets-and-time)
6. [Earth and the living landscape](#6-earth-and-the-living-landscape)
7. [Weather, light and natural hazards](#7-weather-light-and-natural-hazards)
8. [Earthworks, caves and water](#8-earthworks-caves-and-water)
9. [Equipment, gathering and survival](#9-equipment-gathering-and-survival)
10. [Timber, joinery and construction](#10-timber-joinery-and-construction)
11. [Wildlife, companions and the zoo](#11-wildlife-companions-and-the-zoo)
12. [People, quests, combat and giants](#12-people-quests-combat-and-giants)
13. [Cooperative play](#13-cooperative-play)
14. [Saved worlds and user ownership](#14-saved-worlds-and-user-ownership)
15. [Controls by context](#15-controls-by-context)
16. [Presentation, accessibility and performance](#16-presentation-accessibility-and-performance)
17. [Open work, exclusions and conflicting references](#17-open-work-exclusions-and-conflicting-references)
18. [Acceptance scenarios and evidence](#18-acceptance-scenarios-and-evidence)
19. [Reference catalogues](#a-destinations-and-survey-references) · destinations, map points, jobs, zoo, wildlife and altitude bands

## 1. Identity, promises and play loops

**Implemented · GAME-01.** No Man’s Craft is a browser-based 3D exploration and construction sandbox. One explorer can stand beside a ship, walk through a forest, shape a river, build a log cabin, launch into orbit, visit another planet and come home to the same work. The player can also share a room with others. Earth has the richest playable surface. The home settlement blends a stylized inhabited world, a wildlife reserve and an experimental playground with a recognizable real-world geographic frame.

**GAME-02.** The primary motivation is curiosity and ownership. Players choose their destination, pace, activity and degree of assistance. There is no required campaign order, final win screen, mandatory tutorial, purchase, survival countdown or compulsory combat in the reference experience. Persistent gains include buildings, modified terrain, explored wildlife, pets, crafted equipment, completed assignments and giant trophies. A loss of health or a wreck should interrupt play briefly and preserve the world.

| Loop | Entry | Decisions and feedback | Durable result |
|---|---|---|---|
| Explore | Start at Pinecrest or resume a save | Walk, fly, visit landmarks, read instruments, change sky and weather | New locations, survey sightings, saved viewpoint |
| Build | Harvest a tree or spend stored logs | Trim, cut, align, bind, move, duplicate, separate, test support | A physical structure, bridge, gate or raft |
| Shape | Choose the shovel, water tin or water mode | Cut a tunnel, raise a bank, level a site, divert water and observe flow | Terrain edits and water state |
| Befriend | Approach wildlife or open the guide | Identify, adopt, name, assign a collar, call, house or release | Companion roster, eggs and zoo assignments |
| Adventure | Talk to a ranger or find a giant | Observe, sample, hunt, survey, climb, ride or fight | Quest progress, wood rewards, crowns |
| Pilot | Board, recall or launch | Steer, boost, hover, orbit, coast, travel, land or repair | Ship position, condition and flight preferences |
| Cooperate | Create or enter a room | Meet, fly, share objectives, build and observe one another | Shared discoveries and ordered room changes, separate solo progress |

**GAME-03 · Design target.** A child should be able to assemble a recognizably square house from trees using visible affordances. Experienced builders must retain centimetre and degree control, unconventional joints and deliberate asymmetry. The player should understand what will happen before spending stock, destroying a piece, cutting a whole assembly or transferring worlds. A corrected roof should require a precise trim or joint change without reconstructing the whole building.

**GAME-04 · Design target.** Features belong to the whole experience. The same action should have the same controls, feedback, undo and save behavior wherever the game permits it. Consider the effects on foot, in both cameras, in flight, on landable worlds, with touch or controller, in solo and in a crew. Show why a feature differs where atmosphere, terrain, physics or permissions change what is possible. An Earth improvement to the ship should be visible on Mars too.

## 2. Launch, player states and navigation

**Implemented · START-01.** Launch presents the No Man’s Craft identity, a loading phase, current work and progress, followed by a visible, responsive 3D world. A new solo visit starts on Earth at Pinecrest Green in Gilbert, Arizona, near the ship. A valid saved solo world takes precedence. An invited room isolates shared play from that solo session. The normal start must reach actual playable terrain without requiring the player to open an editor, clear storage or choose a renderer.

**START-02.** Critical startup includes the surface engine, hull, surface imagery, weather data, terrain preparation and initial view. Deferred maps and decorative detail may finish after controls become available. Progress must accommodate a slow connection, cached responses, background tabs and fallback rendering. A failed download, invalid engine or genuine stall must yield a readable reason and Retry. The historical “Earth could not start” at “Loading the surface engine” after 22 seconds during unrelated startup work is a regression. Recovery must leave worlds intact.

**START-03.** Scene states include on foot, airborne after jumping, skidding, surface swimming, diving, personal flight, raft passenger, giant rider or climber, parked ship, piloted flight, orbital coast, free fall, automatic approach, ascent, return, interplanetary transit and interstellar transit. Context controls what the same button does. A visible transition or message must explain a blocked transition. Active travel must prevent incompatible simultaneous destinations. An exit, landing, undo or tool switch must leave a coherent state.

**START-04.** The menu exposes resume, context actions, Travel, saved worlds, co-op, companions, backpack, field guide, sky and time, weather, ship settings, water controls, game settings, experiments, diagnostics, controls and change history. Flight actions change with vessel state. The player can back out of a submenu without activating the tool under it. Text inputs own their keystrokes. Pause, focus loss, menu entry and controller disconnection must release continuous actions. In shared play a local panel cannot freeze everyone else's time.

**START-05.** Travel offers Earth destinations, a map and celestial destinations. Reserve cards carry a name, habitat or landmark and featured animals. A field guide is reachable from travel. A map supports zoom, recentering on Gilbert or the player, selection, water overlay, labelled scale and sources, and visiting the selected point. Travel should identify the current destination and settle on safe ground. Reserve visits take the explorer and a nearby ship, normally about 12 m behind the facing direction outside home. World edits persist across trips. Appendix A defines the reference positions. Travel opens as a dial with rings for wild places, landmarks, towns and zoos, planets and zoo animals. The drawer stays available as the list view.

## 3. Movement and physical presence

**Implemented · MOVE-01.** Travel over a globe uses geographic location with local east, north and up directions. The home origin is 33.3100° N, 111.7462° W. Positive east and north offsets in the tables are relative to this origin. Local heading zero faces north. View yaw wraps smoothly past a full turn. Pitch looks up and down with a bounded vertical range. Switching first and third person maintains location, aiming intent, travel direction and tool state.

**MOVE-02.** The standing eye is about 1.72 m above the feet. Ground travel uses approximately 3.2 m/s walking, 11 running and 16 extra sprint on suitable terrain. From v101, L3 inside the open L1 + R1 wheel or the Sprint speed control in Settings toggles the chosen walk sprint: Off, 2× or Super. A new player starts at 2× on foot and in personal flight. The owner's linked computer starts with both Off. Outside the wheel L3 retains its ordinary running or building action. Super accelerates over a sustained ground run toward 620 m/s. It leaves unboosted walking, swimming and flight speeds unchanged. On Earth a normal jump raises the feet about 0.74 m. A grounded step onto timber allows up to 0.46 m. Jumping and hovering cannot add that step to clear a wall. Diagonal motion must respect the intended speed at every latitude. Jump, gravity, surface contact, footsteps and animation respond to actual displacement. Floors, ramps, stairs, bridges, planks and cave levels support the feet. Solid walls, trunks and low ceilings constrain travel. A glancing contact should slide along an obstacle. A roof above the player must not lift the player onto that roof. Closed doors block passage, while an open doorway permits it when physically clear.

**MOVE-03.** On sufficiently steep ground the player can skid downhill. Reference grade begins around 1.18 rise/run and releases near 0.84, with a speed limit around 17. Allow steering, recovery and a visible sense of slope. Gravity and ground clearance also matter at the top and bottom of excavations. A step of roughly half a metre is traversable in the digging and stair contexts. Walking must not teleport through cave layers or oscillate between ground and a deck.

**MOVE-04.** Water contact uses the actual water surface and bed, including pools and underground water. Shallow contact around 0.025 m is detectable. Swimming distinguishes surface travel and deliberate submersion. Reference swim speeds are about 3.35 and 6.4 boosted. Dive and rise use vertical control with rates around 2.75 and 5 boosted. The view, movement resistance, waterline and effects change with immersion. Shallow banks allow a return to walking. In v113 the swimmer follows the waterline above an excavated riverbank. Diving requires space for the shoulders and head. A blocked swim can slide along the wall. Recover an embedded shoulder within its current water cell without changing the edit journal. A submerged torch must lose its usable flame effect. No oxygen, food or thirst survival clock is specified.

**MOVE-04a · Implemented in v130.** Double jump can initiate flight while swimming. Look for a clear position locally when embedded. Keep solid cave roofs and walls intact. Raise the appropriate foot to step over a small obstacle, shift body weight on fast descents, brace on approach and compress at touchdown before recovering. Keep steering and the aiming view stable.

**MOVE-05.** Personal flight is an independent on-foot mobility mode on every solid world. Tools for terrain, plants and construction remain specific to Earth. Double jump or use the flight pack to enter and leave. Rise, descend, hover, steer and boost. Earth reference height limit is about 175 m above terrain and horizontal speeds about 10.5 and 51 boosted. From v107, placement, Bind and Adjust use the same movement speeds, acceleration, braking, steering and sprint settings as ordinary play. Changing tools or nudging wood must keep the movement stick responsive. Precision steps apply to the piece itself. Personal flight must respect timber walls and ceilings until the player moves clear. Access to tools remains important, particularly aerial earthworks and elevated construction. In third person fast travel extends the body into a forward, arms-out flying pose. Ease back to upright hover and landing. In first person looking down must reveal connected legs, feet and lower torso, with arms holding the selected tool and optional light. The first-person torch flame sits just above eye level, to the left of the aim point. No empty gap at the hips or detached limbs.

**MOVE-06.** Third-person composition follows the player with clearance from obstructions and accounts for camera displacement when aiming. A centre reticle, projected tool contact and actual hit should agree from either camera. Looking around while holding a pinned workpiece must keep the workpiece fixed. Zoom is available in exploration and flight and can return to its default. The rifle has a distinct scope.

## 4. The ship, flight and landing

**Implemented · SHIP-01.** The home ship rests roughly 14.8 m east and 5.45 m north of home with heading about −0.42 rad. Display its direction and range when separated. A nearby explorer can board. A distant explorer can recall it via the context command or quick wheel. Keyboard interaction changes at roughly 17 m. Controller boarding requires a nearby facing target at about 11 m. A movable piece under the reticle takes priority over controller boarding. A missed lift must never summon the vessel.

**SHIP-02.** Leaving a parked vessel places the explorer beside it at safe walkable ground, facing back toward it, normally about 5 m from its centre. In third person the pilot emerges at the canopy, strides along the wing, pushes off, follows a jump arc under local gravity and bends at the knees on contact. Boarding reverses the path with a boost up to the wing. In v105 the rear-hinged cockpit canopy opens before the pilot steps over the rim. The pilot turns forward, bends at the knees and hips, sits with boots in the footwell and reaches toward the controls. The canopy must close before flight control returns. The hatch and seat sequence is shared by Earth and other solid worlds. Suppress repeated boarding input during the transfer. Respect reduced motion. Use a direct transition when a safe transfer cannot be animated. Retain orientation continuity, avoid placing feet inside a landing leg, wall or steep drop and allow immediate reboarding. An airborne vessel cannot be exited like a parked one.

**SHIP-03.** The same craft should feel agile a few metres up and capable of crossing a planet or reaching orbit. Flight responds to forward, reverse, strafe, ascent, descent, pitch, yaw, boost, brake, bank and gravity. Baseline dynamics use SI units and a 120 Hz simulation reference. Motion must remain stable across display rates. Reverse thrust has about 72% of forward speed and strafe about 89%. Near-surface cruise starts around 14 m/s and increases with clearance. Speed scales continuously with altitude, with sustained boost ramping over about 0.86 seconds. Extra boost has a further 1.36 multiplier. High-speed powered travel brakes briefly upon release. Free drift, powered hover, course hold and altitude protection remain distinguishable.

| Flight mode | Expected behavior |
|---|---|
| Launch | Clear the surface and obstacles, retract the landing configuration and allow deliberate manual steering. An assisted launch rises to roughly 26 m unless interrupted. |
| Level assist | Reduce unintentional pitch-driven descent near ground, constrain closing rates and ease toward full pitch control at high altitude. Manual vertical input remains available. |
| Course lock | Capture a moving course above roughly 30 m. Allow looking around independently. Releasing the lock returns steering to the pilot. |
| Hover | Brake to a controlled hold. A player can resume powered travel. |
| Orbit assist | Climb to about 1,250 km and establish tangential orbital velocity for the current body. Preserve view continuity at the end of the climb. |
| Coast | Available at high altitude, nominally above 100 km. Unpowered orbital motion and gravity determine the path. Deorbit can initiate a retrograde descent on a landable body. |
| Free fall | Release powered support, allow acceleration and atmospheric slowing. Accelerated fall scales back toward normal time near the ground. |
| Automatic landing | Acquire a safe site, decelerate through altitude and cloud bands, flare, contact, settle and stop. Permit abort. Explain blocked sites or an orbit-only destination. |
| Return home | Fly toward Pinecrest and land. Keep a repair/recovery path from remote or damaged states. |
| Sunset chase | Find the westward sunset region from astronomical time and solar altitude, with a smooth course and an exit to ordinary flight. |

**SHIP-04.** The vessel must visibly cross atmosphere, cloud decks, haze, terrain and local objects at the same places that affect its flight. Gravity, density, temperature, drag, heating, thrust, entry vibration, lateral motion and approach velocity matter. Earth reference atmosphere extends toward 160 km. Heat and buffet depend on conditions. A fast dive should give warning and sufficient control to recover. Camera shake is reducible. Automatic landing speed choices include 1×, 2×, 4×, 8× and maximum. Acceleration applies to the transit portion, returning to 1× for touchdown. A held fast-forward setting must never skip the flare.

**SHIP-05.** The last roughly 2–3 seconds must feel progressively softer, with diminishing descent speed and a conspicuous thrust plume, smoke or displaced ground material that spreads and dissipates. Long landing struts independently meet the sampled surface beneath the feet. The reference support clearance is about 3.25 m. Keep the body and wings above the ground. The parked pose and each contact must stay fixed relative to terrain, buildings and nearby objects through a full camera orbit. A camera rotation alone must never change leg length or cause a sliding illusion. Actual terrain edits under a foot may require new support. Avoid intersecting solid structures or trapped exits.

**SHIP-05a · Implemented in v84.** Earth, Luna, Mars, Mercury, Venus and all generated solid worlds share descent assistance. With hover off and after the initial launch hold, releasing thrust permits free fall. Slow for the ground, arrest lateral drift and use the same terminal approach as manual descent and guidance. The final 3.25 m normally take 2.6 seconds in real time with vertical speed declining from about 2.5 m/s to zero. A shorter drop may use only part of this curve. Let renewed thrust interrupt the burn. The HUD identifies the landing burn, vertical speed and current world. The struts unfold at staggered heights below 86 m. Dust starts within 22 m, spreads outward on touchdown and fades. Show warm soil on Earth, rust on Mars, silver grit on Luna, ochre on Mercury, gold haze on Venus and terrain-tinted fines or ice on distant worlds. Gravity affects the arc and settling time. Avoid soil plumes over open water. Orbit-only worlds remain inaccessible. Earth has individual terrain and pad obstruction queries. From v87 other solid bodies have sloped regional ground and independently sampled foot contacts. Clearance from every decorative rock remains uncertain.

**SHIP-05b · Implemented in v86.** Preserve low-speed precision next to the ground. From 12 to 210 m of clearance, introduce up to 7.5% more cruise speed relative to v84. Boost builds over roughly 0.86 s. Its clearance term is 9% stronger and its normal target is capped at 2,016,500 m/s before the extra drive multiplier. A boosted approach may complete the same 3.25 m flare in about 2.39 s. Retain the unboosted timing and the ability to abort.

**SHIP-05c · Implemented in v87.** A parked craft retains one ground position, heading and contact point per leg as a player walks past it or orbits the camera. The slope seen from a wing, on foot or at a distance should agree with the touchdown slope. A hill in front of the hull should occlude it. The player, hull, contact shadow, feet and horizon must agree on the same surface. Repositioning the local coordinate origin must not change its height. These requirements also apply to generated solid worlds.

**SHIP-06.** Hull starts at 100 and armor displays as a percentage of its own capacity. Explorer is the default with level flight and heavy armor on, invincibility off. Difficulty multipliers are Explorer 0.62, Pilot 1 and Expert 1.65. Heavy armor has 120 points and absorbs up to 81% of incoming scaled damage, light has 50 and absorbs up to 52%. Remaining damage reduces hull. Invincible mode protects the ship. Impacts may damage or break eligible built material. Ship damage, armor loss and altered structures must be distinguishable. Show warnings, an impact undo, repair and home rescue at zero hull. Player health is separate from ship condition.

## 5. Space, planets and time

**Implemented · SPACE-01.** The planet chooser and sky selection connect the current location to the Solar System and a repeatable fictional star field. A preview identifies destination and type before engaging the drive. Keep a clear return-to-Earth route. Travel follows visible departures and arrivals with no unexpected camera flip. Reference durations are about 16 seconds within a system and 22 between stars. Interstellar travel can reach an apparent 800,000 km transfer scale before returning to a roughly 1,250 km arrival orbit. Preserve destination and travel state over a valid save where supported.

**SPACE-01c · Implemented in v113.** During an unpowered descent toward a solid surface, the ship trims its nose toward its downward flight path by up to 12 degrees, then levels for touchdown. This does not direct the camera or steer the trajectory.

**SPACE-01b · Implemented in v112.** A sighted Moon or planet shows a straight-line estimate to the surface at current speed. A stationary pilot sees a stationary indication. The estimate excludes acceleration, alignment, braking, orbital motion and the timed guided drive. During approach to the Moon, an 8,192 × 4,096 lunar map or its 4,096 × 2,048 counterpart adds surface detail. Both use NASA LROC reflectance and LOLA relief. The compact sky map remains available while loading. Through the last 8.2 km, the terrain merges into the globe with clear airless sightlines. The ship stays opaque.

**SPACE-01d · Implemented in v112 and refined in v117.** Both nozzles sit behind the wings and clear the fixed structure through 110 degrees of rotation. Twin engine outlets pivot down for liftoff and landing, angle between lift and forward drive, and turn aft in forward flight. Exhaust follows the outlet axes as the pilot orbits the camera. Ground wash follows downward thrust. Dust settles after contact. Coasting lets the exhaust die away. Nozzle animation reflects the flight controls and leaves the flight path unchanged.

**SPACE-01a · Implemented in v111.** From Earth the Moon uses the same topocentric direction while walking, flying or in orbit. Its disc uses LROC imagery and phases. Its apparent diameter is enlarged for play. The Moon is occulted by Earth. On foot, Travel → Planets → Moon can point the camera at it. If it is below the horizon in solo mode, the player may explicitly advance time. A pilot can aim and select it with Y, triangle or a click. The drive flies to the Earth-facing hemisphere. The game uses simplified tidal locking and procedural close terrain. Distant terrain fades before the edge of the detail grid.

**SPACE-02.** Body table values give radius and gravitational parameter, plus simplified orbital and spin reference periods in Earth days. Negative spin is retrograde. Luna shares Earth's solar orbit reference. Sol is the parent star. Orbit-only bodies enforce a safe standoff near 110 km. The five solid Solar System targets support landing. Surface gameplay depth outside Earth varies.

| ID | Name | Character and access | Radius m | μ m³/s² | Solar radius AU | Year d | Spin d |
|---|---|---|---:|---:|---:|---:|---:|
| 0 | Earth | Homeworld, landable | 6371000 | 3.986004418e14 | 1 | 365.25 | 0.99727 |
| 1 | Moon (Luna) | Airless moon, landable | 1737400 | 4.90487e12 | 1 | 365.25 | 27.32 |
| 2 | Mars | Red desert, landable | 3389500 | 4.28284e13 | 1.524 | 686.98 | 1.026 |
| 3 | Mercury | Rocky planet, landable | 2439700 | 2.2032e13 | 0.387 | 87.97 | 58.65 |
| 4 | Venus | Sulfur plains, landable | 6051800 | 3.24859e14 | 0.723 | 224.7 | −243 |
| 5 | Jupiter | Gas giant, orbit | 69911000 | 1.266865e17 | 5.2 | 4333 | 0.414 |
| 6 | Saturn | Ringed giant, orbit | 58232000 | 3.79312e16 | 9.55 | 10759 | 0.444 |
| 7 | Uranus | Ice giant, orbit | 25362000 | 5.79394e15 | 19.2 | 30687 | −0.718 |
| 8 | Neptune | Ice giant, orbit | 24622000 | 6.836529e15 | 30.1 | 60190 | 0.671 |
| 9 | Sol | Stellar orbit | 695700000 | 1.3271244e20 | — | — | — |

**SPACE-03.** There are 4,608 × 2,048 addressable fictional systems. Each has a star and three planets b, c and d, in that order. Addresses begin at 100. Each successive group of four identifies one system. System names cycle through Aster, Ember, Iris, Orin, Nova, Cael, Lumen and Rhea, followed by an uppercase base-36 system index. Planets can be violet highlands, garden planets, coral mesas or glacial plains. The same address must preserve name, appearance, terrain character, radius, gravity and type across visits and clients. Stellar targets remain orbital. Fictional planets are solid. This address space is distinct from the visible astronomical catalogue.

**SPACE-04.** The sky is time-aware. Date, UTC, local solar time, position, planetary orientation, daylight, stars and shadows must agree. Earth uses the apparent Sun and sidereal rotation. The visible stellar reference includes 5,044 Hipparcos J2000 stars and 89 figure records with optional constellation lines and labels. Brightness, occlusion and latitude affect visibility. The sky panel offers actual time, manually chosen UTC within 1900–2100, hold, 1×, 60×, 600× and 3,600×. Fast-forward toggles a 600× clock. Keep sky acceleration distinct from flight time compression. Always day, calmer conditions and seasonal visuals are intentional overrides. Crew changes to shared time must also reach late arrivals.

**SPACE-05 · Implemented in v86–87.** A destination resolves from a distant body into a growing disc early in the approach. Show the sunlit limb, night side and surface or atmospheric variation. Avoid a constant bright perimeter. The star field has contrast and restrained variations in brightness. The apparent direction of each star stays consistent as the view turns. Other solid worlds have world-locked relief, bands of different material, ground grain and small pebbles at progressively finer distances. Earth retains its own geographical and ecological detail. At the standard distance setting, local detail remains fully present through 4.75 km and fades into the global view by 8.2 km. Inspect ridge edges from 4 km while traversing sideways. Visible oscillation, a discontinuous ridge or a distinct second silhouette is a defect. Quality at every altitude and hardware setting remains a review target.

## 6. Earth and the living landscape

**Implemented · EARTH-01.** The globe, approach view, map and local playable terrain depict one geographically continuous Earth. A distant coastline must resolve into the same shore the player can land on. Mountains have mass in profile and from above. Terrain, shading, shadows, water, collision, height readouts and landing checks must generally agree. Crossing a detail boundary must not change the identity of a landmark or a saved object. Geographic sources include Natural Earth 1:10m waterways, 2024 Census TIGER/Line Maricopa features and selected roads, Mapzen relief and NASA Blue Marble imagery. Real locations, simplified relief, authored destinations and fictional biomes coexist. This is recreational geography with approximate scale and water coverage.

**EARTH-01a · Implemented in v98.** Walking, turning and retracing a path must leave the surface continuous at all longitudes. Snow and bare ground must stay fixed across changes of detail, without exposed seams, false steps or vertical strips. The walking surface must agree with the visible slope. Small deposits and collectibles retain their volume and stay aligned with their interaction targets.

**EARTH-02.** Home is a functioning settlement and a staging area. Preserve the green, paths and roads, recognizable clocktower square, manor and settlement buildings, ranger meeting places, accessible woodwork, nearby zoo, decorated seasonal trees and parked vessel. Maintain walking clearances, entrances, stair and roof support, usable space inside buildings, shadows and interaction with eligible settlement timber. Surrounding country includes hills, summit, woodland, exposed ore, river valleys, lakes, caves and wildlife. Safe arrival must work when work done by the player changes the area.

**EARTH-02a · Implemented in v90.** Pinecrest Green has an open promenade with wooden rails, lamps, banners, a double-height inn with two stair galleries, side wings, ten cabins, a market, a well and a clocktower. Expose the shapes that hold a building together. Roofs have pitched faces and triangular braces. Decks have individual planks, and railings have turned uprights. The player can take a structural piece or crosscut it in place. A removed part leaves a real gap. Fixed settlement members remain anchored until released or damaged. A fully simulated collapse of the settlement is outside current behavior.

**EARTH-02b · Implemented in v90.** The zoo uses two levels of timber decks, railings, bridge planks, sloping canopies and planted animal spaces. Preserve all 56 house numbers, 40 resident exhibits, 16 available homes and every existing pet assignment. Decks sit at 10 m and 15 m in the local chart. Adjacent homes in the seven by eight arrangement have 97 links per level. An arrival on the upper deck must have a view of its resident. A lower deck has an overhead limit. The colored marsh and sand areas are habitat decoration. They do not add a new swimming or digging mode.

**EARTH-02c · Legacy.** Generic block placement and block-by-block demolition are retired. Dig remains a terrain tool. Old construction edits, including materials, terrain cells and references to harvested settlement timber, remain readable. Saved player structures keep their world coordinates. The replacement town has a different footprint, so a player-built extension to an older building may meet a different wall or open space.

**EARTH-03.** Earth includes recognizable mountain chains, snowlines, high plateaus, sharp ridges, basins, coastlines, islands, arid washes, eroded canyons, plains, grasslands, marshes, reefs, glacial features and upland lakes. Height detail spans continent, region, ridge, bank and foot scale. Relief should read during orbital approach without an abrupt replacement of the ground. Preserve steep silhouettes around Everest and Himalayan approaches, regionally distinct Arizona and Colorado waterways, and continuity through the atlas points in Appendix A. Water and roads affect where vegetation appears.

**EARTH-03a · Geography across saves.** Earth is finite. With the same game version and terrain settings, a new save starts with the same underlying land, major peaks and waterways at each coordinate. Exploration discovers places on that Earth. Each save retains its own changes. The broad landscape follows geographic data. Finer slopes combine repeatable local detail at different orientations and offsets. Related shapes are possible. A source relief pattern spans 8.192 km and can repeat within the preserved district around Gilbert. The surrounding landscape, river valleys and local ground detail also affect the final shape. There is no guarantee that every summit is unique.

**EARTH-04a · Implemented in v115.** The player’s parked ship, including each wing, and existing construction take precedence over trees. Exclude standing trunks and crowns that would grow into settled timber. Keep trees clear of the ship’s footprint. A passing ship, moving log, tunnel or high bridge must not suppress unrelated trees. A tree hidden by a temporary obstruction can return when the obstruction moves. Preserve the cut and stump record. An excluded tree must have no collision, nest, shadow, axe or laser target.

**EARTH-04.** Forests are walkable places with clearings, dense pockets, related trees in a stand, variation in height and crown, open edges and changes in undergrowth. Climate, elevation, water, biome and season affect the mix. A pine-dominant patch is reasonable in an appropriate habitat. Arbitrary uniform spacing or a random species lottery at every trunk is undesirable. Pines, broader deciduous crowns, autumn foliage, tropical forms and winter cover should read as distinct. The original sparse tree population coexists with denser stands. Reference spacing layers are about 19 m and 5 m. Harvested locations must remain recognizable. Avoid growth across major paths, water, occupied timber and protected landing areas.

**EARTH-05.** Ground detail includes lit grass blades, wildflowers, ferns, leafy and berry bushes, rock fragments, clustered stones, soil, bark and snow. Reference small-object spacing layers are 3 m and 9 m, subject to habitat. Ground fibres use a 2,048-pixel detail layer with angled-view filtering where supported. Color, shading, contact, shadow and size distinguish grass from a targetable bush and terrain from a mineable stone. Near trees have readable trunks, crowns and contact. At altitude, broader clumps remain visible during approach, fading progressively near the outer canopy range around 1.65 km. Density and detail changes are staggered during landing. **Partial.** Visible transitions remain possible at reduced quality and high speed. Elimination of conspicuous mass pop-in is a visual acceptance target.

**EARTH-06.** The wildlife habitats and named reserve compositions are part of world identity. Frostcut reads cold and rocky, Amberwood autumnal, Mirage Springs dry with an oasis and Pearl Lagoon marine. Flora, ground colors, animals, water and sound should support these differences. Decorative or procedural objects that become interactive must have stable identities independent of camera, render distance and visiting order.

**EARTH-07 · Implemented in v87.** Gilbert intersections are marked by small physical signposts. A nearby sign identifies both streets, for example Santan Village Parkway and Williams Field Road. The reference inventory contains 504 selected intersections from the 2024 Maricopa County TIGER/Line road survey. Avoid gray road imprints across the hills and forest. Retain the underlying survey, settlement paths, map destinations and player construction.

**EARTH-08 · Implemented in v90.** Travel → Earth (U) offers Random land and seven feature searches alongside the named destinations. Each request searches fresh world locations. On success, arrive on foot in first person, facing the attraction where applicable. Preserve time, weather and the active world. Show the name and coordinates, and leave the ship on a nearby dry landing site. Closing Travel cancels the search. An unavailable map, interrupted journey or unsuccessful search must leave the player in place with feedback. Navigation to the next result must remain available.

| Search | Required destination |
|---|---|
| Random land | Dry walkable terrain with clearance, free of trunks and open shafts. Avoid the open ocean and rivers. |
| Riverbank | An inland, active channel with dry footing and visible water roughly 10 m ahead. Account for bends, river widths and present water depth. |
| Cave or Lava tube | A surveyed entrance of the selected type with dry standing space about 8 m outside and usable headroom through the mouth. |
| Forest | A woodland containing at least seven live trees within 23 m. |
| Mountain | A high location with relief and a downhill view. The reference uses at least 400 m of game elevation and a drop greater than 24 m within a 480 m sightline. |
| Desert | Dry terrain in an arid climate with a local dryness score of at least 0.72. |
| Coast | Walkable dry ground near an actual sea edge, oriented toward water. |

**EARTH-09 · Implemented in v91.** Search the playable Earth between approximately 75° south and 75° north. Keep the named stops separate. Reject unsuitable sites and candidates within 1,200 km of Gilbert, the current Earth position or any of the last four successful random trips across all search types. Use the shorter route across the date line. The recent list lasts for the page session. The ship search extends to about 72 m. After 24,000 attempts the player can retry. Random destinations can recur on later trips. There is no promise of an even distribution among countries or of a match for every named reserve type.

**EARTH-10 · Implemented in v91 and revised in v117.** A collapsible north-up minimap follows the player on Earth. A mint arrow shows position and heading. Nearby terrain shows land, water and the parked ship within local range. The map can zoom from 120 m across to the entire Earth by scrolling over it. Shift-click toggles between the widest view and 800 m across or closer. The larger minimap has a corner collapse control and no bottom toolbar. A successful random trip selects World. Allow the player to keep the display collapsed. Hide it during interplanetary travel, on other bodies and while a competing water or ship warning display needs the space.

**EARTH-11 · Implemented in v91.** Tapping the minimap opens the larger map at the same scale. Entering the Map tab directly on Earth starts at the player's location. Show current latitude, longitude, distance from Gilbert and position on a small world overview, separate from any selected travel point. Draw the YOU marker above other labels. Keep destinations, water visibility, drag, zoom and travel controls accessible. World shows the full extent. Locate me clears the target and recenters the player. Gilbert is an explicit destination. On other bodies the Earth map must not imply that the player is standing at Gilbert. Positions outside Earth's outline are ineligible for travel.

## 7. Weather, light and natural hazards

**Implemented · SKY-01.** Daylight, dusk, night, sunrise, stars, cloud cover, surface shadows, haze and horizon colors must tell a coherent time-of-day story from both the ground and space. A torch is useful in deep shade and underground. Fires illuminate nearby surfaces. Wet or snowy terrain and water reflect environmental change. Distant ridges separate through blue haze. A high-altitude shell of clouds gives way to visible decks and passing cloud interiors. A cave or roof provides meaningful shelter where geometry is solid.

| Forecast | Required character |
|---|---|
| Dynamic | Evolving local conditions with an editable intensity, ambient light, coverage and precipitation |
| Clear | Open visibility and direct sunlight as time allows |
| Cloudy | Cloud layers, soft light and moving shadows |
| Rain | Visible streaks and wet-weather ambience, reduced visibility and appropriate ground contact |
| Thunderstorm | Darker sky, substantial precipitation, lightning and thunder |
| Haboob | Approaching dust, warm suspended material, low visibility |
| Tornado | Distinct rotating funnel, weather movement and a readable local hazard |
| Hail | Falling hail and visible near-ground impacts |
| Pee rain | Deliberately playful alternate precipitation with its own label and appearance |

**SKY-02.** Storm levels run from 1 to 5, from light through extreme. Show the current condition and level in the HUD and allow manual selection. Change intensity separately from the forecast. A manually triggered earthquake has a time-limited sequence of about 22 seconds. Ground or ship shake can be reduced independently of the event. Seasonal Christmas presentation is switchable and includes decorated pines and winter detail. Weather, time and relevant seasonal switches can be shared in a room. Local effects settings remain personal. **Uncertain.** Exact physical destruction or hydrological contribution from each storm type is not established. Do not count decorative rainfall as a guaranteed volume of stored water.

## 8. Earthworks, caves and water

**LAND-01b · Implemented in v115.** In a cave or shaft the shovel targets the first exposed rock face at the reticle within 4.55 m, including a suspended ledge, narrow pillar and ceiling. Face contact takes priority over walkable clearance. Downward digging can deepen the same shaft while retaining the floor underneath both feet. A transparent amber volume shows the intended cut. The side view shows a section through a surface scoop or the remaining solid rock in a cave stroke, with estimated cubic metres. Exclude existing voids and protected construction. A preview must never change the save or water state.

**LAND-01c · Implemented in v118.** At a rounded cave face, the impact belongs at the first visible triangle under the crosshair. Remove the supporting rock, even if a smoothed edge extends into empty space. The Dig laser reaches 24 m and the shovel reaches 4.55 m. Aim at the newly exposed wall immediately after a cut. Never extend the tool range, clear protected construction or count empty air toward the cut. A report of white triangular wedges at the edge of surface excavations remains open.

**LAND-01d · Implemented in v119.** Aim directly at a visible sliver, including material left between cuts less than a metre apart. The laser and shovel remove the layer at the contact within reach. Torches use the same contact point and face normal, with room for the torch arm. A launched torch follows its curved path.

**LAND-01e · Implemented in v120.** A cliff mouth reveals the same soil and stone as a player cut. The opening darkens with depth. Rocks and shrubs need ground support.

**LAND-01a · Implemented in v112.** The shovel cycles through Dig, Fill, Level, Dev and Cavern. In Dev, click or RT toggles a read-only comparison of nearby changes. Blue marks excavations and gold marks fill. The white grid traces the original terrain. Inspection preserves the edited collision surface and adds no world changes.

**Implemented · LAND-01.** The shovel replaces the former terrain palette as the normal editing interface. Equip Dig, Fill, Level, Dev or Cavern and always show the active mode, target, scale and input hints. Project the brush on the actual surface with concentric marks and depth feedback. Ordinary strokes reference about 35 cm, rising to roughly 50 cm with improved equipment in supported contexts. Dig lowers or excavates material. Fill raises soil or backfills an opening. Level matches ground under the player. Repeated strokes persist. A held action must respect action timing and stop on release, pause or a mode change.

**LAND-02.** Aim down for shafts, forward for passages and upward for steps or a climbing exit. Distinguish surface soil, roof thickness, subsurface openings, floors and ceilings. Expose warnings when approaching a hollow and feedback when opening one, restoring ground, making a step or connecting water. Preserve underground access, support under the feet and at least standing clearance for traversable tunnels. Detect a low ceiling or separate overlying terrain. The underground experience includes lava tubes, quartz caves, karst, galleries, springs, cathedral-like chambers and lakes. Placed lights must function there.

**LAND-03.** In personal flight, a downward aimed shovel shows a surface-normal animation and supports 3, 6 and 10 m radii at up to 120 m reach. Use the on-screen buttons, brackets or D-pad down and up from 2 m in personal flight. Aerial control should let the player shape channels, prepare a building site or raise a substantial dam. Wide operations have observable limits and feedback. Keep exact hand-sized work available from the ground. Terrain changes under loose timber should wake nearby bodies. A separate, explicit Level soil action can prepare eligible sites during square construction or a locked move. See WOOD-16.

**WATER-01.** Distinguish ocean, lagoon salt water, rivers, lakes, flooded lowland, groundwater, cave water, fresh springs and player releases. A fresh water objective must reject a saltwater sample. Swimming, shoreline visibility, filling the tin, rafts and ground elevation use the water surface at the current position. The waterline should survive changes of camera, map scale and travel. Water that disappears behind the radar edge can continue downstream.

**WATER-02.** The river reference includes 69,022 surveyed reaches with bends shared by the globe, approach, ground and atlas. Preserve mouths, main gauges, connected ends, downstream direction and confluences. Wider channels should have a bed, bank, floodplain and visible course through terrain. Four detailed reserve networks include progressively tighter S-curves, tapered branches, tributaries of tributaries, and occasional side channels that reconnect around a bar. Hills, ridges, saddles, erosion-like relief and valley bottoms should explain why the channels run there. The visual reference is an aerial view of a broad dark river in dry reddish terrain fed by many thinner, branching ravines. Different scales of curve must coexist.

**WATER-03.** The detailed reserve bank reference has roughly 4 m sampling with local refinement. Established central reaches about 340 m either side of the local origin and the Frostcut gauge out to 600 m are preserved where applicable. **Partial.** New local tributaries do not imply a newly simulated drainage basin at every point on Earth. Exact real-world river alignment, rainfall-driven erosion and civil-engineering accuracy are outside established parity.

**WATER-04.** Finite releases spread into available low ground, collect in depressions, move through cuts, spill over crests and drain through a breach. Retain volume subject to actual sources, sinks and simulation limits. Water must not jump an intact ridge or duplicate volume whenever the map is reopened. A river barrier can leave a gap, hold back water, divert the flow, lower downstream water, overtop or release an impoundment after excavation. From the ground and at a distance, dry dams and exposed beds take precedence over the original river colour. Fill raises the bed of a cut-off reach without introducing water. Flow returns only when a supply reaches it. The Fill readout supports River open, Dam holding, Holding, Overflow and Flow diverted. Report lake rise, downstream extent, remaining height to spill and the bearing and distance to a low point where known. Preserve snowmelt and downstream response where present.

**WATER-05.** Water god mode is optional. Choose Pool 100 m³, Surge 600 m³ by default, or Deluge 2,400 m³. Enable with or without an immediate release, drop again, disable or explicitly clear simulated water. Release ahead on foot or below the ship. Underground targeting respects the current gallery. A north-up 161 m map displays turquoise water, a gold player marker, chosen quantity and useful release or flow feedback. Local releases and flow state must survive a compatible solo save. Room editing and private water snapshots have distinct scopes.

**WATER-06 · Implemented in v86.** Earth’s watershed rules apply across the surveyed world. Wet uplands supply rivers. Snow cover and the potential for melt also contribute, including where direct rainfall is scarce. A barren ridge may be dry. A new reach needs a viable downhill path into the drainage network. Keep its surface, bed and banks connected through bends and tributary mouths. The reference adds 23,766 reaches across 2,033 catchments, including 390 snow-fed catchments, to the 262,067 detailed channel segments present at v85. Preserve established water identities, including the five reserve courses. Catchment geography is generated in advance from climate and terrain. Dams and flooding respond during play. Seasonal regrowth of the river network, a full soil moisture cycle and real-time glacier mass balance are unspecified.

**WATER-06a · Implemented in v115 for new worlds.** Natural tributaries may occur across suitable Earth terrain outside the protected starting area. Rainfall, highland snow supply, low saddles, local slope and accumulated runoff govern the network. Rivers can merge, wind through valleys, drain into an existing course or the sea, or end in an inland pool. A particular region may be dry. The detailed map and minimap follow the same courses as the terrain. The first Riverbank search in a new world looks for a branching stream and checks the bank for a safe dry arrival. Continental zoom omits minor channels. Damming a generated channel must raise upstream water, delay downstream loss and refill, account for tributary inflow and eventually release transient simulation resources after recovery. Saving during an event must preserve its state. Previously saved worlds and their copies keep original terrain, excavations and builds, including after export and import.

**WATER-07 · Implemented with limits in v88.** The player may leave an impoundment, ascend, travel far away and return during the same running game. The pool continues to fill or drain. A closing dam reduces downstream flow after a travel delay. Overflow or a breach sends a separate recovery downstream. Several edits can be in flight together. An unaffected tributary keeps its contribution. A confluence dilutes a deficit in proportion to the contributing widths. A crossing without a junction does not transfer water. The last affected reach recovers in sequence. At a sea outlet, a river may deliver less water without lowering the ocean.

The fine-scale response travels at roughly 10 m/s. Intercity travel is accelerated, allowing a continental front to be followed in minutes. The changed region, the ground under the player, the flight view and the map should agree. No simulation boundary is implied by the 161 m inspection map or by the pilot’s visible area. Only changing sections need to keep advancing. A settled pool or persistent diversion keeps its final level and discharge. A returned-to-normal route retires. A finite pour can be retained in a basin, enter a river or the sea, or settle to a negligible film. Track the volume accepted by natural water separately from the amount still on the ground. Resuming a solo save should restore in-flight events.

**WATER-07a · Implemented with limits in v101.** A connected river can still flow through gaps. The Fill guide gives distance and direction to a bypass when one is found. Natural cave floors accept fill. An obstructed underground stream rises on the spring side and recedes toward the lake on the other side. When water passes over or around the crest the lower reach refills. Restoring a save preserves a partially filled reservoir. This is a bounded channel model. Complex systems of multiple dams on one reach and arbitrary pressure flow in flooded tunnels remain unverified.

**WATER-07b · Implemented in v119.** Keep the timing of distant losses and refills as the player moves away. A distant wave requires no repeated local atlas uploads. On arrival, display the current depth and continue from that point. Fast travel advances the water clock. Pausing to browse the map freezes time and permits a fresh snapshot. This does not promise offline simulation or a full fluid grid for every river worldwide.

**WATER-07c · Implemented in v120.** Water follows open passages around a raised island, including the connected diagonal of a water mesh cell. A local rise may wet low banks. The map must preserve both channels where visible. The last plug can still cause upstream pooling and downstream drawdown. Local widening is an approximation of the change in water level.

**WATER-07d · Implemented in v123.** Natural cave lakes and new water entering a cut must form a continuous surface over wet cells at every longitude. Flight, looking down and moving by fractions of a metre must never expose alternating strips of floor. Preserve actual dry areas and differences in water level.

**WATER-07e · Implemented in v124.** Repeated brush strokes on a dam should reuse untouched terrain and unchanged reservoir contours. Changes to the sill, storage boundary, fine grid or outlets must affect the next solve. Visible water, dry ground, downstream timing and mid-event saves must stay consistent as the player moves and returns.

**WATER-07f · Implemented in v125.** Shovel and excavation strokes should update local terrain, retaining unchanged distant detail. Surface and roofed channels exchange water through open connections on one physical clock. A dry ceiling prevents vertical shortcuts. At equal elapsed times, slow and fast displays should show the same advancing front. The frame target is 16.7 ms at 60 Hz. Peak performance on player hardware remains to be verified.

**WATER-08 · Limits and open requirements.** The reference has budgets of 2,048 fine terrain tiles of 8 × 8 m, 65,536 reservoir shelf samples, 2,048 finite-water tiles, 128 sources, 32,768 route links and 48 changes per source. A capacity warning is required where applicable. Remote channels carry a delayed fraction of the discharge. They are an approximation of flow. Mapped reaches can terminate inland, and the reserve courses are bounded. Independent upstream dams interacting at multiple confluences, changing permeability, groundwater seepage, full momentum transfer into the sea, and catch-up while the game is closed are not guaranteed.

**WATER-09 · Implemented in v130.** A still cave pool, poured pond or isolated freshwater basin spends its available water when an outlet opens. A spring contributes measured recharge. River reaches have upstream supply and a sea connection is a boundary condition. Transfers must follow the connected terrain. A blocked outlet stops draining at its sill or when levels equalize. Save changes to the source and receiver together. A newly filled deep pool must not retain a water spike. The visible fall must extend from its lip to the receiving surface or floor, including from inside a pit.

**LAB-01 · Implemented in v130.** The solo Sandbox menu saves the active world and opens a temporary Earth. Four rivers, Timber run, Touchdown and Field kitchen are on the zoo grounds. Dam break and Irrigation use Ember Canyon. Lake & quarry uses Mirage Springs. Spring falls and Still pool use underground sites. Each setup must run through ordinary world interactions. Players can inspect the site, release the experiment, continue editing and observe readings. Reset or switching sites discards this temporary session. Exit returns to the saved world. Only one setup is active at a time.

## 9. Equipment, gathering and survival

**KIT-00 · Implemented in v130.** The default interaction cue is a thin silhouette with a subtle tint. The object prompt identifies the action and input. Players can disable the outline and compact controls guide in Settings. Water mode must display quantity, pour and exit while active.

**KIT-00a · Implemented with limits in v130.** In solo Earth play, lift a fallen wild animal, gather a stick from a bush, lift a stone or rock of any size, or move a prepared object. A large rock keeps its size, colour and facets, takes both arms and stays below the line of sight. F or the controller's lift button lifts and sets down loose items with any tool in hand. Hatched visitors count as wild animals. Keep companion and human bodies outside this interaction, except injured patients. Any animal can be worked at any table, always at its real size. One that does not fit lies on the ground beside the table and is worked there. The preview follows aim. Confirm a ground or table placement. Support on a table is relative to the actual board. Moving the intact board carries the item. Removing it invalidates preparation and releases its contents onto the next support. Confirmed loose items persist in the world save. Large assemblies keep their separate wood controls.

**KIT-00b · Implemented in v130.** Use the placed object to open its action wheel. The work animation briefly uses first person and shows both hands. The appropriate knife, pulling or binding motion is automatic. Recover feathers and a single egg from a bird, a hide from an eligible animal, or horns from a horned animal, once per part and with room for each product. Preparing a meal or retaining the head consumes the remaining animal. Each egg can become a separate meal. Eating consumes the dish and restores up to 25 HP. Bind a nearby stick and head, stone, feathers, horns or hide into a trophy staff, stone hatchet, feather fan, horn fork or hide mallet. Unbind to recover both objects. These crafts can be moved and displayed. Equipping them as replacement tools, simulating hunger, laying cycles for live ducks and sharing table work in multiplayer remain unspecified.


**Implemented · KIT-01.** The compact belt displays icon, slot and selected state. Selection must be visible even under rapid cycling. The backpack shows inventory totals, building choices, craft costs, equipment, armor, current objective, camp actions and help. Disable or explain unaffordable or already equipped actions. A crafted tool is a durable upgrade. Consumables are accounted for when used. Campfire remains available from the backpack. The former campfire belt position now holds the removal hammer.

| Slot | Tool | Main and contextual actions |
|---|---|---|
| 1 | Axe | Chop trees, stumps and bushes, trim crowns, saw timber, lift, bind, place, adjust and copy wood. Use full-power Chop only. |
| 2 | Sword | Close attack, hunt or strike giant locks. A hardwood sword improves solo damage. |
| 3 | Water tin | Hold 12 L. Fill near accessible water and pour when full. Distinguish fresh and marine sources for jobs. |
| 4 | Torch | Hand light, including use with other tools. Toggle, stow or relight as appropriate. |
| 5 | Longshot | Aim, locate, scope, fire, reload and interact with giant weak points, wildlife and applicable experiments. |
| 6 | Pickaxe | Requires a crafted pick. Mine ore or small surface rock. |
| 7 | Shovel | Dig, Fill, Level and Cavern. A crafted shovel improves hand work. |
| 8 | Place torch | Spend a placeable light on a supported surface. Preserve position and direction. |
| 9 | Arc beam | Press 9 again or LT for Clear, Dig or Raise. In Clear, tap a gold joint to detach. Hold to sweep across removable targets. Set Range with [ and ], D-pad up and down or the slider, from one object to 10 m. Outline and count everything in range before it goes. Undo the latest eligible removal, or everything from one ranged press. |
| 0 | Flight pack | Toggle personal flight. |
| Bind | Binding tool | Join touching assemblies or choose Point to point and pull B to A. Confirm after checking the preview. |

**KIT-02.** Cost unit is one stored whole log. The baseline stores wood as log counts, actual placed pieces and partial offcut credit. It does not maintain a second general pool of sawn boards. A harvested full stem can have nonstandard size and bark. Stored logs are standardized stock.

| Recipe | Logs | Yield and effect |
|---|---:|---|
| Building log | 1 | 3 m round member, 18 cm radius |
| Sawn plank | 1 | 3 m by 48 cm by 13 cm board |
| Pillar | 1 | 3 m upright round member, 17 cm radius |
| Fence | 3 | Two 1.38 m posts and two 3 m rails at about 0.42 and 1.08 m |
| Door | 3 | 1.20 m leaf width, 2.20 m nominal height, pair of jambs, six boards, two rails, diagonal brace and handle. Outside jamb span 1.53 m. |
| Gate | 4 | 2.80 m leaf width, 1.32 m nominal height, pair of jambs, eight boards, rails, brace and handle |
| Tracks | 4 | Two 3 m rails at ±0.63 m with five transverse sleepers, roughly 60 cm apart |
| Raft plank | 1 | 3 m by 72 cm by 24 cm floating plank |
| Placeable torches | 1 | Two lights |
| Carved axe | 3 | Improves solo felling by reducing required resistance by one hit |
| Wooden pickaxe | 3 | Enables rock and ore mining |
| Wooden shovel | 2 | Improves earthworks |
| Hardwood sword | 3 | Raises regular solo sword damage from 32 to 48 |
| Campfire | 3 | A kindling substitutes for one log, reducing cost to two logs and one kindling |

**KIT-03.** Exposed copper, iron and quartz veins occur on slopes or in caves. Each deposit is one bed of rock holding six to nine separate ores of one mineral. Face it within about 4.5 m. The ore nearest the aim is outlined, and one strike frees that ore alone, with fragments, sound and one collectible drop. The other ores and the rock stay exactly as they were. The bed breaks up with the last ore, which may also free a gem. Persist which ores are gone, for every player in a shared world. A deposit struck once or twice before this change has one or two ores missing, and one already mined out stays gone. Ordinary small rock sites are distinct. About one in ten of them carries a single ore, and pays that mineral instead of stone. A crafted pickaxe aimed within 3.2 m breaks one such site in one strike and awards one stone directly. A bush, berry shrub or fern in either interactive ground layer yields one kindling with the axe. The targeted patch disappears, including any tiny companion fragments belonging to it. These actions do not excavate the terrain. A missed swing, intervening solid surface or replay cannot grant a second reward. Stone is a stored resource with no established crafting sink yet.

**KIT-04.** Campfires need a suitable nearby site and adequate fuel. Give the reason when the site or resources fail. Firelight, sparks, local time, proximity, resting and extinguishing should agree. Rest near a fire advances the local day. A hand torch and a placed torch are distinct. A placed torch may be mounted on a wall or standing support and can be removed. A snake can be held or stowed from the backpack. Keep this presentation separate from acquiring a permanent companion.

**KIT-05a · Implemented in v115.** The Arc beam starts in Clear. Press 9 again, press LT/L2 or use the mode button to cycle Clear → Dig → Raise. Clear leaves the ground intact. Dig breaks trees, lowers open terrain with a 3 m brush and cuts cavern rock at up to 24 m. Raise builds up exposed ground. Terrain modes protect intervening built objects and animals. A held terrain stroke repeats at most once per 170 ms. Release or switch modes to stop. Use the same terrain, water response, save and ownership rules as other ground edits. Undo can reverse successive beam strokes in the session.

**KIT-05.** In Clear the Arc beam targets one highlighted eligible piece, player-built wall, settlement member, wild animal, tree, stump, bush, loose rock, ore deposit, campfire or mounted torch within up to 24 m. Building stock and wildlife also have their own targeting ranges. The nearest unobstructed target takes precedence. Show destructive selection in warm red and a joint in gold. Protect pets and ineligible terrain. A tap affects one target. A held Arc beam follows the sweep between frames. Different objects crossed during a turn may clear in one frame. Continuing to aim along the same line clears newly exposed objects after a short tap window of about 0.18 seconds. Clearing scenery grants no harvested material. Aim at a trunk or the crown above it to remove a tree. The beam uses approximate shapes and remains subject to the world edit limit. Stop on release, tool switch, blur or menu. Joint detachment is a single action. A held sweep skips joint markers. Removing a piece can wake supported objects. Undo is specific to eligible removal history and room ownership. It is distinct from canceling a preview, separating one joint or undoing a ship impact.

## 10. Timber, joinery and construction

**Implemented unless qualified · WOOD-01.** A tree is an individual physical source of wood. The trunk and its cut surfaces retain their circumference and cast corresponding shadows even at the far side of Earth. A standing, falling or settled tree must retain volume when viewed from any direction. Aim the axe at the trunk within about 3.2 m. Show the actual contact, direction, reach, notch depth or strike progress, with an appropriate button hint. Repeated hits deepen the same notch according to species, girth and tool. The light carving stroke is retired. A separate carving knife is a future option. A moving reticle during a swing must not transfer the committed strike to a different tree. Reference wind-up to contact is about 0.218 s within a roughly half-second swing. A swing at empty air may animate without harvesting.

**WOOD-02.** Felling leaves a grounded stump at the cut. In all forest populations it remains visible during local or remote falls, on impact, after processing nearby logs, and after save replay. A chipped stump retains its shorter cut surface until removed. The trunk pivots over, the crown and branches make contact with sampled terrain, and wood comes to rest following the slope. Avoid a buried crown that jumps above ground only after conversion. Branches progressively compress or give way. Three trimming passes each yield a kindling and expose a clean stem, with a short settling transition around 0.26 s per pass. With Whole trees disabled, felling can split directly into collectible wood. A short stump up to about 50 cm gives one log. Taller stumps have two sections. Both end faces and the stump bottom must be closed with outward-facing end grain and readable growth rings.

**WOOD-03.** A felled tree can be carried whole at any stage of trimming, with any tool in hand. The foot of its trunk is held at the waist, clear of the branches, and it can be turned to the right, ahead or to the left. It is set down on open ground, resting on its branches. A place blocked by a building, timber or cave keeps it in hand and says why. Until it is set down the world still holds it at its old place, so leaving the game cannot lose or duplicate it. Afterwards it trims, burns and reloads like any felled tree, and its stump stays where it grew. A cleared stem can be lifted, cut to length or split into stock. Standard firewood credit accumulates in 300 cm units for already cut pieces. A full natural trunk has a minimum yield of two logs on splitting, otherwise approximately one per three metres. A loose piece up to 2 m can enter the pack by walking within about 1.2 m or explicitly collecting it. Longer pieces remain manipulable timber. Preserve actual lengths, cross-sections, bark and member identity when moving. Pieces picked from a settlement must leave the previous structure visibly changed.

**WOOD-04.** The axe provides a projected cut band, quarter, halfway and three-quarter guides, and lengths on each side. Close to halfway, within about 7 cm on ordinary stock and up to 12 cm on very long timber, prefer the exact midpoint, including half-centimetre geometry on odd lengths. Show a clear halfway indication. The animated strike, line and resulting seam must agree in either camera and at oblique angles. In Group mode a plane through a bound assembly shows a band on each intersected member and cuts all valid intersections in one action. Pieces entirely on one side remain on that side. Do not produce zero-length slivers. Keep the two resulting sides independently movable. A small end-to-end separation around 6.2 cm or a sideways shift near 5.5 cm on upright pieces exposes the seam. Show both resulting lengths. A repeated held strike must not immediately cut again through a fresh seam.

**WOOD-05.** During placement show the full translucent silhouette and outline of every moved piece. The original should not obscure its preview. Give a clear reticle, support reference, selected shape, snap mode, current turn and precise adjustment step. Use gold at valid joins, visible alignment lines and distinct free or pinned states. A child should discover Place, Join, Adjust, Snap and Cancel without memorizing combinations. Moving the aim over a supporting face changes the position continuously along that face. Aim determines which end, side and offset will be used. If a snap is unavailable, show the actual free result. Never suggest a connection that will disappear on commit.

| Placement option | Required behavior |
|---|---|
| Auto | For eligible parallel pieces, naturally stack across the face and extend near the ends. Endpoint hint regions occupy approximately the outer 8.5% at each end. |
| Stack | Place on the adjacent layer with cross-sections in contact. Match the full spatial direction of the supporting course, including tilt. |
| Extend | Align end to end. Preserve the supporting axis and select the intended end. |
| Side | Run alongside the aimed edge. Prefer the indicated face, then the player’s side for a centered hit. Flip reverses it. |
| Corner | Offer a true right angle relative to the receiving member. A flip changes which way the new piece extends. |
| Off / Free aim | Suspend automatic alignment. A real contact can still be joined without changing the angle. |
| Adjust / pinned | Fix the preview in space while the camera moves. Select Side, Reach, Turn, Lift, Tilt and Roll where the shape allows. Preserve a deliberately chosen adjustment. |

**WOOD-05a · Implemented in v121.** Keep the entire selection in hand through wall contact, rejected placement, nearby scrap collection, local motion saves and changes to Snap. In an inside corner stop at both walls and follow the first movement back out. Finish on successful placement or explicit cancellation. Invalidate the grip if the source disappears or another player changes it.

**WOOD-05b · Implemented in v127.** A lift or copy can fit a post gap on its first preview. Prefer the ground at low aim and the upper edge at high aim. While stacking a single rail, show Above and Below and accept the matching arrows, D-pad or touch controls. Preserve height lock via LB + down and prevent underground placement. Previews and cancellations leave the journal untouched.

**WOOD-06.** Quick controls include a 90° turn and a 45° step on the chosen rotational axis. Precise increments are 1 cm or 1°, ordinary adjustment 5 cm or 5°. Respect roll on boards and roofs. An unbound beam on uneven ground can follow the local slope, which allows an intentionally crooked foundation. A matched stack must align in three dimensions even if the first piece is slanted or reversed. Auto alignment may use the receiving wall's local axes to show matching centres, edges, elevations and a door opening of 1.53 m. The attraction tolerance is roughly 11.5 cm. Once pinned, show precise guides without a competing pull. One action returns to free aiming.

**WOOD-07.** Bind joins wood that actually touches, within roughly 8 cm tolerance. Select one member or existing group, show that selection, then select a different group. Show both parts, contact and availability of Join. An invalid second pick must be correctable without losing the first. Permit ends, sides, reversed grain, corners, roof angles and compound assemblies. A deliberate 45° crossing binds where it touches, with no forced straightening. Reject duplicate self-binding, remote joins and groups beyond 192 members. Use compact visual and sound confirmation. The axe has a related quick binding action.

**WOOD-08.** A bound assembly translates, lifts, tilts, rolls and turns as one rigid shape. Member-to-member offsets and hinge relationships survive all movements. A hinge opens a door or gate leaf about its jamb while keeping the frame stationary, even after a larger wall is moved. Preserve hinge direction, open state and independent operation in a copy. Tracks are physical wooden rails and ties. Train simulation is unspecified. A raft plank floats. Adjacent lashings extend a deck at approximately 0.735 m spacing. The player can step onto and ride it. Floating bound timbers can form a hull. Water contact, drift, orientation and the passenger's movement must stay consistent.

**WOOD-09.** The Arc beam reveals individual connections on nearby assemblies as gold screw-like markers at their contacts. Tap a marker or centre one under the reticle and use the tool. The selected joint shows a detach action and highlights the connected pieces. Remove only the connection, retain the wood and preserve each remaining connected subset. A joint between two walls must be detachable without separating every course. Undo can restore the connection. Bind history identifies explicit member pairs. Factory recipes and older records without exact fastener positions use representative contacts inferred from the assembly. **Partial.** A long shared face gets one representative point. Arbitrary sets of multiple hand-positioned nails on the same two boards are unspecified.

**WOOD-09a · Implemented in v116.** Nudge with Shift + F or RB + Y starts in place with elevation locked. Snap a free end to an upright post, pin it with RT, turn to swing, then confirm the second end. Down releases the pin. Cancelling keeps the original. Bind all (V or D-pad up with Bind equipped) highlights a connected set and shows every proposed new seam before confirmation. The selection includes existing groups, excludes disconnected pieces and respects the 192-member assembly limit.

**WOOD-09b · Implemented in v116.** Auto snap can fill a gap between two upright posts with a complete stack of parallel courses, moved, copied or freshly crafted. Accept a wall length within ±15% of the span between the post faces. Align and resize all courses to meet both posts, keeping their wood, vertical spacing and original stock cost. Show Fit wall and both contacts before committing. Respect height locks, terrain and intervening solids. Keep slanted trusses and mixed shapes rigid.

**WOOD-09d · Implemented in v117.** Slide a joined stack near an upright pillar. Fit ends previews the number of courses and the gap, extends the aligned logs at the pillar only, and binds the stack on confirmation. The opposite end, height and perpendicular wall stay in place. The gap must fit within 15% of each log length and 38 cm. Obstructions and Snap Off inhibit the fit. Cancel leaves the original intact.

**WOOD-09c · Implemented in v116.** Crafting (Z) shows the selected wood, shape and log price of each design. The five illustrated construction and furnishing categories contain 50 additional designs. Town includes the benches, banquet table, market stall, well, tower and smaller versions of buildings. Building contains structural modules. Seats, Home and Garden include chairs, beds, cabinets, desks, shelters and outdoor decor. Pay in logs, place as one assembly and allow ordinary timber movement, cuts, copies and joints. Cancellation refunds the reserved types. Designs are physical models. Storage interactions apply to the log rack, not decorative cabinets. A rack costs four logs and carries up to twelve real logs. With the axe, Click / RT stores one and Slash / LT retrieves one. The rack, its load, positions and wood types must survive movement and reload.

**WOOD-09e · Implemented in v118.** With Auto snap, approach either side of a wall with a held piece. A side impact stops the preview on the near side, squares a near-parallel piece to the wall and still permits movement along it. Pulling away retains alignment with no extra travel needed to disengage. The preview and final placement must agree, including for newly crafted furniture. Adjust and Snap Off give manual control.

**WOOD-09f · Implemented in v118.** Show an action for the aimed furniture part. As of v122 any equipped tool allows use. Activate with Enter, ×/A or the action button. Each dresser or desk drawer moves independently, as do cupboard doors. Hinged doors and gates swing and chest lids lift. Destroyed, severed or detached required parts disable their specific action, including mid-motion. Unrelated intact controls keep working. Moving or copying an assembly preserves the positions of its surviving mechanisms. Save and restore the open state of each door, drawer and lid. Dedicated cabinet inventories are outside this release.

**WOOD-09g · Implemented in v118.** Seats let the player sit and stand. Moving stands up. Try a rocking chair, swing, water wheel, well crank or bell for short motions. Beds offer rest where time changes are allowed. Tables and desks can open Crafting. Other pieces can open the backpack, field guide, companions, map or zoo directory. Inspect structural pieces for size and remaining member count. Physical log storage belongs to the rack.

**WOOD-09h · Implemented in v122.** Aim at the part and press Enter, ×/A or its action button. Keep the selected tool. Finish or cancel an active bind before using the same confirmation button. Animate the hand reaching for a mechanism. Sitting temporarily switches to third person. Turn, bend the knees and settle onto the seat, following its tilt and motion. Looking around must leave the body aligned with the seat. Move or use Stand to rise and return to the prior camera mode. Releasing or removing the occupied support must free the player.

**WOOD-09i · Implemented in v122.** A falling log continues tipping around its uphill end until the downhill end or another real support makes contact. Test both directions along a uniform incline. Preserve rigid length across ridges and other obstructions.

**WOOD-10.** Copy uses an existing built sample, including a trimmed bound group. It presents a preview, stock cost and requested count. A moving floating rig is ineligible. One to four affordable repetitions may be queued. Place each where desired. Charge only successful copies, keep the original intact and let Cancel retain unused supplies. A copied group has independent members, fasteners and hinges. Subsequent cuts, hinge changes and deletions must not propagate between the sample and its copies. The sample is the pattern. There is no established independent blueprint library.

**WOOD-11.** Charge each whole 300 cm length of ordinary timber. Pack remaining lengths longest first into the first available 300 cm stock with sufficient room. Remainders in a copy can share stock. Count factory recipe stock separately in proportion to retained member length and round the total recipe share up to whole logs. Minimum cost is one log. A seven-course wall of full 3 m logs costs seven per copy. Four copies cost 28. Two 150 cm pieces can share a log. A stock shortage must leave the world and inventory unchanged. Keep cost, selected quantity and remaining copies visible.

**FIELD-111 · Implemented.** The shovel guide follows the closest visible soil or cave face, with its pulse and debris aligned to that surface. Permanent soil edits use the existing metre grid. A climb or flight transition at a step must leave room to retreat. After an edit, recover to nearby open space if the body intersects stone. A fleeing animal must move through the landscape at every longitude, including after recoil. After dusk, segmented strips beneath the wings cast light downwards, separate from the adjustable headlight.

**WOOD-12a · Implemented in v109.** A rolling log meets the physical trunks, stumps, large stones and timber in its path. A centred hit can stop it. An impact near one end can turn it and deflect the path. The effect depends on the contact point and mass distribution. Losing a support or removing an obstacle locally must let affected timber move again. Nearby land animals can be pushed aside and startled by moving timber. Sleeping structures stay put on reload. Scenery uses approximate contact volumes. Shrubs and grass do not act as barriers.

**WOOD-12.** Loose round logs can roll down a hill. Rotation, inertia, slope, gravity, ground contact, sliding, friction and obstacles affect settlement. Boards react differently from cylinders. A bound group uses combined mass and its support footprint. A high or offset centre can tip an unsupported wall. Posts or braces can stabilize it. Dropping a log, cutting a support, unbinding, moving or changing the terrain may wake affected wood. Resting builds must remain still on reload, including legacy structures. The baseline approximates timber physics at 60 Hz and records settled poses. It does not promise full structural stress, elastic bending, fracture under load or continuous simulation of every distant beam.

**WOOD-13 · Implemented in v83.** A fast square order is available from a regular straight wall or two joined perpendicular walls of matching length. The player chooses Copy, Square, then Build square. Preview the complete footprint and total cost first. A straight wall needs three more copies. A matching L needs one more L. Flip chooses the other side of a straight wall. The order keeps the original, adds the missing sides, alternates butt joints, matches base and course heights, and joins the frame. Keep every original wall member and fastener. A seven-log straight wall requires 21 more logs. A matching fourteen-log corner requires 14. Refuse a stale sample, obstructed site, insufficient supplies or an order over 192 members. Charge only a successful order. An ordinary copy can still be placed independently.

**WOOD-14 · Implemented in v83.** Lock height keeps the grabbed timber at its source elevation and attitude while the pointer or stick moves its horizontal position. It differs from Adjust, which pins the entire position. The player can first pin, lift or rotate, then use Slide at this height to move across the chosen plane. Aiming at a high rail must not raise the group onto that rail. The lock control indicates when active and toggles back to terrain following. Nearby alignment can operate horizontally. With Auto or Corner enabled, approaching the opposite corner of a compatible L offers a two-ended fit at the locked elevation. Show both contacts, highlight the preview in gold and offer Join both. Retain two individual connections so the first seam detached on a closed loop can leave a path through the other three corners. Deliberate elevations and free angles remain possible. Gravity resumes on placement.

**WOOD-15 · Implemented in v83.** Turn Z, Tilt Y and Roll X expose three independent orientation parameters on lifted assemblies. Upright levels the grabbed course and brings the adjacent stack vertical. Stand on end places the selected member vertically. Preserve the bottom when switching these presets. Adjust still permits arbitrary roof and truss inclinations. A 45° button affects the selected rotation axis. Changing orientation must keep member offsets rigid. Releasing a height lock, leaving Adjust and restoring an already built house are distinct events. No new orientation is imposed on an old save.

**WOOD-16 · Implemented with limits.** From personal flight, built wood can be targeted from roughly 12 m away. Standard on-foot operations keep their shorter reach. Ground, loose wood and the wall under the cursor must not silently become a higher reference for a locked move. A blocked placement shows the conflict instead. On eligible uneven soil, Level soil offers a separate 6 m radius, feathered leveling stroke at the base of the preview. It preserves authored cells, refuses nearby unrelated timber, water, steep changes over roughly 1.5 m or unsuitable soil and leaves the original structure intact. There is no automatic bulldozing. The ordinary shovel remains available for tighter spaces. Unsupported work may fall after placement. Matching regular log courses qualify for automatic square closure. Unmatched lengths, mixed materials, complex roofs, rafts and sloping or offset stacks can require manual positioning and binding.

**WOOD-17 · Implemented in v83.** Menu → Dev lab → Unlimited materials is an opt-in, per-world solo setting. The backpack indicates unlimited supply with ∞, including logs, kindling, torches, stone and minerals. Crafting and construction consume no stored materials while enabled. Acquiring a tool still uses the workshop. A free preview grants no refund when canceled after changing modes. Ordinary harvesting and progression can continue. Completed creations remain in the world when the setting is off. The toggle does not grant immunity, level land, bypass structural limits, freeze gravity or issue free co-op stock.

**WOOD-18 · Implemented in v85 and v88.** Stack and Side select the outside of a contiguous row of parallel timber even when the reticle hits an inner piece. Avoid unrelated parallel walls across a gap. Keep matching copies flush when aiming near their centres. A lateral hit selects that side for Side and Corner. A centred hit defaults to the near side. The same result must hold when either log is reversed or a different member forms the outer edge. Flip reverses the result. The preview and first committed pose agree before gravity acts. A copied matching L offers Join both at the original elevation. Bind reaches 6 m on foot and 14 m during personal flight.

**WOOD-19 · Implemented in v85.** A regular four-wall enclosure with level top rails, roughly 1–3 m per side, can receive a fitted flat roof with the cost shown before confirmation. The player may also extend a deck or roof manually by copying adjacent pieces. For a doorway, isolate a continuous stack of horizontal logs in the selected wall plane. Show only the material proposed for removal, with a centred starting position and 10 cm shifts. The opening is 1.54 m wide and at least 1.92 m tall. Preserve a lintel where possible. A typical eight-course 3 m wall loses the middle of its lower seven courses, leaving a 2.52 m high opening. Preserve the roof and opposite wall. A separate whole-group saw cut needs a review when multiple planes could be hit. The opening and the hinged door are separate choices.

**WOOD-20 · Implemented in v87.** Bind defaults to joining touching wood. Point to point lets the player choose a surface spot on the stationary assembly A and a spot on the moving assembly B. Show lettered pins, the connecting wire and a mint preview of the entire moving group. With Snap ends active, picks within about 12 cm of an end prefer its centre. Exact permits a surface point anywhere on the member. Back revises a choice. Confirming Join translates B rigidly to bring the spots together without changing its angles. Pin precision is approximately 1 mm. The fixed side stays in place during joining. The combined body then responds to support and gravity. Reject an overlap, invalid target, oversized group or stale selection without partially moving the build. The new hammer joint belongs to the selected pair and retains its position across rigid transforms, save, reload and detachment. Anchored scenery and actively floating decks use their existing handling.

**WOOD-21 · Implemented in v88.** An unsupported assembly drops until contact. A flat footprint, an overhanging load and a narrow post can produce different outcomes on the same hillside. Stable support under the combined centre of mass allows an upright building on uneven ground. Removing the lowest support can bring down a separate stack above it. Ground edits wake nearby timber. Starting an unrelated edit, saving mid-fall or moving the camera away must not pin a falling piece in the air. Legacy builds remain undisturbed on load. Collision, friction and the support polygon are approximations. Elasticity, structural fracture and crushing a lower beam under a heavy roof are open work.

**WOOD-22 · Implemented in v88.** Two or three ordinary logs bound side by side can become a rideable raft when released on deep water. Keep their geometry and joints. Buoyancy reflects the displaced circular or rectangular sections, with a reference wood density of 550 kg/m³, freshwater at 1,000 kg/m³ and a 65 kg rider. Loading reduces freeboard. Show damped bobbing, current-driven travel, shore obstruction, a moving surface underfoot and the transition to swimming when walking off. Save the drifted position. The low-deck model accepts nearly horizontal members, about 3.5% maximum longitudinal grade and 1.05 m vertical spread. A deck needs enough displacement for the rider. Existing purpose-made raft boards retain their separate lashing rules. Storm capsizing, flooding a hollow hull and full six-axis hydrodynamics are outside the verified model.

**WOOD-23 · Implemented in v89.** Select One piece on a group with the axe. Highlight the member in gold with a faint mint outline around the joined assembly. An individual cut must leave the other members intact and preserve existing fasteners on the correct side of the cut. Return to Group to cut across connected pieces. The UI, slash key and LT toggle the scope. Keep the existing protected doorway option. Detached material can fall.

**WOOD-23a · Implemented in v119.** Show the length of the aimed member and the total assembly size. In One piece mode, make two cuts on the same board or log in either order. Release the section between the two cuts. Lift it with F or △/Y. Other connected pieces remain in place. Earlier cuts retain their original behavior on reload.

**WOOD-24 · Implemented in v89.** Woodshop is available on a stripped tree or a separate eligible log or board. The rip saw produces two or three separate boards, or narrower slats from a board. A hand plane makes a squared or slimmer beam. A lathe makes a spindle in either of two widths. Cutting a turned piece preserves its remaining profile. Show a preview before Make. Cancel preserves the original and consumes nothing. The backpack groups collected wood into Pine, Hardwood, Pale wood and Brushwood. Older undifferentiated logs remain available as pine. Color and profile are distinct from structural strength. Species-specific density or strength is uncertain. Physical contact for a turned shaft uses its bounding cylinder.

**WOOD-25 · Implemented in v89–90.** A post can slide against a wall, including into a two-face interior corner. A roof overhead limits its length. Offer to trim a fresh pillar before committing. Widen the view during placement and let players see through the preview to both contact marks. L3 on a carried log switches between standing and lying flat. On a moved assembly it levels the courses or stands the grabbed axis on end. The result follows aim immediately, including after a pinned adjustment. Keep an explicitly selected height lock.

**WOOD-26 · Implemented in v90.** Standing surfaces include the sides of horizontal logs, the tops of upright posts, planks and built decks. Allow a walking step up to about 46 cm onto player timber. A player can descend from personal flight onto the roof or a post, remain there and walk off. Treat exposed surfaces as support. Two intersecting walls must never take turns lifting each other. A wall dropped onto another may rest on its top course. Reject deep overlapping wall placements before spending stock. Do not move old builds automatically to resolve existing overlaps.

**WOOD-27 · Implemented in v90.** Slot 8 uses the aimed surface within about 4.8 m. Mount a torch on the side or top of timber. Keep clearance from obstacles, water and nearby lights. A supported player-built member carries its attached light when moved. Preserve the attachment through save and replay. Removing the supporting piece removes the light. A cut, milling operation or collection that replaces that member can also remove its mount. Copying an assembly does not duplicate its torches.

## 11. Wildlife, companions and the zoo

**Implemented · LIFE-01.** Earth has 137 wildlife profiles in Appendix C, spanning terrestrial mammals, birds, insects, reptiles, amphibians and aquatic species. A species has a stable identity, habitat, social range, preferred activity time, food and home behavior. Distinguish species by shape, scale, gait, posture and coloration. Family groups, dispersed grazers, hunting animals, flocks and schools must be recognizable. Nearby animals are individually targetable. Encounter coverage and guide eligibility can differ from a species' primary reserve.

**LIFE-01a · Implemented in v105.** Every catalogue species has a distinct moving silhouette. Use the same identity, characteristic anatomy and markings in the wild, as a companion, on exhibit and in the egg selector. Close views show details such as individual feather tips, fur patterns, shell ridges, pupils and jointed toes. Scales and markings follow a flexing body. Cetacean flukes move up and down while fish tails sweep sideways. Distant animals and dense herds can use simplified geometry.

**LIFE-02.** Movement reflects resting, feeding, roaming, following, seeking safety, turning, responding to a threat and returning to a home range. Land animals follow slopes, avoid entering unsuitable water, react to trunks or walls and recover when blocked. Feet, knees and hocks follow the body and ground. Fliers have appropriate altitude and wing motion. Aquatic animals respect their water. A roof overhead must not teleport an animal onto it. Avoid abrupt speed changes at distance boundaries. Close threats require an escape vector even at nearly zero separation. The player should see consistent acceleration, braking and stride length as distance changes.

**LIFE-02a · Implemented in v106.** A quiet explorer on foot may attract a curious animal. It approaches the explorer, faces them, sniffs and moves on. A bold animal may instead charge and give a short shove on contact. Different bands of a territorial species sometimes confront one another, with at most two participants on each side. One band retreats. Allow at least 65 seconds between charges and 92 seconds between territorial encounters. In solo play a pursuing land predator can catch nearby visible prey, pause and feed for about nine seconds. The prey leaves the wild population temporarily. Allow at least 65 seconds between catches. Shared play retains the pursuit without a local kill. Protect companions, mounts, zoo residents, egg visitors and followers from these hunts.

**LIFE-02b · Implemented in v106.** All 137 species can carry the explorer in first or third person on Earth. From Companions choose a roaming pet and Ride, or aim at a nearby animal and use Ride animal or Shift+R. Release housed animals before riding. Scale small animals temporarily and keep the original size and ownership on disk. The rider sits above the back, faces the direction of travel and can rise and descend on flying mounts or in water. Switch views with V, the Display camera or D-pad left while riding. Dismount with E, Y or Triangle. Mounting a wild animal does not adopt it. The seated pose is local to the rider.

**LIFE-02c · Implemented in v120.** Keep all 137 species recognizable in their portraits and in motion. Nearby creatures show species-specific movements such as breathing, blinking, wing strokes or fin and tail movement. Individuals can idle out of phase. Give the three rangers recognizable helmets, scarves and expressive visors. Sentinels and giants remain distinct at a distance.

**LIFE-03.** The wildlife guide presents identifiable entries with names, sightings, habitat and discovery progress. Allow locating appropriate habitat, browsing entries and adopting from the guide where offered. The spawn panel supports filtering, an empty result and placement of a chosen animal ahead for about three minutes. The temporary population is bounded around 48. Adoption can retain an animal beyond that window. Spawn eggs are reusable. Pick a species in Animals or open Eggs on the belt, then aim and press Use to hatch. The new visitor uses the same adoption, placement, habitat, lifetime and crew rules as direct spawning. Painted eggs are collectible on Earth. Avoid double-counting a collected identity. A saved collection retains up to 4,096 recent egg IDs. Sightings, eggs, owned pets and the temporary herd are separate collections.

**LIFE-04.** Adopt a visible animal with the leash action while on foot on Earth. Show what is targeted and confirm adoption. Companions retain identity, species, size, name and collar. Support suggested names, direct editing, release to the wild, calling, active roaming and assignment to the zoo. Collar choices are Lagoon #19e5df, Rose #ff4878, Gold #ffbd32, Iris #a08aff, Sky #43a5ff and Lime #a9ee4f. Calling recovers distant active pets. Roaming should separate overlapping pets, cope with travel, follow plausible ground and water paths and avoid crowding the camera. Nudge on contact defaults to on from v109 and respects an existing off setting. Walking into free land animals pushes them away from the player. Camera movement, stepping away, flight and fast travel must never push them. A rider must never push their own mount. Walking into a pole does not displace it.

**LIFE-05.** An optional herd can be Off, 100, 300 or 500 followers. Choose mixed wildlife or match a pet. Personal pets coexist with the herd. Send the group to the zoo and bring it back. The directory distinguishes resident exhibits and open companion houses. On Earth, aim at a nearby living red or fennec fox and use empty hands, the axe or the sword. The character punches with an empty glove. This leaves the fox unharmed and sends owned pets and the active herd walking home from their current positions. Wild, hatched and companion foxes can trigger the walk. The animals follow the terrain, southern zoo stairs and upper bridges to their species habitats. Animals travel even out of sight, resume their route from a save and become residents only when they arrive. A manual move to an open habitat also starts a walk. A blocked path can prevent arrival. In co-op the moving herd uses the owner's local sharing range. A pet of a resident species uses its matching exhibit. Other species have designated guest gardens, terrariums and aquariums. Existing manual placements persist until explicitly sorted. Selecting a pet can bring it back, relocate it or release it. Preserve the 56-house layout in Appendix B. Ordinary removal and hunting must protect companions outside explicit experiments.

**LIFE-05a · Implemented in v104.** Each occupied enclosure has one animal. An unclaimed exhibit shows one display resident. When animals return, give each a distinct numbered pen, gate and shelter in the appropriate habitat. Fit smaller pens inside the existing deck for large herds. An animal enters through its gate and reaches the shelter before settling. Allow watching the live journey and switching animals without relocating the explorer. Show distance, home number, name and arrival status. The directory can filter to animals on their way. A visitor can also wait at the destination.

**LIFE-05b · Implemented in v104.** At a home, Release & follow lets just that resident walk out as a follower. From a distance, Visit & release takes the explorer to the gate first. An original exhibit resident becomes a named companion. An individual herd member retains its original herd identity. Names, collars, eggs, the other residents and their gate assignments survive release and reload. The next fox call returns the released animal on foot. Keep bringing the entire herd back and releasing a pet to the wild as separate actions.

**LIFE-06.** Gunshot hearing can scatter animals even on a miss. A direct hit triggers recoil and flight or a fall, with nearby witnesses responding where they can see it. Experimental reaction, impact and tagging settings have separate meanings. Preserve natural movement as a primary goal even when the player is in a fast vehicle or looking through a scope. **Partial.** The complete interaction of every species with every created cave, platform, weather event or crowd size has not been verified.

**LIFE-07 · Implemented in v87.** Birds with a nest or roost use a branch of a living woodland tree in their territory, at least 5 m tall. The host is a real tree that can be cut down. Resting and return flight should end at that branch. Felling or building over the host invalidates it. Pick another suitable tree or leave the site empty. The wildlife system should never create a miniature stand-in.

## 12. People, quests, combat and giants

**Implemented · QUEST-01.** Pinecrest has three persistent, independently identifiable rangers. Mira at (2.65, 5.8) gives water tasks. Rowan at (−4.8, 6.4) gives hunting and observation tasks. Ivo at (6.8, −1) gives surveys. Coordinates are reference home positions. Wilderness sentinel patrol homes are (−3736, −19), (−3425, 51), (97, 3599), (−3607, 3679), (3594, −3520), (3603, −124) and (174, 1630). Each person should remain identifiable while moving, fleeing, patrolling, reacting or returning. Avoid duplicate quest givers at every generated camp.

**QUEST-02.** Approach and interact to see the speaker, brief, objective, destination or direction, distance and available responses. One tracked quest at a time. An alternative offer can be viewed before accepting. Warn before replacing tracked work. Returning to the same quest allows continued tracking or reporting. Show progress in the HUD and backpack, a directional guide, distance and return instruction. Completing the objective changes the state to ready to report. The correct ranger grants three logs, full health and one completion credit. A delivered water quest consumes the water. Do not reward the same report twice. Rotate offers and retain separate ranger completion counters. Appendix B lists all nine assignments.

| Objective | Completion rule |
|---|---|
| Fresh water | Fill the tin from an eligible fresh source. A matching sample already carried can count. Pouring it away removes readiness. |
| Oasis sample | Require Mirage Springs, area 7. |
| Hunt | Take a wild red deer with the sword or Longshot. A tame animal is ineligible. |
| Observe | Keep the correct wild species in a clear forward view within 15 m for about 2 seconds. Progress must be visible. An obstruction or lost target interrupts observation. |
| Survey | Stand on local ground near the named site and take the reading. Avoid airborne, sliding, climbing or rooftop credit. North summit is approximately (0, 1550) with a 19 m radius. Overlook and gorge use 12 m. Record elevation. |

**COMBAT-01.** Explorer health starts at 100. Independently equippable Helm, Vest and Boots contribute 12%, 30% and 13% protection respectively, up to 55%. Show HP, equipped protection and meaningful hit feedback. The standard sword reaches about 3.35 m and deals 32 damage, or 48 with a solo hardwood upgrade. Reference targets have 60 HP for ordinary wild animals, 90 for sentinels and 100 for rangers. Injury, incapacitation and recovery must avoid duplicate hits from a single swing. Knockdown can return the player to full health with a temporary penalty. A giant boulder knockdown disables Longshot for five seconds. Player equipment and ship armor are independent.

**GIANT-01.** Earth contains enormous moving encounters, including Cairn, Vesper and Beacon. Some occur in sparsely distributed territories. Summon below 3.2 km while outside travel and climbing. At most three active summons are counted over about 540 seconds. Normal placement is about 2.15 km away, Beacon about 1.66 km. A summon, giant movement, foot plant, tremor, attack, climb point, crown and visible figure must agree for local and crew views. A player can locate a giant and read name, range, crown state and alerts.

**GIANT-02.** Longshot uses a scope of about 6×, a reticle, reload timing about 1.85 s and clear hit or miss feedback. For giant crown combat, keep a firing distance of roughly 600–5,900 m. Armor and a glowing weak point must be visually distinct. Four successful jewel hits shatter the crown and fell the giant. Twin airborne ship cannons can target the same crown at about 1.2 s intervals. Telegraphed boulders use a wind-up near 1.6 s, travel visibly and can harm the explorer or vessel. A dead giant must not initiate a new attack.

**GIANT-03.** On foot, approach a tail when grounded or request an open hand when available. Ride the moving palm and climb the tail, back and head with visible support. Allow up to three directed jumps from the moving body in the applicable state. Keep the player attached as the giant moves and allow deliberate release. At the head break three seals with the sword and explicitly grab the crown. The trophy records the giant and progresses only once. A defeated giant releases its rider. A held climb must block incompatible travel until release. The melee claim path and ranged crown destruction are distinct outcomes.

## 13. Cooperative play

**Implemented · CREW-01.** Create a private link, copy the invitation, join by link, see the roster, meet a crew member by quick travel and leave. The room has a distinct identity. Multiple pilots can move, fly and work independently. Show nearby pilots or explorers with interpolated position, direction, visible gear and actions. Include personal pets and large herd representation. A disconnected pilot should disappear after a short timeout. A stale position must not become a permanent obstacle. Link possession permits participation. A public directory, accounts, text chat, voice service and a competitive matchmaking system are unspecified.

**CREW-02.** The crew shares a wildlife survey, applicable weather and sky state, visible action events, settlement and terrain edits, wood, joints, felling, hearths, placed lights and interactions including eligible harvest, spawn, combat, giant and objective events. Anyone in a room can change the shared sky and weather. Personal settings, hull, backpack accounting, trophy collection and active quest remain per player. Nearby players on the same objective may receive credit for a matching event within about 100 m and four seconds. Keep quest turn-in individual. Shared observation does not mean every animal everywhere has permanent synchronized simulation.

**CREW-03.** A late arrival must reconstruct the same durable changes in the same order. Reconnects and retransmission must never replay rewards, duplicate a structure or reapply an acknowledged hit. Conflicting consumption of an addressed resource can award the first accepted local author only once. A pilot can undo eligible owned changes. A rejected edit or exhausted capacity must be visible. Switching rooms, leaving or returning to solo must not merge unrelated terrain or overwrite another solo world. Pending changes must remain scoped to their own room. Personal credentials, invitation links and queued room writes are excluded from portable world files.

| Baseline service bound | Meaning |
|---|---|
| 12 recent pilot rows, 7.5 s freshness | Returned active snapshot window. It does not establish a guaranteed room population or network frame rate. |
| 24 hours | Survey freshness window |
| 10 minutes | Recent interaction history for event replay |
| 12 sent, 128 read | Event page limits |
| 24 sent, 512 read | Durable edit page limits |
| Edit history | No action count cap. Browser storage, active simulation buffers and the file import size guard remain finite. |
| 65,536 characters | Request body size guard in the reference service |

**CREW-04 · Partial.** Cooperative play depends on the room service. Durable terrain, event replay and transient pilot motion have different lifetimes. Full cross-device synchronization of arbitrary local water simulation, every moving timber trajectory, experiment effects and every offline conflict is unverified. Solo recovery must remain independent of a failed room request.

## 14. Saved worlds and user ownership

**Implemented · SAVE-01 · Highest priority.** Preserve existing worlds, constructions, storage, world identities and the active selection across updates. Never require clearing browser data as a repair. Ordinary play, switching worlds, regression tests and a failed import must not delete or replace the player's previous work. Old single-world data must remain recoverable after the transition to named worlds. A new browser profile, origin or hostname can have a separate storage namespace. A missing world there is not evidence that an older save was erased.

**SAVE-02.** Display the current name, available saves, recency and save status. Support manual Save, New world, Save a copy, Rename, load a different world, Export and Import. Names are trimmed, nonempty and limited to 48 characters. New starts independently. Copy produces another identity with the current contents. Rename preserves identity. Save the outgoing world before switching when possible. A concurrent edit from another tab must not silently overwrite newer progress. Explain the conflict and preserve a copy path. Surface storage-full, write failure, damaged data and unavailable persistent storage honestly.

**SAVE-03.** Automatic solo saving follows changes with about 850 ms debounce and a periodic interval near 12 seconds during active visible play. Also save on page hide and visibility loss where possible. Exclude diagnostic studio playback and suspended room time from normal solo autosave. Capture the solo session before entering co-op and restore it after leaving. Browser close and storage eviction are external constraints. Export is the portable backup mechanism.

| Data family | Continuity requirements |
|---|---|
| Player and vessel | Body, position, velocity, orientation, movement state, relevant camera choice, parked ship, ongoing valid travel or landing information, hull, armor and flight preferences |
| Earth and construction | Ordered edit history, changed blocks and surfaces, settlement absences, tunnels, partial cuts, trees, stumps, loose wood and offcuts, recipes, copied structures, orientations, attachment relationships, hinges, rafts, lights, hearths, mined sites and cleared vegetation |
| Water | Simulation records for flowing, standing, impounded and underground water where supported, water tool state and size. Distinguish quantity from a transient visual splash. |
| Personal equipment | Logs, kindling, stone, minerals, crafted equipment, stock, torch state, retained drops, held item, tin contents and source, HP and wearable armor |
| People and exploration | Sightings, quest ID and readiness, completion counters, giant crowns, pets, names, colors, house assignments, eggs, herd options and nudge preference |
| Environment and settings | Sky date, speed, real-time following, figures, season, weather, sound preference, quality, renderer, range, frame display, reduced shake and experiments |
| Transient | An unfinished pointer gesture, live socket, transient flash, open modal, temporary test herd or exact CPU/GPU frame need not survive a reload. Resume in a safe usable state. |

**SAVE-04.** Portable files are named with the suffix `.perigee.json`. The baseline envelope identifies format `Perigee`, version 1 and compatibility base 73, plus name, per-world entries, runtime and water. The compatibility base is separate from the preview number. Runtime includes player, hull, camera, audio, sightings, sky and flood controls. Water can be absent or comprise eight bounded record collections. The reference file limit is 32 MiB. Accept only recognized keys, finite numbers, valid bodies and bounded identifiers, positions, inventory and edit shapes. Existing valid edit variants and identities must remain accepted. Reject invalid payloads without changing the current world. A successful import creates a separate world.

**SAVE-05.** Compatibility identifiers for existing portable entries are listed below. These are data obligations for migration. The product does not require a particular database or renderer. The solo edit importer allows up to 65,536 history rows and the live authoring path can reach its capacity earlier. Companion file validation allows up to 4,096 pets. A saved water block uses 32-byte records with respective maximum counts of 1, 131072, 2048, 65536, 6144, 32768, 131072 and 12. Protect against malformed numbers, unexpected keys, oversized payloads, invalid edit variants and invalid water records.

| Domain | Recognized entries |
|---|---|
| Solo changes | `pg10:solo`, `perigee.pack.v1`, `perigee.axe.v1`, `perigee.raftMotion.v1` |
| Wildlife | `perigee.herd.v1`, `perigee.nudge.v1`, `perigee.bonds.v1`, `perigee.zoo.settled.v1` |
| Expedition | `perigee.rangers.1`, `perigee.crests.v1`, `perigee.flight13` |
| Environment | `perigee.winter`, `perigee.fairClouds`, `perigee.sky.v1` |
| Display | `pg.fps`, `perigee.quality1`, `perigee.surface`, `perigee.steady`, `perigee.renderDistance`, `perigee.trials.v1` |

**SAVE-06 · Partial.** Representative migration, isolation, conflict, reload and malformed-file scenarios pass. Changes to the underlying natural landscape can change the surrounding view or footing of an older site. Existing placed transforms and deliberate slopes are player property. Never silently realign all older buildings on load. Compatibility with an arbitrary private save, a future new browser origin or a full reimplementation requires its own fixture checks.

## 15. Controls by context

**Implemented · INPUT-01.** Controls are intentionally contextual. Modal text entry and UI navigation take priority, then active tools, pinned adjustments or aimed interactions, then ordinary locomotion. Display the action that will actually happen. Show a controller legend after controller use and appropriate pointer, touch or keyboard hints otherwise. The following describes default mappings. A label using X on a keyboard is different from the Xbox face button X and the PlayStation cross glyph.

| Keyboard or pointer | Context and effect |
|---|---|
| Tab during play | Toggle the same quick actions as L1 + R1, on foot or aboard. Arrows move, Enter or Space selects, Esc or Backspace goes back. A pointer click also selects. Keep Tab available for normal navigation in menus. |
| W A S D, Shift, double Shift then hold | Move or strafe, run or boost, extra sprint or boost |
| Drag, right-drag or directional keys as applicable | Aim, steer or look around. Middle click can level the view. |
| Wheel, +, −, backslash | Third-person distance and reset. First-person optical adjustment requires explicit zoom keys or buttons. |
| Space, double Space | Jump, rise, enter or leave personal flight. In the ship, ascend. |
| X | Use the equipped tool. |
| C | Crouch on foot. Descend in the ship, in personal flight and under water. Ctrl + C then does what C does for the tool in hand, such as copying wood. |
| Click or hold | Use the current tool, choose a target or place a preview. Holding the axe repeats complete swings on the same eligible target. |
| E | Exit, board or recall ship, release a giant ride or claim the freed crown when offered |
| U, N, O, J | Travel, planets, co-op, travel to crew |
| V, H, M, P, Escape | Camera, HUD, audio, pause/resume. Escape closes or cancels the current context, and with nothing open it opens Settings. |
| Q | Wildlife guide on foot, course lock in flight |
| R | Call companions, pin/release a carried piece, or assist to orbit in the ship |
| L, L + click | Ship guidance including landing, abort or takeoff. On foot, leash an animal or collect an egg. |
| F | Context interaction, quest or timber lift. Flight has cannon and fullscreen contexts. |
| Z | Backpack on foot, undo applicable ship impact |
| In Bind | G switches Point to point, V switches end assistance, Enter selects or confirms, Backspace revises and Escape exits. |
| B, Shift+B | Weather where unclaimed, quick joinery on wood, dedicated Bind tool with Shift+B |
| T, K | Hand light and companions on foot. Flight fast-forward and coast in the ship. |
| 1–9, 0 | Belt in the order in section 9. In flight, 8 handles gravity descent or faster fall and 0 hover. |
| Y, I | Fly home, ship settings |
| C, right mouse | Scope when using Longshot. C copies when aimed at eligible built timber. |
| G | Open Woodshop on eligible separate wood. Lock or release elevation while moving or copying timber. In pinned adjustment, switch to sliding at that elevation. |
| Slash | Switch Group and One piece, split firewood or switch held shape depending on timber state |
| Enter, Backspace | Hinge or confirm, cancel move, back out of selection, detach eligible wood or undo a beam action according to context |
| Arrows, brackets, Page Up/Down, comma/period, semicolon/apostrophe | In Adjust, lateral and reach movement, turn, lift, tilt and roll. Shift selects fine steps. |
| Period | Water drop while water mode owns the input |
| F2, Shift+F2 | Giant summon shortcuts, including Beacon |
| F3, F4, F7, F8, F9, F10 | Frame graph, chase sunset, sky panel, performance controls, sky fast-forward, visual costs |

**INPUT-02.** Standard controller notation below uses Xbox names. PlayStation equivalents are A = ×, B = ○, X = □, Y = △, LB/RB = L1/R1, LT/RT = L2/R2, Start = Options, View = Create. L3 and R3 mean pressing the corresponding stick. Avoid stale prompts after changing input device.

| State | Controller behavior |
|---|---|
| Ordinary movement | Left stick moves, right stick looks, L3 toggles running or ship boost. Hold RB during ship boost for extra speed. |
| Menus | Start opens menu, View or the PlayStation touchpad opens the Earth map on Earth. D-pad navigates, A selects, B backs out and right stick scrolls. |
| On foot | LB/RB cycle belt, RT uses, X opens backpack, A jumps, double A toggles wings, hold A/B for rise or descent, B on dry ground crouches or stands where unclaimed, X + B toggles the torch. R3 calls companions outside other contexts. |
| Targeting | Y always attempts to lift movable timber first, regardless of tool. Facing the nearby ship permits boarding. Otherwise use an offered contextual interaction. RT can repeat an axe hold. LT changes tool mode, switches the cut scope on joined wood or scopes the rifle. Stick movement, flight lift and the run latch continue through the press. Changing shovel mode ends a held aerial stroke until the next RT press. |
| Quick wheel | Hold both bumpers for 0.65 seconds. On every wheel, aim either stick for one second or press ×/A to open a category or activate an enabled direct action. Camera and Sound have direct sectors on foot and in the ship. Show the next view and the current sound state. On foot, Crafting has a direct sector. Settings shows Super sprint On or Off and links to all settings. Teleport offers nine random destinations. Travel holds the map and named destinations. World holds weather and the world tools. On foot has a direct sector. From v223 these three are on the wheel instead of the Start menu, except on touch and during trips. Ship acts directly on foot and opens flight controls aboard. Stick and bumper release retain focus indefinitely. Entering a category ignores a held direction until the stick turns or returns to neutral. ○/B goes back one level or closes the wheel at the root. Triggers step through choices. Root D-pad shortcuts and the L3 sprint toggle remain available. |
| World edits | Open from Dev lab. Switch between original relief, colour-coded edit sites and the overlay. Browse each active change and fly to known coordinates. Identity-only historical entries can lack a location. |
| Camera | Drag underfoot along the current line of sight. Keep the landing view independent of autopilot pitch, subject to ground clearance. Pan the map beneath a centred cursor. |
| Lighting | Automatic landing pool, directional headlight with brightness, slope and spread controls. Hand torch Ignite mode burns a targeted tree, stump, bush or timber. Mounted lamps do not spread fire. |
| Sound | Actual burns power engines. Air noise responds to local air density and speed. Account for shelter, underground acoustics, material and distance. |
| Construction | D-pad right starts a build, left binds or opens Bind. Up copies an eligible sample. In Bind, down switches Point to point, up switches end assistance, RT selects, A joins, X goes back and B exits. In Arc beam mode X undoes. |
| Carrying | RT or Y places, A joins, X turns 90°, RB cycles snap, LT changes shape or copy count, tap L3 to orient wood, press LB + L3, use Run or Boost on screen, or hold L3 for 0.45 seconds to toggle running or flight boost, X + L3 flips a side or corner, B cancels, R3 pins. D-pad nudges instead of global shortcuts. |
| Adjusting | LT cycles axes, left and right adjust, up and down adjust reach, RB switches 1 and 5 unit steps, R3 returns to free aim. The selected axis and unit must be visible. |
| Flight | RT rises, LT descends, R3 locks course while moving or releases it. X handles landing. Up goes to orbit, down home, right changes landing speed. A fires at applicable giants. Y exits a parked ship. |
| Moving or copying an assembly | Outside Adjust, D-pad down toggles height lock. Up offers Square for a qualifying copy or leveling when offered on an uneven locked move. L3 levels or stands wood on end and resumes movable aim. Aim at eligible separate stock and press L3 before lifting to open Woodshop. During a square preview, A builds, B backs out, L3 flips an eligible straight-wall order and X levels an eligible uneven site. |
| Water mode | Hold LB / L1 and press up to pour, down to leave water mode. On keyboard use period to pour and Shift + period to exit. A bare direction preserves movement and tool controls. |
| Portable items | Aim and press A / Cross or Enter to lift, place or open table actions. The contextual prompt is also tappable. |
| Sandbox | Shift + Enter or LB / L1 + right runs the selected experiment. Release, reset and exit are also available from the sandbox controls. |

**INPUT-03.** Touch users need visible movement, look/drag, ascent, descent, boost, camera, tool, context interaction, hotbar, menu and confirmation controls. Allow pointer or touch picks directly on a joint and choices on Build and Bind panels. Keep drag-to-look separate from a tap that commits placement. Respect screen safe areas, small landscape heights and high pixel densities. Distinguish a hold from one press and release pointer capture safely. A user should be able to leave a preview without spending supplies.

## 16. Presentation, accessibility and performance

**Implemented with continuing visual targets · UX-01.** No Man’s Craft has a glowing teal planetary horizon, a white spaced NO MAN’S wordmark over chiseled stone CRAFT lettering, a dark translucent navy HUD, legible white labels, cool cyan navigation, mint selection, warm gold interaction and red-orange danger. Use strong silhouettes, readable faceted models, vivid but geographically plausible palettes, softened aerial perspective, directional light, rich ground detail and atmospheric scale. UI type uses an emphatic geometric sans, a readable body sans and monospaced measurements. The world occupies most of the view. Functional icons and text must reinforce one another.

**UX-02.** Keep body, movement state, region and elevation readable at upper left. Menu and weather occupy the upper right. A centre sight and projected context guide identify the target. Ship, quest, animal and destination indicators convey direction and range without hiding the target. Flight needs speed, altitude, descent or approach information, status, assistance, hull and armor warnings. Distinguish m, km, m/s, km/s, inventory counts, angles, percentages and local versus UTC time. A temporary message should expire without concealing the next important warning.

**UX-02a · Implemented in v119.** Lift uses a temporary third-person view and Nudge uses first person. Placing or canceling returns the player to the original camera preference. The view may still be changed during the move.

**UX-02b · Extended in v127.** Offer radial picture selectors for crafting, backpack, wood selection, World, Earthworks, Dev Lab, animal spawning, eggs, weather, giants, travel, companions, zoo homes, wildlife, co-op, ship setup, sky and time, equipment, running events and current actions. Support one-second holds and immediate confirmation at every level. Keep list views and animal search available. A held direction cannot confirm a child. Back returns one level. Keep the full settings screen and map. Tree detail distance (70–250%) scales detailed trees within the visible range, separately from general detail and overall render distance. Higher values can cost frame time.

**UX-03.** The lower HUD stacks context actions, tool mode and belt in their own rows. The Board ship button must remain readable and clickable when Dig, RT use and LT mode are visible. Placement replaces conflicting exploration prompts. Show the current piece, count, cost, selected axis, snap, 90°, precision, Place, Join and Cancel as appropriate. Use short labels, disabled states and a reason for unavailable actions. Leash, rifle scope, diagnostics, giant alerts and controller wheel must not cause duplicate input. Keep focus visible on navigable controls and provide descriptive names for icon-only buttons.

**UX-04a · Implemented in v112.** Low cabin ventilation remains audible between burns in thin air and vacuum. Engine power eases in and trails off on release. Space has no exterior wind. Pause and mute silence the cabin too. Third-person zoom moves the eye while maintaining a steady field of view, including when framing held structures. Orbit zoom preserves the scale of the distant scene. First-person views ignore scrolling.

**UX-04.** Sound is optional and should respect browser activation and saved preference. Audio cues include movement, jumps and impacts, chopping and cracking, tree fall, material pickup, joining, fire, water, weather, weapon hits, giant action and ship thrust. Synchronize contact sounds with impact. A persistent mute must leave essential feedback visible. Distinguish ambient sources from alerts. Reduced shake affects ship and earthquake motion. Fullscreen and zoom are user controls subject to browser support. **Uncertain.** Complete screen-reader navigation of the 3D scene, controller remapping, subtitles and full accessibility certification have not been established.

**PERF-01.** The supported product is a real-time browser experience with accelerated WebGL 2 where available and a software fallback. Automatic renderer choice, manual preference, performance/balanced/high quality options and a render distance range of 70–200% in 10% steps balance detail against speed. Reference range is about 2.24 km at 100%, with a 4.48 km maximum. Distant forests retain a sparse layer of actual tree crowns as the denser trees fade out. Defaults stay at 110% on desktop and 100% on mobile. Render distance must not change saved locations or make nearby collision and visible objects disagree. Preserve playable input and movement at lower fidelity. Avoid treating hidden-tab pauses, transient loading spikes or manual selection as sustained poor performance.

**PERF-01a · Implemented in v126.** Aim for a steady 60 frames per second. Reuse unchanged scenery while the camera, articulated engines, moving bodies and water keep updating. A held placement preview should leave the forest intact. During sustained slow rendering, solo play may briefly defer new distant satellite herds and unencountered wild Titans. Keep close encounters, existing residents, tracked animals, pets, summoned Titans and shared sessions active. Resume distant herds gradually. This response must preserve the chosen detail settings, saved identities and simulation rates.

**PERF-02.** Diagnostics include live FPS, recent frame graph, updates around 250 ms, roughly 20 seconds of history, previous/current values, worst two-second behavior, 95th-percentile timing and main work. Expose visual cost breakdown and surface-to-orbit bands in Appendix D. These are optional inspection tools. The screenshot's momentary frame rate is not a platform-wide guarantee. Measure startup to controllable Earth and actual movement, including stalls during first descent, woodland approach, large herd and multi-wall previews.

**PERF-03.** Earth Studio is a local review environment with camera sweeps and PNG review across ground and orbital views, approximately 1.72 m to 16 million m. Review controls include relief 40–180%, width 35–180%, span 40–100%, snow adjustment ±2,500 m, tilt 0–90°, heading 0–359° and handoff 80–125%. Review frames must leave the player's world untouched.

| Experiment | Baseline default and effect |
|---|---|
| Unlimited materials | Off. Free crafting and building in solo play. Retain normal stored quantities separately. |
| Whole trees | On. Keep full stems and branches. Off allows direct splitting. |
| No clouds | Off. Local suppression of cloud layers and their shadows. |
| Distance haze | On. Blue atmospheric separation of ridges. |
| Threat response | Off. Additional human reactions, gestures, routes and witnesses when aiming Longshot. |
| Gunshot hearing | On. A miss may scatter nearby animals. |
| Hit and witness | On. Injury and visible attacks influence other animals. |
| Pet chase | Off. Solo opt-in challenge with same-species scatter, +100 per takedown and restoration when disabled. |
| Impact physics | On. Recoil and up to 128 fallen animals for the session. |
| Distant wildlife | Off. Extends normal wildlife range from about 91 to 150 m. |
| Live capture | Off. Solo tag one animal with Longshot, follow and adopt within 6 m. |
| Classic shading | Off. Older cloud opacity, hull detail and vibration comparison. |
| Herd test | Temporary eight deer on foot. Excluded from companion saves and room rosters. Reset restores experiment defaults. |

### 16.1. Current gameplay requirements added in v92–98

These requirements take precedence over older release descriptions. **Implemented** describes available features. Ranges are game units, and a visible result always takes precedence over the name of a mode.

**WOOD-28a · Implemented in v112.** R1 + Triangle, RB + Y, Shift + F or Nudge picks up a placed object in its exact pose. Drag to offset it relative to the starting point. Snapping starts off. Joined pieces keep their relative positions. Cancel restores the original. Without the modifier, pickup uses normal centring.

**WOOD-28 · Implemented.** From v108, pick the timber under the reticle and centre its preview across the player’s view. Face the long axis of the chosen beam across the viewing direction, preserving pitch, roll and the relative positions of joined members. Keep upright posts upright. Face me, Home or LB + R3 repeats this alignment. Standing or levelling a piece resumes dragging immediately. Cancel leaves the original untouched. The left stick moves the player and the right stick turns carried wood with the view. On a lifted piece hold LB or L1 and use the right stick to yaw and tilt without moving the camera. Show angles. Release to resume carrying immediately. A height lock allows straight translation without turning or climbing onto another wall. Keep the three-axis Adjust controls and precise increments. Use translucent previews with a wider field of view, visible joints and a distinct confirmation. Auto attracts near contact at about 7 cm and releases by about 14.5 cm. Snap off permits free placement.

**WOOD-29 · Implemented.** Aim a horizontal log or plank into a clear opening between two upright posts. In Auto, show a faint outline near an eligible opening and a gold preview when the pointer or reticle enters it. Allow targeting across the opening at the aimed height. Show the selected top or side surface in mint. An upright piece placed on the top of another post shares its centreline, while a side placement sits against it. Allow selection at the high rim when the top faces away. Show the proposed height and contact faces before committing. The opening is measured between inside faces, at the intended height. For a roughly aligned 3 m log, accept a midpoint offset of up to about 74 cm along the opening or 65 cm across it. Allow 21 cm of extra travel before release. Use a tighter 35 cm range for poor matches. Accept small post leans up to about 10°. Prefer both contacts over a lone wall edge. Show the carried piece and the full character together when the camera can pull clear. A rail between 90% and 110% of clear width inclusive fits exactly. Longer stock joins both posts with equal overhangs ready for trimming. Shorter stock keeps its full length, joins the side indicated by aim and shows the remaining gap. It has no support at the free end. Confirm with RT or R2. Stack on an existing course when close enough. Keep existing saved joints and dimensions, including rails previously fitted under the wider 80–120% rule.

**WOOD-30 · Implemented.** One piece and Group govern cutting and copying. With the axe, LT or slash switches scope on an assembly. Show Copy one with the individual price or Copy with the full assembly price. D-pad up or C starts the corresponding preview. A single copy retains cross section, length, appearance and orientation, with no inherited joints or hinge links. Leave the original group intact. Check supplies on confirmation and charge only successful copies. Group copying retains its square, corner, roof and multiple-copy workflows.

**TRAVEL-01 · Implemented.** Open the floating Earth map with the touchpad or View. Keep the paused game visible around the edges. Keep the color-coded sectors fixed while aiming. From twelve o’clock clockwise show Teleport, Crew & wildlife, Camera, World, Crafting on foot, Ship, Settings, Sound and Navigate. Omit Crafting aboard the ship. Teleport opens a second blue circle with random land at the top followed by forest, mountain, desert, riverbank, coast, cave, great cave and lava tube. Highlight the selected symbol and show its name in the center, with a reason when unavailable. Show the next river style when aiming at Riverbank. Orbit and Coast must be distinct. Pan with the sticks and zoom with the triggers. Pin and confirm, double-click or double-tap a point, or press R3 to travel directly. Single tap on the minimap opens the chart at the same scale. Right-click or hold a point on the minimap for about half a second to fly there. Earth Studio has a travel action for its current view. Never substitute Gilbert for an unrecognized pin. Ocean pins put the pilot in a ship holding at 85 m.

**TRAVEL-02 · Implemented.** For Earth pins and worldwide random searches, including riverbanks, start at the current view. Look down during the first two pulls, align north for the crossing and reverse the sequence into the arrival view. From standing height, rise 20 ft (6.096 m) in 0.58 s, pause 0.32 s, rise to 200 ft (60.96 m) in 0.68 s, pause 0.35 s and pull out to a travel height based on distance in about 0.84–3.55 s. Each pulse accelerates quickly and brakes to a full stop. Hold for 0.38 s on each side of the 1.12–2.08 s overhead crossing. Short trips frame the neighborhood from at least 610 m. Long trips can see the globe from up to 16,000 km. Scale the stops to a high ship view or an ocean arrival. Use the Earth Studio view, local surface samples and a shaded atlas at world scale. Cancelling keeps the original position. Skipping completes the trip. Respect reduced motion. Keep the player, ship and room pose separate from the inspection camera.

**LAND-12 · Implemented.** Search worldwide for river banks with S-bends, confluences, broad bends, winding streams and braided islands. Cycle styles with repeated searches. Reject unsuitable sites. Geography is repeatable at the same coordinates and varies across a finite Earth. Broad mountain relief must support wide peaks, channels and runoff. Display rivers in the map and in surface geometry. Damming must update remote reaches even after departure. Track the moving disturbance, reuse settled interiors and allow short reopened gaps to attenuate. A sustained interruption can travel hundreds of kilometres. This is an approximation with finite resolution and persistence limits.

**LAND-13 · Implemented.** Vary entrance shapes, hillside exposure and ravines. Rare chambers may exceed 200 m. Support ordinary tunnels without a giant hall. Render spikes and drips. Suppress outside ambient sound below rock cover. Shovel Cavern opens a roughly 70 m chamber with sufficient cover, about 6 m. In slot 8 toggle placement or torch sling. Launch at about 54 m/s with an 84 m range. Light only a supported impact location, including cave walls.

**LAND-14 · Implemented.** F3 identifies the aimed Earth surface and distance, with depth for buried material. Distinguish stone, grass, soil, sand, snow, clay, timber, construction, copper, iron and quartz. Rock seams occupy fixed world locations below the original ground. A cave face, a dug face and surface pigment should agree with extraction. The pickaxe can work exposed rock and veins in reach of about 3.5 m as well as loose rocks and crystals. Ordinary shovel work collects appropriate samples. Undo restores excavation and inventory. Reloading and reworking a filled location must not award an already paid sample twice.

**SKY-03 · Implemented with limits.** Landing wash is grounded and occluded by the hull. Rain becomes more conspicuous on approach. Tornadoes apply inward, rotational and lifting forces to exposed players, wildlife, companions, people, drops, movable wood and rafts. Intensity, distance and height govern response. Heavy joined builds can shift. Severe solo storms can strip foliage or fell real trees. Leaf loss is transient. Felled timber enters the ordinary world history. Authored fixed buildings remain anchored. Automatic storm felling in shared rooms and full destruction of fixed architecture remain outside this behavior.

**WOOD-31 · Implemented.** Keep the first-person camera steady during placement. Changing the world field of view preserves the size of the hands and equipped tools. Lifting a placed piece, including a stair, changes only its preview until placement. Centre the preview as described in WOOD-28. In third person, ease the building camera back to include the ends of every held part, subject to terrain clearance and a 14 m pullback limit. Continue the outline across the camera near plane. Retain a Find action for an off-screen preview. In personal flight while placing, hold × or A to rise and ○ or B to descend. Short taps still join or cancel. Preserve normal flight keys. A round log has a cylindrical bark surface and a closed cut face with annual rings. Boards retain rectangular cross sections. The local timber display can hold up to 2,048 pieces, prioritizing close builds. This display limit is separate from the assembly and journal limits.

**LAND-15 · Implemented with limits.** A player can walk down a suitable cave mouth without jumping. A boosting player inside a sealed gallery must stop at the roof and slide along the walls. An actual opening allows passage. Collision uses the same rock columns as the terrain with a conservative body clearance. The visible shell is smoothed, so narrow crevices may remain inaccessible. Keep all remote simulation progress independent of what is visible.

**PERF-04 · Implemented with continuing targets.** Reuse stable rock geometry while turning underground. Return exterior objects as openings approach. A log in motion must cast a moving shadow without rebuilding distant trees, masonry, caves or terrain each frame. Wood, shrubs and trees have separate updates. Preserve the shape of logs and the presence of door members at all quality settings. Check a 300-log site with a door built last, rotating the camera a full turn. Keep the wildlife population and gameplay intact. A frame below 33.3 ms supports 30 FPS. CPU preparation alone cannot demonstrate this target.

**Acceptance checks.** Lift near an end, turn, tilt and release. The lower end clears ground and no second lift is needed. Save and reload each of a short, matched and long rail. Confirm joins, trim and detach. Copy a single board out of a joined frame and verify the intact source, independent copy and stock debit. Hold the Arc beam across five objects, release and undo once. Inspect and excavate a buried vein and undo. Cancel an orbital jump, complete another and compare the arrival coordinates to the pin. A stable map or inventory must remain readable during each operation.

## 17. Open work, exclusions and conflicting references

| ID | Status at v100 | Decision for a fresh version |
|---|---|---|
| NEXT-01 | Implemented for regular walls | Automatic square construction, dual seam alignment and level preparation are available in the supported geometry described in WOOD-13 through WOOD-16. More general arbitrary footprints remain uncertain. |
| NEXT-02 | Partial | Height lock, all three rotation axes and upright presets are available. Automatic plumb orientation on complex mixed frames may require a different grabbed member or manual adjustment. |
| NEXT-03 | Partial | A convincing forest and low-pop landing are ongoing quality targets. Check the descent on both fast and slow hardware. Dense cover must still allow a usable view from inside the trees. |
| NEXT-04 | Uncertain | Bending wood was suggested as an alternative. Arbitrary-angle rigid joints are the primary requirement. No specified bend limits or curved wood recipes exist. |
| NEXT-05 | Uncertain | A separate uncut plank store, saved reusable blueprint book, terrain foundation cost, passive stone recipes, nail strength and rail vehicles have no approved rules. Avoid requiring invented progression. |
| NEXT-06 | Legacy | Older references describe a general G workshop, a down-button Raise/Lower/Smooth/Level palette, up for on-foot Travel, left/right for pets/co-op and triangle recall. Keep compatible edits. Use the shovel, modern builder and two-shoulder wheel as current presentation. |
| NEXT-07 | Legacy | Historical optical or solar-mirror experiments and castle scenarios involving Dawnwatch, Thornspire and Ashenhold have dormant project references. A default playable mirror, siege or campaign is unconfirmed. |
| NEXT-08 | Uncertain | No fixed native platform, commercial economy, central cloud-save account, age rating, platform-wide FPS minimum, exact terrain parity outside sampled sites or service lifetime was specified. |
| NEXT-09 | Partial | A role may have two shortcut descriptions in older help, particularly giant 6/7 versus tool slots, F for fullscreen versus interaction, and weather B versus timber binding. Current active context and on-screen buttons take priority. Distinct hints are required. |

## 18. Acceptance scenarios and evidence

**Required outcomes.** These scenarios establish what a player must be able to perceive and accomplish. They are independent of a particular engine. “Exercised” denotes the observed scope in the reference workspace. A regression case can have both a passing limited scenario and an unresolved broader one.

| ID | Player situation | Observable pass condition | Evidence through v100 |
|---|---|---|---|
| AC-01 | New and returning launch, slow connection | Loading reaches visible Earth. Movement and menu respond. Retry preserves progress after a real failure. | Browser start and startup checks exercised. All network conditions unverified. |
| AC-02 | New world, edit, copy, rename, export, import, switch, restore | Builds, water, supplies, player and companions remain in the correct world. Corrupt files and stale tabs cannot overwrite them. | Isolated save and water checks. No private user world was opened for testing. |
| AC-03 | Walk and fly, change camera and look down | Feet and hips remain connected in first person. Fast third-person flight extends into a prone pose. Camera and reticle track the proper target. | Camera and movement checks. Artistic quality requires human review. |
| AC-04 | Exit near a wall and reboard with a tool held | Land beside the ship, see it, board only when intended. Aimed wood takes priority. A missed lift cannot recall the ship. | Input and landing checks. Physical controller still unverified. |
| AC-05 | Launch, orbit, coast, descend, abort and retry | Plausible speed and altitude, visible atmospheric transition, no skipped flare, no unsafe contact. | Free, powered, guided and coasting descents checked across all nine solid world types. Mars landing, disembarkation, boarding and personal flight exercised in Chromium. |
| AC-06 | Land on uneven ground and orbit the camera 360° | Struts meet terrain, hull clears it, contact points stay fixed relative to landmarks. | Contact and pad checks. Arbitrary edited cliffs unverified. |
| AC-07 | Select reserve, map point, planet, distant star, return home | Same destination identities and edits. Orbit-only targets cannot be landed on. | Connected paths, representative travel checks. |
| AC-08 | Change time and weather in solo and crew | Predictable day, night, sky, event and shared late-join state. Mute and reduced shake remain personal. | Service and selected sky checks. |
| AC-09 | Approach forest from orbit, walk inside, fell a tree on a slope | Clusters and transitions are gradual. Crown rests above ground, branches yield kindling and stem settles naturally. | Woodland and harvest checks. Visual transitions remain a quality target. |
| AC-10 | Clear a mixed patch with axe and crafted pick | One patch per hit, no terrain hole, correct supply credit, cleared sites survive replay and no duplicated reward. | Both layers exercised in Chromium. Isolated restore and room edit round-trip checked. |
| AC-11 | Cut, trim and build using harvested wood | Projected cut matches the seam. Half cuts and a through-cut across seven courses preserve length and independence. | Isolated timber and house tests with controlled viewpoints. |
| AC-12 | Join reversed timber or angled roof parts, then lift | Real contact binds without straightening. All members move together. Invalid second choices can be corrected. | Binding and joinery checks. |
| AC-13 | Arc beam on a seven-course wall | Six joints shown. Detach one interior connection, retain all seven timbers in separate subsets. Undo restores the sixth marker. | Browser marker count and click, group separation checked independently. |
| AC-14 | Copy a completed wall four times, cancel or overspend | Correct per-copy cost, no charge on cancellation, no fifth copy without supplies. Reload and trim one wall without affecting the original. | Six harvested trees yielded 36 logs in a controlled fixture. Copy and reload checks passed. |
| AC-15 | Make a house using trees, a doorway and roof | Three wall sections, trimmed posts, operational door and roof. Enter after reload. | Controlled placement fixture retained 43 members including eight roof planks. This does not validate automatic square snapping. |
| AC-16 | Duplicate a wall and then a two-wall corner from flight | One closed square, matching bottom and top courses, no floating side. Explain or resolve genuine terrain conflict. | Controlled three-tap square orders, payment after explicit leveling and 28-member reload passed. |
| AC-17 | Move a wall, stand a log upright, incline a truss | Independent spatial axes, obvious upright option, intentional tilt preserved. Preview agrees with the placed shape subject to gravity. | Bound wall rotation, upright reset and vertical end placement exercised. Irregular hills and full roof variants remain visual review cases. |
| AC-18 | Drop wood downhill and remove a brace | Round stock rolls. Unsupported mass can tip. Well-supported walls settle. Reload alone does not start motion. | Isolated gravity and reload scenarios. |
| AC-19 | Dig down to a cave and climb out | Reachable tunnel, safe ceiling, step and shaft behavior, lighting, excavation and water response. | Terrain and water scenarios. |
| AC-20 | Follow a tributary, impound a river, breach the bank | Water and terrain agree through bends. A pool rises, downstream responds, overtopping or breach releases water. | River, downstream and impoundment checks. |
| AC-21 | Adopt, name, call, house, retrieve and release an animal | Identity, collar, pet safety, crowd motion and zoo placement remain coherent. | Selected companion and sanctuary scenarios. |
| AC-22 | Observe, hunt, sample and survey | Only valid targets count. Reporting awards once. Nearby matching crew can progress. | Ranger and crew objective scenarios. |
| AC-23 | Summon and climb a giant or fight it at range | Moving support, three seals and a claim, or four jewel hits. Incoming attacks and cooldowns are readable. | Selected giant and room replay scenarios. |
| AC-24 | Two players edit, disconnect and rejoin | Ordered shared state, no double spending or reward on replay, scoped undo and safe return to solo. | Local service replay checks. Full live internet latency and concurrent edits unverified. |
| AC-25 | Shovel near the ship on a small screen | Both the Dig hint and Board ship are readable and clickable, including the pad legend. | Five browser sizes and a boarding click exercised. |
| AC-26 | Switch renderer or use a low-power device | Controllable terrain, valid save and stable target identity at reduced detail. | Software browser and automated checks. Device matrix and sustained hardware GPU play remain unverified. |
| AC-27 | Lift an L in personal flight and slide to its opposite without climbing | Lock holds the chosen elevation, the two contacts light up and both seams join. | Isolated Chromium copied a 14-member L from 4 m up and joined both ends into 28 pieces. A separate move with controller actions also survived reload in a controlled fixture. |
| AC-28 | Enable unlimited materials with an empty inventory | Craft and place, cancel a free preview after toggling off and return to normal accounting. | Browser toggle and backpack checked. Zero-stock workshop, cancellation and placement exercised independently. |
| AC-29 | Copy from a lower course and close a house | Stack eight courses, close both ends of an L, cover the room and open just one wall. | Browser cabin walk-through and isolated placement tests. |
| AC-30 | Pull two ten-board walls together | Select their bottom boards. Both marks coincide. One gold joint action at the seam restores two walls. | Chromium joined 20 members, reloaded and separated them into two groups of ten. |
| AC-31 | Orbit a landed craft on Mars | Feet retain their three positions and touch the same terrain. | Nine camera angles, 41 tile boundaries, browser landing, walk and return. |
| AC-32 | Fell a host tree | The nest relinquishes its original branch. | Live tree and removal query exercised. |
| AC-33 | Leave a dam and observe recovery | Affected downstream sections respond in order. Restored saves continue the wave. | A 550.8 km route to the delta, remote camera, saved wave, equilibrium and finite river receipt exercised. |
| AC-34 | Leave moving wood or remove the bottom support | Falling continues through unrelated edits and reload. Unsupported neighbours follow. | Frame and journal tests. |
| AC-35 | Place a bound flat assembly on deep water | The player rides downstream, the deck sinks slightly under load and drift survives reload. | Two- and three-log tests plus Chromium ride on three logs. |
| AC-36 | Search eight kinds of random destinations | Each trip reaches dry ground with a nearby ship and the requested feature. | Five distinct results per search in the survey tests. All eight paths exercised in Chromium. |
| AC-37 | Walk across the redesigned zoo and inn | Keep every house and cross every bridge on both levels. Reach both upstairs galleries. | 56 visits, 194 bridge crossings, pet reload and gallery tests. |
| AC-38 | Move two overlapping stacks | Neither can climb the other. Dropping one from above still works. | Two simulation orders tested with six-course stacks. |
| AC-39 | Stand up wood, mount a light and land on it | L3 keeps aim live. Light attaches at the hit. Feet settle on the top face. | Emulated controller and browser flight. Separate top-mount, move and replay checks. |
| AC-40 | Select one cut or reshape loose stock | Only the indicated piece changes. Woodshop previews match the outputs. | Cabin, cutting, three tool profiles and reload tests. |
| AC-41 | Repeat river and cave searches, then switch between Nearby, World and Map | The player travels to different regions. The marker, coordinates and terrain agree. Selecting Gilbert never changes the live coordinates. Locate me clears the destination. | Survey distance checks, coordinate round trip, desktop and phone-sized Chromium views. |
| AC-42 | Walk forwards and back across a snowy ridge far from home | The slope stays continuous as detail changes. A fixed point near the player remains at the same height. | Moving mesh checks at five sites, plus WebGL and software browser walks. |
| AC-43 | Send two identical animals home and release one | Separate gates, live walk, one follower, other pen unchanged after reload. | Named duplicates, single resident, 100 matching herd animals and 500 mixed walkers. |

The defining end-to-end acceptance target is a player who can arrive, harvest wood, prepare a site, make a wall, repeat it into a genuinely aligned enclosure, cut a doorway, hang a door, incline roof pieces, adjust a single connection, walk inside, fly away and return to the same house after saving. That outcome matters more than the presence of any individual menu button.

## A. Destinations and survey references

**Implemented.** Reserve IDs identify the ten destinations and habitat references. Positions use local east and north metres from Gilbert. Angles are radians, with positive tilt looking down. Featured IDs refer to Appendix C. A travel arrival may adjust the exact standing location for safety.

| ID | Reserve | Character | East | North | Yaw | Tilt | Featured |
|---|---|---|---|---|---|---|---|
| 0 | Pinecrest Green | Gilbert, Arizona · Village & zoo | 0 | 0 | 0 | -0.163 | 0, 1, 10 |
| 1 | Ember Canyon | Sandstone · River overlook | -3516 | 0 | -0.85 | 0.45 | 20, 8, 24 |
| 2 | Rosewater Delta | Wetlands · Flamingo colony | 3576 | 0 | 1.05 | 0.105 | 17, 18, 42, 73 |
| 3 | Sungrass Plains | Savanna · Elephant families | 0 | -3618 | 0 | 0.025 | 13, 14, 15, 16 |
| 4 | Frostcut Gorge | Glacier · Ice cliffs | 35 | 3600 | -0.65 | 0.43 | 4, 107, 127 |
| 5 | Thunder Prairie | Grassland · Bison migration | -3600 | -3633 | 0 | 0.055 | 2, 7, 21 |
| 6 | Amberwood | Autumn forest · Monarchs | 3600 | 3594 | 0 | 0.04 | 1, 3, 23 |
| 7 | Mirage Springs | Dunes · Camel oasis | 3600 | -3690 | 0 | 0.055 | 19, 135, 136 |
| 8 | Fern Ravine | Rainforest · Macaw flocks | -3591 | 3594 | -0.34 | 0.01 | 22, 44, 25 |
| 9 | Pearl Lagoon | Sharks · Octopuses · Reef fish | 7200 | 0 | 0 | 0.12 | 27, 28, 31, 33, 35 |

### Map bookmarks

Each row denotes a point in the same continuous coordinate system. The optional three values are the preset height and view angles for underground visits. These are reference points for travel and playtesting.

| Point | East m | North m | Height m, yaw, tilt |
|---|---|---|---|
| Gilbert | 0 | 0 | — |
| South Mountain | -29504 | 2496 | — |
| Salt River | -18037 | 13617 | — |
| Colorado | -257994 | 35300 | — |
| Gila | -52052 | 7957 | — |
| Verde | 7297 | 28187 | — |
| Agua Fria | -54393 | 13567 | — |
| New River | -49797 | 25160 | — |
| Hassayampa | -89687 | 1587 | — |
| Ember Canyon | -3600 | 0 | — |
| Lava tubes | -98304 | -8 | — |
| Quartz caves | -131072 | -8 | — |
| Highland lake | 11840 | 60224 | — |
| West lake | -45376 | 48064 | — |
| Lake Mead | -256276 | 316290 | — |
| Lake Powell | 89234 | 430772 | — |
| Great Salt Lake | -65264 | 866019 | — |
| Dead Sea | 13678084 | -236809 | — |
| Colorado delta | -277089 | -209046 | — |
| Colorado headwaters | 548328 | 788830 | — |
| Bear River | 83907 | 836414 | — |
| Snowmelt | 549433 | 788660 | — |
| Ridge bend | 588311 | 574110 | — |
| Gila overlook | 169794 | -38706 | — |
| Thin roof | -131052 | 64 | — |
| Cathedral lake | -131060 | 129 | 37, -0.32, -0.16 |
| Spring run | -131081 | 64 | 41, 0.11, 0.04 |
| Everest approach | 18461895 | -601940 | — |
| Himalchuli approach | 18249531 | -551002 | — |
| Lagoon shore | 7195 | -5 | — |

## B. Ranger assignments and zoo directory

**Implemented.** Job IDs remain stable across solo saves and crew objectives. The brief defines the objective. The hunt, watch, survey and sample actions are distinct.

| ID | Ranger | Title | Action | Brief |
|---|---|---|---|---|
| 0 | Mira | Water for the camp | Fill water tin | The cooking pot is empty. Bring back fresh water from a river or the desert oasis. Leave the salt water in the lagoon. |
| 1 | Rowan | A hunter’s trail | Hunt red deer | The camp needs venison. Follow a wild red deer and take it with your sword or Longshot. Leave the tame ones alone. |
| 2 | Ivo | Above Pinecrest | Survey the summit | We need the height of the ridge north of the manor. Get your boots on the North summit and take a reading. |
| 3 | Rowan | Along the shallows | Watch a flamingo | I’m keeping a count of the birds at Rosewater Delta. Get a clear look at a wild flamingo without hurting it. |
| 4 | Rowan | Prairie watch | Watch a bison | The bison move across Thunder Prairie. See how close you can get to one without disturbing the herd. |
| 5 | Rowan | At the treeline | Watch an elk | I’ve seen elk come down from the woods. See if you can spot one of the wild ones from the trail. |
| 6 | Ivo | Above the bend | Survey the overlook | The river cuts deep into Ember Canyon. Take a reading from the sandstone overlook on the east bank. |
| 7 | Ivo | The ice line | Survey the gorge | We need another reading above the ice at Frostcut Gorge. Stand at the trailhead on the rim. |
| 8 | Mira | Oasis water | Sample the oasis | The trail crew needs a water sample from the oasis at Mirage Springs. Fill your water tin there. |

### Zoo houses

A home number such as 52–02 means the second private pen in habitat 52. The first house centre is 220.5 m east and 69.5 m south. Centres are spaced 20 m apart on both axes. Rows are ordered south to north. Columns run west to east. The 16 guest habitats retain manual placement as well as automatic matching.

| Row | West | 2 | 3 | 4 | 5 | 6 | East |
|---|---|---|---|---|---|---|---|
| 1 | 01 Scarlet macaw | 02 Green iguana | 03 Bark scorpion | 04 American alligator | 05 Emperor scorpion | 06 Reef aquarium | 07 River aquarium |
| 2 | 08 Toucan | 09 Galápagos tortoise | 10 Gila monster | 11 Crocodile | 12 Bearded dragon | 13 Red panda | 14 Desert terrarium |
| 3 | 15 Barn owl | 16 Box turtle | 17 Komodo dragon | 18 Dart frog | 19 Tarantula | 20 Woodland terrarium | 21 Snow leopard |
| 4 | 22 Kingfisher | 23 Green sea turtle | 24 Rainforest frogs | 25 Flamingo | 26 Panther chameleon | 27 Giant panda | 28 Axolotl pool |
| 5 | 29 Snowy owl | 30 Butterfly garden | 31 Emerald tree boa | 32 Mallard duck | 33 Leopard gecko | 34 Forest insectarium | 35 Canopy aviary |
| 6 | 36 Eagle | 37 Bullfrog | 38 King cobra | 39 Rocky coast | 40 Black widow | 41 Bengal tiger | 42 Alpine meadow |
| 7 | 43 Peacock | 44 Savanna | 45 Crested gecko | 46 Mute swan | 47 Woodland glade | 48 Hedgehog | 49 Red fox |
| 8 | 50 Wild cat ridge | 51 Emperor penguin | 52 Paws & pasture | 53 Koi | 54 Green anaconda | 55 Dune burrows | 56 Red deer |

## C. Wildlife reference

**Implemented catalogue.** All 137 profiles in stable order. Area points to Appendix A. Size gives social group bounds, radius is the reference range in metres and activity gives the preferred time. Visible counts may vary. Terrain, encounter rules, visibility, user actions and performance limits affect encounters.

| ID | Species | Area | Size | Home | Feeding | Active | Radius |
|---|---|---|---|---|---|---|---|
| 0 | Red deer | 0 | 4–13 | bed | graze | dawn | 13 |
| 1 | Elk | 6 | 5–18 | bed | graze | dawn | 16 |
| 2 | Bison | 5 | 12–38 | bed | graze | day | 19 |
| 3 | Red fox | 6 | 1–1 | den | hunt | dawn | 10 |
| 4 | Grey wolf | 4 | 4–12 | den | hunt | dawn | 22 |
| 5 | Brown bear | 6 | 1–1 | den | forage | any | 14 |
| 6 | Hare | 5 | 1–1 | bed | graze | dawn | 6 |
| 7 | Wild horse | 5 | 4–12 | bed | graze | day | 19 |
| 8 | Mountain sheep | 1 | 4–14 | rock | graze | day | 11 |
| 9 | Boar | 6 | 3–10 | bed | forage | night | 11 |
| 10 | Eagle | 0 | 1–2 | nest | fish | day | 22 |
| 11 | Butterfly | 0 | 1–5 | flower | nectar | day | 3 |
| 12 | Dolphin | 9 | 4–12 | range | fish | any | 21 |
| 13 | Elephant | 3 | 8–15 | range | browse | any | 19 |
| 14 | Giraffe | 3 | 3–12 | range | browse | day | 16 |
| 15 | Zebra | 3 | 5–12 | bed | graze | day | 18 |
| 16 | Lion | 3 | 5–16 | den | hunt | night | 19 |
| 17 | Flamingo | 2 | 20–48 | reed | filter | any | 9 |
| 18 | Crocodile | 2 | 1–1 | reed | hunt | night | 8 |
| 19 | Dromedary | 7 | 4–13 | range | browse | day | 19 |
| 20 | Ibex | 1 | 4–16 | rock | browse | day | 10 |
| 21 | Starling | 5 | 12–48 | roost | forage | day | 17 |
| 22 | Scarlet macaw | 8 | 2–9 | nest | forage | day | 16 |
| 23 | Monarch | 6 | 8–32 | flower | nectar | day | 7 |
| 24 | Salmon | 1 | 6–20 | shoal | forage | any | 10 |
| 25 | Tapir | 8 | 1–1 | bed | browse | night | 8 |
| 26 | Aurora reindeer | 4 | 1–1 | ice | graze | dawn | 9 |
| 27 | Great white shark | 9 | 1–1 | range | hunt | any | 24 |
| 28 | Hammerhead shark | 9 | 5–18 | range | hunt | day | 17 |
| 29 | Whale shark | 9 | 1–1 | range | filter | any | 20 |
| 30 | Blacktip reef shark | 9 | 2–6 | reef | fish | dawn | 11 |
| 31 | Giant Pacific octopus | 9 | 1–1 | rock | hunt | night | 3 |
| 32 | Blue-ringed octopus | 9 | 1–1 | reef | hunt | night | 2 |
| 33 | Manta ray | 9 | 1–4 | reef | filter | day | 14 |
| 34 | Spotted stingray | 9 | 1–3 | shoal | forage | any | 8 |
| 35 | Clownfish | 9 | 2–5 | reef | forage | day | 1.8 |
| 36 | Blue tang | 9 | 4–12 | reef | graze | day | 5 |
| 37 | Butterflyfish | 9 | 2–2 | reef | forage | day | 3 |
| 38 | Lionfish | 9 | 1–1 | reef | fish | dawn | 4 |
| 39 | Pufferfish | 9 | 1–1 | reef | forage | day | 4 |
| 40 | Swordfish | 9 | 1–1 | range | fish | night | 21 |
| 41 | Barracuda | 9 | 1–1 | reef | fish | day | 13 |
| 42 | Koi | 2 | 3–9 | shoal | forage | day | 5 |
| 43 | Rainbow trout | 1 | 1–3 | shoal | hunt | dawn | 5 |
| 44 | Piranha | 8 | 6–20 | shoal | hunt | day | 5 |
| 45 | Catfish | 2 | 1–3 | shoal | scavenge | night | 5 |
| 46 | Moray eel | 9 | 1–1 | reef | fish | night | 3 |
| 47 | Electric eel | 8 | 1–1 | reed | fish | night | 5 |
| 48 | Orca | 9 | 3–10 | range | hunt | any | 22 |
| 49 | Humpback whale | 9 | 1–3 | range | filter | any | 23 |
| 50 | Beluga | 9 | 5–12 | shoal | fish | any | 17 |
| 51 | Moon jellyfish | 9 | 8–28 | shoal | filter | any | 5 |
| 52 | Sea nettle | 9 | 3–13 | shoal | hunt | any | 5 |
| 53 | Reef squid | 9 | 4–15 | reef | hunt | dawn | 7 |
| 54 | Cuttlefish | 9 | 1–1 | shoal | hunt | night | 5 |
| 55 | Red king crab | 9 | 3–12 | rock | scavenge | any | 5 |
| 56 | Blue crab | 2 | 1–3 | reed | scavenge | night | 4 |
| 57 | Green sea turtle | 9 | 1–1 | reef | graze | day | 11 |
| 58 | Leatherback turtle | 9 | 1–1 | range | hunt | any | 22 |
| 59 | Galápagos tortoise | 5 | 1–2 | bed | graze | day | 5 |
| 60 | Box turtle | 0 | 1–1 | bed | forage | day | 3 |
| 61 | King cobra | 8 | 1–1 | den | hunt | day | 7 |
| 62 | Western rattlesnake | 1 | 1–1 | rock | hunt | dawn | 4 |
| 63 | Emerald tree boa | 8 | 1–1 | roost | hunt | night | 3 |
| 64 | Corn snake | 5 | 1–1 | burrow | hunt | dawn | 4 |
| 65 | Green anaconda | 2 | 1–1 | reed | hunt | night | 7 |
| 66 | Gila monster | 1 | 1–1 | burrow | forage | dawn | 3 |
| 67 | Leopard gecko | 7 | 1–1 | rock | hunt | dawn | 2 |
| 68 | Crested gecko | 8 | 1–1 | roost | forage | night | 2 |
| 69 | Green iguana | 8 | 1–1 | roost | browse | day | 5 |
| 70 | Panther chameleon | 8 | 1–1 | roost | hunt | day | 2 |
| 71 | Komodo dragon | 3 | 1–1 | burrow | scavenge | day | 9 |
| 72 | Bearded dragon | 7 | 1–1 | rock | forage | day | 3 |
| 73 | American alligator | 2 | 1–1 | reed | hunt | night | 8 |
| 74 | Dart frog | 8 | 1–2 | bed | hunt | day | 2 |
| 75 | Red-eyed tree frog | 8 | 1–3 | roost | hunt | night | 2 |
| 76 | Bullfrog | 2 | 1–1 | reed | hunt | night | 3 |
| 77 | Axolotl | 2 | 1–1 | reed | hunt | night | 2 |
| 78 | Fire salamander | 6 | 1–1 | rock | hunt | night | 2 |
| 79 | Honeybee | 0 | 8–22 | hive | nectar | day | 8 |
| 80 | Bumblebee | 6 | 3–7 | burrow | nectar | day | 7 |
| 81 | Hornet | 3 | 3–8 | hive | hunt | day | 6 |
| 82 | Blue morpho | 8 | 1–4 | flower | forage | day | 4 |
| 83 | Luna moth | 6 | 1–1 | roost | forage | night | 4 |
| 84 | Swallowtail | 0 | 1–4 | flower | nectar | day | 5 |
| 85 | Emperor dragonfly | 2 | 1–1 | reed | hunt | day | 6 |
| 86 | Scarlet dragonfly | 8 | 1–2 | reed | hunt | day | 4 |
| 87 | Seven-spot ladybird | 0 | 1–5 | flower | hunt | day | 1.5 |
| 88 | Hercules beetle | 8 | 1–1 | roost | forage | night | 2 |
| 89 | Jewel beetle | 6 | 1–3 | roost | browse | day | 2 |
| 90 | Carpenter ant | 5 | 8–23 | mound | forage | night | 3 |
| 91 | Fire ant | 3 | 12–32 | mound | forage | any | 3 |
| 92 | Praying mantis | 6 | 1–1 | flower | hunt | day | 1.4 |
| 93 | Grasshopper | 5 | 2–9 | bed | graze | day | 2 |
| 94 | Tarantula | 1 | 1–1 | burrow | hunt | night | 2 |
| 95 | Jumping spider | 6 | 1–1 | flower | hunt | day | 1.2 |
| 96 | Black widow | 1 | 1–1 | rock | hunt | night | 1 |
| 97 | Bark scorpion | 1 | 1–1 | rock | hunt | night | 2 |
| 98 | Emperor scorpion | 8 | 1–5 | burrow | hunt | night | 2 |
| 99 | Garden snail | 0 | 1–5 | bed | graze | night | 1 |
| 100 | Siberian husky | 4 | 2–7 | lodge | forage | day | 10 |
| 101 | Golden retriever | 0 | 1–2 | lodge | forage | day | 7 |
| 102 | Border collie | 5 | 1–2 | lodge | forage | day | 12 |
| 103 | Corgi | 0 | 1–2 | lodge | forage | day | 7 |
| 104 | Tabby cat | 0 | 1–1 | lodge | hunt | dawn | 5 |
| 105 | Tuxedo cat | 0 | 1–1 | lodge | hunt | dawn | 6 |
| 106 | Siamese cat | 0 | 1–1 | lodge | hunt | dawn | 5 |
| 107 | Snow leopard | 4 | 1–1 | rock | hunt | dawn | 14 |
| 108 | Bengal tiger | 8 | 1–1 | den | hunt | night | 18 |
| 109 | Jaguar | 8 | 1–1 | den | hunt | dawn | 16 |
| 110 | Cheetah | 3 | 1–3 | bed | hunt | day | 17 |
| 111 | Red panda | 6 | 1–1 | roost | browse | dawn | 5 |
| 112 | Giant panda | 6 | 1–1 | den | browse | any | 6 |
| 113 | Raccoon | 6 | 1–2 | den | forage | night | 6 |
| 114 | Polar bear | 4 | 1–1 | ice | hunt | any | 18 |
| 115 | Black bear | 6 | 1–1 | den | forage | dawn | 10 |
| 116 | Highland cow | 5 | 5–16 | bed | graze | day | 10 |
| 117 | Holstein cow | 5 | 7–22 | bed | graze | day | 10 |
| 118 | Mountain goat | 1 | 3–10 | rock | graze | day | 9 |
| 119 | Alpaca | 5 | 4–12 | bed | graze | day | 9 |
| 120 | Llama | 1 | 3–9 | bed | graze | day | 9 |
| 121 | Pig | 5 | 3–10 | lodge | forage | day | 6 |
| 122 | Hedgehog | 0 | 1–1 | burrow | forage | night | 3 |
| 123 | Emperor penguin | 4 | 18–48 | ice | fish | any | 9 |
| 124 | Mallard duck | 2 | 3–12 | reed | forage | day | 6 |
| 125 | Mute swan | 2 | 2–2 | reed | graze | day | 8 |
| 126 | Barn owl | 6 | 1–2 | roost | hunt | night | 13 |
| 127 | Snowy owl | 4 | 1–1 | rock | hunt | any | 14 |
| 128 | Toucan | 8 | 3–8 | nest | forage | day | 9 |
| 129 | Kingfisher | 2 | 1–1 | burrow | fish | day | 8 |
| 130 | Hummingbird | 8 | 1–1 | nest | nectar | day | 6 |
| 131 | Puffin | 4 | 6–21 | burrow | fish | day | 11 |
| 132 | Peacock | 3 | 3–7 | roost | forage | day | 7 |
| 133 | Harbor seal | 9 | 3–12 | rock | fish | any | 10 |
| 134 | Walrus | 4 | 9–25 | ice | forage | any | 10 |
| 135 | Fennec fox | 7 | 2–6 | burrow | hunt | night | 6 |
| 136 | Meerkat | 7 | 8–24 | burrow | forage | day | 7 |

## D. Surface to orbit review bands

**Implemented.** The profiler names the band above each lower boundary. Visual effects blend across these heights. The values in this table classify a view for diagnostics.

| Lower boundary m | Review band |
|---|---|
| 550000 | Orbital globe |
| 380000 | Relief begins |
| 345000 | Cloud shell |
| 285000 | Orbital clouds |
| 173000 | Regional detail |
| 120000 | Relief blend |
| 98000 | Air column |
| 40000 | High atmosphere |
| 34000 | Cloud blend |
| 14000 | Atmospheric haze |
| 10500 | High terrain |
| 7400 | Cirrus |
| 5700 | Cloud approach |
| 3500 | Upper cloud deck |
| 1800 | Lower deck / surface |
| 1280 | Below clouds |
| 210 | Local terrain |
| 36 | Trees & buildings |
| Below 36 | Ground detail |
