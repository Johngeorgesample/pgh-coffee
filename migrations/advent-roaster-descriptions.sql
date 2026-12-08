-- Advent calendar roaster descriptions audit & updates for pgh.coffee
--
-- Generated for human review. Apply by hand (no migration framework in this repo).
-- All copy is third-person house style (<= 450 chars, zero first/second-person
-- pronouns), grounded in verified facts. Keyed by primary key; trailing comment
-- names the row and advent day(s).
--
-- Dollar-quoting ($d$...$d$) is used so apostrophes need no escaping.
--
-- Already solid and left untouched (6 roasters):
--   - Dynamic Coffee Roasters (Days 1, 23)
--   - Prestogeorge Coffee & Tea (Day 3, verified)
--   - COLOMBINO Coffee (Day 4 — note: DB says 2020; data/advent.json says 2021)
--   - Burning Oaks Coffee Company (Day 9)
--   - Reginald's Coffee (Day 10)
--   - La Prima Espresso (Day 21)

-- ============================================================================
-- CRITICAL / FACTUAL FIXES & STUB REPLACEMENT  (6 rows)
-- ============================================================================

-- Replaces 5-word stub ("A Barista Owned Coffee Project").
UPDATE roaster SET description = $d$Ghost Coffee Collab is a barista-owned Pittsburgh specialty coffee roaster founded in 2022 and led by nationally ranked barista Joe Burns alongside a team of longtime coffee professionals. Focusing on meticulously sourced single-origin lots, it runs the coffee program at Bloomfield's Trace Brewing and operates its own café bar at Trace Echo in Uptown.$d$ WHERE id = 'aa3d70e4-0988-4ebd-99da-34928598ed84'; -- Ghost Coffee Collab (Day 25)

-- Fixes founding year: founded in 2003 in Indiana, PA (not 2010); expanded to Squirrel Hill in 2010.
UPDATE roaster SET description = $d$Commonplace Coffee is a Western Pennsylvania specialty roaster founded in 2003 by TJ and Julie Fairchild in Indiana, PA, before opening its first Pittsburgh café in Squirrel Hill in 2010. Now headquartered in Pittsburgh, it roasts for neighborhood cafés across the region and wholesale partners, with a focus on community, craft, and coffee education.$d$ WHERE id = '5902c75b-a894-4390-9c6b-dc96afcd4132'; -- Commonplace Coffee (Day 2)

-- Fixes "Pittsburgh Aviary" -> "National Aviary", adds 2017/founder, removes fragile "only in PA" claim.
UPDATE roaster SET description = $d$Redstart Roasters is an East Liberty micro-roastery and café on N. Euclid Avenue, founded in 2017 by Matt Parmelee and named after a migratory warbler. Centered on environmental conservation, it roasts shade-grown, Smithsonian Bird Friendly-certified coffees in small batches to protect migratory habitats and partners with Pittsburgh's National Aviary.$d$ WHERE id = '6571b60a-159e-4bdd-8e4f-9b85c6c27345'; -- Redstart Roasters (Day 15)

-- Clarifies "father-and-son team Bill and Bill Swoope" and removes outdated "five retail locations" count.
UPDATE roaster SET description = $d$The Coffee Tree Roasters is a Pittsburgh institution founded in 1993 by father-and-son team Bill and Bill Swoope with a single in-store roaster in Squirrel Hill. Now a certified woman-owned business led by Jean Swoope, it operates cafés across the greater Pittsburgh area, a roastery and wholesale division in West Mifflin, and an espresso equipment service.$d$ WHERE id = '14f0ce88-b5c1-4185-97dd-7b5ed89dbd85'; -- The Coffee Tree Roasters (Day 14)

-- Removes outdated "six locations across the city" count and highlights Strip District flagship/roastery.
UPDATE roaster SET description = $d$Founded in 2017 by Matt and Vanessa Marietti, De Fer Coffee & Tea is an employee-owned Pittsburgh specialty roaster and café company anchored by its Strip District flagship and roastery. Roasting ethically sourced coffees in small batches in-house, De Fer pairs its coffee and tea program with house-made food across several cafés around the city.$d$ WHERE id = '6195523a-d783-4290-b93b-93e9a6c86a7c'; -- De Fer Coffee & Tea (Days 11, 24)

-- Adds Lawrenceville café & mobile truck, whitewater/river naming, and river conservation mission.
UPDATE roaster SET description = $d$Standing Wave Coffee is a family-run Pittsburgh roaster founded in 2020 by brothers Evan and Colin Frye, named for the stationary waves formed in whitewater rapids. Roasting in-house at its South Side flagship on Sarah Street, it also operates a Lawrenceville café and mobile coffee truck, and reinvests a share of profits into protecting local river ecosystems.$d$ WHERE id = 'fd2560a3-dd97-4826-9859-ccb3349b892a'; -- Standing Wave Coffee (Day 20)

