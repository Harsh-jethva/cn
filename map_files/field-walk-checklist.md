# CampusNav - Field Walk Checklist

Do this on campus with a real phone before calling the map "verified". Use the same build you plan to demo. Bring a second phone or a notebook for notes.

**Before you leave**
- [ ] Charge the phone, turn on location, allow location for the app.
- [ ] Set the app to a build that talks to your API (same Wi-Fi, or a hosted API).
- [ ] Note the dataset version shown by the app, if it shows one.
- [ ] Choose 5 routes in advance (see the table).

**Choose 5 routes**
| # | From | To | Why it's a good test |
|---|------|----|----------------------|
| 1 | Main gate (GATE-01) | A reachable building | The simplest case |
| 2 | Main gate | The farthest reachable building | Longest walk, tests drift |
| 3 | One building | Another building | Not starting at a gate |
| 4 | Main gate | IIIM | Outer waypoint, not a door |
| 5 | Main gate | A building marked "No traceable path yet" | Must refuse politely |

**For each route, record**
| Item | Route 1 | Route 2 | Route 3 | Route 4 | Route 5 |
|---|---|---|---|---|---|
| App distance (m) | | | | | |
| App time (min) | | | | | |
| Your real walking time (min) | | | | | |
| Line follows a real footpath? (yes/no) | | | | | |
| Crosses a building, fence or grass? | | | | | |
| Turn instructions match the junctions? | | | | | |
| Arrival happened at a sensible spot? | | | | | |
| Notes (what went wrong, where) | | | | | |

**Live guidance checks**
- [ ] Walk the correct way: progress and the next turn update smoothly.
- [ ] Walk the wrong way for about 30 m: the off-route message appears, and not too early.
- [ ] Stand still for 30 s: no false reroute.
- [ ] Stand between two tall buildings: poor GPS does not trigger a reroute storm.
- [ ] Turn on airplane mode mid-walk: the app shows an honest offline message and keeps the route text.
- [ ] Lock the screen, then unlock: tracking resumes or tells you it stopped.

**Map checks**
- [ ] Map tiles load on the phone with no blank squares.
- [ ] Tapping each building footprint opens the right destination sheet.
- [ ] Colour and the second cue (dash, icon or label) are both readable in sunlight.
- [ ] Gates are placed where the real gates are. Note any that are off.
- [ ] Blocked buildings show "No traceable path yet" and cannot be navigated to.

**Pass criteria (suggested, adjust with your faculty)**
- [ ] At least 4 of 5 routes follow real footpaths.
- [ ] App time is within a reasonable margin of your real time.
- [ ] No route goes through a building or off the campus.
- [ ] The off-route and arrival behaviour matched what you saw.

**After the walk**
- [ ] List every wrong path or gate with a photo or a pinned location.
- [ ] Verify or fix those points using the Field Survey tools, so the data gets better.
- [ ] Add an entry to `memory.md` that states what was tested, what failed, and what you could not test.
- [ ] Never record or share your GPS trail in the repo. The notes above are enough.
