# The campground

The Nielson Campground, 166 sites on 16.5 acres of a 46.31-acre wooded lot off
Dogwood Way, granted by the Whatcom County Hearing Examiner on 7 July 2026 as
CUP2024-00005. Not built, so it is off until asked for on `G`, the same way the
courts are off until asked for on `T`. It stands 1.9 km east-northeast of the
house on ground 50 m above the sea, so nothing on the bluff will ever see it —
it is there for the modes that drive about.

Two kinds of number live in it and they must not be confused. **The lot is
surveyed.** It comes out of Whatcom County's own parcel layer and its largest
ring measures 46.53 acres against the 46.31 the decision states. **The
applicant's drawing is not here.** The site plan set is Exhibit 22 and Exhibit 22
is not in the decision, so nobody here has seen where their roads run.

But the staff report describes the layout in prose, on pages 14 and 15, and
every word of it is obeyed rather than invented around: clustered in the eastern
third of the lot; the store, the manager's residence and the community building
on the south side by the entrance off Johnson Road; the park models on the
western side, the RVs central, the tents through the remainder; a gated
secondary access off Mill Road. So the rule takes the eastern 16.5 acres of the
lot, runs four rows north and south across it, and gives the westmost rank to
the park models, the rank nearest the middle to the RVs, and the six others to
the tents.

The report also states three distances, and they are the check on the rule
rather than inputs to it. Only the tightest is used — sites stand 40 ft off the
boundary, which is the report's tent-to-east-boundary figure and more than the
code's 30 ft. The other two fall out and are read back:

| the report says | this comes out at |
| --- | --- |
| about 800 ft from the camp sites to the nearest residence west | 820 ft |
| RV sites over 200 ft off the eastern boundary | 316 ft |
| the store 57 ft off the southern boundary | 57 ft, by construction |

Nothing was tuned to make the first two land. The 820 is what you get by taking
the eastern 16.5 acres and nothing else, and it is the strongest evidence that
the eastern-third reading is the right one.

Two numbers the rule cannot honour, both because a rule cannot see a drawing.
Five hydrants no more than 600 ft apart: this run is 1,416 m, so five come out
283 m apart. Five is the decision's number and it is kept. And the nearest site
lands further than 40 ft off the eastern boundary, because that boundary steps
nine metres west partway up the lot and one straight row cannot follow a step.
Both are handed back on the plan rather than quietly fixed.

The trees on the lot are neither drawn nor cleared here. It is forest in the land
cover and `trees.js` has already scattered it, and the decision keeps 66% of the
canopy and says the campsite area keeps canopy too. The firs standing among the
sites are the retained canopy.

`node src/scene/test-campground.mjs` walks the layout: every site and stall inside
the setback, no two on the same ground, the counts against the permit, the three
distances above, a rank carrying one kind of site and no other, and no building
over the 25 ft the Special District allows. None of that shows on screen at any
range this is seen from, which is why it is a test.

## How far it carries

Both the ground itself and the overview map shade by sound level while the
campground is up. Three bands: 55 dB, which is what WAC 173-60 allows at a
residence by day; 45, which is what it allows between ten at night and seven in
the morning, condition 49; and 35, where the camp starts to stand out of a quiet
rural night.

Nothing is drawn below 35. There was a 25 dB band and it was wrong to paint: a
quiet rural night is 25 to 35 dB on its own, so that band meant "you cannot pick
this out of the background" and it covered three kilometres of ground saying so.
A region where the camp is inaudible is not an impact and must not be coloured
like one.

**It is the worst night, not an average one**, and it follows ISO 9613-2:1996
rather than being made up. That standard is not an afternoon model needing a
night added: its own scope says it predicts levels under conditions favourable to
propagation, and names those as downwind or, equivalently, under a
well-developed moderate ground-based temperature inversion, such as commonly
occurs on clear, calm nights. That is the night in question.

Every term is the standard's and every source is checked, not remembered:

| term | value | where from |
| --- | --- | --- |
| spreading | 6 dB a doubling, spherical, at every distance | ISO 9613-2 eq. (7) |
| air | 1.9 dB/km | ISO 9613-2 table 2, 500 Hz, 10 °C, 70% |
| ground | 4.8 − (2·1.5/d)(17 + 300/d), floored at 0 | ISO 9613-2 eq. (10) |
| 55 and 45 dBA | Class A to Class A, less 10 at night | WAC 173-60-040 |
| 75 dB a site | a loud voice, explained below | ANSI S3.5-1997 |

**The source level is the only figure with no measured campground behind it, and
it is the one that decides the answer.** It does have a standard behind it, which
is not the same thing. ANSI S3.5-1997 gives the overall level of a talker a metre
away at each vocal effort: normal 62.3, raised 68.3, loud 74.9, shout 82.3 dB. So
75 dB is a loud voice — the standard's own third step, not a shout.

