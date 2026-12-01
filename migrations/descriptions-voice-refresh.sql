-- Full descriptions audit & voice refresh for pgh.coffee
--
-- Generated for human review. Apply by hand (no migration framework in this repo).
-- All copy is third-person house style (<= 450 chars, zero first/second-person
-- pronouns), grounded in verified facts, aligned with the site's concrete,
-- reported editorial voice. Keyed by primary key; trailing comment names the row.
--
-- Dollar-quoting ($d$...$d$) is used so apostrophes need no escaping.
--
-- Scope:
--   - companies: 26 of 29 updated (3 already solid, left untouched)
--   - roaster:   13 of 34 updated (21 already solid / recently audited in advent, left untouched)
--   - shops:     95 of 178 updated (79 open shops already in voice + 4 permanently closed, left untouched)
--
-- Verified rows touched (flagged inline — double-check before applying):
--   - companies: Rockin' Cat (adds 2019 founding & Point Breeze café)
--
-- Untouched companies (3):
--   Latte Lane Coffee Co., Ruckus Cafe, Tú y Yo Café
--
-- Untouched roasters (21):
--   19 Coffee, Allegheny Coffee & Tea Exchange, Aspen Coffee Co. [verified], Burning Oaks Coffee Company, COLOMBINO Coffee, Commonplace Coffee, Compass Point Coffee, Convive, De Fer Coffee & Tea, Dynamic Coffee Roasters, Ghost Coffee Collab, It's Still Coffee [verified], Macizo [verified], Nicholas Coffee & Tea Co., Onyx Coffee Lab, Prestogeorge Coffee & Tea [verified], Raven House Coffee [verified], Redstart Roasters, Rockin' Cat, Standing Wave Coffee, The Coffee Tree Roasters
--
-- Untouched permanently closed shops (4):
--   Brave Bean Coffee Company (Pitcairn), COLOMBINO Coffee (Bethel Park), James Cafe (Strip District), KLVN Coffee Lab (Larimer)
--
-- Also fixes roaster.is_local on 2 rows:
--   - Onyx Coffee Lab (Northwest Arkansas): true -> false
--   - Steel Cup Coffee Roasters (New Kensington, PA): false -> true

BEGIN;

-- ============================================================================
-- COMPANIES  (26 rows)
-- ============================================================================

-- --- MISSING & STUB REPLACEMENTS (4 rows) ---

-- Fills NULL description from verified Strip District café and mobile truck details.
UPDATE companies SET description = $d$The Roaming Bean started as a mobile coffee truck popping up at Pittsburgh events before opening its brick-and-mortar café on Smallman Street in the Strip District in early 2026. It is known for flavored cold-foam lattes — cookie butter, tiramisu, honey lavender — alongside pastries, while the truck still works events.$d$ WHERE id = 'e8b675d9-73d1-45c2-95b2-1edcaecd6611'; -- The Roaming Bean

-- Replaces 67-char stub ("company who specializes") with founders, 2016 origin, locations, and roaster.
UPDATE companies SET description = $d$Joy Jenny and Joe Rostan opened BeanThru in December 2016 in a former Mocha Mountain drive-thru on Route 65 in Bellevue, later adding a second window on Route 8 in Shaler. Both stops are drive-thru only — no seating, just flavored lattes and espresso pulled with Pittsburgh-roasted La Prima beans.$d$ WHERE id = 'a342b317-490b-47b3-bf08-013df3a98761'; -- BeanThru

-- Replaces 79-char stub; aligns with updated roaster record and Strip District flagship.
UPDATE companies SET description = $d$Matt and Vanessa Marietti founded De Fer Coffee & Tea in 2017 out of its Strip District flagship and roastery on Smallman Street. Now employee-owned, the company roasts in-house and pairs its coffee and loose-leaf tea program with scratch-made food across cafés around Pittsburgh.$d$ WHERE id = '16a875e6-1014-4028-ab2c-b356ae9e85c1'; -- De Fer Coffee and Tea

-- Replaces 70-char stub and stale "four cafes" count; aligns with updated roaster record.
UPDATE companies SET description = $d$Father-and-son team Bill and Bill Swoope launched The Coffee Tree Roasters in 1993 with a single in-store roaster in Squirrel Hill. Now a certified woman-owned business led by Jean Swoope, it runs cafés across greater Pittsburgh alongside a West Mifflin roastery, wholesale arm, and espresso-equipment service.$d$ WHERE id = '15c77de8-d499-4d9b-94bb-092e6c52fcfd'; -- The Coffee Tree Roasters

-- --- FACTUAL & STALENESS FIXES (10 rows) ---

-- Fixes founding year (2003 in Indiana, PA, not 2010) and removes brittle "seven neighborhoods" count.
UPDATE companies SET description = $d$TJ and Julie Fairchild started Commonplace Coffee in 2003 in Indiana, Pennsylvania, opening their first Pittsburgh storefront in Squirrel Hill in 2010. Now headquartered in the city, the specialty roaster runs neighborhood cafés across the region, a Shadyside bakery, and a broad wholesale and coffee-education program.$d$ WHERE id = 'd219d028-b06a-4608-b6e6-320bc1685b0e'; -- Commonplace Coffee

-- Fixes outdated "both locations" (now 3 shops: Lawrenceville, Squirrel Hill, Dormont), adds founder Matt Gebis, cuts stiff phrasing.
UPDATE companies SET description = $d$Former La Prima barista Matt Gebis opened Espresso a Mano on Butler Street in Lawrenceville in 2009. The company added a counter inside Squirrel Hill's Five Points Artisan Bakeshop in 2020, opened a third café in Dormont in 2021, and began roasting its own beans the same year.$d$ WHERE id = '9701c03d-7e2c-49ad-a6b8-4804c91258de'; -- Espresso a Mano

-- Removes brittle "four café locations", adds founders' full names (Braden Walter & Mary Gonzales) and Sharpsburg roastery.
UPDATE companies SET description = $d$Braden Walter and Mary Gonzales launched Redhawk Coffee as a Pittsburgh coffee truck in 2016 before opening their first storefront on Oakland's Meyran Avenue the next winter. The independent roaster now anchors its production at a Sharpsburg roastery and café, pouring direct-relationship coffees across the city.$d$ WHERE id = 'b2a58d2c-916e-4897-a1cc-d19b05dcf3ec'; -- Redhawk Coffee Roasters

-- Fixes singular "a specialty coffee shop on East Carson Street" — now operates 3 cafés (South Side, Shadyside, Oakland); adds co-owner Moss Clark.
UPDATE companies SET description = $d$Delanie's Coffee started on East Carson Street on the South Side around 2011. After it closed during the pandemic, Lavinia Ivanica and Moss Clark took over and grew it into a three-shop local operator with cafés in Shadyside and Oakland, pouring Arkansas's Onyx Coffee Lab alongside smoothies and espresso drinks.$d$ WHERE id = '35ac14e2-4eb6-4c91-952a-186e668d54bf'; -- Delanie's Coffee

-- Adds Butler Street Lawrenceville café, mobile truck, whitewater naming, and 5% river-conservation pledge.
UPDATE companies SET description = $d$Brothers Evan and Colin Frye founded Standing Wave Coffee in 2020, naming their roasts after Youghiogheny River whitewater rapids. Alongside its South Side flagship and roastery on Sarah Street, the family-run business operates a Lawrenceville café and mobile coffee truck, directing 5% of profits to local river conservation.$d$ WHERE id = '1dad24f2-8d92-49e5-b031-5a5154514595'; -- Standing Wave Coffee

-- Brings under 450 chars (was 456), adds 1988 espresso-machine showroom origin, cuts cliché closing.
UPDATE companies SET description = $d$Sam Patti opened La Prima Espresso in the Strip District in October 1988 as a commercial espresso-machine showroom that quickly became Pittsburgh's benchmark Italian-style coffee bar. Roasting more than 20 coffees to order at Torrefazione La Prima in Manchester, it now runs cafés across the city and supplies dozens of local shops.$d$ WHERE id = '78ae5aa3-955d-446d-8a6d-109cdc81bf08'; -- La Prima Espresso Co.

-- Replaces marketing copy ("exclusive backstage lounge") with verified NJ founding, 2013 Green Tree HQ move, and Dillanos roasting.
UPDATE companies SET description = $d$Founded in Cranford, New Jersey in 1993 as a rock-and-roll-themed coffeehouse, Rock 'n' Joe moved its headquarters to Green Tree in 2013 after being acquired by Vocelli Pizza's parent company, Ablak Holdings. Its Pittsburgh flagship sits on Penn Avenue in the Cultural District, pouring beans roasted by Washington's Dillanos Coffee Roasters.$d$ WHERE id = '4e45bc02-9dd6-4f70-bedd-25d4de528440'; -- Rock 'n' Joe

-- Updates single-café phrasing to reflect both Highland Park original and North Oakland (Lytton Ave) café.
UPDATE companies SET description = $d$Amy Enrico opened Tazza D'Oro ("golden cup" in Italian) on North Highland Avenue in June 1999, helping set an early bar for specialty coffee in Pittsburgh. Alongside the Highland Park flagship near the park entrance, the company operates a second café on Lytton Avenue in North Oakland.$d$ WHERE id = '140134e1-20a8-4af7-a8a7-4af45d0a6b02'; -- Tazza D'Oro

-- Adds Trace Echo in Uptown (Oct 2024) and Ghost Coffee Collab coffee partnership.
UPDATE companies SET description = $d$Trace started as a brewery and daytime coffee bar in a converted Main Street foundry in Bloomfield, partnering with barista-owned roaster Ghost Coffee Collab to run its morning program. In October 2024 it expanded to Uptown with Trace Echo, a second coffee-by-day, beer-by-night taproom in a former Forbes Avenue pharmacy.$d$ WHERE id = 'cafa0802-5ee6-4f8f-86a1-9684bf899481'; -- Trace