-- ============================================================================
-- MAJOR SPECIFICITY & VOICE UPGRADES  (5 rows; 2 marked is_verified)
-- ============================================================================

-- Replaces generic copy & duplicate "rotating"; adds Penn Ave / Fortune's Coffee heritage, barrels, teas.
UPDATE roaster SET description = $d$Allegheny Coffee & Tea Exchange is a longtime Strip District fixture on Penn Avenue, carrying on more than five decades of coffee-trading tradition from its roots as Fortune's Coffee. Roasting small-batch coffees on-site, the shop is known for its old-world market feel — burlap sacks, open barrels of whole beans, an extensive wall of loose-leaf teas, and six taps of nitro cold brew.$d$ WHERE id = '5051ab08-c0e8-4c95-8d64-fcf8bfb0f5ad'; -- Allegheny Coffee & Tea Exchange (Day 12)

-- Adds 2012, founders Ryland & Katie Weber, McCandless origin, and Butler St Lawrenceville Loring roastery.
UPDATE roaster SET description = $d$Convive Coffee is a Pittsburgh specialty roaster and café company founded in 2012 by Ryland and Katie Weber. Starting as a wholesale roastery before opening its first café in McCandless, it now roasts daily on a smokeless Loring roaster at its Butler Street flagship in Lawrenceville, operates cafés across the metro area, and runs a vintage French coffee truck.$d$ WHERE id = '491cd933-e92b-4a9d-9e24-44495c01dbb4'; -- Convive (Day 16)

-- Fixes awkward singular pronoun ("himself / his own operation") after two co-founders; adds 2024.
UPDATE roaster SET description = $d$The Boredom Set is a Pittsburgh specialty coffee roaster and café company founded in 2024 by Q. Miller-Edwards and Jett Wasson, a former production roaster at Commonplace Coffee. It sources green coffee through small-volume relationships with producers in Colombia, Rwanda, Honduras, and India, and operates cafés in Downtown and Shadyside.$d$ WHERE id = '62ef7de8-ba62-43b5-b085-67c01a066fbd'; -- The Boredom Set (Day 6)

-- [is_verified = true] Replaces verbatim marketing copy; grounds in Pittsburgh, 2025, and Honduran sourcing.
UPDATE roaster SET description = $d$Macizo Coffee Co. is a Pittsburgh specialty coffee brand founded in 2025 to celebrate Honduran coffee and heritage. Named after a Honduran slang term for something exceptional and full of impact, it highlights sustainable, direct-relationship lots from Honduran producers while building a welcoming space for Pittsburgh's coffee and Latinx communities.$d$ WHERE id = '69b4e4d7-5cae-43df-b70a-1d6113ff61c0'; -- Macizo (Day 7)

-- [is_verified = true] Grounds abstract copy in Pittsburgh, 2025, and single-origin / process-forward focus.
UPDATE roaster SET description = $d$It's Still Coffee is a Pittsburgh micro-roastery founded in 2025 with a focus on single-origin and process-forward specialty coffees. Built around the idea that great coffee should feel approachable, it pairs classic, balanced profiles with experimental, fermentation-driven lots while collaborating closely with the local coffee community.$d$ WHERE id = '82fad668-ab0e-47e8-86cd-112bc2ebdc6b'; -- It's Still Coffee (Day 13)

-- ============================================================================
-- POLISH & CONSISTENCY TIGHTENING  (5 rows; 1 marked is_verified)
-- ============================================================================

-- Adds founders' last name (Walter) and Sharpsburg roastery; trims promotional phrasing & brittle count.
UPDATE roaster SET description = $d$Founded in 2016 by husband-and-wife team Braden and Mary Walter, Redhawk Coffee Roasters began as a Pittsburgh coffee truck before growing into a Sharpsburg roastery with cafés across the city. Focusing on direct relationships with producers, it roasts small-batch specialty coffees for its own cafés and wholesale partners.$d$ WHERE id = 'bfd6b197-09fe-4fd8-9779-fbc0cbffb54c'; -- Redhawk Coffee Roasters (Day 17)

-- Adds 2023, replaces casual "Army vet", removes repeated "Millvale", mentions Evergreen Ave.
UPDATE roaster SET description = $d$Compass Point Coffee is a Millvale roastery and café founded in 2023 by Army veteran Eric Hodos and his partners on Evergreen Avenue. Roasting single-origin and blended coffees on a San Franciscan drum roaster, the shop focuses on fair-trade sourcing and getting beans into customers' hands quickly after roasting for peak freshness.$d$ WHERE id = '836a0668-758e-48ee-9fdd-f3961139d2a0'; -- Compass Point Coffee (Day 8)

