# Sources

Everything in the model was measured from something. This file lists what, so that work can be checked and redone.
None of the photographs or imagery below is in the repository: they belong to their authors and are used only as
reference while building. Keep your own copies in `airport/ref/` or `plane/ref/`, which git ignores.

## The airport

- **Layout**: OpenStreetMap, pulled with the query in `airport/ref/q.txt` (raw result in `airport/ref/slice.json`)
  and converted to meters by `airport/bake.py` into `airport/data.js`. Open Database License.
- **Aerial photograph**: Esri World Imagery at zoom 19, stitched by `airport/tools/fetch-aerial.py` into
  `airport/ref/aerial.jpg` (not in the repository). The model's coordinates were checked by laying a straight-down
  render over it. `airport/ref/aerial.json` records its bounds.
- **Fleet mix and airline shares**: the airport's Aviation Activity Report for October 2026, from
  https://www.flyaustin.com/activity-reports, and its Air Service Snapshot for December 2026.
- **Fidelity reference**: Bike Around NYC, https://bikearoundnyc.com/

Each piece of the airport says in its opening comment what it measured and from what. In short:

| Piece | Positions | Heights and dimensions |
| --- | --- | --- |
| Ground | Pavement edges traced from the aerial to about a quarter meter; the tone of every slab read off the photograph, so old and new concrete sit where they really are | Slab sizes measured: 20 ft slabs on the apron, 25 ft lanes on the runway and taxiways |
| Runway 18L | Every marking measured in the runway's own frame from the aerial; the map's centerline agrees to about 0.3 m | FAA AC 150/5340-1M Change 1 (markings), 150/5340-30J (lighting), 150/5340-18H (signs). Where the photograph differs from the standard (threshold bar, stripe width, chevron width), the photograph is followed and the difference is noted in the file |
| Markings | Centerlines from OpenStreetMap, corrected on the aerial | The same three FAA advisory circulars |
| Terminal | Plan from the aerial; OpenStreetMap for the older building, the photograph for the 2019 expansion where the map is about 5 m off | Heights from shadow lengths in the aerial, with the sun's angle worked out from a parked A321. Facades from the architect's published photographs of the expansion and the Wikimedia Commons photograph "Austin-Bergstrom International Airport tarmac December 2024". Concourse floor 4.2 m above the apron, derived and not published |
| Jet bridges | Rotundas, walkways, parked bridges and roof widths from the aerial | Floor height from aerial shadows; tunnel, cab, canopy, stairs and tires from manufacturer and airport specification sheets; reference photographs of bridges at Austin and other US airports |
| Vehicles | Placed by rule around each parked aircraft, checked against every aircraft in a script | JBT B250 tug, TUG MA-50 tractor, Clyde 15F2800 cart, TUG 660 belt loader, Global CT16 catering truck, Garsite 5,000 gallon refueler, TLD GPU-409, IATA LD3 container. Photographs listed below |
| Surroundings | Buildings, light masts, trees and parked cars from the aerial (tree crowns and car bays found by script) | Heights from shadow lengths, with the sun 45 to 46 degrees high, worked out from a taxiing 737 in the photograph |