-- [is_verified = true] Adds 2019 founding and Point Breeze café while preserving all certifications.
UPDATE companies SET description = $d$Founded in 2019 in Bellevue, Rockin' Cat is a certified Benefit Corporation and a USDA Organic, Fairtrade, and Carbon Neutral coffee company. It roasts exclusively organic, fair-trade beans in compostable packaging for its Lincoln Avenue roastery café and a second shop on Reynolds Street in Point Breeze.$d$ WHERE id = 'e66f5c0c-783e-4931-8711-f9df9529aba6'; -- Rockin' Cat

-- --- VOICE & SPECIFICITY REFRESH (12 rows) ---

-- Replaces generic stub ("quality and community") with founders, 2012 start, McCandless origin, and Butler St Loring roastery.
UPDATE companies SET description = $d$Ryland and Katie Weber started Convive Coffee as a wholesale roastery in 2012 before opening their first café at McCandless Crossing in 2016. Now roasting daily on a smokeless Loring machine at their Butler Street flagship in Lawrenceville, they run cafés across the Pittsburgh metro and a vintage French coffee truck.$d$ WHERE id = '7e33f4fa-8483-4e82-8160-0c033fa5a295'; -- Convive Coffee

-- Adds Espresso Analysts 2009 origin, David & Benjamin Sutfin, and converted Verona garage roastery.
UPDATE companies SET description = $d$Mechanic Coffee grew out of Espresso Analysts, the espresso-machine repair business David Sutfin started in 2009. He and his brother Benjamin opened their Verona café in 2016 — roasting beans in a converted garage on the same street — and later expanded to Ellsworth Avenue in Shadyside alongside canned nitro cold brew and wholesale.$d$ WHERE id = '97b9daa4-f6af-4d2f-a78c-f6b4a586890c'; -- Mechanic Coffee

-- Adds 2022 founding, Honduras Brewers Cup / Q Grader credentials, and Pittsburgh café footprint.
UPDATE companies SET description = $d$Andrew Delgado and Dylan Thomas founded Dynamic Coffee Roasters in 2022 with direct ties to Honduran coffee farms. Delgado is a Q Grader instructor, a 2025 StarChefs Rust Belt Rising Star, and a back-to-back Honduras National Brewers Cup winner. Dynamic operates cafés in East Liberty, the South Side, and Larimer.$d$ WHERE id = 'fb3a074e-2955-4aa7-931c-87adb5507465'; -- Dynamic Coffee

-- Removes former co-founder Jett Wasson, adds 2024 founding and concrete Shadyside (Heat Check) / Downtown (Market Street Grocery) details.
UPDATE companies SET description = $d$The Boredom Set is a Pittsburgh micro-roastery founded in 2024 and led by Q. Miller-Edwards, sourcing small-volume green lots directly from producers. It runs two distinct bars: a counter inside Downtown's Market Street Grocery and an upstairs café inside Shadyside's Heat Check.$d$ WHERE id = 'b9667143-a7a5-4131-ae6c-409d4f8651b6'; -- The Boredom Set

-- Adds founder Ken Zeff (Crazy Mocha), 19 Coffee partnership, and trims "roughly a dozen" fluff.
UPDATE companies SET description = $d$Yinz Coffee is Crazy Mocha founder Ken Zeff's second Pittsburgh coffee chain, launched in 2021 in a former Crazy Mocha on the North Side. Leaning unapologetically into local dialect and hometown suppliers, its cafés across the region pour South Hills roaster 19 Coffee alongside locally made baked goods and snacks.$d$ WHERE id = 'eadf385b-a80b-4df2-9387-0db5d660c343'; -- Yinz Coffee

-- Adds late-night 10 p.m. angle, 19 Coffee, and June 2026 Lawrenceville expansion.
UPDATE companies SET description = $d$Built around hanging out after work or class, Afters Cafe stays open until 10 p.m. nightly — far later than most Pittsburgh coffee shops. Started on Murray Avenue in Squirrel Hill before adding a Butler Street café in Lawrenceville in June 2026, it pours 19 Coffee alongside global-inspired drinks, waffles, paninis, and pastries.$d$ WHERE id = '4f94e5bc-dd95-4735-8a6b-0b8e4734d0eb'; -- Afters Cafe

-- Adds Colombia deployment origin, North Shore PNC Park café, and military-named roasts.
UPDATE companies SET description = $d$Air Force veteran Milo Speranzo — who had his first real taste of specialty coffee while deployed in Colombia — founded Brave Bean with Ray Ramey in Pitcairn before opening a North Shore café near PNC Park. The service-disabled veteran-owned roaster gives its small-batch blends military names and directs proceeds to veteran charities.$d$ WHERE id = '77878cd4-273d-421d-b5d0-47c7180cffef'; -- Brave Bean Coffee Company

-- Adds co-founders Fr. Chris Donley & Patrick Fitzgerald, St. André Bessette namesake, and Epiphany Church flagship.
UPDATE companies SET description = $d$Co-founded by Father Chris Donley and Patrick Fitzgerald under Move a Mountain Missions and named for St. André Bessette, Brother Andre's Cafe employs adults with intellectual and developmental disabilities. It runs two Pittsburgh-area cafés — its original at Epiphany Church on Washington Place and a second in Bellevue.$d$ WHERE id = 'b435608a-74fa-4a64-9bdc-025ecef9b524'; -- Brother Andre's Cafe

-- Adds Ambeliotis family / 2001 Robinson Bakehouse roots and 2018 Sewickley start; cuts "curated" / "artisan" repetition.
UPDATE companies SET description = $d$Mediterra Cafe is the retail offshoot of the Ambeliotis family's Mediterra Bakehouse, which has baked bread in Robinson Township since 2001. Launched in Sewickley in 2018 and now also in Mt. Lebanon, Lawrenceville, and Cranberry, each café pairs espresso and bakehouse pastries with breakfast, lunch, and an imported-goods market.$d$ WHERE id = 'c3bff338-c662-4baf-8432-4465a1b011a1'; -- Mediterra Cafe

-- Sharpens prose and removes filler ("focus on community and welcoming, art-filled spaces").
UPDATE companies SET description = $d$Launched in December 2022, The Coffee Village took over and rebranded a string of shuttered Crazy Mocha storefronts around the Pittsburgh area. It operates cafés Downtown — including the old Liberty Avenue flagship and the lobby of 500 Grant Street — alongside outposts in Sewickley and Beaver.$d$ WHERE id = '443e3277-d603-444d-a120-71609a0cbaa8'; -- The Coffee Village

-- Tightens prose and drops repeated "Vietnamese coffee".
UPDATE companies SET description = $d$Opened in 2017 inside a converted Lawrenceville motorcycle shop on Penn Avenue, Ineffable Cà Phê pairs traditional Vietnamese coffee — including slow-dripped cà phê sữa — with bánh mì sandwiches built from family recipes. It also pulls standard espresso drinks using Pittsburgh's Commonplace Coffee.$d$ WHERE id = '76e39c25-aa8a-4b66-8e49-a803d9184c35'; -- Ineffable Cà Phê

-- Tightens phrasing and adds Allegheny West café anchor.
UPDATE companies SET description = $d$Sebastian Lloreda founded COLOMBINO Coffee in 2020, importing green beans directly from small Colombian farms and roasting them in Pittsburgh's South Hills. Operating its café on Western Avenue in Allegheny West, the company is best known for direct-trade single origins and a signature mocha blending Colombian coffee and cacao.$d$ WHERE id = 'ab2524bd-ad30-4aa4-a534-30489a70f54c'; -- COLOMBINO Coffee


-- ============================================================================
-- ROASTERS  (13 description rows + 2 is_local fixes)
-- ============================================================================

-- --- FACTUAL, LENGTH & STALENESS FIXES (6 rows) ---

-- Brings under 450 chars (was 456), adds 1988 espresso-machine showroom origin, cuts soft closing cliché.
UPDATE roaster SET description = $d$Sam Patti founded La Prima Espresso in the Strip District in 1988 as a commercial espresso-machine showroom that became Pittsburgh's defining Italian-style coffee bar. Roasting more than 20 coffees to order at Torrefazione La Prima in Manchester, it operates cafés across the city and supplies dozens of local shops.$d$ WHERE id = '9567b077-d7e2-4fec-9218-115cda3b4fc4'; -- La Prima Espresso

-- Fixes outdated "for both locations" (now 3 cafés: Lawrenceville, Squirrel Hill, Dormont), adds founder Matt Gebis.
UPDATE roaster SET description = $d$Former La Prima barista Matt Gebis opened Espresso a Mano in Lawrenceville in 2009 and started roasting in-house in 2021, the same year the company opened its third café in Dormont after adding a Squirrel Hill counter inside Five Points Artisan Bakeshop. It roasts for its own espresso bars and select Pittsburgh cafés.$d$ WHERE id = '222c74f7-5945-4fee-955b-21d52a8c7a4a'; -- Espresso a Mano

-- Fixes stale present-tense café claim — KLVN closed its Hamilton Ave Larimer café in September 2026.
UPDATE roaster SET description = $d$Started as a Munhall wholesale roaster in 2015 by Jeff Sloan and Will Humphrey, KLVN Coffee Lab opened its design-focused Larimer café and roastery on Hamilton Avenue in 2020 before closing the space in September 2026. Named for Lord Kelvin's law of energy conservation, it was known for light-roasted single origins.$d$ WHERE id = 'eac42364-2974-4043-a8e7-70476b07dca6'; -- KLVN Coffee Lab

