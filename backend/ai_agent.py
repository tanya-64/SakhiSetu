"""Gemini 2.5 Flash intent parser & 4-language explanation generator (en-IN, ta-IN, kn-IN, hi-IN).

Rule 0: The LLM ONLY parses natural-language requests and formats spoken/text
explanations. All financial, allocation, and trust arithmetic is performed
exclusively by backend/engine.py.
"""

from __future__ import annotations

import json
import os
import re
from typing import Any, Dict, Optional


INTENT_SCHEMA = {
    "type": "object",
    "properties": {
        "intent": {
            "type": "string",
            "enum": [
                "ORDER_INTAKE",
                "PRICE_UPDATE",
                "COST_CHECK",
                "DELIVERY_LOG",
                "PAYOUT_INQUIRY",
                "PAYOUT_CONFIRM",
                "DISPUTE",
                "AVAILABILITY_UPDATE",
                "GENERAL_HELP",
            ],
        },
        "quantity": {"type": ["integer", "null"]},
        "offer_price_per_piece": {"type": ["number", "null"]},
        "task_type": {"type": ["string", "null"]},
        "product": {"type": ["string", "null"]},
        "deadline_weeks": {"type": ["integer", "null"]},
        "deadline_days": {"type": ["integer", "null"]},
        "contested_item": {"type": ["string", "null"]},
        "available": {"type": ["boolean", "null"]},
        "needs_number_readback_confirmation": {"type": "boolean"},
        "readback_prompt": {"type": "string"},
    },
    "required": ["intent", "needs_number_readback_confirmation", "readback_prompt"],
}


def _lang_name(lang: str) -> str:
    if lang.startswith("ta"):
        return "Tamil (தமிழ் script)"
    if lang.startswith("kn"):
        return "Kannada (ಕನ್ನಡ script)"
    if lang.startswith("hi"):
        return "Hindi (हिन्दी Devanagari script)"
    return "English"


def _localized(lang: str, ta: str, kn: str, hi: str, en: str) -> str:
    if lang.startswith("ta"):
        return ta
    if lang.startswith("kn"):
        return kn
    if lang.startswith("hi"):
        return hi
    return en


_NON_PRODUCT_WORDS = {
    "weeks", "week", "days", "day", "pieces", "pcs", "pc", "piece",
    "a piece", "per piece", "a", "rs", "rs.", "rupees", "rupee", "inr",
    "each", "per", "offer", "price",
}


def _extract_product(text: str) -> Optional[str]:
    """Extract product name from natural language without hardcoding kurtas or misparsing 'rs'."""
    m = re.search(
        r"\b\d+\s+([a-zA-Z\u0B80-\u0BFF\u0C80-\u0CFF\u0900-\u097F][a-zA-Z\u0B80-\u0BFF\u0C80-\u0CFF\u0900-\u097F\s-]{1,32}?)(?=\s*(?:[.,;]|in\s+\d|for\s+\d|buyer|offer|@|rs\.?|rupees|₹|at\b|\d+\s*(?:days?|weeks?)|$))",
        text,
        flags=re.IGNORECASE,
    )
    if m:
        prod = m.group(1).strip(" .,-")
        if prod and prod.lower() not in _NON_PRODUCT_WORDS:
            return prod
    for known in (
        "jute bags",
        "silk sarees",
        "shirts",
        "shirt",
        "kurtas",
        "kurta",
        "sarees",
        "saree",
        "bags",
        "bag",
        "papad",
        "pickles",
        "blouses",
    ):
        if known in text.lower():
            return known
    return None


def _extract_offer(text: str) -> Optional[float]:
    m = re.search(
        r"(?:offer|price|quote|rate|agreed(?:\s+to)?|to|@|rs\.?|₹)\s*(?:of|is|to|:)?\s*₹?\s*(\d+(?:\.\d+)?)",
        text,
        flags=re.IGNORECASE,
    )
    if m:
        return float(m.group(1))
    m2 = re.search(r"(\d+(?:\.\d+)?)\s*(?:rupees|rs\.?|₹|/pc|per piece|a piece)", text, flags=re.IGNORECASE)
    if m2:
        return float(m2.group(1))
    return None