Vehicles and ground equipment, photographs on Wikimedia Commons:
- https://commons.wikimedia.org/wiki/File:Menzies_Aviation_aircraft_tug.jpg
- https://commons.wikimedia.org/wiki/File:Pushback_tug_carrying_a_towbar.JPG
- https://commons.wikimedia.org/wiki/File:Tow_bar_of_Boeing_737.JPG
- https://commons.wikimedia.org/wiki/File:Fedex_Tug_%2853882149575%29.jpg
- https://commons.wikimedia.org/wiki/File:Baggage_tractor.jpg
- https://commons.wikimedia.org/wiki/File:DSC00628_-_The_Tugger_and_Luggage_Cart_%2842335483605%29.jpg
- https://commons.wikimedia.org/wiki/File:Flickr_-_jimf0390_-_JimF_05-22-10-0003a_baggage_handling_carts.jpg
- https://commons.wikimedia.org/wiki/File:HighLiftTruckJGS.jpg
- https://commons.wikimedia.org/wiki/File:Food_truck_at_the_Fort_Lauderdale-Hollywood_International_Airport_-_Flickr_-_Trinity.jpg
- https://commons.wikimedia.org/wiki/File:Hydrant_Cart_in_Dulles_International_Airport.jpg
- https://commons.wikimedia.org/wiki/File:Aircraft_Ground_Power_Unit_at_Wagga_Wagga_Airport_01.jpg
- https://commons.wikimedia.org/wiki/File:Boston_-_airport_vehicle_04a.JPG
- https://commons.wikimedia.org/wiki/File:Lavatory_service_vehicle_in_action_at_KBP.JPG
- https://commons.wikimedia.org/wiki/File:Aircraft_lavatory_service.jpg
- https://commons.wikimedia.org/wiki/File:United_Airlines_Boeing_757-200_N58101_at_Boston_January_2026.jpg
- https://commons.wikimedia.org/wiki/File:Unit_load_devices_of_Korean_Air_on_San_Francisco_International_Airport-0379.jpg
- https://commons.wikimedia.org/wiki/File:Charlottesville-Albemarle_Airport_Ramp_1.png
- https://commons.wikimedia.org/wiki/File:Belt_loader.jpg
- https://commons.wikimedia.org/wiki/File:Belt_Loader_at_the_N%E1%BB%99i_B%C3%A0i_International_Airport.jpg
- https://commons.wikimedia.org/wiki/File:Delta_Air_Lines_Airbus_A321neo_N531DA_parked_at_Boston_May_2026.jpg
- https://commons.wikimedia.org/wiki/File:Delta_Air_Lines_Airbus_A220-300_N337DU_at_gate_A18_at_Boston_May_2026.jpg
- https://commons.wikimedia.org/wiki/File:American_Airbus_A321_N156UW_at_Chicago_O%27Hare_with_speed_tape_June_2025.jpg
- https://commons.wikimedia.org/wiki/File:American_Eagle_Embraer_170_N855RW_pushback_at_Boston_January_2026.jpg
- https://commons.wikimedia.org/wiki/File:Delta_Air_Lines_Airbus_A321neo_N503DZ_at_San_Francisco_August_2022.jpg
- https://commons.wikimedia.org/wiki/File:Jet_air_starter.JPG
- https://commons.wikimedia.org/wiki/File:Baggage_loading_into_airplane.jpg
- https://commons.wikimedia.org/wiki/File:American_Airlines_757_%286349808298%29.jpg
- https://commons.wikimedia.org/wiki/File:Delta_N925XJ_Bombardier_CRJ900_EVV0824.jpg

The pieces were built by agents that ran out of time before writing their reports, so a few photographs they
looked at are not listed by name. If you can name a source for something here, add it.

## The whole field (phase 2)

- **Layout**: OpenStreetMap for the whole airport and its surroundings, pulled with `airport/ref/q-field.txt` and
  baked by `airport/bake-field.py` into `airport/field.js`. Open Database License.
- **Aerial photographs**: Esri World Imagery, the whole airport at zoom 17 (`python3 airport/tools/fetch-aerial.py
  field`, about 1.03 m per pixel), and closer crops at zoom 18 and 19 that each builder fetched for its own area
  with the same tool. Not in the repository.

| Piece | Measured from |
| --- | --- |
| Ground | Pavement widths found every 10 m by the brightness step at each edge, on a zoom 18 crop of the core of the airfield and the zoom 17 image beyond it; tones from a 14 m grid read off the same images. The old Air Force runway and its taxiways were placed by eye from the photograph |
| Runways | Zoom 19 crops of all four runway ends, resampled into each runway's frame. Threshold to threshold the runways measure 3,733.5 m and 2,742.7 m, which are the published 12,250 ft and 9,000 ft. FAA AC 150/5340-1M, 150/5340-30J and 150/5340-18H for anything the photograph does not settle |
| Markings | OpenStreetMap centerlines, stand lines and holds, checked against zoom 19 crops of the west and cargo aprons; FAA dimensions as in phase 1 |
| Terminal | A zoom 19 crop of the original terminal (heights from shadows, walls from brightness profiles) and Wikimedia Commons photographs: "AUS-Roadways.JPG", "AUSRamp-Feb2010.JPG", "Austin-Bergstrom International Airport plane at gate 01.jpg", "AUSCentralConcourse.JPG" and two aerial obliques from 2015 |
| Airside | Building outlines and the map's height tags; zoom 19 crops of the tower, cargo, private aviation and fuel areas for roof forms and door sides; heights from shadows. The control tower from the Wikimedia Commons photograph "Control tower at Austin-Bergstrom International Airport.jpg" and the map's 69.5 m |
| Landside | Building, road and lot outlines from the map, checked on the zoom 17 image; tree crowns found in it by color and size. The Hilton from the Wikimedia Commons photograph "HiltonHotelAustinAirport.jpg" |
| Horizon | The map's land use, woods, water, roads and 4,200 buildings outside the airport; ground colors sampled from the zoom 17 image on a 30 m grid; downtown Austin's towers placed at their real latitude and longitude, with approximate heights |
| Vehicles | The new types (cargo loaders, pallet dollies, airstairs, apron bus, FBO refueler, small tug, golf cart, cars, vans, box truck) use typical published sizes for their class, assumed rather than measured from photographs |

