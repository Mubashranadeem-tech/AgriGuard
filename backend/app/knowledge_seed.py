from datetime import datetime, timezone
from pymongo.database import Database


VERIFIED_PEST_RECORDS = [
    {
        "slug": "yellow-rice-borer",
        "name": "Yellow Rice Borer",
        "urdu_name": "دھان کے تنے کی پیلی سنڈی",
        "scientific_name": "Scirpophaga incertulas",
        "ip102_class_id": 4,
        "model_supported": True,
        "description": (
            "A major monophagous stem borer of rice crops. Larvae bore into rice stems "
            "during vegetative and reproductive stages, interrupting nutrient and water transport."
        ),
        "affected_crops": ["Rice (Paddy)"],
        "symptoms": [
            "Deadheart: drying and browning of the central shoot during vegetative growth.",
            "Whitehead: empty, whitish panicles during flowering and grain-filling stages.",
            "Tiny bore holes on stems with frass inside the tiller.",
        ],
        "potential_damage": (
            "Severe infestations can reduce productive tillers and cause empty panicles, "
            "leading to substantial rice yield loss if unmanaged."
        ),
        "prevention_methods": [
            "Use resistant or tolerant rice varieties recommended by local extension services.",
            "Avoid staggered planting and synchronize transplanting across neighboring fields.",
            "Clip seedling leaf tips before transplanting to remove egg masses when advised.",
            "Harvest close to ground level and destroy or plow under rice stubble after harvest.",
        ],
        "protection_guidance": [
            "Monitor fields weekly for egg masses on leaves and early deadheart symptoms.",
            "Conserve natural enemies such as Trichogramma egg parasitoids and spiders.",
            "Use pheromone traps for monitoring moth activity before deciding on intervention.",
            "Consult local agriculture extension officers for approved local thresholds and registered options.",
        ],
        "urdu_summary": (
            "دھان کے تنے کی پیلی سنڈی دھان کی فصل کو نقصان پہنچاتی ہے جس سے درمیان والا شگوفہ سوکھ جاتا ہے "
            "یا بالیاں خالی رہ جاتی ہیں۔ بچاؤ کے لیے وقت پر بوائی، صاف کھیت، روشنی یا فیرومون پھندے اور "
            "قدرتی دشمن کیڑوں کا تحفظ ضروری ہے۔ کیمیائی سپرے سے پہلے زرعی ماہر سے مشورہ کریں۔"
        ),
        "sources": [
            "FAO Integrated Pest Management (IPM) for Rice",
            "CABI PlantwisePlus Knowledge Bank — Scirpophaga incertulas",
        ],
    },
    {
        "slug": "small-brown-planthopper",
        "name": "Small Brown Planthopper",
        "urdu_name": "چھوٹا بھورا پودا تیلا",
        "scientific_name": "Laodelphax striatellus",
        "ip102_class_id": 9,
        "model_supported": True,
        "description": (
            "A sap-sucking insect pest affecting rice, wheat, and maize. Apart from direct "
            "feeding damage, it is an important vector of viral plant diseases such as rice stripe."
        ),
        "affected_crops": ["Rice", "Wheat", "Maize", "Barley"],
        "symptoms": [
            "Yellowing and stunted growth of young rice or cereal plants.",
            "Honeydew secretion on lower stems attracting black sooty mold.",
            "Viral symptoms such as pale striping or leaf curling if disease is transmitted.",
        ],
        "potential_damage": (
            "High populations weaken plants through sap removal and can cause serious crop "
            "losses when viral diseases are transmitted early in the season."
        ),
        "prevention_methods": [
            "Avoid excessive nitrogen fertilizer application that promotes lush, susceptible growth.",
            "Remove grassy weeds around field bunds that act as overwintering hosts.",
            "Adopt balanced plant spacing to improve air circulation at the base of plants.",
        ],
        "protection_guidance": [
            "Inspect the lower base of rice tillers regularly rather than only looking at upper leaves.",
            "Protect natural predators including mirid bugs, ladybird beetles, and wolf spiders.",
            "Avoid unnecessary broad-spectrum early sprays that kill beneficial predators.",
        ],
        "urdu_summary": (
            "چھوٹا بھورا پودا تیلا پودوں کا رس چوستا ہے اور وائرس پھیلا سکتا ہے۔ زیادہ نائٹروجن کھاد سے گریز کریں، "
            "کھیت کے کناروں سے جڑی بوٹیاں صاف رکھیں اور قدرتی شکاری کیڑوں کو بچائیں۔"
        ),
        "sources": [
            "CABI PlantwisePlus — Laodelphax striatellus",
            "FAO Rice Pest Field Guide",
        ],
    },
    {
        "slug": "white-margined-moth",
        "name": "White-Margined Moth",
        "urdu_name": "سفید کناروں والا پروانہ",
        "scientific_name": "Lepidoptera (IP102 class: white margined moth)",
        "ip102_class_id": 17,
        "model_supported": True,
        "description": (
            "A moth species included in the IP102 agricultural dataset whose larvae feed on foliage "
            "of field and vegetable crops."
        ),
        "affected_crops": ["Maize", "Leafy Vegetables", "Field Crops"],
        "symptoms": [
            "Irregular chewing holes or skeletonized patches on crop leaves.",
            "Presence of hairy or defoliating caterpillars on leaf undersides.",
        ],
        "potential_damage": (
            "Heavy larval defoliation reduces photosynthetic leaf area and slows seedling vigor."
        ),
        "prevention_methods": [
            "Handpick visible egg masses and early larval clusters in small plots.",
            "Keep field margins free from alternate weed hosts.",
            "Use light traps to monitor adult moth flights.",
        ],
        "protection_guidance": [
            "Confirm larval presence and leaf damage level before taking control measures.",
            "Preserve birds and parasitic wasps that naturally suppress caterpillars.",
            "Seek local agricultural extension guidance if defoliation exceeds local thresholds.",
        ],
        "urdu_summary": (
            "اس پروانے کی سنڈیاں پودوں کے پتے کھا کر نقصان پہنچاتی ہیں۔ چھوٹے رقبے پر انڈوں اور سنڈیوں کو "
            "ہاتھ سے تلف کریں اور روشنی کے پھندوں سے نگرانی کریں۔"
        ),
        "sources": [
            "IP102 Benchmark Taxonomy",
            "FAO General Lepidopteran Defoliator IPM Guidelines",
        ],
    },
    {
        "slug": "large-cutworm",
        "name": "Large Cutworm",
        "urdu_name": "بڑی کٹوا سنڈی",
        "scientific_name": "Agrotis spp. (Cutworm complex)",
        "ip102_class_id": 19,
        "model_supported": True,
        "description": (
            "Nocturnal soil-dwelling caterpillars that hide near the soil surface by day and "
            "cut young seedlings at or just below ground level at night."
        ),
        "affected_crops": ["Maize", "Cotton", "Vegetables", "Wheat", "Potato"],
        "symptoms": [
            "Freshly emerged seedlings cut cleanly at the stem base and lying on the soil.",
            "Wilted plants with underground stem chewing marks.",
            "Curled larvae found by digging 2–5 cm into moist soil near damaged stems.",
        ],
        "potential_damage": (
            "Can rapidly thin crop stands during the seedling stage, forcing costly replanting."
        ),
        "prevention_methods": [
            "Deep plow fields 2–3 weeks before planting to expose pupae and larvae to sun and birds.",
            "Remove weeds and crop residues well before sowing.",
            "Flood irrigation where practical can reduce cutworm activity in infested soil.",
        ],
        "protection_guidance": [
            "Scout fields early in the morning for freshly cut seedlings and inspect surrounding soil.",
            "Protect ground beetles and insectivorous birds that feed on soil larvae.",
            "Consult local extension specialists for approved seedling protection practices.",
        ],
        "urdu_summary": (
            "بڑی کٹوا سنڈی رات کے وقت نئے اگنے والے پودوں کے تنے زمین کے قریب سے کاٹ دیتی ہے۔ بوائی سے پہلے "
            "گہرا ہل چلائیں، جڑی بوٹیاں ختم کریں اور صبح کے وقت کھیت کا معائنہ کریں۔"
        ),
        "sources": [
            "CABI PlantwisePlus — Cutworms (Agrotis spp.)",
            "FAO Vegetable & Maize Seedling IPM Guide",
        ],
    },
    {
        "slug": "cerodontha-denticornis",
        "name": "Cerodontha denticornis (Wheat Leafminer Fly)",
        "urdu_name": "گندم کی پتی سرنگ مکھی",
        "scientific_name": "Cerodontha denticornis",
        "ip102_class_id": 35,
        "model_supported": True,
        "description": (
            "A small agromyzid leaf-mining fly whose larvae tunnel inside the leaves of wheat, "
            "barley, and pasture grasses."
        ),
        "affected_crops": ["Wheat", "Barley", "Forage Grasses"],
        "symptoms": [
            "Pale serpentine or blotch mines inside cereal leaf blades.",
            "Tiny pinprick feeding punctures on upper leaf surfaces caused by adult flies.",
            "Premature drying of heavily mined lower leaves.",
        ],
        "potential_damage": (
            "Mild mining rarely causes major yield loss, though severe infestations on young wheat "
            "can reduce leaf photosynthesis."
        ),
        "prevention_methods": [
            "Maintain balanced crop nutrition and avoid drought stress.",
            "Rotate cereals with non-grass crops to break local pest cycles.",
            "Control volunteer cereal plants between cropping seasons.",
        ],
        "protection_guidance": [
            "Do not spray unnecessarily for minor lower-leaf mining; parasitoid wasps normally keep leafminers in check.",
            "Inspect upper flag leaves during grain filling to verify whether damage is spreading.",
        ],
        "urdu_summary": (
            "یہ مکھی گندم اور جو کے پتوں کے اندر سرنگیں بناتی ہے۔ متوازن کھاد، فصلوں کی تبدیلی اور قدرتی "
            "طفیلی کیڑوں کے تحفظ سے اس پر قابو پایا جا سکتا ہے۔"
        ),
        "sources": [
            "CABI Invasive Species & Crop Protection Compendium — Agromyzidae",
            "Regional Cereal Extension Guidelines",
        ],
    },
    {
        "slug": "locustoidea",
        "name": "Locusts & Grasshoppers (Locustoidea)",
        "urdu_name": "ٹڈی دل / ٹڈے",
        "scientific_name": "Superfamily Acridoidea / Locustoidea",
        "ip102_class_id": 48,
        "model_supported": True,
        "description": (
            "Chewing orthopteran insects (grasshoppers and locusts) that consume leaves, stems, "
            "and developing grains across many field and orchard crops."
        ),
        "affected_crops": ["Wheat", "Maize", "Rice", "Cotton", "Vegetables", "Pasture"],
        "symptoms": [
            "Ragged chewing along leaf margins and stripped foliage.",
            "Visible nymphs (hoppers) or winged adults jumping or swarming in crops and field edges.",
        ],
        "potential_damage": (
            "Swarming locusts or dense grasshopper populations can rapidly defoliate entire fields "
            "and damage developing heads."
        ),
        "prevention_methods": [
            "Monitor uncultivated field borders and sandy breeding zones after seasonal rains.",
            "Tillage of egg-pod infested margins after harvest where advised by extension officers.",
        ],
        "protection_guidance": [
            "Report suspected locust swarms immediately to national or provincial agriculture/plant protection departments.",
            "Coordinate community-level scouting rather than isolated individual spraying.",
        ],
        "urdu_summary": (
            "ٹڈی دل اور ٹڈے فصلوں کے پتے اور بالیاں تیزی سے کھا جاتے ہیں۔ کھیت کے کناروں کی نگرانی کریں "
            "اور ٹڈی دل نظر آنے پر فوری طور پر محکمہ زراعت کو اطلاع دیں۔"
        ),
        "sources": [
            "FAO Locust Watch & Desert Locust Information Service",
            "CABI PlantwisePlus — Grasshoppers and Locusts",
        ],
    },
    {
        "slug": "lytta-polita",
        "name": "Lytta polita (Blister Beetle)",
        "urdu_name": "بلسٹر بھونرا",
        "scientific_name": "Lytta polita",
        "ip102_class_id": 49,
        "model_supported": True,
        "description": (
            "An elongated beetle belonging to family Meloidae. Adults feed on flowers, buds, "
            "and tender leaves of legumes, alfalfa, and vegetable crops."
        ),
        "affected_crops": ["Alfalfa", "Legumes", "Vegetables", "Ornamentals"],
        "symptoms": [
            "Chewed blossoms, flower buds, and young foliage.",
            "Clusters of narrow, soft-bodied beetles feeding openly on flowers.",
        ],
        "potential_damage": (
            "Flower feeding can reduce pod set in legumes; additionally, beetles contain cantharidin, "
            "so crushed beetles in harvested forage can be hazardous to livestock."
        ),
        "prevention_methods": [
            "Inspect alfalfa and legume stands carefully before cutting for hay or fodder.",
            "Manage flowering weeds along field borders that attract adult aggregations.",
        ],
        "protection_guidance": [
            "Wear gloves when inspecting or removing blister beetles—do not crush them on bare skin.",
            "If found in fodder crops, consult a veterinarian or agricultural officer before feeding cut hay.",
        ],
        "urdu_summary": (
            "بلسٹر بھونرا پھولوں اور نرم پتوں کو کھاتا ہے۔ اسے ننگے ہاتھ سے مسلنے سے گریز کریں اور چارے کی "
            "فصل کاٹنے سے پہلے کھیت کا معائنہ کریں۔"
        ),
        "sources": [
            "Agricultural Extension Entomology — Meloidae Blister Beetles",
            "CABI PlantwisePlus Reference",
        ],
    },
    {
        "slug": "ampelophaga",
        "name": "Ampelophaga (Grapevine Hawkmoth)",
        "urdu_name": "انگور کا ہاک موتھ",
        "scientific_name": "Ampelophaga spp.",
        "ip102_class_id": 66,
        "model_supported": True,
        "description": (
            "A sphingid hawkmoth pest primarily associated with grapevines and Vitaceae plants. "
            "Large hornworm-like larvae consume leaves and tender shoots."
        ),
        "affected_crops": ["Grapevine (Vitis)", "Vitaceae"],
        "symptoms": [
            "Large sections of grapevine leaves eaten, sometimes leaving only main petioles.",
            "Large green or brown caterpillars with a rear horn and dark droppings beneath vines.",
        ],
        "potential_damage": (
            "Severe defoliation exposes grape clusters to sunscald and weakens vine vigor."
        ),
        "prevention_methods": [
            "Prune and inspect vineyards regularly during spring and summer vegetative flushes.",
            "Hand-remove large visible caterpillars in small vineyards.",
        ],
        "protection_guidance": [
            "Monitor young shoots and leaf undersides early before larvae grow large.",
            "Conserve parasitic wasps and consult local horticulture extension staff for safe IPM steps.",
        ],
        "urdu_summary": (
            "انگور کا ہاک موتھ کی سنڈیاں انگور کی بیلوں کے پتے کھاتی ہیں۔ بیلوں کا باقاعدہ معائنہ کریں اور "
            "چھوٹے باغ میں نظر آنے والی سنڈیوں کو ہاتھ سے ہٹا دیں۔"
        ),
        "sources": [
            "CABI Crop Protection Compendium — Grapevine Defoliators",
            "IP102 Viticulture Pest Reference",
        ],
    },
    {
        "slug": "miridae",
        "name": "Miridae (Mirid Plant Bugs)",
        "urdu_name": "میرڈ پلانٹ بگ",
        "scientific_name": "Family Miridae",
        "ip102_class_id": 70,
        "model_supported": True,
        "description": (
            "A diverse family of plant bugs. Many species pierce buds, flowers, and developing fruits "
            "or bolls, while a few Miridae species are beneficial predators—accurate field confirmation is vital."
        ),
        "affected_crops": ["Cotton", "Alfalfa", "Fruit Orchards", "Vegetables", "Maize"],
        "symptoms": [
            "Shedding or blackening of young flower buds and squares.",
            "Deformed or scarred fruits and seeds around tiny piercing-sucking punctures.",
        ],
        "potential_damage": (
            "Can cause square shedding in cotton or deformed fruit in orchards when plant-feeding species build up."
        ),
        "prevention_methods": [
            "Manage weed hosts around crop borders before flowering.",
            "Avoid harvesting neighboring alfalfa strips all at once so bugs do not migrate suddenly into adjacent crops.",
        ],
        "protection_guidance": [
            "Verify with an agricultural expert whether the observed mirid is a plant pest or a beneficial predatory mirid.",
            "Use sweep-net sampling and visual bud checks before taking control action.",
        ],
        "urdu_summary": (
            "میرڈ بگز پھولوں کی کلیوں اور چھوٹے پھلوں کو چبھو کر نقصان پہنچاتے ہیں، جبکہ کچھ اقسام فائدہ مند "
            "شکاری بھی ہوتی ہیں۔ درست پہچان کے بعد ہی زرعی ماہر کے مشورے سے اقدام کریں۔"
        ),
        "sources": [
            "FAO Cotton & Orchard IPM Guidelines",
            "CABI PlantwisePlus — Mirid Plant Bugs",
        ],
    },
    {
        "slug": "rice-leaf-roller",
        "name": "Rice Leaf Roller",
        "urdu_name": "دھان کا پتا لپیٹ سنڈی",
        "scientific_name": "Cnaphalocrocis medinalis",
        "ip102_class_id": 0,
        "model_supported": True,
        "description": (
            "A major rice foliage pest included in the 102-class IP102 ResNet-50 model. "
            "Larvae fold rice leaves longitudinally and scrape green leaf tissue."
        ),
        "affected_crops": ["Rice (Paddy)"],
        "symptoms": [
            "Leaves folded lengthwise and fastened with silk threads.",
            "White transparent streaks on leaf blades where green tissue was scraped.",
        ],
        "potential_damage": (
            "Heavy damage on flag leaves during heading reduces grain filling."
        ),
        "prevention_methods": [
            "Avoid excessive nitrogen fertilizer and overly dense planting.",
            "Keep bunds free from grassy weeds.",
        ],
        "protection_guidance": [
            "Healthy rice plants often recover from light early vegetative leaf folding without spraying.",
            "Protect spiders, wasps, and dragonflies; consult extension staff if flag leaves are heavily attacked.",
        ],
        "urdu_summary": (
            "دھان کا پتا لپیٹ سنڈی پتوں کو لمبائی میں لپیٹ کر سبز مادہ کھرچتی ہے۔ متوازن کھاد اور قدرتی "
            "دشمن کیڑوں کا تحفظ اس کے تدارک میں مددگار ہے۔"
        ),
        "sources": [
            "FAO Rice IPM Field Guide",
            "CABI PlantwisePlus — Cnaphalocrocis medinalis",
        ],
    },
    {
        "slug": "wheat-aphids",
        "name": "Wheat & Cereal Aphids",
        "urdu_name": "گندم کا تیلا",
        "scientific_name": "Sitobion avenae / Rhopalosiphum spp.",
        "ip102_class_id": 27,
        "model_supported": True,
        "description": (
            "Small soft-bodied sap-sucking insects colonizing cereal leaves and ears, "
            "covered by the 102-class IP102 ResNet-50 model."
        ),
        "affected_crops": ["Wheat", "Barley", "Oats"],
        "symptoms": [
            "Clusters of green or dark aphids on wheat spikes and upper leaves.",
            "Sticky honeydew and curled or yellowing leaves.",
        ],
        "potential_damage": (
            "Heavy colonies during milky grain stage can reduce grain weight and transmit Barley Yellow Dwarf Virus."
        ),
        "prevention_methods": [
            "Sow at recommended regional planting dates and encourage beneficial ladybird beetles and lacewings.",
            "Maintain field-edge flowering strips for hoverflies and parasitoid wasps.",
        ],
        "protection_guidance": [
            "Monitor ladybird beetle populations before taking chemical action—beneficial predators often suppress late-season aphids naturally.",
        ],
        "urdu_summary": (
            "گندم کا تیلا بالیوں اور پتوں کا رس چوستا ہے۔ لیڈی برڈ بیٹل جیسے فائدہ مند کیڑوں کو بچائیں اور "
            "ضرورت پڑنے پر مقامی زرعی ماہر سے مشورہ کریں۔"
        ),
        "sources": [
            "CABI PlantwisePlus — Cereal Aphids",
            "Provincial Agricultural Extension Wheat Advisory",
        ],
    },
]


def seed_knowledge_base(db: Database) -> int:
    """Insert verified pest knowledge records if empty, and sync 102-class support flags."""
    if db.pest_knowledge.count_documents({}) > 0:
        db.pest_knowledge.update_one(
            {"slug": "rice-leaf-roller"},
            {"$set": {"model_supported": True}},
        )
        db.pest_knowledge.update_one(
            {"slug": "wheat-aphids"},
            {"$set": {"model_supported": True}},
        )
        return 0

    now = datetime.now(timezone.utc)
    docs = [{**item, "updated_at": now} for item in VERIFIED_PEST_RECORDS]
    result = db.pest_knowledge.insert_many(docs)
    return len(result.inserted_ids)