def _extract_deadline(text: str) -> tuple[Optional[int], Optional[int], str]:
    mw = re.search(r"(\d+)\s*(?:weeks?|வார(?:ம்|ங்கள்)|ವಾರ(?:ಗಳು)?|सप्ताह|हफ्ते)", text, flags=re.IGNORECASE)
    if mw:
        w = int(mw.group(1))
        return w, w * 7, f"{w} week{'s' if w != 1 else ''}"
    md = re.search(r"(\d+)\s*(?:days?|நாள்|நாட்கள்|ದಿನ(?:ಗಳು)?|दिन)", text, flags=re.IGNORECASE)
    if md:
        d = int(md.group(1))
        return max(1, round(d / 7)), d, f"{d} day{'s' if d != 1 else ''}"
    return None, None, "3 weeks"


def _heuristic_parse(text: str, language: str) -> Dict[str, Any]:
    """Deterministic 4-language fallback parser when GEMINI_API_KEY is absent."""
    low = text.lower()
    nums = [int(n) for n in re.findall(r"\b(\d+)\b", text)]
    qty = nums[0] if nums else None
    offer = _extract_offer(text)

    if any(
        w in low
        for w in (
            "earn",
            "payout",
            "salary",
            "money",
            "paisa",
            "சம்பளம்",
            "எவ்வளவு",
            "ಸಂಬಳ",
            "ಎಷ್ಟು",
            "kamai",
            "कमाई",
            "पैसे",
        )
    ):
        return {
            "intent": "PAYOUT_INQUIRY",
            "quantity": None,
            "offer_price_per_piece": None,
            "task_type": None,
            "product": None,
            "deadline_weeks": None,
            "deadline_days": None,
            "contested_item": None,
            "available": None,
            "needs_number_readback_confirmation": False,
            "readback_prompt": _localized(
                language,
                "உங்கள் தனிப்பட்ட சம்பளத்தைப் பார்க்க 4 இலக்க குரல் PIN-ஐ உள்ளிடவும்.",
                "ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಸಂಬಳವನ್ನು ಕೇಳಲು ನಿಮ್ಮ 4-ಅಂಕಿಯ ಧ್ವನಿ PIN ಅನ್ನು ನಮೂದಿಸಿ.",
                "अपनी निजी कमाई सुनने के लिए अपना 4-अंकीय वॉइस पिन दर्ज करें।",
                "Please enter your 4-digit Voice PIN to hear your private payout read-back.",
            ),
        }

    if any(
        w in low
        for w in (
            "haan",
            "yes",
            "confirm",
            "aamam",
            "houdu",
            "ஆமாம்",
            "சரி",
            "ಹೌದು",
            "ಸರಿ",
            "हाँ",
            "ठीक",
        )
    ):
        return {
            "intent": "PAYOUT_CONFIRM",
            "quantity": None,
            "offer_price_per_piece": None,
            "task_type": None,
            "product": None,
            "deadline_weeks": None,
            "deadline_days": None,
            "contested_item": None,
            "available": None,
            "needs_number_readback_confirmation": False,
            "readback_prompt": _localized(
                language,
                "ஆமாம்! உங்கள் சம்மதம் பதிவு செய்யப்பட்டது.",
                "ಹೌದು! ನಿಮ್ಮ ಒಪ್ಪಿಗೆಯನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ.",
                "हाँ! आपकी सहमति दर्ज कर ली गई है।",
                "Confirmation received and recorded.",
            ),
        }

    if any(
        w in low
        for w in (
            "dispute",
            "wrong",
            "not 20",
            "i made",
            "mistake",
            "தவறு",
            "புகார்",
            "ತಪ್ಪು",
            "ದೂರು",
            "गलत",
            "विवाद",
        )
    ):
        return {
            "intent": "DISPUTE",
            "quantity": qty,
            "offer_price_per_piece": None,
            "task_type": None,
            "product": None,
            "deadline_weeks": None,
            "deadline_days": None,
            "contested_item": "delivery",
            "available": None,
            "needs_number_readback_confirmation": False,
            "readback_prompt": _localized(
                language,
                "புகார் பதிவு செய்வதால் உங்கள் நம்பிக்கை மதிப்பெண் ஒருபோதும் குறையாது. குழு கூட்டத்தில் முழு விவரமும் காண்பிக்கப்படும்.",
                "ದೂರು ದಾಖಲಿಸುವುದರಿಂದ ನಿಮ್ಮ ನಂಬಿಕೆ ಅಂಕ (Trust Score) ಎಂದಿಗೂ ಕಡಿಮೆಯಾಗುವುದಿಲ್ಲ. ಗುಂಪು ಸಭೆಯಲ್ಲಿ ಸಂಪೂರ್ಣ ವಿವರವನ್ನು ತೋರಿಸಲಾಗುತ್ತದೆ.",
                "शिकायत दर्ज करने से आपका ट्रस्ट स्कोर बिल्कुल नहीं घटेगा। समूह बैठक में पूरा रिकॉर्ड दिखाया जाएगा।",
                "Filing a dispute NEVER affects your trust score. Your declaration and the checker's audit trail are surfaced to the group meeting.",
            ),
        }

    if any(
        w in low
        for w in (
            "unavailable",
            "family",
            "leave",
            "cannot work",
            "வர முடியாது",
            "ಬರಲು ಸಾಧ್ಯವಿಲ್ಲ",
            "ರಜೆ",
            "छुट्टी",
            "नहीं आ सकती",
        )
    ):
        return {
            "intent": "AVAILABILITY_UPDATE",
            "quantity": None,
            "offer_price_per_piece": None,
            "task_type": None,
            "product": None,
            "deadline_weeks": None,
            "deadline_days": None,
            "contested_item": None,
            "available": False,
            "needs_number_readback_confirmation": False,
            "readback_prompt": _localized(
                language,
                "இந்த ஆர்டருக்கு நீங்கள் விடுப்பில் உள்ளதாகப் பதிவு செய்யப்பட்டது. உங்கள் நம்பிக்கை மதிப்பெண் மாறாது.",
                "ಈ ಆರ್ಡರ್‌ಗೆ ನೀವು ರಜೆಯಲ್ಲಿದ್ದೀರಿ ಎಂದು ದಾಖಲಿಸಲಾಗಿದೆ. ನಿಮ್ಮ ನಂಬಿಕೆ ಅಂಕ ಬದಲಾಗುವುದಿಲ್ಲ.",
                "इस ऑर्डर के लिए आपकी अनुपलब्धता दर्ज हो गई है। आपका ट्रस्ट स्कोर नहीं बदलेगा।",
                "Marked you unavailable for this order. Your trust score is untouched.",
            ),
        }

    if any(
        w in low
        for w in (
            "finished",
            "completed",
            "done",
            "submitted",
            "pieces",
            "முடிச்சிட்டேன்",
            "முடிந்தது",
            "ಮುಗಿದಿದೆ",
            "ಮುಗಿಸಿದೆ",
            "पूरा",
            "बना लिए",
        )
    ):
        task = "cutting" if "cut" in low else ("finishing" if "finish" in low else "stitching")
        count = qty or 20
        return {
            "intent": "DELIVERY_LOG",
            "quantity": count,
            "offer_price_per_piece": None,
            "task_type": task,
            "product": None,
            "deadline_weeks": None,
            "deadline_days": None,
            "contested_item": None,
            "available": None,
            "needs_number_readback_confirmation": True,
            "readback_prompt": _localized(
                language,
                f"{count} {task} துணிகள் முடிந்ததாகப் பதிவு செய்யப்பட்டது. சரிபார்ப்பாளர் உறுதி செய்தவுடன் சம்பளம் கணக்கிடப்படும்.",
                f"{count} {task} ತುಂಡುಗಳು ಪೂರ್ಣಗೊಂಡಿವೆ ಎಂದು ದಾಖಲಿಸಲಾಗಿದೆ. ಪರೀಕ್ಷಕರು ದೃಢಪಡಿಸಿದ ನಂತರ ಸಂಬಳ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.",
                f"{count} {task} पीस पूरे होने की सूचना दर्ज की गई है। चेकर की पुष्टि के बाद भुगतान तय होगा।",
                f"Logged {count} {task} pieces declared. Rotating checker will verify the physical count and tier at consolidation.",
            ),
        }

    product = _extract_product(text)
    is_price_change_phrase = any(
        w in low
        for w in (
            "change offer",
            "update offer",
            "update price",
            "change price",
            "now to",
            "buyer agreed",
            "agreed to",
            "offer to",
            "price to",
            "rate to",
            "rs",
            "₹",
        )
    )
    if (
        product is None
        and "order" not in low
        and "ஆர்டர்" not in low
        and "ಆರ್ಡರ್" not in low
        and "ऑर्डर" not in low
        and is_price_change_phrase
        and (offer is not None or qty is not None)
    ):
        new_price = offer if offer is not None else float(qty)
        return {
            "intent": "PRICE_UPDATE",
            "quantity": None,
            "offer_price_per_piece": new_price,
            "task_type": None,
            "product": None,
            "deadline_weeks": None,
            "deadline_days": None,
            "duration_label": None,
            "contested_item": None,
            "available": None,
            "needs_number_readback_confirmation": True,
            "readback_prompt": _localized(
                language,
                f"தற்போதைய ஆர்டரின் விலை ₹{int(new_price)} ஆக மாற்றப்பட்டது.",
                f"ಪ್ರಸ್ತುತ ಆರ್ಡರ್‌ನ ಬೆಲೆಯನ್ನು ₹{int(new_price)} ಕ್ಕೆ ನವೀಕರಿಸಲಾಗಿದೆ.",
                f"मौजूदा ऑर्डर की कीमत ₹{int(new_price)} कर दी गई है।",
                f"Updated the active order's buyer offer to ₹{int(new_price)}/piece.",
            ),
        }

    if (
        any(
            w in low
            for w in (
                "order",
                "offer",
                "quote",
                "price",
                "kurta",
                "shirt",
                "saree",
                "bag",
                "ஆர்டர்",
                "ಆರ್ಡರ್",
                "ऑर्डर",
            )
        )
        or (product is not None and qty is not None)
    ):
        final_product = product or "garment pieces"
        offer_val = offer
        weeks, days, duration_label = _extract_deadline(text)
        return {
            "intent": "ORDER_INTAKE"
            if ("order" in low or product is not None or "ஆர்டர்" in low or "ಆರ್ಡರ್" in low or "ऑर्डर" in low)
            else "COST_CHECK",
            "quantity": qty or 150,
            "offer_price_per_piece": offer_val or 200.0,
            "task_type": None,
            "product": final_product,
            "deadline_weeks": weeks or 3,
            "deadline_days": days or 21,
            "duration_label": duration_label,
            "contested_item": None,
            "available": None,
            "needs_number_readback_confirmation": True,
            "readback_prompt": _localized(
                language,
                f"{qty or 150} {final_product}, {duration_label}, விலை ₹{int(offer_val or 200)} எனப் படிக்கப்பட்டது.",
                f"{qty or 150} {final_product}, {duration_label}, ಬೆಲೆ ₹{int(offer_val or 200)} ಎಂದು ಓದಲಾಗಿದೆ.",
                f"{qty or 150} {final_product}, {duration_label}, कीमत ₹{int(offer_val or 200)} दर्ज की गई।",
                f"Parsed {qty or 150} {final_product}, {duration_label}, buyer offer ₹{int(offer_val or 200)}/piece.",
            ),
        }

    return {
        "intent": "GENERAL_HELP",
        "quantity": qty,
        "offer_price_per_piece": None,
        "task_type": None,
        "product": None,
        "deadline_weeks": None,
        "deadline_days": None,
        "contested_item": None,
        "available": None,
        "needs_number_readback_confirmation": False,
        "readback_prompt": _localized(
            language,
            "ஆர்டர் விவரம், முடித்த துணிகள், சம்பளம் ('How much did I earn?'), அல்லது புகார் பற்றி பேசலாம்.",
            "ನೀವು ಹೊಸ ಆರ್ಡರ್, ಪೂರ್ಣಗೊಂಡ ಕೆಲಸ, ಸಂಬಳ ('How much did I earn?'), ಅಥವಾ ದೂರು ಬಗ್ಗೆ ಮಾತನಾಡಬಹುದು.",
            "आप नया ऑर्डर, पूरा काम, कमाई ('How much did I earn?'), या शिकायत के बारे में पूछ सकती हैं।",
            "You can send an order ('250 jute bags, 10 days, buyer offer 120'), log work ('Finished 20 pieces'), check earnings, or file a dispute.",
        ),
    }