## The aircraft

Photographs are on Wikimedia Commons; search for the file name. Published dimensions are from the manufacturers
where a document could be found.

| Aircraft | Measured from | Published figures |
| --- | --- | --- |
| Boeing 737-800 | "Delta N3759 Boeing 737-800 MSP - July 2018 (46603323602).jpg" | Wheelbase 15.60 m, used for scale |
| Boeing 737 MAX 8 | "N8751R @ LAS, 2026-01-25.jpg", "N8848Q @ LAS, 2026-01-25.jpg" (livery and wingtip; engine from published figures) | |
| Airbus A320 | "N103US (33462863050).jpg", "Iberia a320-200 planform ec-hyc arp.jpg", "N151AN @ DFW, 2019-10-23.jpg" | Airbus product pages: lengths 37.57, 33.84, 44.51 m; wheelbase 12.64 m; track 7.59 m; body width 3.95 m; height 11.76 m |
| Airbus A220-300 | "N328DU @ SBA, 2024-06-08.jpg", "N316DU @ SFO, 2025-01-16.jpg" | Airbus A220 airport planning document, December 2026 |
| Embraer E175 | "N292SY (55154129663).jpg" | Embraer APM-2259 airport planning manual |
| Bombardier CRJ-700 and CRJ-900 | "N706PS CVG (48594312877).jpg", "Bombardier CRJ-700, N710PS, American Eagle (18752342421).jpg" | Bombardier CRJ900 Airport Planning Manual CSP C-020 |
| Gulfstream G550 | "N2120 Gulfstream G550, Marana Regional 03-01-26 (55159444853).jpg", "Gulfstream G550, Private JP6697734.jpg" | Gulfstream specification sheet: 29.39 m long, 28.50 m span, 7.87 m high |
| Cessna 208B | "FedEx Feeder (West Air) Cessna 208B Super Cargomaster N844FE (cn 208B0149) (42238235174).jpg", "Caravan three views.png" | Textron Grand Caravan EX figures: 12.67 m long, 15.87 m span |
| Boeing 767-300 freighter | "N643AZ B767-300F, Amazon Prime Air, SeaTac 05-12-26 (55320787938).jpg", "Amazon Prime Air N307AZ Boeing 767-300 (49054519693).jpg" | Civil Jet Aircraft Design data tables: body 53.67 m, width 5.03 m, wheelbase 22.76 m |
| Boeing 777-200ER | "PH-BQB KLM Royal Dutch Airlines Boeing 777-206(ER) taxiing 13july 2013 pic7.JPG" | Same tables: body 62.78 m, width 6.20 m, wheelbase 25.88 m |
| Boeing 787-9 | "D-ABPM.jpg", "Boeing 787-9 Dreamliner - Lufthansa D-ABPD (55109508106).jpg" | Length 62.81 m, span 60.12 m, wheelbase 25.83 m, body width 5.77 m |
| Airbus A350-1000 | "G-XWBA A350-1000 British Airways LHR 4.11.20.jpg", "British Airways G-XWBF A350-1041 HND 26-09-2024.jpg" | Airbus: length 73.79 m, span 64.75 m, wheelbase 32.48 m, body width 5.96 m |

The 737-700, 737-900, 737 MAX 9, A319, A321 and CRJ-900 are stretches of a measured aircraft using published
plug lengths, and were not measured themselves.

Each type file in `plane/types/` says in its opening comment what was measured and what was assumed.

## Cabins and security checkpoints

The seat layouts in `airport/seating.js` are typical ones, fitted to the modeled cabins. Three were compared with
published seat counts: [Alaska's 737-900ER](https://www.alaskaair.com/content/travel-info/our-aircraft/737-900-er)
(178, matched), United's 737 MAX 9 seat maps on united.com (179, we show 176) and
[British Airways' A350-1000](https://www.headforpoints.com/2020/06/28/best-seat-british-airways-a350-seat-map)
(331, we show 337). The rest have not been checked against a source.

The checkpoints and their lanes come from
[the airport's security page](https://www.flyaustin.com/travel-security-austin-bergstrom-international-airport),
read in December 2026. Their positions on the map are approximate.

## Adding a source

When you measure from something new, add a line here with a link, and say in your pull request what you took from
it. Prefer sources anyone can open: Wikimedia Commons, manufacturer documents, government publications.
