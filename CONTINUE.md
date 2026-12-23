# CONTINUE — Point Roberts ocean view

A three.js page of Point Roberts and the Salish Sea around it. It opens on Tyee Drive at the
border, looking south, with a FastAPI proxy behind it bridging live feeds. It is built and deployed. This file is
for picking it up cold.

[REQUIREMENTS.md](REQUIREMENTS.md) holds what must stay true. Read it too.

## Notes on one subject

Read the one that covers what you are changing.

| subject | note |
| --- | --- |
| border station | [CONTINUE-border.md](CONTINUE-border.md) |
| cabin, from the photographs | [CONTINUE-cabin-photos.md](CONTINUE-cabin-photos.md) |
| campground and its noise | [CONTINUE-campground.md](CONTINUE-campground.md) |
| the two Wyze cameras at the house | [CONTINUE-cameras.md](CONTINUE-cameras.md) |
| the cast | [CONTINUE-cast.md](CONTINUE-cast.md) |
| community center and library | [CONTINUE-community.md](CONTINUE-community.md) |
| fire station | [CONTINUE-fire-station.md](CONTINUE-fire-station.md) |
| golf clubhouse | [CONTINUE-clubhouse.md](CONTINUE-clubhouse.md) |
| golf course | [CONTINUE-golf.md](CONTINUE-golf.md) |
| International Marketplace | [CONTINUE-marketplace.md](CONTINUE-marketplace.md) |
| Kiniski's Reef | [CONTINUE-reef.md](CONTINUE-reef.md) |
| marina building | [CONTINUE-marina-building.md](CONTINUE-marina-building.md) |
| marina camera, counting cars and people | [CONTINUE-marina-camera.md](CONTINUE-marina-camera.md) |
| marina webcams, source and calibration | [CONTINUE-webcams.md](CONTINUE-webcams.md) |
| post office | [CONTINUE-post-office.md](CONTINUE-post-office.md) |
| Saltwater Café | [CONTINUE-saltwater.md](CONTINUE-saltwater.md) |
| dark shoreline band at low tide | [CONTINUE-shoreline-fix.md](CONTINUE-shoreline-fix.md) |
| visitor load test | [CONTINUE-load-test.md](CONTINUE-load-test.md) |
| visitor position delivery | [CONTINUE-presence-performance.md](CONTINUE-presence-performance.md) |

Deployed at https://oceanview.johnpoole.ca, on the Basement server (`ssh basement`),
from a git checkout at `~/pointroberts-oceanview`.

## The rule that matters most

Nothing is invented. Every feed carries a health value and a source, and a feed that fails says
so on screen rather than showing stale or made-up numbers. The scraped vessels are labelled
scraped, in the HUD and on every position. Keep it that way.

That rule is about the feeds. The Brademy, six tennis courts on the old Breakers parking lot, is
not built yet, and the switch on `T` is the whole of how it is kept apart from the peninsula: off
unless asked for. Issue #14. It carries no caption saying so, and nothing else here should either —
a line describing the status of a feature is not something the person looking out of the window
needs.

A clubhouse stands where the Breakers building stands, so one of the two is up at a time: with the
courts off you get the block that is really there. OSM does not name that building, so it is found
by what it is — the largest footprint for 200 m, 1,501 m² at 38 by 58, tagged as trading premises,
between the parking lot and the water. `buildLand` takes an `isolate` predicate to give one
footprint its own mesh instead of merging it with the other four thousand, which is what lets a
single building be hidden without rebuilding them all.

The hedge is not behind the switch. It is there now, so it is drawn now, in its own group, along
with the six old parking aisles still on the ground. Both were read off the county 2022 aerial:
a band a metre either side of each boundary tested for dark green came back 43% on the east, 33%
on the south, 33% over the eastern half of the north, and 3% on the west, which is nothing. So the
hedge runs on three sides and the west is open, because the lot runs straight out onto the paved
yard next door. The aisles came out of the same image by taking every column of the lot that reads
grey rather than green: six of them, 3.9 to 5.8 m wide and up to 92 m long.

The numbers live in `brademy-lot.js`, which imports nothing, so `test-lot.mjs` checks them without
a three stub. The hedge's height of 3 m is still assumed rather than measured.

## The campground

The proposed Nielson Campground, 166 sites off Dogwood Way. Not built, so it is
off until asked for on `G`. While it is up, the ground and the overview map shade
by how far its noise carries. Read [CONTINUE-campground.md](CONTINUE-campground.md)
before changing the layout or the noise model.

## Who else is here

Anyone else with the page open is a low-poly avatar where they are. Their browser
tells the server its position twice a second over the socket that was already
open, the server sends the whole list round once a second, and each browser draws
everyone but itself.

**The position and the address must never meet.** The same socket that carries a
position into the broadcast carries an address into the admin's list at
`/admin/visitors`. The server gives each connection a random name and that is all
that ever goes out — no address, no count of tabs, nothing that says who. There
are checks in `server/test_presence.py` whose only job is to assert that an
address is not in the broadcast.

Everything a browser sends is range-checked before it is passed on. This is the
only path on the site that takes a number from one browser and hands it to every
other browser, so a value that would stand a marker in orbit is dropped and the
socket stays open — a browser with a bug is not a reason to hang up on it.

One list a second against sixty frames a second, so nothing is drawn where the
last message put it: each avatar is eased toward where it was last said to be.
The easing can only lag the truth, never lead it — nothing is extrapolated, so a
visitor marker never runs on past somebody who has stopped.