-- Adds founded year (2011) and sharpens copy.
UPDATE roaster SET description = $d$Founded in 2011 in Pittsburgh's South Hills, 19 Coffee Company is a small-batch wholesale specialty roaster focused on approachable, sustainably sourced coffees. It supplies cafés, businesses, and grocers across the greater Pittsburgh region and also offers café consulting, custom blend development, and espresso equipment sales.$d$ WHERE id = 'feb064ee-9f9b-4afa-b985-c9390be074cb'; -- 19 Coffee (Day 19)

-- Adds founded year (2019) and second café in Point Breeze.
UPDATE roaster SET description = $d$Founded in 2019, Rockin' Cat is a USDA Certified Organic, Fairtrade, and Carbon Neutral coffee roastery based in Bellevue with a second café in Point Breeze. Operating as a certified Benefit Corporation, it roasts exclusively organic, fair-trade beans in fully compostable packaging and champions local artists and sustainable business practices.$d$ WHERE id = '6fce372f-189a-4eed-be60-bec4bc4144fe'; -- Rockin' Cat (Day 22)

-- [is_verified = true] Brings under 450 chars (was 453), fixes "small-batch" repetition, adds 2026.
UPDATE roaster SET description = $d$Aspen Coffee Co. is a Pittsburgh roaster founded in 2026 specializing in small-batch, single-origin coffees chosen for cup quality and ethical farming practices. Each roast is developed to shine across brew methods and degassed before shipping to preserve flavor. Beyond roasting, it shares processing and home-brewing guides through its Field Notes blog.$d$ WHERE id = '348445d0-02f0-433b-8d35-cd3ed664cd8d'; -- Aspen Coffee Co. (Day 18)

-- ============================================================================
-- MISSING ROASTER: HILLTOP COFFEE (Day 5)
-- ============================================================================
-- Hilltop Coffee currently has no row in `roaster` and no `roasterSlug` in
-- data/advent.json or data/advent.ts, so Day 5 omits its "About the roaster"
-- section. After running this block, set `"roasterSlug": "hilltop-coffee"` on
-- Day 5 in data/advent.json and `{ name: 'Hilltop Coffee', slug: 'hilltop-coffee' }`
-- in data/advent.ts.

INSERT INTO roaster (name, slug, website, instagram, description, is_local)
SELECT
  'Hilltop Coffee',
  'hilltop-coffee',
  'https://www.hilltopcoffeepgh.com/',
  'hilltopcoffeepgh',
  $d$Hilltop Coffee is a neighborhood café on Arlington Avenue in Pittsburgh's Arlington neighborhood, opened in 2020. Sharing its space with veteran-owned micro-roaster Thomas & Fisk, it roasts small-batch, single-origin organic coffees on-site alongside loose-leaf teas and house-made syrups.$d$,
  true
WHERE NOT EXISTS (SELECT 1 FROM roaster WHERE slug = 'hilltop-coffee');

UPDATE shops
SET roaster_id = (SELECT id FROM roaster WHERE slug = 'hilltop-coffee')
WHERE uuid = 'c5ad6db9-875a-4150-af0c-e7391a9a64fb'
  AND roaster_id IS NULL; -- Hilltop Coffee / Arlington

-- ============================================================================
-- VERIFICATION
-- ============================================================================

-- Coverage: all 23 advent roasters should exist with non-empty descriptions.
SELECT slug, name, length(description) AS chars, is_verified
FROM roaster
WHERE slug IN (
  '19-coffee', 'allegheny-coffee-and-tea-exchange', 'aspen-coffee-co',
  'burning-oaks-coffee-company', 'colombino-coffee', 'commonplace',
  'compass-point-coffee', 'convive', 'de-fer-coffee-and-tea',
  'dynamic-coffee-roasters', 'ghost-coffee-collab', 'hilltop-coffee',
  'its-still-coffee', 'la-prima-espresso', 'macizo', 'prestogeorge',
  'redhawk-coffee-roasters', 'redstart-roasters', 'reginalds-coffee',
  'rockin-cat', 'standing-wave-coffee', 'the-boredom-set',
  'the-coffee-tree-roasters'
)
ORDER BY slug;

-- First/second-person leakage (should return no rows).
SELECT name FROM roaster
WHERE description ~* '\m(we|our|us|you|your|yours|yourself|yourselves)\M';

-- Length outliers > 450 chars (should return no rows).
SELECT name, length(description) FROM roaster
WHERE length(description) > 450;
