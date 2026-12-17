from io import BytesIO
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
import os
import re

from PIL import Image, UnidentifiedImageError
import torch
import torch.nn as nn
from torchvision import models, transforms

from app.config import settings

# Official 102-class IP102 benchmark labels (0-indexed: 0..101)
# Tuple format: (ip102_raw_label, clean_display_name)
_IP102_RAW_AND_DISPLAY: List[Tuple[str, str]] = [
    ("rice leaf roller", "Rice Leaf Roller"),
    ("rice leaf caterpillar", "Rice Leaf Caterpillar"),
    ("paddy stem maggot", "Paddy Stem Maggot"),
    ("asiatic rice borer", "Asiatic Rice Borer"),
    ("yellow rice borer", "Yellow Rice Borer"),
    ("rice gall midge", "Rice Gall Midge"),
    ("Rice Stemfly", "Rice Stemfly"),
    ("brown plant hopper", "Brown Planthopper"),
    ("white backed plant hopper", "White-Backed Planthopper"),
    ("small brown plant hopper", "Small Brown Planthopper"),
    ("rice water weevil", "Rice Water Weevil"),
    ("rice leafhopper", "Rice Leafhopper"),
    ("grain spreader thrips", "Grain Spreader Thrips"),
    ("rice shell pest", "Rice Shell Pest"),
    ("grub", "Grub"),
    ("mole cricket", "Mole Cricket"),
    ("wireworm", "Wireworm"),
    ("white margined moth", "White-Margined Moth"),
    ("black cutworm", "Black Cutworm"),
    ("large cutworm", "Large Cutworm"),
    ("yellow cutworm", "Yellow Cutworm"),
    ("red spider", "Red Spider Mite"),
    ("corn borer", "Corn Borer"),
    ("army worm", "Armyworm"),
    ("aphids", "Aphids"),
    ("Potosiabre vitarsis", "Potosia brevitarsis (White-Spotted Flower Chafer)"),
    ("peach borer", "Peach Borer"),
    ("english grain aphid", "English Grain Aphid"),
    ("green bug", "Greenbug (Wheat Aphid)"),
    ("bird cherry-oataphid", "Bird Cherry-Oat Aphid"),
    ("wheat blossom midge", "Wheat Blossom Midge"),
    ("penthaleus major", "Penthaleus major (Winter Grain Mite)"),
    ("longlegged spider mite", "Long-Legged Spider Mite"),
    ("wheat phloeothrips", "Wheat Phloeothrips"),
    ("wheat sawfly", "Wheat Sawfly"),
    ("cerodonta denticornis", "Cerodontha denticornis (Wheat Leafminer Fly)"),
    ("beet fly", "Beet Fly"),
    ("flea beetle", "Flea Beetle"),
    ("cabbage army worm", "Cabbage Armyworm"),
    ("beet army worm", "Beet Armyworm"),
    ("Beet spot flies", "Beet Spot Fly"),
    ("meadow moth", "Meadow Moth"),
    ("beet weevil", "Beet Weevil"),
    ("sericaorient alismots chulsky", "Serica orientalis (Oriental Beetle)"),
    ("alfalfa weevil", "Alfalfa Weevil"),
    ("flax budworm", "Flax Budworm"),
    ("alfalfa plant bug", "Alfalfa Plant Bug"),
    ("tarnished plant bug", "Tarnished Plant Bug"),
    ("Locustoidea", "Locustoidea (Locusts & Grasshoppers)"),
    ("lytta polita", "Lytta polita (Blister Beetle)"),
    ("legume blister beetle", "Legume Blister Beetle"),
    ("blister beetle", "Blister Beetle"),
    ("therioaphis maculata Buckton", "Therioaphis maculata (Spotted Alfalfa Aphid)"),
    ("odontothrips loti", "Odontothrips loti (Alfalfa Thrips)"),
    ("Thrips", "Thrips"),
    ("alfalfa seed chalcid", "Alfalfa Seed Chalcid"),
    ("Pieris canidia", "Pieris canidia (Indian Cabbage White)"),
    ("Apolygus lucorum", "Apolygus lucorum (Green Mirid Bug)"),
    ("Limacodidae", "Limacodidae (Slug Caterpillar Moth)"),
    ("Viteus vitifoliae", "Viteus vitifoliae (Grape Phylloxera)"),
    ("Colomerus vitis", "Colomerus vitis (Grape Erineum Mite)"),
    ("Brevipoalpus lewisi McGregor", "Brevipalpus lewisi (Citrus Flat Mite)"),
    ("oides decempunctata", "Oides decempunctata (Grape Leaf Beetle)"),
    ("Polyphagotars onemus latus", "Polyphagotarsonemus latus (Broad Mite)"),
    ("Pseudococcus comstocki Kuwana", "Pseudococcus comstocki (Comstock Mealybug)"),
    ("parathrene regalis", "Parathrene regalis (Grapevine Clearwing)"),
    ("Ampelophaga", "Ampelophaga (Grapevine Hawkmoth)"),
    ("Lycorma delicatula", "Lycorma delicatula (Spotted Lanternfly)"),
    ("Xylotrechus", "Xylotrechus (Grapevine Borer)"),
    ("Cicadella viridis", "Cicadella viridis (Green Leafhopper)"),
    ("Miridae", "Miridae (Mirid Plant Bugs)"),
    ("Trialeurodes vaporariorum", "Trialeurodes vaporariorum (Greenhouse Whitefly)"),
    ("Erythroneura apicalis", "Erythroneura apicalis (Grape Leafhopper)"),
    ("Papilio xuthus", "Papilio xuthus (Asian Swallowtail)"),
    ("Panonchus citri McGregor", "Panonychus citri (Citrus Red Mite)"),
    ("Phyllocoptes oleiverus ashmead", "Phyllocoptruta oleivora (Citrus Rust Mite)"),
    ("Icerya purchasi Maskell", "Icerya purchasi (Cottony Cushion Scale)"),
    ("Unaspis yanonensis", "Unaspis yanonensis (Arrowhead Scale)"),
    ("Ceroplastes rubens", "Ceroplastes rubens (Red Wax Scale)"),
    ("Chrysomphalus aonidum", "Chrysomphalus aonidum (Florida Red Scale)"),
    ("Parlatoria zizyphus Lucus", "Parlatoria ziziphi (Black Parlatoria Scale)"),
    ("Nipaecoccus vastalor", "Nipaecoccus viridis (Hibiscus Mealybug)"),
    ("Aleurocanthus spiniferus", "Aleurocanthus spiniferus (Orange Spiny Whitefly)"),
    ("Tetradacus c Bactrocera minax", "Bactrocera minax (Chinese Citrus Fly)"),
    ("Dacus dorsalis(Hendel)", "Bactrocera dorsalis (Oriental Fruit Fly)"),
    ("Bactrocera tsuneonis", "Bactrocera tsuneonis (Japanese Orange Fly)"),
    ("Prodenia litura", "Spodoptera litura (Tobacco Cutworm)"),
    ("Adristyrannus", "Adris tyrannus (Fruit-Piercing Moth)"),
    ("Phyllocnistis citrella Stainton", "Phyllocnistis citrella (Citrus Leafminer)"),
    ("Toxoptera citricidus", "Toxoptera citricida (Brown Citrus Aphid)"),
    ("Toxoptera aurantii", "Toxoptera aurantii (Black Citrus Aphid)"),
    ("Aphis citricola Vander Goot", "Aphis spiraecola (Green Citrus Aphid)"),
    ("Scirtothrips dorsalis Hood", "Scirtothrips dorsalis (Chilli Thrips)"),
    ("Dasineura sp", "Dasineura sp. (Gall Midge)"),
    ("Lawana imitata Melichar", "Lawana imitata (White Planthopper)"),
    ("Salurnis marginella Guerr", "Salurnis marginella (Flatid Planthopper)"),
    ("Deporaus marginatus Pascoe", "Deporaus marginatus (Mango Leaf-Cutting Weevil)"),
    ("Chlumetia transversa", "Chlumetia transversa (Mango Shoot Borer)"),
    ("Mango flat beak leafhopper", "Mango Flat-Beak Leafhopper"),
    ("Rhytidodera bowrinii white", "Rhytidodera bowringi (Mango Stem Borer)"),
    ("Sternochetus frigidus", "Sternochetus frigidus (Mango Pulp Weevil)"),
    ("Cicadellidae", "Cicadellidae (Leafhoppers)"),
]