The generic head, torso, arms and legs share one merged 92-triangle geometry.
Walking uses that figure; bicycles, golf carts, boats and ultralights use their
vehicle models with riders (issue #52). The existing vehicle geometry is baked
once per type into an instanced mesh, sharing one material across the five types,
with a total cap of 64 visitors. No textures or skeleton animation are used.
Boat drivers are seated at the helm; the ultralight's translucent prop disk is
omitted. Vehicle body position, yaw, pitch and roll travel separately from camera
pose, so turning the driver's head cannot rotate or displace the vehicle.
The server allowlists modes and sanitizes every pose field. Legacy clients and
look-around, free-flight and live viewpoints retain the person avatar at eye
height minus 1.62 m, clamped to terrain. Motion and rotations ease between updates;
mode changes snap to the new model without duplicates. Self-exclusion and
disconnected-visitor removal are unchanged. Original person geometry: issue #50.

The Visitors button beside the menu opens an anonymous list with distance and
Go to buttons (issue #51). Each open tab is a viewpoint, excluding your own.
Labels stay stable for each connection while listed, and show the travel mode.
Go to uses the latest body pose when available, otherwise the camera position,
places you 6 m behind the avatar (12 m for an ultralight), and switches to
look-around mode. It does not follow subsequent movement. Terrain keeps the new
eye above ground; buildings are not collision-tested. The list matches the
64-avatar render limit, reports any excess, and clears on disconnect. It uses
only the public presence feed, never the admin visitor history.

A backgrounded tab stops sending, because the browser stops giving it frames.
Its marker stands still until the socket closes, which is right: they are still
there, they have just stopped moving.

## What survives a deploy

The visitor record is written to `data/visitors.json`, in the directory
docker-compose mounts as a named volume, so a rebuild and a recreate of the
container leave it alone. It holds first seen, last seen and a visit count per
address. It does **not** hold how many sockets were open: that counts live
connections, and after a restart there are none, so persisting it would show a
permanent crowd.

Written on a thirty-second timer, and only when something has changed — a write
per page load would be a file rewrite per visitor, and a write per tick would
rewrite an unchanged file all day. The shutdown hook catches the last half
minute, because a deploy is a shutdown and that is the case this exists for.
Replaced rather than written through, so a kill halfway leaves the old record
whole instead of half a new one.

A missing file is a first run. A corrupt one raises and says which file and what
to do about it, rather than quietly starting the count again.

The volume is still called `shipfinder-ships` because renaming it would orphan
the ship cache already in it. Read the mount point, not the name.

## Deploy

```
git push origin main
ssh basement 'cd ~/pointroberts-oceanview && git pull --ff-only && docker compose build && docker compose up -d'
```

`basement` is the alias in `~/.ssh/config` and points at 192.168.1.90 on the LAN.
Use it. `yarbo-server` is the same machine's Tailscale name and it resolves only
while Tailscale is logged in, which is not a thing to find out mid-deploy.

The server holds two files git does not: `.env` (the AISStream key and
`OCEANVIEW_ADMIN_PASSWORD`) and `docker-compose.override.yml`. Never overwrite them. Port 8091,
not 8090 — that one is taken by `yarbo-emulator-timefold`. nginx, in the
`yarbo-aerator-tow-nginx-1` container, fronts it and passes `X-Real-IP` through on both the page
and the WebSocket.

## Area detail loading

The marina is the first area loaded on demand (issue #53). `marina-base.js`
builds a 228-triangle distant model at startup: the mapped docks, huts, shelter,
flagpole and two tidal ramps. `marina.js` is imported dynamically and its full
7,608-triangle model is built only when needed. Shared coordinates and the exact
obsolete OSM footprint predicate live in `marina-layout.js`, so neither requires
importing detail. The cabin and the rest of the scene still load as before.

`area-view.js` requests detail within 350 m of the area's bounds, even looking
away, or when the visible bounds project to at least 180 CSS pixels in height.
The retention thresholds are 550 m / 120 pixels. This covers zooming, shared
views, both marina webcam viewpoints and visitor Go to jumps. Checks run four
times a second, after navigation, using the current camera and lens.

`AreaDetail` keeps the base visible during loading and failures, admits one
pending load and one detailed model, and holds inactive detail for 30 seconds.
Expired detail is removed and its owned geometries/materials disposed; the
JavaScript module itself stays in the browser's module cache. Returning rebuilds
geometry without downloading that module again. Late loads stay hidden or are
disposed if already expired. Failures retry while needed, backing off from ten
to sixty seconds. Both representations receive the current tide before becoming
visible. Terrain samplers, seabed and existing collision data are independent of
this visual lifecycle. There is no new dock collision behavior in this change.

`node src/test-area-detail.mjs` checks loading, hysteresis, pending requests,
late results, eviction/rebuild, tide updates, disposal and retry. Actual Three.js
checks also compared both ramp endpoints against the full model at tides -0.5,
0 and 3.5 m and checked camera thresholds for West Bluff, zooming and webcams.
In an isolated browser scene with a two-second delayed detail response, the
base stayed visible, eviction released all ten detail GPU geometries, and a
return rebuilt exactly ten. Base/detail geometry arrays are 24,624 / 821,664
bytes and their draw calls when visible are 4 / 10. Local median construction
over ten warmed runs was 0.82 / 26.34 ms; these are marina-only measurements,
not a whole-page load benchmark or a measured improvement on a phone.

Kiniski's Reef is the second area using this lifecycle (issue #54), with
220 / 350 m proximity thresholds and the same projected-size and cache rules.
Its named OSM block is replaced by the mapped stepped building, frontage and
waterfront patio. See [CONTINUE-reef.md](CONTINUE-reef.md) for sources, estimates,
the view link and checks. The close-up Reef module and its sign texture load
only when needed; Breakers and the proposed Brademy are unchanged.

International Marketplace is the third area (issue #57, priority 1 of #56).
Its unnamed OSM building is replaced once, with stepped roofs, blue canopies,
open frontage and grounds in the base; windows, signs and parking paint load
on demand. See [CONTINUE-marketplace.md](CONTINUE-marketplace.md) for source
dates, geometry assumptions, checks and a direct view link.

Community Center and library grounds are the fourth area (issue #58, priority
2 of #56). Two separate OSM buildings gain distinct roof forms and facades,
with parking, courts, garden beds and playground detail on demand. See
[CONTINUE-community.md](CONTINUE-community.md) for inspected references,
estimated dimensions, resource counts, checks and a view link.

## Layout

```
server/proxy.py            serves the page and merges four feeds into one WebSocket
server/shipfinder.py       drives a headless browser to read vessels off shipfinder.com
server/test_*.py           plain asserts, no runner: python server/test_shipfinder.py
scripts/build_terrain.py   bakes the two heightmaps from NOAA CUDEM and GMRT
scripts/build_osm.py       bakes roads, buildings, coastline, landmarks from Overpass
scripts/build_landcover.py bakes NLCD 2021 land cover for the near tile
scripts/build_parcel.py    bakes the campground's lot from Whatcom County's parcel layer
src/main.js                wires the scene, the camera, the modes
src/nav.js                 the modes themselves, and the boat's hydrodynamics
src/touch.js               the on-screen stick, and the drag that looks about
src/gyro.js                how far the phone has turned, for the modes that look
src/share.js               puts the view in the address bar, and reads it back
src/scene/                 terrain, trees, ocean, land, beach, boat, vehicles, vessels, aircraft, sky
src/scene/brademy.js       the tennis courts, off unless asked for, and the hedge, which is not
src/scene/campground-plan.js  where the proposed campground goes, in metres. No three, no meshes
src/scene/campground.js    that plan drawn. Off unless asked for
src/scene/campground-noise.js  how far it carries, by distance alone. Shades the map
src/scene/cabin.js         389 W Bluff Rd, modelled off photographs rather than extruded
src/scene/parts.js         tint, box and gableRoof, shared by the cabin and the clubhouse
src/scene/detail-texels.js the stone grain, as bytes. No three
src/scene/detail.js        lays the grain on a material, and the shade of a hollow
src/scene/openness.js      how much sky each cell of a heightmap can see. No three
src/scene/shadows.js       which meshes throw the sun's shadow and which take it. No three
src/scene/drift.js         kelp, sticks and foam on the water, so the current can be seen
src/scene/orcas.js         a group running the west shore, at the rate the month says. Not a feed.
src/scene/lights.js        points that hold their size in pixels, for lights seen a long way off
src/scene/lighthouse.js    Point Roberts Light on the point, and its two flashes
src/scene/people.js        a 1.8 m figure or a vehicle where each other browser is, eased between updates
src/scene/baked-colours.js a part's own paint kept when its material is baked in. No three
src/scene/waves.js         the sea's height and wavelength from the reading, and what the mesh can carry. No three
src/scene/rain.js          whether rain is drawn. No three
src/scene/between-fixes.js an aircraft slid between its last real positions, eight seconds behind. No three
src/scene/aircraft-height.js  what to call the height an aircraft is drawn at. No three
src/scene/shore-at.js      a place between two of the shore's points, for the orcas. No three
src/scene/golf-play.js     where each golfer stands through a hole, and on what. No three
src/scene/standing.js      how much of a figure's pose is the walk. No three
scripts/run-tests.mjs      runs every page test. npm test
assets/                    everything baked. Do not edit by hand.
```

## Feeds

| feed | source | state |
| --- | --- | --- |
| tide | NOAA CO-OPS 9449639, surge from 9449424 | live |
| currents | NOAA CO-OPS PUG1726 bin 35, predictions | live, labelled predicted |
| weather | Open-Meteo | live |
| aircraft | adsb.fi open data, 20 km, no key | live |
| vessels | shipfinder.com, scraped | live, labelled scraped |
| vessels | AISStream | dead, see issue #1 |
| border wait | US CBP, bwt.cbp.gov | live |
| neighbours' posts | Nextdoor public pages | read hourly |
| crossings | BTS, from US CBP | live, monthly, nothing drawn from it yet |

The tidal stream is PUG1726, 4.5 nm southwest of the point, 8.1 km off the bluff. Bin 35 is
9.4 m down and the shallowest of the three the station publishes, so it is the one a boat is in;
bin 11 is 57 m down and is what the API returns when no bin is asked for. A whole day of
predictions comes in one call and is interpolated locally, so it is fetched about twice a day and
not once a poll. It is one point offshore standing for the whole tile, which is wrong along the
West Bluff and at Lighthouse Park — issue #13.

AISStream went silent with the socket open and stayed that way. It is not our key and not our
bounding box: the proxy proves it with a worldwide probe and an outside monitor, and the service
looks abandoned — its owner last spoke on their tracker in April 2025. Issue #1 has the options.

The shipfinder scrape only runs while a browser is connected, and then every 300 seconds. Their
own map polls the same endpoint every ten seconds, so one ordinary visitor to their site is worth
about sixty of these. It stands down entirely if AIS ever comes back. Nothing outside a browser
gets past their Unauthorized, so a headless Chromium loads their map and the answer is read off
the wire. Ship names come from clicking a ship and reading the panel; the answer is cached on a
volume because a name does not change.

## The whales

Nobody publishes where the orcas are right now. Ocean Wise holds the live alerts for commercial
mariners and delays the public a day. Orca Network's reports are prose on a blog and a Facebook
page. What is published is how often they are seen, month by month, so that is what is drawn: a
season and a rate, and a group put on the water at that rate. It is not a feed, it carries no
label, and it makes no claim about today. Issue #10.

The rate is the Orca Behavior Institute's 2025 Salish Sea count of Bigg's killer whales. Four
figures are theirs — 1860 for the year, 96 in February, 190 in September, 252 across December,
January and February — along with the rank order, most in June then August then May and fewest in
December then November then January. The other nine months are fitted to those and are the weakest
thing in the file. Bigg's and not the Southern Residents because Bigg's are what passes now: the
residents were absent from the whole Salish Sea in May, June and August of 2025.

They run the west shore, from the north end of the peninsula down and round the point, holding
between 500 m and 3 km off the beach. The shore comes out of the baked coastline rather than being
typed in: the dozen OSM ways are joined end to end into one chain, walked at 50 m, and kept while
the sea lies to the west. Which side is the sea is not taken from the winding of the trace — each
point asks the sea sampler how deep it is 150 m to either side and believes the deeper one. It has
to be the deeper one by half a metre, because north of the bluff the beach shelves so gently that
there is only a metre of water 150 m out, and a rule that wanted deep water there threw away half
the coast and left the whales in a 2 km stub off the house.

A group's whole run is checked for water before it is placed, not just the spot it starts on. A
fixed distance off a coast that bends cuts the corner, and a group that starts on a corner swims up
the beach for the next half hour.

It was a box centred on the house before this, four kilometres of it, and it was wrong. Lighthouse
Marine Park is where people actually stand to watch for whales and it is 1.8 km south of the house,
so the box put most of the water off to the north of anyone standing there.

`LOCAL_SHARE` is an assumption and nothing else. It is the share of Salish Sea groups that come
along this shore, set at 0.03 because the sightings pile up in Haro Strait and the San Juans and
Point Roberts sits on the edge of that. Nobody has measured it.

The rate is the real one, so a group comes past about once every four days in August and you will
not see one in a sitting. The whales button is how you see them: it puts a group on the water beside
wherever you are standing, they surface within a few seconds instead of waiting out a dive, and it
puts you where you can watch. Pressing it again replaces the group rather than adding to it.

Where it puts you is the whole of whether it works, and two measurements settled it. Only about
1.2 m of an orca is ever out of the water — the back and the fin, no more — so at a kilometre that
is a three pixel notch and at 300 m it is seven. And a group travelling at 2.2 m/s leaves the frame
inside a minute. Standing you abeam of them at 300 m, which is what it did first, showed a speck
that then swam away, which is why John saw nothing at all.

So it gets 170 m ahead of them down their own track and 55 m to the shore side, eye 8 m above the
water, and they come on. They start about 180 m off and pass within 75, growing the whole way.
Measured over two minutes: first one showing inside two seconds, twelve to twenty seconds of whale
actually on the screen, peaking at 21 to 39 px of exposed back and fin.

## After dark

A light seen at three kilometres is a point, and it is the same size on the screen whether the lamp
is a metre across or ten, because what you are looking at is the eye's own blur. So the lights are
points with their size held in pixels rather than in metres, and they add to what is behind them
instead of covering it. `src/scene/lights.js` is that and nothing else. They come up on `1 -
weather.dayFactor`, which is the sun's elevation, so they light at dusk and not at a clock time.

Ships carry the masthead, the two sidelights and the stern light, and then the lights somebody left
on, which is most of what you actually see. A ferry gets 86 of them and a bulker 17, which is the
whole reason the Tsawwassen boats are the thing you can pick out of a dark strait from the bluff. A
vessel whose position has gone stale burns at a quarter, because a track that is not trusted should
not sit out there looking like a ship with its lights on.

Point Roberts Light is on the point at Lighthouse Marine Park. There is no lighthouse: the
government bought the land for a light station in 1908 and never built the tower, so what stands
there is a skeleton tower about 25 ft high. It shows two flashes half a second apart every five
seconds. John timed that from the point. The published light list says fifteen seconds and the
disagreement is recorded in the file, because a number read off the water beats a number copied out
of a table.

John corrected its position on 6 September 2026 to 48.97163890548649,
-123.08368536530644. The tower and lamp share that anchor, and the terrain
sampler sets the tower base at the corrected location.

The lamp stands on the tower rather than at the published focal height of 9 m. That 9 m is measured
above mean high water and everything on this page is metres above MLLW, so driving the lamp from it
buried the light inside the steelwork. Its elevation is sampled ground plus the frame,
mounting stem and half the beacon height.

Issue #45 uses [Neal's May 2018 photographs](https://nealslighthouses.blogspot.com/2018/06/lighthouse-point-point-roberts.html),
supplied by John on 6 September 2026: straight uprights, horizontal ties and X-bracing,
red/white quartered diamond daymarkers, an internal ladder and a cylindrical corner beacon.
The stated tower height remains 25 ft. Other sizes and the four-face marker arrangement
and compass orientation are visual approximations. The images are reference only; no
blog photographs are bundled in the application. The corrected position and flash timing remain.

## External webcam reference

John supplied the [Point Roberts Marina webcams](https://www.pointrobertsmarina.com/webcams/)
on 6 September 2026. [CONTINUE-webcams.md](CONTINUE-webcams.md) records the two
HDOnTap players, observed availability, possible uses and unresolved calibration/access
questions. On 7 September John supplied their shared origin (48.97709213776401,
-123.06334200875824), 12 ft above ground, aimed approximately west. The source note
records these inputs and a proposed image-based calibration; no lens or direction
has been solved. This is a documented source for future consideration, not an active feed.

## Border crossings

Point Roberts can only be reached by driving through Canada, so its trade is Canadians coming down
for fuel, parcels, the marina and a meal, and every one of them is counted at the booth. That makes
the crossing count the closest thing there is to a measure of what the place is doing.

US Customs hands the counts to the Bureau of Transportation Statistics about once a quarter and BTS
publishes them by port and by month, back to 1994. Point Roberts is port code 3017. The proxy holds
the last 24 months and re-asks every six hours, which is often enough for a figure that changes four
times a year.

It is monthly and runs a month or two behind, so it carries the month it belongs to rather than an
age in seconds, and it must never be dressed as live. June 2026 was 51,928 personal vehicles, 73,771
people in them, 677 trucks and 561 on foot; March was 42,400 vehicles, so the season is in it.

Nothing on the page draws it. It goes out on the socket and stops there.

## The colour of the sky

Preetham, Shirley and Smits, "A Practical Analytic Model for Daylight", SIGGRAPH 1999. Before it the
dome was two fixed colours, a blue top and a pale horizon, multiplied down toward black as the sun
went. Multiplying blue by a small number gives dark blue, so every sunset here was grey and there was
nothing in the shader that could ever have made one.

The model wants one number for the state of the air, and it is a real measurement rather than a dial.
Preetham turbidity is the whole vertical optical thickness over the molecular part alone, so it is
`1 + aerosol / 0.0973`, where 0.0973 is the Rayleigh depth of clean air at 550 nm and the aerosol
comes off Open-Meteo's air-quality call at that same wavelength. A clear coastal day reads 0.13 and
comes out at 2.3. Fraser Valley smoke reads 0.8 and comes out at 9.2, and that is why a smoke summer
turns the sun orange at twenty degrees up instead of two.

Cloud is asked for by layer and not in total. Low and middle cover put a lid on it and take the colour
out; high cover stands above the shadow line and is lit from underneath after the ground has gone
dark. One number for all three cannot tell a fired-up evening from a grey one, and that is the whole
difference the person at the window is looking at. The total is still read, but only for the lights,
where what matters is how much sun is getting through.

Two numbers in `skylight.js` were set by hand and both are marked as such in the file. Preetham fitted
his chromaticity for a sun down to about five degrees and it gives up below that, handing back a flat
yellow where the sky goes orange and then red. What it leaves out is that the light doing the
scattering has itself come the long way in and been reddened, which is a quantity already worked out
for the sun's own disk, so the low sky is multiplied by it — hardest at the horizon, not at all
overhead. `BEAM_SHARE`, 0.7, is how much of that light came straight off the beam. The other is the
warm lift high cloud puts on the upper sky, because the model has no cloud in it at all.

### The evening it came out yellow, and why

The first version of this shipped and every evening was one flat urine yellow with no gradient in it.
Two separate faults, and both are worth keeping written down because both were invisible to the way it
was being checked.

The page looks west with a twenty-five degree field from eye height, so the only sky anyone ever sees
is the twelve degrees above the horizon. It was being checked on a whole-dome panorama, where the
gradient looked fine — every bit of that gradient was above the top of the screen.

**The exposure was pinned to the zenith.** At sunset the sky three degrees up is nearly twenty times
the zenith, so the entire band ran off the top of the tone curve, red and green both stopped at one,
and red and green at one is yellow. It is now pinned to the geometric mean of the zenith and the
horizon toward the sun — halfway in the logarithm between exposing for the dark part and exposing for
the bright part, which is roughly what an eye does.

**The sun's glow was thirty degrees wide.** `pow(cos, 12) * 0.12` added on top of the sky, and near the
sun that drove green to one as well. It came over from the old dome, where the sky was dim enough to
carry it. Preetham already brightens the sky toward the sun — that is what the C and D terms are for —
so all that is left for the disk is the disk, sixteen arcminutes of it, and a halo about three degrees
wide.

The second fault hid from the arithmetic too: `skyColour` did not draw the sun, so no CPU render of the
frame had the glow in it. It draws the sun now when it is asked to, and the shader is checked against
it at forty-nine points across seven skies, disk and halo included. They agree exactly.

**The reddening had no idea where the sun was.** It was weighted by how low you look and by nothing
else, so a sun sitting on the horizon turned the whole ring of low sky rust orange — the half behind
the sun included. The camera on this beach looks west and the sun comes up in the east, so at 06:19 on
22 August the model painted the western horizon `#c1682d` against a photograph off the beach showing
`#c6d2d8`, a pale blue-white. A sunrise on the wrong side of the sky. It is weighted by the angle from
the sun now: all of it at the sun, a quarter of it ninety degrees round, none of it opposite.

What is left over from Preetham is his own limit and not a bug here. With the sun on the horizon his
chromaticity fit runs yellow-green at low elevations in every direction, so the western sky at sunrise
comes out `#b2a070`, a khaki, where the photograph is `#c6d2d8`. The fit was made for a sun down to
about five degrees. Flooring the model's sun higher was tried and does not help the west while it
ruins the east, so it was not kept. Getting past this means Hošek-Wilkie, not more terms bolted on.

And the largest difference between the two pictures is not colour at all. That photograph is a broken
cloud deck over most of the sky and the scene has no cloud in it — cover only washes the whole dome
toward grey. Open-Meteo also called that hour 11% cloud, which it plainly was not.

Dusk darkens through `twilight()`, which starts when the sun is down and runs the six degrees of civil
twilight. It stops at a twentieth rather than nothing, so the night keeps the shape of the day's
gradient — a night sky is darkest overhead and least dark where the sun went down. The night colour is
laid in where the day sky has gone and not over the top of what is still lit, because flat over
everything put blue back into the band and turned a quarter of an hour after sunset brown.

The tone map and the sRGB encode are inside the sky's own shader and not on the renderer. Turning tone
mapping on for the whole scene would move every colour in it, and the water above was matched by eye.

The difficult arithmetic lives once, in `skylight.js`, which imports nothing. It works out the Perez
coefficients, the zenith and the sun's colour on the processor and hands them to the shader as
uniforms, so the shader evaluates the Perez function and nothing else, and `node src/scene/test-sky.mjs`
can reach the same numbers the sky is drawn from. The test checks the terms against the paper and then
checks the sky against what everyone already knows about it: blue overhead at noon, not grey when the
sun goes down, redder in smoke, colourless under overcast, and dark afterwards.

The fog follows the horizon in the direction the camera is pointed, because at sunset the sky behind
you is not the colour of the sky ahead. The skyline tile does not: its haze is `SKYLINE_HAZE`, a fixed
`0x8295a8` baked into the vertex colours when the tile is built, so the Gulf Islands stay the same
grey-blue at every hour.

## The colour of the water

Matched to a photograph off the deck, on the ratio and not on the number. In that photograph the
strait is silver grey with a little blue in it and sits at about four fifths the brightness of the
cloud above it. The page renders a dimmer sky than the real one, so matching the water's absolute
value would have put the sea brighter than the sky it is reflecting. It now comes out at 113 against
a sky of 145, which is 0.78.

It was `0x2b5566`, a deep slate, which rendered at 46 against that same sky — a third of it. That is
what made an afternoon in August look like the North Atlantic in February.

`WATER_COLOR` is fixed and does not follow the sky, so it is wrong at sunset and wrong under a black
squall. What the weather moves is the light on it, not the colour.

## The datum, which everything depends on

Heights and the tide are both metres above MLLW, so the water plane height equals the tide
reading and the waterline sits where it really sits. The near tile is NOAA CUDEM at about 3 m,
shifted NAVD88 to MLLW by +0.411 m. Verified against USGS 3DEP to 0.15 m and against the OSM
coastline to 0.01 m. If you rebake, check it again.

## The cabin

389 W Bluff Rd is not extruded from its OSM trace like every other building. It is modelled off the
photographs in the stabilisation packet at `../PointRobertsEngineering`: near-black lap siding, a
low standing-seam gable with very deep eaves, a brick chimney above the ridge, white window bands
facing the water, an upper deck on posts with a wire rail, a lower deck with timber rails, a lattice
screen under it and a stair down the north side. `buildLand` takes `skipHome` so the two do not stack.

The ground under it falls from 10.79 m at the east corner to 5.74 m at the west — five metres under
a seven metre building. The east side is dug into the bank and the west stands on posts, which is
the whole reason that packet exists. The address node is 34 m uphill of the cabin, at 18.84 m, up on
Bluff Road. That node is the model's origin. The camera opens at the border, not here.

The OSM footprint is six corners plus its closing coordinate, 55.1 m². The walls are a
6.47 by 6.79 m rectangle in the model; the roof's outer rectangle is 8.17 by 8.49 m.
On 6 September 2026 John confirmed that the southeast roof notch exists now and asked for it
to be cut, then clarified that it goes through the entire upper level as well. Issue #43.
Its inner corner is the OSM point 48.9890627, -123.0857575, transformed
into cabin coordinates (x 1.633, z 1.645). Roof faces, gable infill, seams and fascia stop at
the notch; fascia finishes the two new edges. `roof-notch.js` clips triangles at both edges
without changing the retained slopes. `node src/scene/test-roof-notch.mjs` checks the resulting
surface, coverage, area, winding, and vertical edge faces. The upper storey and its siding
follow the same L-shaped plan down to the upper floor at 10.45 m MLLW. The two inset walls
are closed and clad; the previous roof-only cut left a solid wall box inside the opening.
The lower storey keeps its existing footprint.
John's `PXL_20211108_175009151.jpg` confirms a glazed double entry door on the
east-facing inset wall. It is drawn with pale frames and two tall panes, centred
in that wall run; its 1.35 m width and 2.10 m height are visual estimates. The
old roof shown in this reference does not replace the current metal roof.

The same day's comparison overlaid the county's March–June 2022 imagery and both existing
lidar clips in the application's coordinates. The 2023 cloud supports the main asymmetric
gable: 419 of 466 selected returns inside the roof rectangle are within 10 cm of the existing
surface, with median absolute vertical residual 3.9 cm. The former claim of 463 within 4 cm
did not reproduce. Independent fits put the ridge at 13.385 m MLLW and 0.845 m west of centre,
close to the model's 13.390 and 0.900. The two pitches remain 3.15 in 12 west and 2.11 in 12 east.

The mapped notch contains sparse 2023 returns at roof-like heights, but these do not override
John's confirmation of its current shape. County imagery is partly obscured by trees. The
2009 cloud is historical and was not registered to stable control; do not treat its difference
as a measured building movement. Stepped/lower roof details and the stair layout remain
in issue #42. The 13 September photo refinement corrects seam direction and gable trim,
connects upper-deck posts to beams and braces, opens the lattice and south deck underside,
and improves lower glazing. See [CONTINUE-cabin-photos.md](CONTINUE-cabin-photos.md) for
photo provenance, estimates, checks and geometry cost. Source clouds and photographs
are in `../PointRobertsEngineering`.

The cabin terrain uses the DNR 2023 ground-lidar tile at about 0.75 by 1.15 m,
with the coarse CUDEM mesh holed underneath it. Issue #87 adds local clearance
below the modeled decks, stairs and landing, shared by rendering and sampling.
The small fine tile is subdivided before those cuts so triangles follow their
edges; this adds mesh resolution, not new survey measurements. The same cabin
photo note records the checks and remaining stair-layout uncertainty.

## Ground colour

Elevation and slope decide the beach, because a 30 m land cover cell cannot see a twenty metre
strip of shingle. Sand on the flats, stone where it tilts. Above 6.5 m NLCD decides: forest,
pasture, pavement, wetland. Height still pales the ground as it climbs, and is the whole story
for the Canadian end of the tile, which a US survey does not cover.

Loose stone is geometry, 1707 cobbles and 48 logs, only where there is slope. Pea gravel is per
pixel in the fragment shader, at 25 mm, faded out past 45 m where an inch is smaller than a pixel.

## Grain, hollows and shadows

Three things taken from how Abyssal Garden (github.com/Noniv/abyssal-garden, MIT) lights its
seabed, rebuilt for three.js. None of its code is here: it is WebGPU with no library under it.

**Grain.** One 256 px square of generated stone, `detail-texels.js`, laid on the near ground, the
plain buildings and the roads at three sizes at once: 31 m, 5.3 m and 0.9 m to a repeat. It is
thrown on from above and from two sides and each counts for as much as the surface faces it, so a
bank gets grain that runs down it. It moves the colour about what is already there and tips the
surface a little; it does not set a colour. Its mean is exactly the middle, so with distance it
blurs to nothing and the far ground is the colour it was. That matters because the colours here
are matched to photographs. The ground carries it at 0.12, a wall at 0.06, and flat sand gives
up seven tenths of it, because even is what makes sand read as sand.

**Hollows.** `openness.js` walks the heightmap out to 25 m in eight directions from every cell
and keeps how much sky is left. It dims the light from the sky and never the sun. It is honest
and so it is slight: 0.7% of the near tile sees less than nine tenths of the sky, and the least
is 0.52. Only the ground is in it, because the lidar is bare earth. It costs about 0.6 s on load.

**Shadows.** The sun is three's `SunLight` and not a `DirectionalLight`: two shadow maps of
2048 px, refitted to the view each frame, reaching 1500 m from the eye. `shadows.js` goes round
the scene twice a second and gives each new mesh its part by what it is made of, so no builder
has to say. A mesh sets `userData.noShadow` to throw none, or `userData.shadowsSet` to be left
alone. They fade out over the last two degrees as the sun comes down, because the sun's light is
left on through twilight from under the horizon and a shadow map would put the whole world in
the shade of the Earth.

The far ring of trees throws no shadow. With it casting, an Iris Xe went from 25 frames a second
to 13. So a tree shades the ground within 300 m of the eye and not past it, while a house and
the ground itself do out to 1500 m.

The near ground is now cut into squares of about 256 cells, each its own mesh over shared vertex
buffers, so what is out of view is not drawn. It was one mesh of 3.5 million vertices on every
frame. That is what pays for the shadows: measured on the Iris Xe in headless Chrome at
1280 x 800, a view over the houses ran 21 before and 26 after, and one walking the road 25
before and 18 to 26 after. Those readings wander by a few frames from run to run.

## Modes

The page opens looking around at the border, on Tyee Drive, facing south. `M` or the button opens the chooser: walking,
bicycle, golf cart, boat, ultra light, border, 389 W Bluff Rd, look around. 389 W Bluff Rd stands
in the middle of the cabin's upper deck at eye height and looks due west, which is the line
Galiano Island lies on. Each starts where it really would —
the community centre, the border, the golf club, the foot of the bluff, the apron at 1RL.
Controls vary by mode; the boat's tiller is backwards on purpose and nothing else is. `O` toggles
the overview map.

With a mouse, looking around uses Google Maps' 3D bindings, because that is what people already have in their
hands. Drag to pull the ground about, ctrl-drag or right-drag to swing round and tilt, wheel to
zoom at whatever the pointer is over. On a touch screen one finger turns and tilts the view, and
two pinch to zoom or drag the ground about; REQUIREMENTS.md says why. That is three's
`MapControls` with `zoomToCursor`, not OrbitControls — the difference that matters is that a plain
drag pans instead of orbiting.

It opens where Maps opens: 1200 m out from the house, tilted 55° off straight down, looking at the
ground obliquely from above. At eye height staring across the strait there was nothing a drag could
take hold of — the content was 10 to 80 km off and the whole upper half of the screen was sky.

The plain left drag is not OrbitControls'. It could not be. OrbitControls pans by
`2 * targetDistance * tan(fov/2) / height` per pixel, so the only ground that keeps up with your
hand is the ground at exactly the orbit target's distance; everything nearer runs ahead and
everything further lags. Scaling `panSpeed` by the range to what you grabbed fixes a sideways drag
exactly and still leaves an up-and-down one wrong by up to 89 px in 200, because a tilted camera
foreshortens the ground along one axis and not the other and `panSpeed` is one number for both.

So `main.js` takes the plain drag and does it properly: find the point on the ground under the
cursor when the button goes down, then on every move slide camera and target together so that same
point is under the cursor again. Camera and target move by the same vector, so the orbit is
untouched and `controls.update()` is a no-op. The height never changes, which is what keeps it
feeling like a map rather than like flying. Measured at 0 px of slip over 35 drags, every direction,
every part of the screen, and 0 m of height drift.

Two things it has to get right. The listener sits on the **window in the capture phase**, not on the
canvas: OrbitControls is already listening on the canvas and registered first, and at the target
phase listeners run in the order they were added regardless of the capture flag, so a second canvas
listener cannot cut in front. And a drag that starts on the sky is left alone and falls through to
the controls, because there is nothing out there to hold on to.

Ctrl-drag, right-drag, the wheel and two fingers all still go to the controls untouched.

Turning your head — camera still, view swinging — is a different thing and is not built.

The sun slider is behind the hamburger too. It lies across the middle of the window, the window is
what the page is for, and the hour is a thing you set once and then want out of the way. The aim trim
just above it is not behind the hamburger and must not be: it is the one control live mode cannot do
without.

The readouts start off and the hamburger at the top left brings them back. At every width, not just
on a phone: open, the four corner panels cover 21% of a 1280 x 800 screen and 60% of a phone, and
this page is a window, so the window wins. The keys still work with the panels shut — `M`, `O`, `T`,
`V`. The reveal rule has to skip `.hidden`, because the helm readout is a `.hud` and is hidden
unless you are in the boat. The two failure banners are not `.hud`, so a dead feed or missing
ground still says so with the menu closed.

On a touch screen a thumb on the left half raises a stick where it lands: away is go, across is
turn, and being a stick it is analog. In the air its fore-and-aft is the climb instead, which is
the one place it means something different. Look is a drag anywhere else, or the mouse on a
desktop. Looking around from the bluff is OrbitControls' own and the stick stands down there.

The address bar is the view. It is rewritten as you move, so copying it out of the bar is the whole
of sharing and there is no button. What goes in is the eye and a point 300 m down the line of
sight, in lat/lon, plus whichever switches are on — so it is a viewpoint and not a vehicle, and it
reconstructs as a look-around view whether it was taken from the bluff, the boat or free flight. A
malformed hash is ignored rather than half applied and the page opens as usual.

Where you look is not where the boat points. The hull holds its heading and the head turns on top
of it, 150° across and 78° up and down.

## Who is connected

`/admin/visitors` lists the addresses that have opened the live socket and which still have it
open. It needs `OCEANVIEW_ADMIN_PASSWORD` in `.env` and asks for it as a browser password. No
visitor ever sees another visitor's address. Capped at 500, and kept across a restart: see "What
survives a deploy".

## Open issues

- #1 AIS feed silent, and what to replace it with
- #2 boat mode enhancements
- #4 what running an AIS aggregation service would take
- #5 the shipfinder scrape
- #7 move the tide in time, and say plainly it is a prediction
- #8 flash the navigation lights to their own characters
- #9 let real smoke take the islands away
- #10 orca sightings — drawn, but the rate is multiplied up and LOCAL_SHARE is a guess
- #11 the moon
- #12 name the ferry and where it is bound
- #13 work the currents out from the geography, with NOAA as the far field

## Things that have bitten, so they do not again

- The far tile drew over the near one and smeared the bluff 4 m above the beach. The far grid has
  a hole punched under the near box.
- A byte texture is normalised to 0..1 in the shader. Writing 1 instead of 255 for the sea mask
  made every scrap of water vanish.
- A background task that dies takes its feed with it and asyncio says nothing. They report their
  own death now.
- A monotonic clock starts near zero, so comparing against a zeroed `last_run` reads as "just ran".
- Swapping x and z to turn a roof ridge is a mirror, and a mirror reverses winding. Every roof
  came out facing inward.
- Building the near tile calls its noise seven million times and colours three and a half million
  vertices. `Math.sin`, per-vertex object allocation and `offsetHSL` cost 4 seconds between them.
- Overpass refuses full bakes for hours at a time. Every mirror. Wait, or apply the change to the
  baked asset with the baker's own constants imported rather than copied.
- `fetch` resolves for a 404 and a 500 as happily as for a 200. Only a network failure rejects. A
  21-byte error page went into an `Int16Array` and built three and a half million vertices whose
  height was undefined: the tile drew as nothing, the ground sampler answered NaN, the audio was
  handed a non-finite number, and the page reported that it had loaded. Check `res.ok`, and check
  the byte count against what the metadata says the grid is.
- A comment that closes early is not a syntax error. A stray `-->` on line 10 of `index.html` ended
  a comment four lines short and the rest of it was printed over the water on every load for four
  commits. Nothing threw, nothing logged, the page reported that it had loaded. `server/test_index.py`
  reads the file the way a browser does and fails on loose text in the head, on comment punctuation
  standing as page text, and on any comment that does not open and close once.
- A hidden panel has to start hidden in the markup. Hiding it from `main.js` is too late — the
  module fetches three from a CDN first, and the browser has already painted the panel by then.
  That is what flashed the mode chooser on every load.

## Standing instructions from John

The rest are in [CLAUDE.md](CLAUDE.md).

- Do not start audio in the browser pane.
- Make the change asked for and nothing adjacent. No invented vocabulary, no filler copy.
- The boat is "it", never "her".
- Answer the question asked. Do not append a survey of options he did not ask for.