It is per site, not per person, and that cuts both ways — four people at one site
is 6 dB over one, so 75 is low for a full site; all 166 sites sounding at once is
an evening that never happens, so 75 is high for a whole camp. Neither has been
measured and they are not known to cancel.

What being wrong costs:

| source | 45 dB reaches | 35 dB reaches |
| --- | --- | --- |
| 64 dB | 20 m | 130 m |
| 70 dB | 60 m | 310 m |
| **75 dB** | **150 m** | **570 m** |
| 82 dB | 395 m | 1180 m |

Six decibels roughly triples how far the night limit carries. Nothing else here
is close to that sensitive. The test prints that table on every run, and the
source level is on the map key, so nobody reads a contour as a finding without
seeing what it rests on.

No measurement inside an occupied campground was found. Three were looked for and
none serves:

- **USBR, Navajo Reservoir noise appendix.** Likens heavy recreation areas to
  residential areas at an Ldn of 50–65 dBA. An analogy, not a measurement, and
  Ldn is a 24-hour average carrying a 10 dB penalty after ten at night, so it
  cannot be set against an instantaneous worst case. An earlier version of this
  file used it as a calibration. It was not one.
- **NPS acoustic monitoring.** Publishes park ambient — what a place sounds like,
  not what a full campground emits.
- **NOVA Acoustics, Oak Tree Holiday Park, 2025.** A real survey with a mic
  overlooking 63 caravan pitches: 51 dBA by day, 49 by night. But it ran in
  January with the park largely empty and road noise dominant, and models only
  arriving vehicles. It notes that noise from people and recreation is outside
  the scope of BS 4142 — part of why this figure is so hard to come by.

| | worst night |
| --- | --- |
| 40 ft east, over the boundary | 57.1 dB |
| 800 ft west, nearest house | 41.4 dB |
| how far the 45 dBA night limit reaches | 150 m off the camp's east edge |
| how far the 55 dBA day limit reaches | 20 m |
| back into the night by | 650 m |

**An earlier version of this was wrong and the way it was wrong is worth
keeping.** It carried a home-made surface duct — spherical spreading to 200 m
and cylindrical after, 6 dB a doubling becoming 3 — on the reasoning that a night
inversion bends sound back down. The reasoning is sound, the arithmetic was
right, and the conclusion was still wrong: ISO 9613-2 already *is* the inversion
case, and its divergence term is spherical at every distance. The duct was the
inversion counted twice. It put the 35 dB contour at 1170 m where the standard
puts it at 390. The same version had the ground losing 3 dB a kilometre; the
standard has it climbing fast to just under 4.8 dB and then staying there.

Still left out: the trees. ISO 9613-2 table A.1 gives 1 dB for a 10 to 20 m path
through dense foliage at speech frequencies and 0.05 dB/m from 20 to 200 m. The
30 ft perimeter buffer is 9 m, shorter than the shortest path in the table, so it
is worth about a decibel. It gets argued as noise mitigation and it is not.
Barriers and housing are left out too, which is the right way round for a worst
case, and the terrain shields nothing on this plateau.

It is an upper bound — the level ISO calls one that is seldom exceeded. It is not
a typical night and it is not a measurement. A real assessment measures the
background at the houses over several nights and runs the full octave-band method
with the real source spectrum. Nothing read off it belongs in a comment to the
county.

The colours are one hue stepped, quietest deepest, run through the data-viz
validator on both surfaces they are drawn on: full opacity on the map panel,
where all four checks pass and the quietest band clears the background at 2.24:1;
and composited over the ground at 0.6, where monotone lightness, visible gaps and
one hue hold on dark forest, mid grass and pale pasture alike. 0.6 is the
lightest that does — at 0.55 the two quiet bands close to under the 0.06
lightness gap and stop being two bands. The quietest step does not clear the 2:1
floor against mid ground, and that is meant: this is a sequential field whose low
end means barely anything, and a low end is allowed to recede.

On the ground the bands are a nearest-filtered texture on a coarse draped sheet,
not a colour per vertex. Three kilometres of ground has to be cut coarsely to be
affordable, and a coarse mesh carrying the colour in its corners would blend one
band into the next and turn four thresholds into a smear. The sheet is clipped to
the near tile, because outside it the sampler clamps to the edge and the sheet
would hang in the air over the water.

`node src/scene/test-campground-noise.mjs` checks the model against the closed
forms it must obey: 6 dB per doubling at every distance, the air and ground terms
as the standard gives them, 10 log10(n) for n sources at one range, finite
standing on a site, and the two staff-report distances landing where the prose
says.