def parse_voice_intent(text: str, language: str = "ta-IN") -> Dict[str, Any]:
    """Parse natural-language voice/WhatsApp message using Gemini 2.5 Flash or 4-language fallback."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        res = _heuristic_parse(text, language)
        res["parser_mode"] = "deterministic_fallback"
        return res

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=api_key)
        prompt = (
            f"You are SakhiSetu's voice-first intent parser for women's Self-Help Groups.\n"
            f"Target response language: {_lang_name(language)} ({language}). "
            f"Write readback_prompt strictly in {_lang_name(language)} script while keeping digits clear.\n"
            f"Input text: {text!r}\n"
            "Extract the EXACT product name (never default to kurtas or treat currency words like 'rs'/'rupees' as a product). "
            "If the user is only changing/updating the offer price on an existing order (e.g. 'change offer to 300', 'now to 400 rs', 'buyer agreed to 300 a piece') without naming a new order/product, return intent='PRICE_UPDATE'.\n"
            "quantity, deadline_weeks, deadline_days, and offer_price_per_piece.\n"
            "Recognize confirmation words in English ('yes', 'confirm'), Hindi ('haan', 'हाँ'), Tamil ('aamam', 'ஆமாம்'), and Kannada ('houdu', 'ಹೌದು').\n"
            "Never compute payouts or trust scores. Set needs_number_readback_confirmation=true when quantities or prices are parsed."
        )
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=INTENT_SCHEMA,
                temperature=0.1,
            ),
        )
        parsed = json.loads(response.text)
        parsed["parser_mode"] = "gemini-2.5-flash"
        return parsed
    except Exception:
        res = _heuristic_parse(text, language)
        res["parser_mode"] = "deterministic_fallback"
        return res


def format_spoken_explanation(
    topic: str,
    facts: Dict[str, Any],
    language: str = "en-IN",
) -> str:
    """Format deterministic backend numbers into a plain-language spoken read-back in 4 languages."""
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        if topic == "payout":
            name = facts.get("member_name", "")
            rupees = facts.get("payout_rupees", 0)
            pts = facts.get("points", 0)
            tot = facts.get("total_points", 0)
            return _localized(
                language,
                f"வணக்கம் {name}. நீங்கள் {tot} புள்ளிகளில் {pts} புள்ளிகள் பெற்று, ₹{rupees} சம்பாதித்துள்ளீர்கள். உறுதிப்படுத்த 'ஆமாம்' என்று சொல்லவும்.",
                f"ನಮಸ್ಕಾರ {name}. ನೀವು ಒಟ್ಟು {tot} ಅಂಕಗಳಲ್ಲಿ {pts} ಅಂಕಗಳನ್ನು ಪಡೆದು ₹{rupees} ಗಳಿಸಿದ್ದೀರಿ. ದೃಢಪಡಿಸಲು 'ಹೌದು' ಎಂದು ಹೇಳಿ.",
                f"नमस्ते {name}। आपने कुल {tot} में से {pts} अंक प्राप्त कर ₹{rupees} कमाए हैं। पुष्टि करने के लिए 'हाँ' कहें।",
                f"Namaste {name}. You earned ₹{rupees} for {pts} points out of {tot} total points. Say Haan or tap Confirm payout to approve.",
            )

        if topic == "cost_sheet":
            offer = facts.get("buyer_offer_per_piece", 0)
            labour = facts.get("projected_labour_per_piece", 0)
            floor = facts.get("min_labour_floor_per_piece", 60)
            quote = round(facts.get("recommended_quote_per_piece", 190))
            qty = facts.get("quantity", 150)
            prod = facts.get("product", "pieces")
            dur = facts.get("duration_label") or f"{facts.get('deadline_weeks', 3)} weeks"
            if facts.get("below_floor_warning"):
                return _localized(
                    language,
                    f"{qty} {prod} ({dur}): ₹{offer} விலையில் ஒரு துணிக்கு உழைப்பு ₹{labour} மட்டுமே (குறைந்தபட்சம் ₹{floor}). 15% லாபத்திற்கு குறைந்தது ₹{quote} கேட்கவும்.",
                    f"{qty} {prod} ({dur}): ₹{offer} ದರದಲ್ಲಿ ಪ್ರತಿ ತುಂಡಿಗೆ ಕೂಲಿ ಕೇವಲ ₹{labour} (ಕನಿಷ್ಠ ಮಿತಿ ₹{floor}). 15% ಲಾಭಕ್ಕೆ ಕನಿಷ್ಠ ₹{quote} ಕೇಳಿ.",
                    f"{qty} {prod} ({dur}): ₹{offer} के भाव पर मजदूरी केवल ₹{labour}/पीस है (न्यूनतम सीमा ₹{floor})। 15% मार्जिन के लिए कम से कम ₹{quote} मांगें।",
                    f"At ₹{offer} per piece for {qty} {prod} ({dur}), you will earn about ₹{labour}/piece for labour — below your ₹{floor} minimum floor. Quote at least ₹{quote} for a 15% margin.",
                )
            return _localized(
                language,
                f"{qty} {prod} ({dur}): ₹{offer} விலையில் ஒரு துணிக்கு ₹{labour} உழைப்பு கிடைக்கும் (₹{floor} குறைந்தபட்சத்திற்கு மேல்). உறுதிப்படுத்தவா?",
                f"{qty} {prod} ({dur}): ₹{offer} ದರದಲ್ಲಿ ನಿಮಗೆ ಪ್ರತಿ ತುಂಡಿಗೆ ₹{labour} ಕೂಲಿ ಸಿಗುತ್ತದೆ (₹{floor} ಕನಿಷ್ಠಕ್ಕಿಂತ ಹೆಚ್ಚು). ದೃಢಪಡಿಸಲೇ?",
                f"{qty} {prod} ({dur}): ₹{offer} के भाव पर आपको ₹{labour}/पीस मजदूरी मिलेगी (₹{floor} न्यूनतम से ऊपर)। क्या पुष्टि करें?",
                f"For {qty} {prod} ({dur}) at ₹{offer}/piece, each member earns about ₹{labour}/piece for labour — above your ₹{floor} minimum. Confirm?",
            )

        if topic == "floor_breach":
            names = facts.get("member_names", "a member")
            floor_pcs = facts.get("guaranteed_floor", 6)
            return _localized(
                language,
                f"குழு அனுமதியின்றி {names} அவர்களின் பணியை {floor_pcs} துணிகளுக்குக் கீழே குறைக்க முடியாது.",
                f"ಗುಂಪಿನ ಒಪ್ಪಿಗೆಯಿಲ್ಲದೆ {names} ಅವರ ಕೆಲಸವನ್ನು {floor_pcs} ತುಂಡುಗಳಿಗಿಂತ ಕಡಿಮೆ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ.",
                f"समूह की मंजूरी के बिना {names} का काम {floor_pcs} पीस से कम नहीं किया जा सकता।",
                f"Cannot reduce {names} below {floor_pcs} pieces without group approval.",
            )

        return json.dumps(facts, ensure_ascii=False)

    try:
        from google import genai

        client = genai.Client(api_key=api_key)
        prompt = (
            f"Convert these exact deterministic SakhiSetu facts into a warm, plain-language "
            f"WhatsApp spoken read-back strictly in {_lang_name(language)} script ({language}), keeping digits clear. "
            f"Max 2 sentences. Do NOT alter any numbers:\n"
            f"Topic: {topic}\nFacts: {json.dumps(facts, ensure_ascii=False)}"
        )
        resp = client.models.generate_content(model="gemini-2.5-flash", contents=prompt)
        return resp.text.strip()
    except Exception:
        return json.dumps(facts, ensure_ascii=False)