def _make_slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


IP102_CLASSES: List[Dict[str, Any]] = [
    {
        "output_index": idx,
        "ip102_class_id": idx,
        "slug": _make_slug(raw),
        "name": display,
        "ip102_raw_label": raw,
    }
    for idx, (raw, display) in enumerate(_IP102_RAW_AND_DISPLAY)
]

# Legacy alias used in external imports if any
SUPPORTED_CLASSES = IP102_CLASSES

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]


class InsectModelService:
    def __init__(self) -> None:
        self.model: Optional[nn.Module] = None
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.loaded: bool = False
        self.error: Optional[str] = None
        self.num_classes: int = len(IP102_CLASSES)
        self.checkpoint_metadata: Dict[str, Any] = {}
        self.transform = transforms.Compose(
            [
                transforms.Resize(256),
                transforms.CenterCrop(224),
                transforms.ToTensor(),
                transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
            ]
        )

    def load(self) -> bool:
        ckpt_path = settings.model_abs_path
        if not ckpt_path.exists():
            self.loaded = False
            self.error = (
                f"Model checkpoint not found at '{ckpt_path}'. "
                "Place resnet50_ip102_finetuned.pth in backend/models/ and restart."
            )
            return False

        try:
            map_loc = torch.device("cpu") if self.device.type == "cpu" else self.device
            checkpoint = torch.load(ckpt_path, map_location=map_loc, weights_only=False)
            state_dict: Optional[Dict[str, Any]] = None
            metadata: Dict[str, Any] = {
                "file_name": ckpt_path.name,
                "file_size_mb": round(os.path.getsize(ckpt_path) / (1024 * 1024), 2),
                "dataset": "IP102 (102 Agricultural Pest Classes)",
                "device": str(self.device),
                "preprocessing": "Resize(256) -> CenterCrop(224) -> ToTensor -> ImageNet Normalize",
            }

            if isinstance(checkpoint, nn.Module):
                model = checkpoint
            elif isinstance(checkpoint, dict):
                if "state_dict" in checkpoint and isinstance(checkpoint["state_dict"], dict):
                    state_dict = checkpoint["state_dict"]
                elif "model_state_dict" in checkpoint and isinstance(checkpoint["model_state_dict"], dict):
                    state_dict = checkpoint["model_state_dict"]
                else:
                    state_dict = checkpoint

                for key in ("epoch", "val_acc", "val_accuracy", "accuracy", "best_acc", "classes"):
                    if key in checkpoint:
                        metadata[key] = checkpoint[key]

                cleaned_state = {
                    (k[7:] if k.startswith("module.") else k): v
                    for k, v in state_dict.items()
                }
                fc_weight = cleaned_state.get("fc.weight")
                out_features = int(fc_weight.shape[0]) if fc_weight is not None else self.num_classes
                if out_features != self.num_classes:
                    raise ValueError(
                        f"Checkpoint output classes ({out_features}) does not match expected {self.num_classes}."
                    )

                model = models.resnet50(weights=None)
                model.fc = nn.Linear(model.fc.in_features, out_features)
                model.load_state_dict(cleaned_state, strict=True)
                metadata["state_dict_tensors"] = len(cleaned_state)
                metadata["fc_out_features"] = out_features
            else:
                raise ValueError(f"Unsupported checkpoint format: {type(checkpoint)}")

            model.to(self.device)
            model.eval()
            self.model = model
            self.loaded = True
            self.error = None
            self.checkpoint_metadata = metadata
            return True
        except Exception as exc:
            self.model = None
            self.loaded = False
            self.error = f"Failed to load ResNet50 checkpoint: {exc}"
            return False

    def predict_bytes(self, raw_bytes: bytes) -> Dict[str, Any]:
        if not self.loaded or self.model is None:
            raise RuntimeError(self.error or "ResNet50 model is not loaded.")

        try:
            image = Image.open(BytesIO(raw_bytes))
            image.verify()
            image = Image.open(BytesIO(raw_bytes)).convert("RGB")
        except (UnidentifiedImageError, OSError, Exception) as exc:
            raise ValueError(f"Invalid or corrupted image file: {exc}") from exc

        tensor = self.transform(image).unsqueeze(0).to(self.device)
        with torch.inference_mode():
            logits = self.model(tensor)
            probs = torch.softmax(logits, dim=1).squeeze(0).cpu().tolist()

        prob_rows = []
        for idx, prob in enumerate(probs):
            meta = IP102_CLASSES[idx]
            prob_rows.append(
                {
                    "class_index": idx,
                    "ip102_class_id": meta["ip102_class_id"],
                    "label": meta["name"],
                    "slug": meta["slug"],
                    "probability": round(float(prob), 6),
                }
            )

        prob_rows.sort(key=lambda r: r["probability"], reverse=True)
        top = prob_rows[0]
        confidence = float(top["probability"])
        is_uncertain = confidence < settings.CONFIDENCE_THRESHOLD
        uncertainty_message = None
        if is_uncertain:
            uncertainty_message = (
                f"Model confidence ({confidence * 100:.1f}%) is below the "
                f"{settings.CONFIDENCE_THRESHOLD * 100:.0f}% threshold. The photo may be blurry, "
                "poorly lit, or show partial insect anatomy. Consider uploading a sharper close-up "
                "or asking our AI Agricultural Advisor for follow-up guidance."
            )

        top_probabilities = [
            {
                "class_index": r["class_index"],
                "ip102_class_id": r["ip102_class_id"],
                "label": r["label"],
                "probability": r["probability"],
            }
            for r in prob_rows[:5]
        ]

        return {
            "predicted_index": top["class_index"],
            "ip102_class_id": top["ip102_class_id"],
            "predicted_label": top["label"],
            "predicted_slug": top["slug"],
            "confidence": confidence,
            "is_uncertain": is_uncertain,
            "uncertainty_message": uncertainty_message,
            "probabilities": top_probabilities,
        }

    def info(self) -> Dict[str, Any]:
        return {
            "loaded": self.loaded,
            "architecture": "ResNet-50",
            "framework": f"PyTorch {torch.__version__}",
            "checkpoint_path": str(settings.model_abs_path),
            "input_size": "224x224 RGB (Resize 256 + CenterCrop 224)",
            "normalization": {"mean": IMAGENET_MEAN, "std": IMAGENET_STD},
            "num_classes": self.num_classes,
            "supported_ip102_ids": [c["ip102_class_id"] for c in IP102_CLASSES],
            "class_mapping": [
                {
                    "output_index": c["output_index"],
                    "ip102_class_id": c["ip102_class_id"],
                    "name": c["name"],
                }
                for c in IP102_CLASSES
            ],
            "confidence_threshold": settings.CONFIDENCE_THRESHOLD,
            "checkpoint_metadata": self.checkpoint_metadata,
            "error": self.error,
        }


model_service = InsectModelService()