-- Fixes co-founder name ("Mary Walter" -> "Mary Gonzales", matching Redhawk's site and West Oakland shop).
UPDATE roaster SET description = $d$Founded in 2016 by husband-and-wife team Braden Walter and Mary Gonzales, Redhawk Coffee Roasters began as a Pittsburgh coffee truck before growing into a Sharpsburg roastery with cafés across the city. Focusing on direct relationships with producers, it roasts small-batch specialty coffees for its own cafés and wholesale partners.$d$ WHERE id = 'bfd6b197-09fe-4fd8-9779-fbc0cbffb54c'; -- Redhawk Coffee Roasters

-- Removes former co-founder Jett Wasson (no longer with The Boredom Set).
UPDATE roaster SET description = $d$The Boredom Set is a Pittsburgh specialty coffee micro-roastery founded in 2024 and led by Q. Miller-Edwards. Buying green coffee in small direct-relationship lots from producers in places like Colombia, Rwanda, Honduras, and India, it roasts in-house for its cafés in Downtown and Shadyside.$d$ WHERE id = '62ef7de8-ba62-43b5-b085-67c01a066fbd'; -- The Boredom Set

-- Removes aging "A decade in" (founded 2014) and trims from 449 chars.
UPDATE roaster SET description = $d$Launched in spring 2014 out of a modified Airstream trailer in Lancaster, Pennsylvania, Passenger Coffee has built a national reputation for transparent, long-term producer partnerships. It roasts light, origin-driven coffees in Lancaster for its own cafés and specialty shops well beyond central Pennsylvania.$d$ WHERE id = '341f28e5-57fe-40a5-9bb2-98686ba91cf3'; -- Passenger Coffee

-- --- VOICE & SPECIFICITY REFRESH (7 rows) ---

-- Removes repeated "Arlington" and names veteran micro-roaster Tim Blosser of Thomas & Fisk.
UPDATE roaster SET description = $d$Opened in December 2020 on Arlington Avenue, Hilltop Coffee shares its storefront with veteran-owned micro-roaster Thomas & Fisk, led by Tim Blosser. The combined shop and roastery turns out small-batch, single-origin organic coffees on-site alongside loose-leaf teas and house-made syrups.$d$ WHERE id = '54b967b0-3067-48af-a8ca-6b331a15adcd'; -- Hilltop Coffee

-- Adds Espresso Analysts 2009 origin, David & Benjamin Sutfin, and converted Verona garage roastery.
UPDATE roaster SET description = $d$Mechanic Coffee grew out of Espresso Analysts, the espresso-machine repair shop David Sutfin founded in 2009. Roasting out of a converted garage in Verona alongside cafés in Verona and Shadyside, the company supplies wholesale partners and is best known for its canned nitro cold brew and rotating house blends.$d$ WHERE id = '62fdc95a-bdeb-44c4-a5e7-513b161e8b5f'; -- Mechanic Coffee

-- Adds Colombia deployment origin, Loring S15 roaster, and North Shore café.
UPDATE roaster SET description = $d$Founded by 13-year Air Force veteran Milo Speranzo — who first got hooked on specialty coffee deployed in Colombia — and Ray Ramey, Brave Bean is a service-disabled veteran-owned roaster rooted in Pitcairn with a North Shore café near PNC Park. It roasts 90+-point lots on a Loring machine and directs proceeds to veteran charities.$d$ WHERE id = '27899e1c-6325-4837-a9bc-ea269d6f886b'; -- Brave Bean Coffee Company

-- Adds Matt & Julie Koczko, dog namesake, and 2-kilo roaster; cuts "beloved neighborhood fixture" cliché.
UPDATE roaster SET description = $d$Matt and Julie Koczko opened Reginald's Coffee in 2019 — named after their dog — inside a restored 1905 schoolhouse classroom in Bethel Park. They roast small batches on a 2-kilo machine sitting right in the middle of the café, pairing their single origins and blends with loose-leaf teas and house-made syrups.$d$ WHERE id = '0ef035df-5f85-44f1-be45-60bbbcfeb62f'; -- Reginald's Coffee

-- Adds Pinto surname and concrete lineup details (Union Blend, whiskey barrel-aged).
UPDATE roaster SET description = $d$Run by Douglas and Daria Pinto on 10th Street in New Kensington, Steel Cup Coffee Roasters operates a Pennsylvania Certified Organic roastery sourcing exclusively Fair Trade and USDA Organic green coffee. It roasts to order for its own café, retail, and local wholesale accounts, from the Union Blend to a whiskey barrel-aged roast.$d$ WHERE id = '7aa60f42-f740-4638-8085-55cca08e4dc8'; -- Steel Cup Coffee Roasters

-- Sharpens voice and adds Broad Street café and house blend names.
UPDATE roaster SET description = $d$Based on Broad Street in Sewickley, Press House Coffee roasts small batches five days a week on a Diedrich IR-12 drum roaster and ships within 72 hours. Its lineup pairs single origins — including hard-to-find Nepali lots — with house blends like Tavern, Better, and Green Dragon for its café and subscribers.$d$ WHERE id = '91cbf9c1-b001-43f4-bd2e-130609e65778'; -- Press House Coffee

-- Replaces generic boilerplate ("consistent quality", "widely distributed") with real 1895 Turin origin.
UPDATE roaster SET description = $d$Started by Luigi Lavazza in 1895 as a small grocery shop in Turin, Italy, Lavazza pioneered commercial coffee blending by combining beans from different origins for consistent flavor. Still family-owned in its fourth generation, the Italian roaster sources from more than 30 countries and remains a staple of traditional espresso bars.$d$ WHERE id = '897ca835-178b-46ac-b57b-477ff1fec1d2'; -- Lavazza

-- --- is_local FIXES (2 rows) ---

-- Onyx Coffee Lab is based in Northwest Arkansas (not Pittsburgh-area).
UPDATE roaster SET is_local = false WHERE id = '8e2dcce5-e71c-462b-9fca-6cab32361438'; -- Onyx Coffee Lab

-- Steel Cup Coffee Roasters is based in New Kensington, PA (Pittsburgh metro).
UPDATE roaster SET is_local = true WHERE id = '7aa60f42-f740-4638-8085-55cca08e4dc8'; -- Steel Cup Coffee Roasters

-- ============================================================================
-- SHOPS  (95 rows)
-- ============================================================================

-- --- LENGTH, PRONOUN & FACTUAL FIXES (14 rows) ---

-- Tightens from 532 chars to <=450 while keeping every concrete detail (Rockwell Park, Reynolds St move, Limelight Tile, garage door).
UPDATE shops SET description = $d$Commonplace's Rockwell Park café opened in December 2022 inside the 24-acre former industrial campus off Thomas Boulevard and Meade Street, moving the staff and gear from its 2018 Reynolds Street shop. Built from scratch with Strip District Limelight Tile & Ceramics, the bar opens onto the plaza through a roll-up garage door.$d$ WHERE uuid = '72f3e54c-bf20-48fe-adf2-df796c6f73bc'; -- Commonplace Coffee / North Point Breeze

-- Tightens from 481 chars to <=450 and clarifies "second Pittsburgh location" (after Indiana, PA & Squirrel Hill).
UPDATE shops SET description = $d$Commonplace's Garfield café on Penn Avenue became its second Pittsburgh location in June 2012, taking over longtime neighborhood shop Voluto when its owners sold. For years it kept "Voluto" in the name out of respect for regulars. Hand-poured single origins remain the draw alongside espresso for Garfield, Friendship, and East Liberty.$d$ WHERE uuid = 'e9918192-81cf-4ef2-a8c9-32aa81eeb30b'; -- Commonplace Coffee / Garfield

-- Tightens from 482 chars to <=450 while keeping McCandless Crossing, 2016 first shop, Revive/Folksy, and Scone of the Week.
UPDATE shops SET description = $d$Opened in 2016 as Convive's first storefront, this McCandless Crossing café sits on Providence Boulevard minutes from North Park and Ross Park Mall. It pulls Revive espresso and brews the Folksy blend from Convive's Lawrenceville roastery, alongside a daily pastry case with gluten-free and vegan picks and a rotating Scone of the Week.$d$ WHERE uuid = 'a4cdffe0-797a-4957-8d71-a6304ad28d3d'; -- Convive / McCandless

-- Tightens from 456 chars to <=450 while preserving Loring roastery, 2020 opening, Latin root, and French coffee truck.
UPDATE shops SET description = $d$Convive's Butler Street flagship, opened in 2020, is the roaster's nerve center: every bean is roasted on-site on a smokeless Loring machine, and the space doubles for staff training and education. Named for the Latin word meaning to feast together, it pours Folksy drip and Revive espresso and dispatches a vintage French coffee truck.$d$ WHERE uuid = '2282fe40-cd03-4dfd-8354-ef9c82343b9c'; -- Convive / Central Lawrenceville

-- Tightens from 591 chars to <=450 while preserving mobile truck origin, 1907 Lincoln Elementary schoolhouse, coal chute/well, and 3 community rooms.
UPDATE shops SET description = $d$Jami and Garret Coughenour moved Liquid Vibes from a coffee truck into the 1907 Lincoln Elementary schoolhouse in 2024, where the old coal chute, well remnants, and fire escape remain. Behind a menu of house cold brew, lattes, bagels, and avocado toast, three public rooms host chamber meetings, open mics, sobriety nights, and board games.$d$ WHERE uuid = 'e203eb23-43be-4b2e-89ff-bb1540a8fb0d'; -- Liquid Vibes Coffee / West Elizabeth

-- Removes 2nd-person pronoun ("you can sometimes catch") and adds Fortune's Coffee / burlap-barrel character.
UPDATE shops SET description = $d$Rooted in more than five decades of Penn Avenue coffee trading going back to Fortune's Coffee, Allegheny Coffee & Tea Exchange roasts small batches right inside its Strip District storefront. Open bean barrels and burlap sacks share the floor with more than 40 loose-leaf teas sold by the ounce and six rotating nitro cold brew taps.$d$ WHERE uuid = 'f9c9b8b9-cdc3-4fe0-bc0c-d74b267d5f2f'; -- Allegheny Coffee & Tea Exchange / Strip District

-- Fixes wrong Commonplace founding year (was "founded in 2010") and cuts clunky phrasing.
UPDATE shops SET description = $d$Creative Chem Co splits its vintage, plant-filled Friendship Avenue building into a public ground-floor café and a members-only coworking club upstairs with hot desks, meeting rooms, and focus booths. Downstairs, the bar pours Pittsburgh's Commonplace Coffee.$d$ WHERE uuid = '77893b35-b573-4d1c-a8da-6d183c9d061c'; -- Creative Chem Co Coffee & Coworking / Bloomfield

-- Clarifies "first Pittsburgh storefront" (Commonplace started in Indiana, PA in 2003).
UPDATE shops SET description = $d$Commonplace Coffee's Forbes Avenue café was the roaster's first Pittsburgh storefront, opening in May 2010 after a wholesale client offered the space. Built around a bar designed by local artist and ironworker Mark Nicoll, it remains one of Commonplace's busiest rooms.$d$ WHERE uuid = 'a0153d7d-a55f-4d72-aa53-286eba2342f0'; -- Commonplace Coffee / Squirrel Hill North

-- Fixes outdated CMU Gates Center reference (closed) -> current North Oakland (Lytton Ave) sibling.
UPDATE shops SET description = $d$Amy Enrico opened Tazza D'Oro ("golden cup" in Italian) on North Highland Avenue in June 1999, just down from the park entrance, and it's widely credited with raising the bar for specialty coffee in Pittsburgh. Enrico now also runs a second Tazza on Lytton Avenue in North Oakland.$d$ WHERE uuid = '100e145b-9291-4cae-ac51-59cfeb193ecb'; -- Tazza D'Oro / Highland Park

-- Fixes wrong roaster town ("Washington, PA roaster 19 Coffee" -> Baldwin / South Hills) and sharpens voice.
UPDATE shops SET description = $d$Potomac Station sits right by the T stop at Potomac and Broadway, in a Dormont storefront that housed George the Tailor for more than 80 years. It pours espresso and drip from South Hills roaster 19 Coffee alongside teas, pastries, and grab-and-go breakfast.$d$ WHERE uuid = '9ffac27f-91e7-4137-a494-67509300c204'; -- Potomac Station Coffeehouse / Dormont

-- Tightens prose under Q. Miller-Edwards (Jett Wasson no longer with The Boredom Set) and highlights pour-overs & experimental lots.
UPDATE shops SET description = $d$The Boredom Set took over the coffee counter inside Market Street Grocery in September 2024, in the spot De Fer used to run. Q. Miller-Edwards buys green coffee directly in small lots and roasts it in-house, leaning into meticulous pour-overs and experimental processes.$d$ WHERE uuid = '8fcefd2c-bdef-424f-b834-914dfb9ce8f9'; -- The Boredom Set / Downtown

-- Removes outdated "six Pittsburgh locations" count and trims company-bio repetition.
UPDATE shops SET description = $d$De Fer's South Oakland café sits on the ground floor of an office building on Technology Drive near the Hot Metal Bridge, with both indoor and patio seating. It pours the employee-owned Strip District roaster's house-roasted coffee and loose-leaf teas alongside paninis, smoothies, and pastries.$d$ WHERE uuid = '2240c7ab-ca63-48ae-9c66-80fa9f00914b'; -- De Fer Coffee & Tea / South Oakland

-- Fixes stale "four cafes" / missing last names and highlights that N. Canal St is Redhawk's production roastery.
UPDATE shops SET description = $d$Redhawk's North Canal Street shop in Sharpsburg is the roaster's home base, pairing a neighborhood café with its main production roastery. Founders Braden Walter and Mary Gonzales started Redhawk as a coffee truck in 2016 and roast all of the company's direct-relationship coffees here.$d$ WHERE uuid = '47606588-f3a0-4456-a1e8-567f76f07697'; -- Redhawk Coffee / Sharpsburg

-- Removes stale claim that KLVN is an active Larimer roaster (closed Sept 2026); highlights 1880s Viennese café vibe & organic cakes.
UPDATE shops SET description = $d$Styled after an 1880s Austrian kaffeehouse, The Butterwood Bake Consortium on Butler Street is a late-night dessert bakery specializing in organic cakes, pies, cobblers, and puddings by the slice, with plenty of vegan options. The coffee bar runs espresso drinks and single-origin pour-overs to pair with the pastry case.$d$ WHERE uuid = '9dc258b3-0926-417e-b5c7-c9ad8711ab80'; -- The Butterwood Bake Consortium / Upper Lawrenceville

-- --- MULTI-LOCATION SHOPS — LOCATION-SPECIFIC VOICE (23 rows) ---

-- Trims company-bio repetition and leads with the Western Ave storefront.
UPDATE shops SET description = $d$COLOMBINO's Western Avenue café in Allegheny West is the retail home of founder Sebastian Lloreda's South Hills roastery. Beans are imported directly from small Colombian farms — including award-winning Inmaculada — and the signature order is a mocha blending Colombian coffee with Colombian cacao.$d$ WHERE uuid = 'afee67b1-2e28-4793-9cbe-3565ccaf59b7'; -- COLOMBINO Coffee / Allegheny West

-- Differentiates Bellevue (second location near Assumption Church) from Downtown flagship.
UPDATE shops SET description = $d$Brother Andre's second café sits on North Jackson Avenue in Bellevue, an offshoot of the Washington Place original run under Move a Mountain Missions. Built to provide meaningful employment for adults with intellectual and developmental disabilities, it serves espresso drinks, coffee blends, and house-baked cookies.$d$ WHERE uuid = 'cf2150be-d6c5-4055-8c69-1537659a287f'; -- Brother Andre's Cafe / Bellevue

-- Leads with the Epiphany Church / PPG Paints Arena origin story and founders.
UPDATE shops SET description = $d$Tucked into Epiphany Church on Washington Place near PPG Paints Arena, Brother Andre's original café was co-founded by Father Chris Donley and Patrick Fitzgerald to create jobs for adults with intellectual and developmental disabilities. Operated under Move a Mountain Missions, it pours espresso drinks alongside homemade baked goods.$d$ WHERE uuid = '20c333e9-7123-4830-90be-9ea9a3f26b77'; -- Brother Andre's Cafe / Crawford-Roberts

-- Leads with Lincoln Ave flagship & roastery rather than reciting certifications generically.
UPDATE shops SET description = $d$Opened in 2019 on Lincoln Avenue, Rockin' Cat's Bellevue shop doubles as the roastery for this certified B-Corp, USDA Organic, Fairtrade, and Carbon Neutral brand. Everything is roasted in-house and served in compostable packaging, with wall space given over to local artists.$d$ WHERE uuid = 'd34f6f7b-1dfc-4eae-aae2-08c26d142791'; -- Rockin' Cat / Bellevue

-- Tightens voice and highlights fireplace, vegan baking, and Bellevue roastery link.
UPDATE shops SET description = $d$Rockin' Cat's Point Breeze café on Reynolds Street brings the Bellevue B-Corp roaster's organic, Fairtrade beans to the East End. Drinks go out in compostable cups alongside house-made vegan baked goods, and the room is built around a fireplace and study-friendly tables.$d$ WHERE uuid = 'b96f50e5-c4bd-45dd-bf9d-69220da252bf'; -- Rockin' Cat / South Point Breeze

-- Replaces generic company template with specific Uptown / Fifth Ave location voice.
UPDATE shops SET description = $d$Redhawk's Uptown café sits on Fifth Avenue between Downtown and Oakland, pouring direct-relationship coffees roasted at the company's Sharpsburg facility. Founders Braden Walter and Mary Gonzales started Redhawk as a coffee truck in 2016 before expanding to brick-and-mortar shops around the city.$d$ WHERE uuid = 'b323b2f8-9bdf-4ea9-91c5-12d86ed52e0d'; -- Redhawk Coffee / Crawford-Roberts

-- Matches the crisp voice of Liberty Ave Coffee Village; cuts boilerplate.
UPDATE shops SET description = $d$Coffee Village's One Mellon Square café works the weekday office crowd from the lobby of 500 Grant Street. It's one of several former Crazy Mocha storefronts the company bought and reopened starting in December 2022, serving espresso drinks, drip coffee, and teas.$d$ WHERE uuid = 'c7250576-6c9a-4a98-93cf-7f6151128726'; -- Coffee Village / Downtown

-- Matches Liberty Ave voice; removes filler ("anchors the company's presence in the walkable village").
UPDATE shops SET description = $d$Coffee Village took over this Walnut Street storefront in Sewickley after launching in December 2022 to buy and rebrand shuttered Crazy Mocha shops across the region. Alongside its Downtown and Beaver siblings, it pours espresso drinks, drip coffee, and teas in the heart of the village.$d$ WHERE uuid = 'cb1eecf8-cfcf-4704-98e7-96de4cb87591'; -- Coffee Village / Sewickley

-- Aligns with the crisp Ken Zeff / Crazy Mocha voice of Yinz Bloomfield & Grant St.
UPDATE shops SET description = $d$This East North Avenue corner just off Federal Street is where Crazy Mocha founder Ken Zeff launched Yinz Coffee in 2021, taking back one of his old storefronts. It pours South Hills roaster 19 Coffee alongside pastries and items from Breadbox Sandwich & Sweet Shop.$d$ WHERE uuid = '605caff1-3f8e-4492-9668-00f3251a81f8'; -- Yinz Coffee / Central Northside

-- Replaces old "proudly-Pittsburgh chain" boilerplate to match Yinz Grant St & Bloomfield.
UPDATE shops SET description = $d$Yinz's Fort Duquesne Boulevard café sits along the Allegheny riverfront edge of the Cultural District. Like the rest of Crazy Mocha founder Ken Zeff's post-2021 chain, it pours Baldwin-roasted 19 Coffee and leans into local snacks and Pittsburgh pride.$d$ WHERE uuid = '0f4f5ebe-23ee-4216-b9ea-08eb81b06ad0'; -- Yinz Coffee / Downtown

-- Replaces old "proudly-Pittsburgh chain" boilerplate to match Yinz Grant St & Bloomfield.
UPDATE shops SET description = $d$Serving the Point State Park and Gateway Center end of Downtown, Yinz's Stanwix Street café is part of Crazy Mocha founder Ken Zeff's 2021 second act. It pours South Hills roaster 19 Coffee alongside pastries and locally made grab-and-go snacks.$d$ WHERE uuid = 'b0d2d4a0-8703-4cb4-9c47-24d080afb966'; -- Yinz Coffee / Downtown

-- Replaces company-bio copy-paste with actual Penn Ave space details (17-foot windows, farmer portraits, cupping table, custom woodwork).
UPDATE shops SET description = $d$Dynamic Coffee's East Liberty flagship on Penn Avenue lives up to its name: 17-foot windows, custom woodwork built by co-owners Andrew Delgado and Dylan Thomas, a central cupping table, and framed portraits of the Honduran farmers who grow the beans. It pours Dynamic's direct-trade roasts alongside house-syrup specials and pastries.$d$ WHERE uuid = 'fa42ce7e-6cca-4f61-930f-f3a52bd6e015'; -- Dynamic Coffee: La Galeria / East Liberty

-- Replaces generic 227-char blurb with Matt Gebis / 2009 flagship origin matching Dormont & Squirrel Hill.
UPDATE shops SET description = $d$Matt Gebis opened the original Espresso a Mano on Butler Street in 2009 after years at La Prima, helping anchor Lawrenceville's modern coffee scene. Focused on classic, carefully pulled espresso, the shop has poured its own house-roasted beans since 2021.$d$ WHERE uuid = 'f53cfca8-a38f-4992-b4f9-69f31753e225'; -- Espresso A Mano / Lower Lawrenceville

-- Aligns with the punchy New Kensington Latte Lane description; cuts "bright, modern".
UPDATE shops SET description = $d$Latte Lane grew out of a coffee camper into this Pittsburgh Street flagship in Cheswick, pairing a full café with a drive-thru lane. It pours La Prima espresso into seasonal lattes and signature cold foams, backed by breakfast sandwiches, toasts, paninis, and pastries.$d$ WHERE uuid = 'fbb11b5e-4270-4064-96ed-2966ead6ac42'; -- Latte Lane Coffee Co. / Cheswick

-- Sharpens prose and trims filler ("Pittsburgh coffee hub", "students and professionals around the university district").
UPDATE shops SET description = $d$Tucked behind the Oaklander Hotel on Lytton Avenue, Tazza D'Oro's North Oakland shop brings Amy Enrico's 1999 Highland Park original to the Pitt and Carnegie Mellon corridor. It pours the same espresso drinks and drip coffee alongside pastries and light breakfast.$d$ WHERE uuid = 'eb39b9e9-5c5a-4225-ac5c-d2af6f555300'; -- Tazza D'Oro / North Oakland

-- Replaces company-bio copy-paste and removes former co-founder Jett Wasson; adds 2nd floor of Heat Check + Stronghold S7 roaster.
UPDATE shops SET description = $d$The Boredom Set's Shadyside café sits upstairs on the second floor of Heat Check, the Walnut Street vintage apparel shop, with a Stronghold S7 micro-roaster running in-house. Led by Q. Miller-Edwards, the bar pours small-lot single origins and seasonal espresso drinks alongside its Downtown Market Street counter.$d$ WHERE uuid = '28760e7d-5bbc-4ab5-8290-4fab1e6477e0'; -- The Boredom Set / Shadyside

-- Matches the crisp O'Hara Coffee Tree voice instead of generic boilerplate.
UPDATE shops SET description = $d$A longtime Walnut Street anchor, The Coffee Tree Roasters' Shadyside shop carries on the Swoope family business that started with a single Squirrel Hill roaster in 1993. Now certified woman-owned under Jean Swoope, it pours house-roasted blends and single origins roasted in West Mifflin.$d$ WHERE uuid = '7373f23d-b3ef-4af1-babd-299982f0f8d2'; -- The Coffee Tree Roasters / Shadyside

-- Matches the crisp O'Hara Coffee Tree voice; cuts stiff boilerplate.
UPDATE shops SET description = $d$The Coffee Tree's Pleasant Hills shop on Old Clairton Road sits just down the road from the company's West Mifflin roastery. Started by the Swoope family in Squirrel Hill in 1993 and now woman-owned under Jean Swoope, it pours house-roasted espresso drinks, drip, and whole beans to go.$d$ WHERE uuid = 'f8430fe3-6cab-4f88-bb04-abccb6e99cfd'; -- The Coffee Tree Roasters / Pleasant Hills

-- Aligns with the vivid Downtown Ruckus description and notes Nicholas Coffee.
UPDATE shops SET description = $d$Christine Rauktis and Daryl Kuczynski opened the original Ruckus on Babcock Boulevard in 2021 before expanding Downtown in late 2025. Built as a neighborhood hangout as much as a coffee shop, it pours Nicholas Coffee alongside breakfast and lunch fare while hanging local art and hosting music workshops and live sets.$d$ WHERE uuid = '067b38c5-2dfb-48e8-a28b-789c56919c7e'; -- Ruckus Cafe / Shaler

-- Replaces generic 202-char stub with Sarah St flagship details (Probat P12 roaster, river gear decor, The Allegheny).
UPDATE shops SET description = $d$Brothers Evan and Colin Frye roast on a Probat P12 inside their Sarah Street flagship, a South Side room outfitted with canoes, paddles, and whitewater gear. Alongside weekly house roasts named for Youghiogheny rapids, the bar makes breakfast sandwiches and signatures like The Allegheny, a sparkling citrus coffee.$d$ WHERE uuid = '04e0cb0f-9a07-4e72-a498-41724d67c9c6'; -- Standing Wave Coffee / South Side Flats

-- Sharpens Butler St sibling description and removes stiff "runs its Lawrenceville presence with a sustainability focus".
UPDATE shops SET description = $d$Standing Wave's Butler Street outpost brings the Frye brothers' Sarah Street roastery across the river to Lawrenceville. It pours the same Youghiogheny-named roasts and seasonal drinks in an outdoorsy room, with 5% of profits going back to local river conservation.$d$ WHERE uuid = '000dadc9-3ed2-4f9b-b3da-40ab69f8b678'; -- Standing Wave Coffee / Central Lawrenceville

-- Highlights 2002 Smallman St as De Fer's flagship & roastery with scratch food, cocktails, beer, and wine.
UPDATE shops SET description = $d$De Fer's Smallman Street flagship is where Matt and Vanessa Marietti launched the now employee-owned company in 2017, and it still houses the roastery. Beyond in-house roasted coffee and loose-leaf teas, the Strip District space runs a full scratch breakfast and lunch kitchen plus craft cocktails, local beer, and natural wine.$d$ WHERE uuid = 'a2073115-c84e-422e-97eb-9d87fdceecf4'; -- De Fer Coffee & Tea / Strip District

-- Replaces generic company blurb with the iconic 21st St Italian-bar & 1988 showroom history.
UPDATE shops SET description = $d$Sam Patti opened this 21st Street corner on October 1, 1988 as a commercial espresso-machine showroom back when the Strip was mostly produce warehouses. It evolved into Pittsburgh's quintessential Italian-style espresso bar, pouring Manchester-roasted La Prima shots to a steady morning crowd.$d$ WHERE uuid = '5d3e9ef9-8e82-4230-8e7d-4eb718263809'; -- La Prima / Strip District

-- --- INDEPENDENT SHOPS — VOICE & SPECIFICITY REFRESH (58 rows) ---

-- Replaces awkward "billing itself as a temple of caffeinated alchemy" with real Black Forge -> 2022 Kelly Braden & Chad Hammitt history.
UPDATE shops SET description = $d$Kelly Braden (of nearby oddities shop The Weeping Glass) and Chad Hammitt took over Allentown's former Black Forge Coffee House in 2022 and rebranded it Grim Wizard — an inside joke about a fictional doom metal band. The dark, metal-themed hangout pours Baltimore's Zeke's Coffee alongside merch and community events.$d$ WHERE uuid = '10eed196-e451-4b95-b008-15526b93f6e0'; -- Grim Wizard Coffee / Allentown

-- Removes 3x "Arlington" repetition and adds Dec 2020 opening & Tim Blosser / Thomas & Fisk on-site roastery.
UPDATE shops SET description = $d$Opened on Arlington Avenue in December 2020, Hilltop Coffee shares its roof with Tim Blosser's veteran-owned micro-roaster Thomas & Fisk. Beans are roasted in small organic batches on-site and poured early seven days a week alongside loose-leaf teas, seasonal drinks, and retail bags.$d$ WHERE uuid = 'c5ad6db9-875a-4150-af0c-e7391a9a64fb'; -- Hilltop Coffee / Arlington

-- Cuts buzzwords ("health-focused, plant-forward") and tightens rhythm.
UPDATE shops SET description = $d$Home to Pittsburgh Juice Company's cold-press production on Delafield Road, Vibrant Sunshine pairs daily-pressed organic juices, smoothies, and house kombucha with a coffee bar pouring Pittsburgh's Redhawk Coffee Roasters.$d$ WHERE uuid = '65b27404-0fe9-4b25-8903-79a85fb50925'; -- Vibrant Sunshine Juicery Cafe / Aspinwall

-- Minor polish for tighter cadence.
UPDATE shops SET description = $d$Wunderbar's Lincoln Avenue shop is the Bellevue offshoot of a family-run café that began inside a restored 1800s opera house in Harmony. It pours Elmo Fired Beans for Italian-style espresso drinks alongside sweet and savory French crepes, sandwiches, and soups.$d$ WHERE uuid = 'ea2257e2-b415-4f38-9c59-694a971f349a'; -- Wunderbar Coffee and Bistro / Bellevue

-- Cuts "cozy cafe... plus teas and baked goods" stiffness.
UPDATE shops SET description = $d$A family-owned independent bookstore on Liberty Avenue — moved to Bloomfield in 2012 and operating as White Whale since 2016 — pairing new and used shelves and a packed author-event calendar with a front café pouring Commonplace Coffee, teas, and local baked goods.$d$ WHERE uuid = '99b375a1-5e0d-493e-afbf-4b356cf626b6'; -- White Whale Bookstore / Bloomfield

-- Tightens prose and puts the concrete local suppliers up front.
UPDATE shops SET description = $d$Part coffee bar, part vintage and handmade-goods shop on Bradford Road, Station No. 5 leans heavily on western Pennsylvania suppliers: beans from McCandless roaster Pico Coffee Co., Marburger Dairy milk, and pastries from Zelienople's The Munching Moose.$d$ WHERE uuid = 'bc3aa7c5-fc61-48b9-9849-67e41d15b052'; -- Station No. 5 / Bradford Woods

-- Sharpens opening and cuts minor wordiness.
UPDATE shops SET description = $d$Named for Mount Everest's height in meters, Cafe 8848 in Brentwood Town Square splits its menu between single-origin pour-overs and dessert-leaning lattes like Biscoff and tiramisu. The pastry case is made in-house, burnt almond torte included.$d$ WHERE uuid = '9f9661bc-5e27-4dc9-9b4e-709e402a52d4'; -- Cafe 8848 / Brentwood

-- Replaces generic menu list with verified 2001 Massetti family founding story.
UPDATE shops SET description = $d$Brothers Jeff and Gary Massetti opened LaBella Bean on Washington Avenue in 2001 as a tribute to their mother, Donna, and the family still runs it. Alongside drip coffee, espresso, and tea, the kitchen turns out house-made sandwiches on rustic Italian baguettes, paninis, salads, and breakfast pastries.$d$ WHERE uuid = '7f016adb-1a7b-4c0a-996a-31eb100c8f94'; -- LaBella Bean / Bridgeville

-- Leads with the killer '80s-diner-downstairs / coworking-upstairs split; cuts wordy transition.
UPDATE shops SET description = $d$Co-owners Susie Lobdell and Sarah Mendak split their California Avenue shop in two: an '80s-diner-styled hangout downstairs and a quieter, laptop-friendly workspace upstairs. It pours South Hills roaster 19 Coffee alongside custom teas, cold-pressed juices, smoothies, and light eats.$d$ WHERE uuid = '4f945fd9-faf1-49f1-933a-5acf5070447b'; -- California Coffee Bar / Brighton Heights

-- Cuts "billed as" and "premium" fluff.
UPDATE shops SET description = $d$One of Brookline Boulevard's first Yemeni coffeehouses, Socotra pairs spiced Yemeni coffee, Adeni tea, and pistachio lattes with honey-drizzled pastries. It also runs a full grill turning out shawarma, falafel, and rice plates.$d$ WHERE uuid = '38ec3a31-a6e3-4cb8-b902-a97354a886a8'; -- Socotra Cafe and Grill / Brookline

-- Leads with the converted historic post office and tightens phrasing.
UPDATE shops SET description = $d$Greg Romeo and Ashley Comer converted downtown Carnegie's historic Main Street post office into this Italian-style espresso bar around 2013. It pulls Lavazza espresso and brews Mighty Leaf teas, with pastries baked in-house daily and made-to-order breakfast and lunch.$d$ WHERE uuid = '22f12ab1-2698-4ec1-96d2-7d59e8e6134a'; -- Carnegie Coffee Company / Carnegie

-- Cuts awkward "run by barista owners" phrasing.
UPDATE shops SET description = $d$A family-run Willow Avenue shop open since 2017, Coffee, Etc. doubles as a morning espresso bar and a grab-and-go deli counter. Alongside lattes and breakfast, it stocks Boar's Head sandwiches, soups, parfaits, and gluten-free baked goods.$d$ WHERE uuid = 'b4c73f50-bb0b-4f8a-b8e1-b89586e3f854'; -- Coffee, Etc. / Castle Shannon

-- Tightens phrasing and puts the takeout/curbside + De Fer beans up front.
UPDATE shops SET description = $d$Set in Castle Shannon's Center 88 on Library Road, Pour Johnny's is a takeout and curbside espresso bar brewing Strip District roaster De Fer Coffee & Tea. The menu also covers cold brew, teas, real-fruit smoothies, and house "Quenchers," backed by a mobile coffee cart for events.$d$ WHERE uuid = 'bdacb04a-3889-416d-ba94-d860d3f0eaa8'; -- Pour Johnny's / Castle Shannon

-- Adds owner Amy Weiland and multi-roaster lineup (Brandywine, Little Waves, Maquina); cuts "progressive coffee techniques".
UPDATE shops SET description = $d$Amy Weiland has run Constellation Coffee on Penn Avenue since October 2013 as a tightly focused multi-roaster espresso bar, rotating independent East Coast roasters like Brandywine, Little Waves, and Maquina. Indoor seating is compact, with a garden patio in warm weather and a reservable back room.$d$ WHERE uuid = '27a444fc-6558-4569-8e1e-b49914cb5e67'; -- Constellation Coffee / Central Lawrenceville

-- Adds verified 1913 Wayne Brass Foundry / Henninger Funeral Home history and salvaged Jenkins Arcade / church-window details.
UPDATE shops SET description = $d$Built in 1913 as the Wayne Brass Foundry and later home to the Henninger Funeral Home, The Abbey on Butler Street packs a coffeehouse, restaurant, courtyard, Parlour Bar, Vesper Room, and arcade under one roof. Salvaged Jenkins Arcade ironwork and a church rose-window chandelier frame a morning bar pouring Commonplace Coffee.$d$ WHERE uuid = 'fc3df462-b25e-49da-9e52-84be9e9c913a'; -- The Abbey / Central Lawrenceville

-- Replaces vague "flavors from around the world" with verified siblings Joelle & Elie Sakr, stuffed sweet/savory buns, and Turkish coffee.
UPDATE shops SET description = $d$Siblings Joelle and Elie Sakr opened Divvy on Forbes Avenue around sweet and savory stuffed buns inspired by their Lebanese roots and travels — from the peanut-butter-and-pretzel Pittsburghese to the pistachio-and-lokum Istanbul Delight. The drink bar pairs Commonplace espresso with floral lattes and Turkish coffee.$d$ WHERE uuid = 'eb8724b6-9ddd-41b0-b082-39e496d92096'; -- Divvy Coffee & Buns / Central Oakland

-- Leads with the distinctive starry ceiling instead of burying it after a menu list.
UPDATE shops SET description = $d$Set beneath a starry-sky ceiling on Coraopolis's 4th Avenue, family-owned Caffe' Nera pairs espresso drinks, chai, cold brew, and matcha with fresh pastries. It also serves a daytime menu of waffles, breakfast plates, sandwiches, and desserts.$d$ WHERE uuid = '733450c5-affe-469c-958b-8257ccd0fe75'; -- Caffe' Nera / Coraopolis

-- Cuts generic "crafted coffees" and tightens cadence.
UPDATE shops SET description = $d$Built for quick stops on Coraopolis's 5th Avenue, independent Queen Beans Cafe works from both a drive-thru and a walk-up window. Alongside espresso drinks, it turns out breakfast sandwiches, lunch items, and house-baked cinnamon rolls and scones, plus event catering via its coffee cart.$d$ WHERE uuid = 'a58f4b75-2e06-463b-b3a6-fd9ac661699c'; -- Queen Beans Cafe / Coraopolis

-- Sharpens prose and adds original roasting equipment / Greek immigrant founder Nicholas C. Nicholas.
UPDATE shops SET description = $d$Family-run for four generations since Greek immigrant Nicholas C. Nicholas founded it in 1919, this red-brick Market Square landmark has occupied its corner since 1957. It still roasts beans on-site on its vintage equipment, pouring espresso alongside retail walls of teas and blends like the Centennial Blend.$d$ WHERE uuid = '85751c64-6daf-4353-a705-6373dad4970a'; -- Nicholas Coffee & Tea Co. / Downtown

-- Cuts AI cliché ("where coffee meets storytelling", "handcrafted") and leads with the Asheville / Hurricane Helene story.
UPDATE shops SET description = $d$Christian Watts relocated Origin Story Coffee from Asheville, North Carolina after Hurricane Helene flooding in 2024, opening on Smithfield Street with backing from the Pittsburgh Downtown Partnership. The comic- and superhero-themed shop pours espresso drinks and rotating specialty lattes.$d$ WHERE uuid = 'e632b8d6-7a91-45e7-b2ad-36ca09039d5c'; -- Origin Story Coffee / Downtown

-- Tightens prose and cuts "traditional and inventive coffee drinks".
UPDATE shops SET description = $d$Tucked inside Government Center, the East Street record shop and bar on the North Side, Kinder Being pours Espresso a Mano alongside matcha, teas, and locally made food. A free community resource corner stocks supplies like Narcan, and the room shifts at night into craft fairs, art shows, and DJ sets.$d$ WHERE uuid = '4184cb89-be48-46a3-84e2-88a909a05af7'; -- Kinder Being Cafe / East Allegheny

-- Tightens prose and highlights Chestnut St, Driftwood Oven pastries, and walk-up window.
UPDATE shops SET description = $d$Sitting on Chestnut Street between Spring Hill and Spring Garden, The Garden Cafe brews La Prima Espresso exclusively and stocks a rotating pastry case from Lawrenceville's Driftwood Oven. Indoor seating is tight, backed up by a walk-up takeout window and a neighborhood patio.$d$ WHERE uuid = '3c4a5839-1c27-46e0-b88d-762b94630cc5'; -- The Garden Cafe / East Allegheny

-- Tightens rhythm and cuts "online ordering for takeout and delivery" filler.
UPDATE shops SET description = $d$Opened on Penn Avenue in East Liberty in 2026, Brewberry is a compact grab-and-go counter combining espresso drinks, bubble tea, and fruit teas with bagels baked fresh daily. House picks lean playful, from an orange-infused iced americano to brown sugar milk tea.$d$ WHERE uuid = '656cada6-a6c8-4391-afdf-d8b90767c996'; -- Brewberry / East Liberty

-- Sharpens day-to-night rhythm.
UPDATE shops SET description = $d$At the corner of Penn and Highland in East Liberty, Margaux runs on a European café-bar schedule. Mornings belong to espresso drinks and Liège waffles; by evening the lights drop for cocktails, wine, charcuterie, and croquettes.$d$ WHERE uuid = 'c9992ead-9fba-47be-bb2a-89350639ae9c'; -- Margaux / East Liberty

-- Tightens phrasing.
UPDATE shops SET description = $d$A small family-run counter on Greensburg Pike near the Forest Hills municipal building, Roll Up pairs coffee and cold brew with fresh juices, smoothies, ice cream, and sweets. Several days a week, its own food truck parks outside with a rotating menu.$d$ WHERE uuid = 'ccd80d4e-d7d0-495b-adc1-f7a68114c461'; -- Roll Up Coffee Shop / Forest Hills

-- Tightens prose.
UPDATE shops SET description = $d$Field Day's ground-floor Lobby Bar on Butler Street is open to non-members of the coworking clubhouse upstairs. By morning it pours specialty coffee from barista-owned Ghost Coffee Collab; later it shifts to cocktails, craft beer, snacks, and events on the rooftop deck.$d$ WHERE uuid = '37acab68-028f-4541-ab47-e9bb34e97e47'; -- Field Day / Lower Lawrenceville

-- Tightens prose and removes "family-friendly space" filler.
UPDATE shops SET description = $d$Near Arsenal Park and Doughboy Square on Penn Avenue, Happenstance runs as a daytime café and neighborhood taproom with a patio out back. The kitchen moves from breakfast tacos and pastries to charcuterie, salads, and sandwiches, while rotating local art and donating a monthly share of profits to a featured nonprofit.$d$ WHERE uuid = 'ef8582fe-d566-4689-b4df-1fb35750814b'; -- Happenstance Cafe / Lower Lawrenceville

-- Removes repeated "Vietnamese coffee" and tightens prose.
UPDATE shops SET description = $d$Opened in 2017 inside a converted former motorcycle shop on Penn Avenue, Ineffable Cà Phê pairs slow-dripped Vietnamese coffee — including cà phê sữa — with bánh mì sandwiches drawn from the founder's family recipes. The bar also pulls espresso drinks using Commonplace Coffee.$d$ WHERE uuid = '6124790f-99a9-4da3-93ca-03a1e41cc667'; -- Ineffable Cà Phê / Lower Lawrenceville

-- Cuts wordiness ("locally owned", "serving Pittsburgh's North Hills since").
UPDATE shops SET description = $d$Attached to North Park Lounge on Babcock Boulevard and run by the restaurant's owners since April 2024, Chillin' is a drive-thru coffee stand pouring Pittsburgh's La Prima Espresso alongside plant-based Lotus energy drinks, breakfast sandwiches, and grab-and-go snacks.$d$ WHERE uuid = '2af35701-2ec6-4580-8b9e-4cf6b86d11e3'; -- Chillin' Drive Thru / McCandless

-- Minor polish for punchier rhythm.
UPDATE shops SET description = $d$Tucked among the shelves of Riverstone Books in Pine Creek Center — the North Hills' largest independent bookstore — Greenhouse Cafe pulls shots of Verona's Mechanic Coffee on a Slayer espresso machine, paired with pastries from One Sweet Cookie.$d$ WHERE uuid = '0e3c859c-2590-4778-827e-97599c31bcac'; -- Greenhouse Cafe / McCandless

-- Fixes awkward "a few tight spots, and a few chairs" repetition.
UPDATE shops SET description = $d$Upstairs at 820 West Ingomar Road in McCandless, Lucky Bug is a tiny shop pouring espresso drinks, iced coffee, and milk teas alongside rotating pastries and hand pies. Indoor seating is scarce, with a handful of chairs out on the porch.$d$ WHERE uuid = '4d284626-e1e1-4922-b5ba-d3e369a6ef96'; -- Lucky Bug Coffee / McCandless

-- Cuts buzzword trio ("affordability, inclusivity and sustainability") and tightens.
UPDATE shops SET description = $d$Operating inside the Millvale Food + Energy Hub on East Sherman Street, Lemon Tree pairs customizable breakfast sandwiches and pastries with certified organic coffee from New Kensington's Steel Cup Coffee Roasters, keeping prices approachable in a community-minded space.$d$ WHERE uuid = '6633a312-467b-4303-a804-73e80b874814'; -- Lemon Tree PGH / Millvale

-- Tightens opening and cuts "and other coffee drinks".
UPDATE shops SET description = $d$Burgundy native Mel Streitmatter runs this French crêperie on Cochran Road in Mt. Lebanon, making sweet crepes and savory buckwheat galettes to order alongside espresso drinks sweetened with house-made syrups.$d$ WHERE uuid = 'f7231e8f-a690-429b-bfe8-981415bdb6b7'; -- Mel's Petit Café / Mt. Lebanon

-- Sharpens rhythm.
UPDATE shops SET description = $d$Half record store, half espresso bar on Castle Shannon Boulevard, Needle & Bean stocks vinyl with a soft spot for local Pittsburgh bands. The coffee comes from Arkansas's Onyx Coffee Lab, paired with pastries from nearby Potomac Bakery.$d$ WHERE uuid = '71aec598-cb06-4502-850e-f2ba3e79d06d'; -- Needle & Bean / Mt. Lebanon

-- Adds owners Grant & Sonja Schutte (UK -> Mt. Lebanon, Sonja's Aldo barista history); cuts "rounds out the menu".
UPDATE shops SET description = $d$Grant and Sonja Schutte moved from the UK to Mt. Lebanon and took over Washington Road's former Aldo Coffee space in 2011, where Sonja had worked as a barista. Orbis rotates specialty roasters anchored by South Hills mainstay 19 Coffee alongside loose-leaf teas and light food.$d$ WHERE uuid = '1f3c5279-f73b-4526-afbf-e1c809d4fa61'; -- Orbis Caffe / Mt. Lebanon

-- Cuts "authentic" and vague "fresh drinks"; puts the Mexico City family-bakery tie up front.
UPDATE shops SET description = $d$Jose Flores and Jazmin Hernandez — whose family runs a bakery near Mexico City — turn out warm conchas, churros, and trays of pan dulce on Beverly Road in Mt. Lebanon, backed by coffee, horchata, and a Mexican breakfast and lunch menu.$d$ WHERE uuid = '2187d3f9-c039-4aac-b923-e9b9bdfd15a2'; -- Panaderia Jazmin / Mt. Lebanon

-- Cuts generic "drip coffee and espresso drinks plus signature lattes" filler.
UPDATE shops SET description = $d$Opened in 2026 in the former Mojoe Coffee House storefront on Broadmoor Avenue in Sunset Hills, The Baked Bean pairs an espresso and specialty-latte bar with an in-house bakery case of cupcakes, cookies, and croissants.$d$ WHERE uuid = '21dbe611-eb35-4ebc-9c5d-1df995935e11'; -- The Baked Bean / Mt. Lebanon

-- Adds verified 1995 Elizabeth Boyd founding -> 2023 Nicole Simonian (former barista) handoff; cuts "rounding out the menu".
UPDATE shops SET description = $d$Elizabeth Boyd opened Uptown Coffee on Washington Road in February 1995 and added its in-house bakery four years later. Former barista Nicole Simonian bought the shop in 2023, keeping Boyd's scratch coffee cakes and muffins alongside La Prima espresso and rotating Pittsburgh roasters.$d$ WHERE uuid = '2a330d8b-4c42-410d-ba69-0859889a6c8b'; -- Uptown Coffee / Mt. Lebanon

-- Tightens prose.
UPDATE shops SET description = $d$Next door to Butterjoint on North Craig Street, Sidecar pairs La Prima espresso with an in-house bakery turning out cinnamon rolls, hand pies, cakes, pies, and breakfast sandwiches.$d$ WHERE uuid = 'e7854328-05c9-4029-848f-6fd97596051e'; -- Sidecar Coffee and Bake Shop / North Oakland

-- Removes repeated "takeout" and tightens cadence.
UPDATE shops SET description = $d$A longtime local stop that relocated from Blawnox to Powers Run Road in O'Hara Township, Curbside on the Run is strictly takeout — no indoor seating — pairing drip coffee and lattes with a daily-changing breakfast menu.$d$ WHERE uuid = 'aacf15ff-d39f-4ea2-88f3-3eff51ff2279'; -- Curbside on the Run / O'Hara

-- Cuts clunky "Roman Italian-style espresso drinks and specialty beverages".
UPDATE shops SET description = $d$Oakmont resident Nina Komaniak opened Moonbeam on Allegheny River Boulevard with a Roman-style espresso bar, pulling small-farm coffees alongside locally baked Italian and French pastries.$d$ WHERE uuid = '8579cede-0826-4c43-9f13-a386283f0e37'; -- Moonbeam Café / Oakmont

-- Cuts "artisan coffee" / "boutique desserts" phrasing; keeps glass domes, Turkish coffee, and pistachio croissant.
UPDATE shops SET description = $d$A Turkish café on Babcock Boulevard in Ross Township, Cafe Vivella displays its house-made cakes and pastries — including a popular pistachio croissant — under glass domes. The menu pairs Turkish coffee and espresso drinks with Mediterranean panini and Turkish breakfast plates.$d$ WHERE uuid = 'd26caad3-e37c-49c8-8d2d-3ad3985e5011'; -- Cafe Vivella / Ross

-- Adds Diedrich IR-12 on-site roasting and tightens prose.
UPDATE shops SET description = $d$Press House roasts five days a week on a Diedrich IR-12 right on Broad Street in Sewickley, pouring house blends like Tavern, Better, Early Bird, and Green Dragon alongside rotating single origins. Above the café sits an event space, and a mobile espresso bar handles catering.$d$ WHERE uuid = '23cab98e-9178-47cc-93f9-fddb843caa98'; -- Press House Coffee / Sewickley

-- Tightens phrasing and cuts "wellness-minded drinks".
UPDATE shops SET description = $d$Opened on Centre Avenue in 2020, Centred pairs East Liberty's Redstart Roasters coffee with sprouted-nut milks made in-house and natural sweeteners instead of refined sugar. Add-ins like collagen and functional mushrooms sit right alongside the espresso menu.$d$ WHERE uuid = 'c73c8cb1-22db-4202-a977-5829865f1a92'; -- Centred Coffee & Wellness / Shadyside

-- Adds classical musicians Nikolay & Cortney Ivanov and Chicago's Intelligentsia Coffee; cuts "high-quality coffee and food in a living-room atmosphere".
UPDATE shops SET description = $d$Classical musicians Nikolay and Cortney Ivanov opened Big Dog Coffee in 2008 inside a restored 1889 Franz Kohler bakery on Sarah Street, naming it for their family's big dogs. The South Side staple pours Chicago's Intelligentsia Coffee alongside breakfast and baked goods in a brick-walled, couch-lined room.$d$ WHERE uuid = '462343f3-68a0-4bfe-8b98-e5ea1c778a71'; -- Big Dog Coffee / South Side Flats

-- Adds Cupka family South Side tie; cuts "work-friendly atmosphere".
UPDATE shops SET description = $d$From the Cupka family behind the South Side's longtime Cupka's Cafe bars, Cup-Ka-Joe occupies a converted service station near 27th and Sarah with garage doors that roll up in warm weather. It keeps prices low and comes with two South Side rarities: a big patio and its own parking lot.$d$ WHERE uuid = 'fd273207-6c9e-4f4d-846f-1dadb0e3c882'; -- Cup-Ka-Joe / South Side Flats

-- Fixes awkward "also pours non-Colombian beverages" and adds verified buñuelos, papas rellenas, and tres leches lattes.
UPDATE shops SET description = $d$A Colombian-owned café and bakery on South 10th Street, Encanto turns out arepas, empanadas, buñuelos, and papas rellenas daily. Drinks run from Colombian coffee and hot chocolate to tres leches lattes and standard espresso staples.$d$ WHERE uuid = 'fc45d9ba-5ba3-487b-89df-5ddcce84ab62'; -- Encanto Cafe / South Side Flats

-- Tightens from 394 chars while preserving Friendship Circle, kosher kitchen, sensory accessibility, and De Fer Coffee.
UPDATE shops SET description = $d$Run by The Friendship Circle of Pittsburgh on Murray Avenue, Bunny Bakes is a training and employment program for adults with disabilities in a space built for sensory accessibility. Its fully kosher kitchen bakes gluten-free and dairy-free goods from scratch alongside espresso drinks brewed with De Fer Coffee & Tea.$d$ WHERE uuid = '1365441b-c275-4117-a2e5-10be619314a2'; -- Bunny Bakes / Squirrel Hill South

-- Sharpens prose.
UPDATE shops SET description = $d$Part of the Richard DeShantz Restaurant Group on Smallman Street, Coop De Ville packs fried chicken, cocktails, vintage arcade games, and duckpin bowling into a sprawling Strip District hall — with a front coffee bar pouring Philadelphia's La Colombe.$d$ WHERE uuid = 'ea241011-d492-4bdc-9846-71923c77aa33'; -- Coop De Ville / Strip District

-- Sharpens rhythm around the gold-tray tableside cardamom coffee.
UPDATE shops SET description = $d$Novaria brings traditional Syrian coffee to Penn Avenue in the Strip District: finely ground coffee simmered with cardamom, carried out on a gold tray with a small sweet, and poured tableside. The bar also makes Japanese-style cold brew, pour-overs, and lattes.$d$ WHERE uuid = 'd278cff3-3cbc-4184-9973-5bc879eda844'; -- Novaria Coffee Co. / Strip District

-- Tightens slightly for cleaner cadence.
UPDATE shops SET description = $d$After building a following as a mobile coffee truck, The Roaming Bean opened this plant-filled Smallman Street café in early 2026. The draw is its lineup of flavored cold-foam lattes — cookie butter, tiramisu, honey lavender — alongside pastries, while the truck still rolls out for events.$d$ WHERE uuid = '6e2659d0-623a-43b1-92e4-bd16467af9f0'; -- The Roaming Bean / Strip District

-- Replaces generic "casual, family-friendly... carryout ordering available" with Italian market + Harrison Ave details.
UPDATE shops SET description = $d$Part espresso bar, part Italian market on Harrison Avenue in Swissvale, Parisi Cafe pulls cortados and seasonal lattes alongside imported Italian groceries, Italian baked goods, croissants, and banana bread.$d$ WHERE uuid = '21b4a96a-bc42-44cd-b3d2-1975812163f6'; -- Parisi Cafe / Swissvale

-- Removes "free Wi-Fi round out the spot" filler and tightens.
UPDATE shops SET description = $d$Opened in 2023 on Warrendale Road in Gibsonia, family-owned Kat's Coffeehouse leans into a playful cat theme with a drive-thru window out back. Alongside espresso drinks and mochas, it serves locally sourced pastries, subs, ice cream, and gluten- and dairy-free options.$d$ WHERE uuid = '5640299d-ff60-4255-8eb0-3de231175af4'; -- kat's coffeehouse / Treesdale

-- Cuts "handcrafted" and tightens prose.
UPDATE shops SET description = $d$Open on Butler Street in Upper Lawrenceville since 2015, Caffe d'Amore rotates micro-roasters including Commonplace, Tanager, and Deeper Roots. Local milk and house-made syrups drive signatures like the lavender and black pepper cardamom lattes, backed by bagels, soups, and pastries.$d$ WHERE uuid = '1e1bdead-34b3-4411-a356-4e62add472dd'; -- Caffe d'Amore / Upper Lawrenceville

-- Replaces generic "friendly community vibe" with verified 2013 Eric Ravotti founding & charity-token model.
UPDATE shops SET description = $d$Co-founded in 2013 at Warrendale Village by former Steelers linebacker Eric Ravotti and North Hills partners, Generoasta gives customers tokens with each order to drop into donation banks for rotating local nonprofits. The menu spans coffee, smoothies, food, and wine, with live music and karaoke on select nights.$d$ WHERE uuid = 'e533bcd8-672e-4803-8f42-350924c42db8'; -- Generoasta Coffee & Cafe / Warrendale

-- Fixes "locally roasted coffee from 19 Coffee, a local micro-roastery" repetition and adds specialty toasts.
UPDATE shops SET description = $d$Owned by Westwood residents on South Main Street in the West End Village, Café 412 pours Baldwin-roasted 19 Coffee alongside house-made sandwiches, paninis, specialty toasts, pastries, and weekend brunch, with indoor and patio seating.$d$ WHERE uuid = '811d9be0-72d8-4297-90c7-66232e385f96'; -- Café 412 / West End

-- Adds verified 2016 mobile coffee van origin and across-from-Bettis-Lab Dravosburg setting; removes "small" x2.
UPDATE shops SET description = $d$Java Jeffrey started in 2016 as a mobile coffee van making rounds to Pittsburgh workplaces before pivoting into this micro-roastery and takeout counter across from Bettis Lab on Bettis Road in Dravosburg. Beans are roasted in-house and poured to order, with free local bag delivery around Pittsburgh.$d$ WHERE uuid = 'c6b82c97-8b2a-46fb-ac58-8200fbd96014'; -- Java Jeffrey Coffee / West Mifflin

-- Tightens prose and drops "Billed as".
UPDATE shops SET description = $d$Set inside Game Masters on Perry Highway in West View, Dragon's Roast pairs a library of more than 1,000 board games with a coffee bar pouring Commonplace Coffee. Alongside standard espresso and cold brew, house drinks lean thematic — including the Fiery Red Dragon, a latte finished with hot honey.$d$ WHERE uuid = '60eb6a2b-b1f4-4079-aa19-1cbb7e234ec7'; -- Dragon's Roast Cafe / West View


-- Sidecar pours La Prima but had no roaster linked.
UPDATE shops SET roaster_id = '9567b077-d7e2-4fec-9218-115cda3b4fc4' WHERE uuid = 'e7854328-05c9-4029-848f-6fd97596051e'; -- Sidecar Coffee and Bake Shop -> La Prima Espresso

COMMIT;
