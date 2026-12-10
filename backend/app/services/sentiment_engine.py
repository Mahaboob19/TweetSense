"""Deterministic NLP engine for sentiment, emotion, and aspect analysis."""

from __future__ import annotations

import csv
import io
import re
from collections import Counter
from typing import Any

# Positive lexicon with base intensity weights (0.4 to 1.0)
POSITIVE_WORDS: dict[str, float] = {
    "amazing": 0.9,
    "awesome": 0.9,
    "beautiful": 0.85,
    "best": 0.9,
    "better": 0.6,
    "brilliant": 0.9,
    "clean": 0.55,
    "clear": 0.5,
    "comfortable": 0.65,
    "competitive": 0.5,
    "confident": 0.65,
    "consistent": 0.55,
    "convenient": 0.65,
    "cool": 0.6,
    "crisp": 0.6,
    "delighted": 0.9,
    "dependable": 0.7,
    "durable": 0.7,
    "easy": 0.65,
    "effective": 0.7,
    "efficient": 0.7,
    "enjoy": 0.75,
    "enjoyable": 0.75,
    "enjoyed": 0.75,
    "excellent": 0.95,
    "exceptional": 0.95,
    "excited": 0.85,
    "exciting": 0.85,
    "fantastic": 0.9,
    "fast": 0.7,
    "favorite": 0.85,
    "flawless": 0.95,
    "friendly": 0.7,
    "fun": 0.7,
    "glad": 0.7,
    "good": 0.65,
    "gorgeous": 0.85,
    "great": 0.85,
    "happy": 0.8,
    "helpful": 0.75,
    "impressed": 0.85,
    "impressive": 0.85,
    "improved": 0.65,
    "incredible": 0.9,
    "innovative": 0.75,
    "intuitive": 0.8,
    "joy": 0.85,
    "like": 0.5,
    "liked": 0.55,
    "love": 0.9,
    "loved": 0.9,
    "lovely": 0.8,
    "marvelous": 0.9,
    "modern": 0.5,
    "nice": 0.65,
    "outstanding": 0.95,
    "perfect": 0.95,
    "pleasant": 0.7,
    "pleased": 0.75,
    "positive": 0.7,
    "powerful": 0.7,
    "praise": 0.75,
    "pretty": 0.55,
    "proactive": 0.65,
    "productive": 0.65,
    "quick": 0.65,
    "quickly": 0.6,
    "recommend": 0.8,
    "recommended": 0.8,
    "reliable": 0.8,
    "remarkable": 0.85,
    "resolved": 0.75,
    "responsive": 0.75,
    "robust": 0.7,
    "safe": 0.65,
    "satisfied": 0.8,
    "seamless": 0.85,
    "secure": 0.7,
    "sharp": 0.6,
    "sleek": 0.7,
    "smart": 0.6,
    "smooth": 0.75,
    "solid": 0.65,
    "speedy": 0.7,
    "stable": 0.65,
    "stellar": 0.9,
    "strong": 0.65,
    "stunning": 0.9,
    "super": 0.8,
    "superb": 0.9,
    "supportive": 0.7,
    "terrific": 0.85,
    "thank": 0.6,
    "thanks": 0.6,
    "thrilled": 0.9,
    "top": 0.55,
    "trust": 0.7,
    "trustworthy": 0.8,
    "upgrade": 0.55,
    "useful": 0.65,
    "valuable": 0.7,
    "vibrant": 0.7,
    "win": 0.75,
    "wonderful": 0.9,
    "worth": 0.65,
    "wow": 0.8,
}

# Negative lexicon with base intensity weights (0.4 to 1.0)
NEGATIVE_WORDS: dict[str, float] = {
    "annoyed": 0.75,
    "annoying": 0.75,
    "awful": 0.9,
    "bad": 0.75,
    "barely": 0.5,
    "broken": 0.9,
    "bug": 0.7,
    "buggy": 0.8,
    "bugs": 0.75,
    "cheat": 0.9,
    "clunky": 0.7,
    "complain": 0.65,
    "complaint": 0.7,
    "complaints": 0.7,
    "concern": 0.55,
    "concerned": 0.55,
    "confusing": 0.65,
    "costly": 0.6,
    "crash": 0.85,
    "crashed": 0.85,
    "crashes": 0.85,
    "crashing": 0.85,
    "critical": 0.6,
    "damaged": 0.85,
    "danger": 0.8,
    "dangerous": 0.8,
    "defect": 0.85,
    "defective": 0.9,
    "delay": 0.7,
    "delayed": 0.75,
    "delays": 0.75,
    "difficult": 0.6,
    "disappointed": 0.85,
    "disappointing": 0.85,
    "disappointment": 0.85,
    "disaster": 0.95,
    "dislike": 0.7,
    "down": 0.45,
    "downtime": 0.8,
    "drain": 0.7,
    "drains": 0.75,
    "dreadful": 0.9,
    "error": 0.7,
    "errors": 0.7,
    "expensive": 0.65,
    "fail": 0.8,
    "failed": 0.8,
    "failing": 0.8,
    "failure": 0.85,
    "fake": 0.85,
    "fault": 0.75,
    "faulty": 0.85,
    "fear": 0.75,
    "flaw": 0.7,
    "flawed": 0.75,
    "flaws": 0.75,
    "freeze": 0.75,
    "freezes": 0.75,
    "frustrated": 0.85,
    "frustrating": 0.85,
    "furious": 0.95,
    "garbage": 0.95,
    "glitch": 0.75,
    "glitches": 0.75,
    "hard": 0.45,
    "hate": 0.9,
    "hated": 0.9,
    "horrible": 0.95,
    "hurt": 0.7,
    "ignore": 0.7,
    "ignored": 0.75,
    "incompetent": 0.9,
    "incomplete": 0.65,
    "inferior": 0.75,
    "issue": 0.55,
    "issues": 0.6,
    "lag": 0.7,
    "laggy": 0.75,
    "lags": 0.7,
    "late": 0.65,
    "lousy": 0.85,
    "mediocre": 0.6,
    "mess": 0.75,
    "miss": 0.45,
    "missing": 0.65,
    "mistake": 0.65,
    "nasty": 0.85,
    "negative": 0.7,
    "overpriced": 0.8,
    "pain": 0.7,
    "painful": 0.75,
    "pathetic": 0.9,
    "poor": 0.8,
    "poorly": 0.8,
    "problem": 0.6,
    "problems": 0.65,
    "regret": 0.8,
    "reject": 0.7,
    "risk": 0.55,
    "risky": 0.65,
    "rude": 0.85,
    "ruined": 0.9,
    "sad": 0.75,
    "scam": 0.95,
    "scared": 0.75,
    "shame": 0.75,
    "shocking": 0.7,
    "slow": 0.65,
    "sluggish": 0.75,
    "spam": 0.8,
    "stuck": 0.65,
    "sucks": 0.9,
    "terrible": 0.95,
    "trash": 0.9,
    "trouble": 0.65,
    "ugly": 0.8,
    "unable": 0.65,
    "unacceptable": 0.9,
    "uncomfortable": 0.7,
    "unfortunate": 0.7,
    "unfortunately": 0.65,
    "unhappy": 0.8,
    "unhelpful": 0.8,
    "unreliable": 0.85,
    "unsafe": 0.85,
    "upset": 0.75,
    "useless": 0.9,
    "vulnerable": 0.75,
    "wait": 0.4,
    "waiting": 0.45,
    "warm": 0.45,
    "waste": 0.85,
    "weak": 0.7,
    "worse": 0.8,
    "worst": 0.95,
    "worried": 0.7,
    "worry": 0.65,
    "worthless": 0.9,
    "wrong": 0.7,
}

# Multi-word phrases checked before single-token scoring
PHRASE_WEIGHTS: dict[str, float] = {
    "all day": 0.65,
    "battery drains": -0.85,
    "customer support": 0.0,  # neutral context phrase
    "delivery delay": -0.8,
    "delivery delays": -0.85,
    "does not last": -0.8,
    "did not respond": -0.8,
    "do not recommend": -0.9,
    "don't recommend": -0.9,
    "gets warm": -0.55,
    "gets slightly warm": -0.45,
    "great overall": 0.8,
    "high price": -0.6,
    "higher than expected": -0.55,
    "highly recommend": 0.95,
    "long lasting": 0.75,
    "never again": -0.85,
    "no response": -0.8,
    "not good": -0.75,
    "not great": -0.65,
    "not worth": -0.8,
    "on time": 0.7,
    "poor support": -0.85,
    "price is too high": -0.75,
    "resolved my issue": 0.85,
    "room for improvement": -0.45,
    "too expensive": -0.75,
    "too high": -0.65,
    "too long": -0.7,
    "took too long": -0.8,
    "took two days": -0.45,
    "value for money": 0.8,
    "very fast": 0.8,
    "waste of money": -0.95,
    "waste of time": -0.9,
    "well worth": 0.8,
    "worked great": 0.85,
    "works great": 0.85,
}

NEGATIONS = {
    "not",
    "never",
    "no",
    "none",
    "neither",
    "nor",
    "hardly",
    "barely",
    "scarcely",
    "without",
    "don't",
    "dont",
    "doesn't",
    "doesnt",
    "didn't",
    "didnt",
    "isn't",
    "isnt",
    "aren't",
    "arent",
    "wasn't",
    "wasnt",
    "weren't",
    "werent",
    "won't",
    "wont",
    "can't",
    "cant",
    "cannot",
    "couldn't",
    "couldnt",
    "shouldn't",
    "shouldnt",
    "wouldn't",
    "wouldnt",
}

INTENSIFIERS: dict[str, float] = {
    "absolutely": 1.35,
    "completely": 1.3,
    "deeply": 1.25,
    "extremely": 1.4,
    "genuinely": 1.25,
    "highly": 1.3,
    "incredibly": 1.35,
    "really": 1.25,
    "seriously": 1.25,
    "so": 1.2,
    "super": 1.3,
    "terribly": 1.35,
    "totally": 1.3,
    "truly": 1.25,
    "very": 1.25,
}

DIMINISHERS: dict[str, float] = {
    "barely": 0.55,
    "fairly": 0.75,
    "kinda": 0.7,
    "little": 0.65,
    "mildly": 0.65,
    "quite": 0.9,
    "slightly": 0.6,
    "somewhat": 0.65,
}

CONTRAST_CONJUNCTIONS = {
    "however",
    "but",
    "although",
    "though",
    "yet",
    "whereas",
    "while",
    "except",
    "despite",
    "nevertheless",
    "unfortunately",
}

EMOJI_SENTIMENT: dict[str, tuple[float, str]] = {
    "😊": (0.8, "Happy"),
    "😄": (0.85, "Happy"),
    "😁": (0.85, "Happy"),
    "🙂": (0.55, "Happy"),
    "😍": (0.9, "Excited"),
    "🤩": (0.95, "Excited"),
    "🔥": (0.85, "Excited"),
    "🚀": (0.85, "Excited"),
    "🎉": (0.85, "Excited"),
    "👍": (0.75, "Happy"),
    "❤️": (0.9, "Happy"),
    "💯": (0.85, "Excited"),
    "👏": (0.8, "Happy"),
    "😠": (-0.85, "Angry"),
    "😡": (-0.95, "Angry"),
    "🤬": (-0.95, "Angry"),
    "👎": (-0.8, "Angry"),
    "💔": (-0.85, "Sad"),
    "😢": (-0.8, "Sad"),
    "😭": (-0.85, "Sad"),
    "😟": (-0.7, "Sad"),
    "😞": (-0.8, "Sad"),
    "😔": (-0.75, "Sad"),
    "😨": (-0.75, "Fear"),
    "😰": (-0.75, "Fear"),
    "😱": (-0.8, "Fear"),
    "😐": (0.0, "Other"),
}

EMOTION_LEXICON: dict[str, set[str]] = {
    "Happy": {
        "happy", "glad", "pleased", "satisfied", "enjoy", "enjoyed", "enjoyable",
        "love", "loved", "lovely", "good", "nice", "pleasant", "wonderful",
        "friendly", "helpful", "resolved", "thank", "thanks", "delighted",
        "beautiful", "smooth", "clean", "comfortable", "great",
    },
    "Excited": {
        "excited", "exciting", "amazing", "awesome", "incredible", "impressed",
        "impressive", "fantastic", "thrilled", "stunning", "brilliant", "superb",
        "outstanding", "exceptional", "wow", "launch", "breakthrough", "marvelous",
        "flawless", "stellar",
    },
    "Angry": {
        "angry", "furious", "annoyed", "annoying", "frustrated", "frustrating",
        "terrible", "horrible", "worst", "unacceptable", "garbage", "trash",
        "scam", "rude", "incompetent", "useless", "sucks", "hate", "hated",
        "pathetic", "awful", "ridiculous", "poor", "broken", "overpriced",
    },
    "Sad": {
        "sad", "disappointed", "disappointing", "disappointment", "unfortunate",
        "unfortunately", "sorry", "regret", "hurt", "miss", "missing", "unhappy",
        "drain", "drains", "delay", "delayed", "delays", "ruined", "lost",
        "mediocre", "down",
    },
    "Fear": {
        "fear", "afraid", "scared", "worried", "worry", "concerned", "concern",
        "anxious", "risk", "risky", "unsafe", "danger", "dangerous", "vulnerable",
        "breach", "threat", "warning", "crash", "crashes", "crashing", "error",
    },
}

EMOTION_META: dict[str, dict[str, str]] = {
    "Happy": {"emoji": "😊", "color": "#10b981"},
    "Angry": {"emoji": "😠", "color": "#ec4899"},
    "Excited": {"emoji": "🤩", "color": "#f59e0b"},
    "Sad": {"emoji": "😟", "color": "#0ea5e9"},
    "Fear": {"emoji": "😨", "color": "#a855f7"},
    "Other": {"emoji": "😐", "color": "#94a3b8"},
}

ASPECT_KEYWORDS: dict[str, set[str]] = {
    "Camera": {"camera", "photo", "photos", "picture", "pictures", "video", "lens", "zoom"},
    "Battery": {"battery", "charge", "charging", "charger", "power", "drain", "drains"},
    "Display": {"display", "screen", "brightness", "resolution", "oled", "amoled", "viewing"},
    "Performance": {"performance", "speed", "fast", "slow", "lag", "laggy", "smooth", "gaming", "warm", "heat", "workflow", "cpu"},
    "Price & Value": {"price", "pricing", "cost", "costly", "expensive", "overpriced", "cheap", "affordable", "competitive", "value", "money"},
    "Customer Support": {"support", "service", "staff", "agent", "helpdesk", "response", "respond", "helpful", "resolved", "rude"},
    "Delivery & Shipping": {"delivery", "shipping", "shipped", "package", "packaging", "arrived", "late", "delay", "delayed", "delays"},
    "Quality & Reliability": {"quality", "build", "durable", "reliable", "unreliable", "broken", "defect", "defective", "bug", "bugs", "crash", "crashes"},
    "Design & UX": {"design", "interface", "ui", "ux", "intuitive", "layout", "look", "sleek", "clean", "clunky", "easy", "confusing"},
}

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been", "being", "but", "by",
    "can", "could", "did", "do", "does", "doing", "done", "each", "even",
    "for", "from", "get", "gets", "getting", "got", "had", "has", "have",
    "having", "he", "her", "here", "hers", "him", "his", "how", "however",
    "i", "if", "in", "into", "is", "it", "its", "just", "like", "make", "made",
    "many", "may", "me", "more", "most", "much", "my", "no", "not", "now",
    "of", "on", "one", "only", "or", "other", "our", "out", "over", "overall",
    "really", "said", "same", "see", "she", "should", "since", "so", "some",
    "still", "such", "than", "that", "the", "their", "them", "then", "there",
    "these", "they", "this", "those", "though", "through", "to", "too", "up",
    "us", "use", "used", "using", "very", "was", "we", "were", "what", "when",
    "where", "which", "while", "who", "will", "with", "would", "you", "your",
    "also", "several", "recently", "tried", "purchased", "product", "phone",
    "smartphone", "category", "market", "people", "experience", "experiences",
}


def _tokenize_with_positions(text: str) -> list[str]:
    return re.findall(r"[a-zA-Z0-9']+", text.lower())


def _split_clauses(text: str) -> list[str]:
    """Split text into sentences and contrast-bearing clauses."""
    raw_sentences = re.split(r"(?<=[.!?])\s+|\n+", text.strip())
    clauses: list[str] = []
    contrast_pattern = re.compile(
        r"\b(?:" + "|".join(sorted(CONTRAST_CONJUNCTIONS)) + r")\b|,\s*(?=(?:but|however|yet|though|although)\b)",
        flags=re.IGNORECASE,
    )
    for sent in raw_sentences:
        sent = sent.strip()
        if not sent:
            continue
        parts = contrast_pattern.split(sent)
        for part in parts:
            cleaned = part.strip(" ,;:-")
            if cleaned:
                clauses.append(cleaned)
    return clauses if clauses else ([text.strip()] if text.strip() else [])


def _score_clause(clause: str) -> dict[str, Any]:
    """Compute positive/negative score, polarity, and emotion hits for a clause."""
    lowered = clause.lower()
    pos_total = 0.0
    neg_total = 0.0
    matched_terms: list[dict[str, Any]] = []
    emotion_hits: Counter[str] = Counter()

    # 1. Check multi-word phrases first and mask them to avoid double counting
    masked = lowered
    for phrase, weight in sorted(PHRASE_WEIGHTS.items(), key=lambda x: -len(x[0])):
        pattern = r"\b" + re.escape(phrase) + r"\b"
        matches = re.findall(pattern, masked)
        if matches:
            count = len(matches)
            if weight > 0:
                pos_total += weight * count
                matched_terms.append({"term": phrase, "sentiment": "POSITIVE", "score": round(weight, 2)})
            elif weight < 0:
                neg_total += abs(weight) * count
                matched_terms.append({"term": phrase, "sentiment": "NEGATIVE", "score": round(weight, 2)})
            masked = re.sub(pattern, " ", masked)

    # 2. Check emojis in the clause
    for ch in clause:
        if ch in EMOJI_SENTIMENT:
            val, emo = EMOJI_SENTIMENT[ch]
            if val > 0:
                pos_total += val
            elif val < 0:
                neg_total += abs(val)
            emotion_hits[emo] += 1.5

    # 3. Token-level scoring with negation and intensifier windows
    tokens = _tokenize_with_positions(masked)
    negation_window = 0
    multiplier = 1.0

    for tok in tokens:
        if tok in NEGATIONS:
            negation_window = 3
            continue

        if tok in INTENSIFIERS:
            multiplier = INTENSIFIERS[tok]
            continue

        if tok in DIMINISHERS:
            multiplier = DIMINISHERS[tok]
            continue

        base_pos = POSITIVE_WORDS.get(tok)
        base_neg = NEGATIVE_WORDS.get(tok)

        if base_pos is not None:
            weight = base_pos * multiplier
            if negation_window > 0:
                neg_total += weight * 0.85
                matched_terms.append({"term": f"not {tok}", "sentiment": "NEGATIVE", "score": round(-weight * 0.85, 2)})
                emotion_hits["Sad"] += 0.6
            else:
                pos_total += weight
                matched_terms.append({"term": tok, "sentiment": "POSITIVE", "score": round(weight, 2)})
                for emo, words in EMOTION_LEXICON.items():
                    if tok in words:
                        emotion_hits[emo] += weight
            negation_window = 0
            multiplier = 1.0
        elif base_neg is not None:
            weight = base_neg * multiplier
            if negation_window > 0:
                pos_total += weight * 0.65
                matched_terms.append({"term": f"not {tok}", "sentiment": "POSITIVE", "score": round(weight * 0.65, 2)})
                emotion_hits["Happy"] += 0.5
            else:
                neg_total += weight
                matched_terms.append({"term": tok, "sentiment": "NEGATIVE", "score": round(-weight, 2)})
                for emo, words in EMOTION_LEXICON.items():
                    if tok in words:
                        emotion_hits[emo] += weight
            negation_window = 0
            multiplier = 1.0
        else:
            if negation_window > 0:
                negation_window -= 1
            multiplier = 1.0

    # Exclamation emphasis boosts excitement/anger slightly
    exclamations = clause.count("!")
    if exclamations > 0:
        if pos_total > neg_total:
            pos_total *= 1.0 + min(0.2, 0.07 * exclamations)
            emotion_hits["Excited"] += 0.4 * min(exclamations, 3)
        elif neg_total > pos_total:
            neg_total *= 1.0 + min(0.2, 0.07 * exclamations)
            emotion_hits["Angry"] += 0.4 * min(exclamations, 3)

    return {
        "pos": pos_total,
        "neg": neg_total,
        "matched_terms": matched_terms,
        "emotion_hits": emotion_hits,
    }


def _classify_from_scores(pos_total: float, neg_total: float) -> tuple[str, float, float]:
    """Return (sentiment_label, polarity[-1..1], confidence[0..1])."""
    total_signal = pos_total + neg_total
    if total_signal < 0.25:
        return "NEUTRAL", 0.0, 0.68

    polarity = max(-1.0, min(1.0, (pos_total - neg_total) / max(total_signal, 1.0)))

    # Mixed detection: substantial positive AND substantial negative signals
    if pos_total >= 0.4 and neg_total >= 0.4:
        ratio = min(pos_total, neg_total) / max(pos_total, neg_total)
        if ratio >= 0.28:
            balance = 1.0 - abs(pos_total - neg_total) / total_signal
            confidence = round(min(0.96, 0.62 + 0.3 * balance), 2)
            return "MIXED", round(polarity, 3), confidence

    if pos_total > neg_total:
        dominance = (pos_total - neg_total) / max(total_signal, 1.0)
        confidence = round(min(0.98, 0.6 + 0.36 * dominance), 2)
        return "POSITIVE", round(polarity, 3), confidence

    if neg_total > pos_total:
        dominance = (neg_total - pos_total) / max(total_signal, 1.0)
        confidence = round(min(0.98, 0.6 + 0.36 * dominance), 2)
        return "NEGATIVE", round(polarity, 3), confidence

    return "NEUTRAL", 0.0, 0.65


def _build_emotion_distribution(emotion_hits: Counter[str], sentiment: str) -> tuple[list[dict[str, Any]], str]:
    """Normalize emotion hits into 6 percentages summing to 100."""
    raw: dict[str, float] = {
        "Happy": float(emotion_hits.get("Happy", 0.0)),
        "Angry": float(emotion_hits.get("Angry", 0.0)),
        "Excited": float(emotion_hits.get("Excited", 0.0)),
        "Sad": float(emotion_hits.get("Sad", 0.0)),
        "Fear": float(emotion_hits.get("Fear", 0.0)),
        "Other": float(emotion_hits.get("Other", 0.0)),
    }

    total_hits = sum(raw.values())
    if total_hits <= 0:
        if sentiment == "POSITIVE":
            raw["Happy"] = 60.0
            raw["Excited"] = 20.0
            raw["Other"] = 20.0
        elif sentiment == "NEGATIVE":
            raw["Angry"] = 45.0
            raw["Sad"] = 35.0
            raw["Other"] = 20.0
        elif sentiment == "MIXED":
            raw["Happy"] = 35.0
            raw["Sad"] = 30.0
            raw["Other"] = 35.0
        else:
            raw["Other"] = 100.0
    else:
        # Ensure neutral/explanatory text still accounts for "Other" baseline
        if sentiment in {"NEUTRAL", "MIXED"} and raw["Other"] == 0:
            raw["Other"] = max(0.35, total_hits * 0.25)
        elif raw["Other"] == 0:
            raw["Other"] = total_hits * 0.12

    grand_total = sum(raw.values())
    percentages: dict[str, int] = {}
    remainders: list[tuple[float, str]] = []
    allocated = 0
    for name, val in raw.items():
        exact = (val / grand_total) * 100.0
        whole = int(exact)
        percentages[name] = whole
        allocated += whole
        remainders.append((exact - whole, name))

    # Distribute rounding remainder so values always sum cleanly to 100
    remainders.sort(reverse=True)
    for idx in range(100 - allocated):
        _, name = remainders[idx % len(remainders)]
        percentages[name] += 1

    emotion_list = [
        {
            "label": name,
            "emoji": EMOTION_META[name]["emoji"],
            "value": percentages[name],
            "color": EMOTION_META[name]["color"],
        }
        for name in ["Happy", "Angry", "Excited", "Sad", "Fear", "Other"]
    ]

    # Dominant emotion prefers non-Other if available and >= 15%
    non_other = [e for e in emotion_list if e["label"] != "Other" and e["value"] >= 15]
    dominant = (
        max(non_other, key=lambda x: x["value"])["label"]
        if non_other
        else max(emotion_list, key=lambda x: x["value"])["label"]
    )
    return emotion_list, dominant


def _build_sentiment_breakdown(pos: float, neg: float, sentiment: str) -> dict[str, int]:
    total = pos + neg
    if total < 0.25:
        return {"positive": 10, "negative": 5, "neutral": 80, "mixed": 5}

    pos_pct = round((pos / total) * 85)
    neg_pct = round((neg / total) * 85)
    mixed_pct = 15 if sentiment == "MIXED" else 5
    neutral_pct = max(0, 100 - pos_pct - neg_pct - mixed_pct)

    # Normalize to exact 100
    diff = 100 - (pos_pct + neg_pct + neutral_pct + mixed_pct)
    if sentiment == "POSITIVE":
        pos_pct += diff
    elif sentiment == "NEGATIVE":
        neg_pct += diff
    elif sentiment == "MIXED":
        mixed_pct += diff
    else:
        neutral_pct += diff

    return {
        "positive": max(0, pos_pct),
        "negative": max(0, neg_pct),
        "neutral": max(0, neutral_pct),
        "mixed": max(0, mixed_pct),
    }


def _extract_aspects(text: str) -> list[dict[str, Any]]:
    """Extract aspect-level sentiment rows from text clauses."""
    clauses = _split_clauses(text)
    aspect_stats: dict[str, dict[str, Any]] = {}

    for clause in clauses:
        tokens = set(_tokenize_with_positions(clause))
        clause_score = _score_clause(clause)
        clause_sentiment, clause_polarity, _ = _classify_from_scores(
            clause_score["pos"], clause_score["neg"]
        )

        for aspect_name, keywords in ASPECT_KEYWORDS.items():
            if tokens & keywords:
                entry = aspect_stats.setdefault(
                    aspect_name,
                    {
                        "aspect": aspect_name,
                        "mentions": 0,
                        "positive": 0,
                        "negative": 0,
                        "neutral": 0,
                        "polarity_sum": 0.0,
                        "examples": [],
                    },
                )
                entry["mentions"] += 1
                entry["polarity_sum"] += clause_polarity
                if clause_sentiment == "POSITIVE":
                    entry["positive"] += 1
                elif clause_sentiment == "NEGATIVE":
                    entry["negative"] += 1
                else:
                    entry["neutral"] += 1
                if len(entry["examples"]) < 2:
                    entry["examples"].append(clause[:140])

    results: list[dict[str, Any]] = []
    for entry in aspect_stats.values():
        avg_pol = round(entry["polarity_sum"] / max(entry["mentions"], 1), 2)
        if entry["positive"] > 0 and entry["negative"] > 0:
            aspect_sentiment = "MIXED"
        elif avg_pol >= 0.15:
            aspect_sentiment = "POSITIVE"
        elif avg_pol <= -0.15:
            aspect_sentiment = "NEGATIVE"
        else:
            aspect_sentiment = "NEUTRAL"

        results.append(
            {
                "aspect": entry["aspect"],
                "mentions": entry["mentions"],
                "positive": entry["positive"],
                "negative": entry["negative"],
                "neutral": entry["neutral"],
                "sentiment": aspect_sentiment,
                "score": avg_pol,
                "examples": entry["examples"],
            }
        )

    results.sort(key=lambda item: (-item["mentions"], -abs(item["score"])))
    return results


def _extract_keywords(text: str, matched_terms: list[dict[str, Any]], limit: int = 8) -> list[dict[str, Any]]:
    """Extract top sentiment-bearing terms and topic keywords."""
    seen: set[str] = set()
    keywords: list[dict[str, Any]] = []

    for term_info in matched_terms:
        term = term_info["term"]
        if term not in seen:
            seen.add(term)
            keywords.append(term_info)
        if len(keywords) >= limit:
            return keywords

    tokens = [
        tok for tok in _tokenize_with_positions(text)
        if len(tok) >= 4 and tok not in STOPWORDS
    ]
    counts = Counter(tokens)
    for word, _ in counts.most_common(limit):
        if word not in seen:
            seen.add(word)
            keywords.append({"term": word, "sentiment": "NEUTRAL", "score": 0.0})
        if len(keywords) >= limit:
            break

    return keywords


def _build_opinion_xray(text: str) -> list[dict[str, Any]]:
    """Produce sentence/clause-level Opinion X-Ray highlights."""
    clauses = _split_clauses(text)
    xray: list[dict[str, Any]] = []
    for idx, clause in enumerate(clauses):
        scored = _score_clause(clause)
        sentiment, polarity, confidence = _classify_from_scores(scored["pos"], scored["neg"])
        emotions, dominant = _build_emotion_distribution(scored["emotion_hits"], sentiment)
        xray.append(
            {
                "index": idx + 1,
                "text": clause,
                "sentiment": sentiment,
                "polarity": polarity,
                "confidence": confidence,
                "dominant_emotion": dominant,
                "signals": [t["term"] for t in scored["matched_terms"][:4]],
            }
        )
    return xray


def _generate_title(text: str, mode: str, provided_title: str | None = None) -> str:
    if provided_title and provided_title.strip():
        return provided_title.strip()[:120]

    clean = re.sub(r"\s+", " ", text).strip()
    if mode == "multiple_comments":
        lines = [line.strip() for line in text.splitlines() if line.strip()]
        return f"Batch Feedback ({len(lines)} comments)" if lines else "Multiple Comments Analysis"

    words = clean.split(" ")
    snippet = " ".join(words[:7])
    if len(words) > 7:
        snippet += "..."
    return snippet[:90] or "Sentiment Analysis"


def _build_summary(
    mode: str,
    sentiment: str,
    dominant_emotion: str,
    aspects: list[dict[str, Any]],
    confidence: float,
    extra_note: str = "",
) -> str:
    conf_pct = round(confidence * 100)
    pos_aspects = [a["aspect"] for a in aspects if a["sentiment"] == "POSITIVE"]
    neg_aspects = [a["aspect"] for a in aspects if a["sentiment"] == "NEGATIVE"]

    parts: list[str] = []
    if sentiment == "MIXED":
        parts.append(
            f"Overall sentiment is MIXED ({conf_pct}% confidence) with balanced positive and critical feedback."
        )
    else:
        parts.append(
            f"Overall sentiment is {sentiment} ({conf_pct}% confidence), led by {dominant_emotion} emotion."
        )

    if pos_aspects:
        parts.append(f"Strengths highlighted: {', '.join(pos_aspects[:3])}.")
    if neg_aspects:
        parts.append(f"Areas of concern: {', '.join(neg_aspects[:3])}.")
    if extra_note:
        parts.append(extra_note)
    return " ".join(parts)


def analyze_single_post(
    content: str,
    title: str | None = None,
    source: str = "Manual Submission",
) -> dict[str, Any]:
    clauses = _split_clauses(content)
    total_pos = 0.0
    total_neg = 0.0
    all_terms: list[dict[str, Any]] = []
    emotion_hits: Counter[str] = Counter()

    for clause in clauses:
        scored = _score_clause(clause)
        total_pos += scored["pos"]
        total_neg += scored["neg"]
        all_terms.extend(scored["matched_terms"])
        emotion_hits.update(scored["emotion_hits"])

    sentiment, polarity, confidence = _classify_from_scores(total_pos, total_neg)
    emotions, dominant_emotion = _build_emotion_distribution(emotion_hits, sentiment)
    aspects = _extract_aspects(content)
    keywords = _extract_keywords(content, all_terms)
    opinion_xray = _build_opinion_xray(content)
    breakdown = _build_sentiment_breakdown(total_pos, total_neg, sentiment)
    summary = _build_summary("single_post", sentiment, dominant_emotion, aspects, confidence)

    return {
        "title": _generate_title(content, "single_post", title),
        "type": "single_post",
        "source": source,
        "content": content,
        "sentiment": sentiment,
        "polarity": polarity,
        "confidence": confidence,
        "sentiment_breakdown": breakdown,
        "emotions": emotions,
        "dominant_emotion": dominant_emotion,
        "aspects": aspects,
        "keywords": keywords,
        "opinion_xray": opinion_xray,
        "paragraphs": [],
        "comments": [],
        "summary": summary,
        "metrics": {
            "character_count": len(content),
            "word_count": len(_tokenize_with_positions(content)),
            "clause_count": len(clauses),
        },
    }


def analyze_long_post(
    content: str,
    title: str | None = None,
    source: str = "Manual Submission",
) -> dict[str, Any]:
    raw_paragraphs = [p.strip() for p in re.split(r"\n\s*\n+", content.strip()) if p.strip()]
    if len(raw_paragraphs) <= 1:
        # Fall back to single newlines if user did not separate paragraphs with blank lines
        raw_paragraphs = [p.strip() for p in content.strip().splitlines() if p.strip()]

    paragraphs_result: list[dict[str, Any]] = []
    total_pos = 0.0
    total_neg = 0.0
    all_terms: list[dict[str, Any]] = []
    emotion_hits: Counter[str] = Counter()

    for idx, para in enumerate(raw_paragraphs):
        clauses = _split_clauses(para)
        p_pos = 0.0
        p_neg = 0.0
        p_terms: list[dict[str, Any]] = []
        p_emotions: Counter[str] = Counter()

        for clause in clauses:
            scored = _score_clause(clause)
            p_pos += scored["pos"]
            p_neg += scored["neg"]
            p_terms.extend(scored["matched_terms"])
            p_emotions.update(scored["emotion_hits"])

        total_pos += p_pos
        total_neg += p_neg
        all_terms.extend(p_terms)
        emotion_hits.update(p_emotions)

        p_sentiment, p_polarity, p_conf = _classify_from_scores(p_pos, p_neg)
        _, p_dom_emo = _build_emotion_distribution(p_emotions, p_sentiment)

        paragraphs_result.append(
            {
                "index": idx + 1,
                "text": para,
                "sentiment": p_sentiment,
                "polarity": p_polarity,
                "confidence": p_conf,
                "dominant_emotion": p_dom_emo,
                "key_signals": [t["term"] for t in p_terms[:5]],
            }
        )

    sentiment, polarity, confidence = _classify_from_scores(total_pos, total_neg)
    # If paragraphs contain both distinct positive and negative paragraphs, ensure MIXED is surfaced
    para_sentiments = {p["sentiment"] for p in paragraphs_result}
    if "POSITIVE" in para_sentiments and "NEGATIVE" in para_sentiments and sentiment != "MIXED":
        if min(total_pos, total_neg) >= 0.4:
            sentiment = "MIXED"

    emotions, dominant_emotion = _build_emotion_distribution(emotion_hits, sentiment)
    aspects = _extract_aspects(content)
    keywords = _extract_keywords(content, all_terms)
    opinion_xray = _build_opinion_xray(content)
    breakdown = _build_sentiment_breakdown(total_pos, total_neg, sentiment)
    summary = _build_summary(
        "long_post",
        sentiment,
        dominant_emotion,
        aspects,
        confidence,
        extra_note=f"Analyzed across {len(paragraphs_result)} paragraph(s).",
    )

    return {
        "title": _generate_title(content, "long_post", title),
        "type": "long_post",
        "source": source,
        "content": content,
        "sentiment": sentiment,
        "polarity": polarity,
        "confidence": confidence,
        "sentiment_breakdown": breakdown,
        "emotions": emotions,
        "dominant_emotion": dominant_emotion,
        "aspects": aspects,
        "keywords": keywords,
        "opinion_xray": opinion_xray,
        "paragraphs": paragraphs_result,
        "comments": [],
        "summary": summary,
        "metrics": {
            "character_count": len(content),
            "word_count": len(_tokenize_with_positions(content)),
            "paragraph_count": len(paragraphs_result),
        },
    }


def parse_csv_or_text_comments(raw_content: str) -> list[str]:
    """Parse comments from either CSV format or newline-separated text."""
    stripped = raw_content.strip()
    if not stripped:
        return []

    lines = [line for line in stripped.splitlines() if line.strip()]
    if not lines:
        return []

    # Heuristic: treat as CSV if header matches known comment columns or multiple quoted/comma cells appear consistently
    preferred_headers = {
        "comment", "comments", "text", "tweet", "tweets", "review", "reviews",
        "content", "feedback", "message", "opinion", "body", "post",
    }

    try:
        reader = list(csv.reader(io.StringIO(stripped)))
    except csv.Error:
        reader = []

    if reader and len(reader[0]) > 1:
        header = [col.strip().lower() for col in reader[0]]
        target_col: int | None = None
        has_header = False

        for idx, col in enumerate(header):
            if col in preferred_headers:
                target_col = idx
                has_header = True
                break

        start_row = 1 if has_header else 0
        if target_col is None:
            # Pick the column with the greatest average string length
            num_cols = len(reader[0])
            best_col = 0
            best_avg = -1.0
            for c_idx in range(num_cols):
                vals = [len(row[c_idx].strip()) for row in reader[start_row:] if c_idx < len(row)]
                avg = sum(vals) / max(len(vals), 1)
                if avg > best_avg:
                    best_avg = avg
                    best_col = c_idx
            target_col = best_col

        extracted = [
            row[target_col].strip()
            for row in reader[start_row:]
            if target_col < len(row) and row[target_col].strip()
        ]
        if extracted:
            return extracted

    # Single-column CSV with header check
    if len(lines) > 1 and lines[0].strip().strip('"').lower() in preferred_headers:
        return [line.strip().strip('"') for line in lines[1:] if line.strip().strip('"')]

    return [line.strip() for line in lines if line.strip()]


def analyze_multiple_comments(
    comments: list[str],
    raw_content: str | None = None,
    title: str | None = None,
    source: str = "Manual Submission",
) -> dict[str, Any]:
    cleaned_comments = [c.strip() for c in comments if c and c.strip()]
    if not cleaned_comments:
        raise ValueError("At least one non-empty comment is required.")

    per_comment: list[dict[str, Any]] = []
    counts = Counter({"POSITIVE": 0, "NEGATIVE": 0, "NEUTRAL": 0, "MIXED": 0})
    total_pos = 0.0
    total_neg = 0.0
    all_terms: list[dict[str, Any]] = []
    emotion_hits: Counter[str] = Counter()

    for idx, comment_text in enumerate(cleaned_comments):
        clauses = _split_clauses(comment_text)
        c_pos = 0.0
        c_neg = 0.0
        c_terms: list[dict[str, Any]] = []
        c_emotions: Counter[str] = Counter()

        for clause in clauses:
            scored = _score_clause(clause)
            c_pos += scored["pos"]
            c_neg += scored["neg"]
            c_terms.extend(scored["matched_terms"])
            c_emotions.update(scored["emotion_hits"])

        total_pos += c_pos
        total_neg += c_neg
        all_terms.extend(c_terms)
        emotion_hits.update(c_emotions)

        c_sentiment, c_polarity, c_conf = _classify_from_scores(c_pos, c_neg)
        _, c_dom_emo = _build_emotion_distribution(c_emotions, c_sentiment)
        counts[c_sentiment] += 1

        per_comment.append(
            {
                "index": idx + 1,
                "text": comment_text,
                "sentiment": c_sentiment,
                "polarity": c_polarity,
                "confidence": c_conf,
                "dominant_emotion": c_dom_emo,
                "keywords": [t["term"] for t in c_terms[:4]],
            }
        )

    total_comments = len(per_comment)
    pos_pct = round((counts["POSITIVE"] / total_comments) * 100)
    neg_pct = round((counts["NEGATIVE"] / total_comments) * 100)
    neu_pct = round((counts["NEUTRAL"] / total_comments) * 100)
    mix_pct = max(0, 100 - pos_pct - neg_pct - neu_pct)

    # Overall batch sentiment
    if counts["POSITIVE"] > 0 and counts["NEGATIVE"] > 0 and abs(pos_pct - neg_pct) <= 20:
        overall_sentiment = "MIXED"
    else:
        overall_sentiment = max(
            ["POSITIVE", "NEGATIVE", "MIXED", "NEUTRAL"],
            key=lambda s: counts[s],
        )

    avg_polarity = round(sum(c["polarity"] for c in per_comment) / total_comments, 3)
    avg_confidence = round(sum(c["confidence"] for c in per_comment) / total_comments, 2)
    emotions, dominant_emotion = _build_emotion_distribution(emotion_hits, overall_sentiment)

    combined_text = "\n".join(cleaned_comments)
    aspects = _extract_aspects(combined_text)
    keywords = _extract_keywords(combined_text, all_terms)

    summary = _build_summary(
        "multiple_comments",
        overall_sentiment,
        dominant_emotion,
        aspects,
        avg_confidence,
        extra_note=(
            f"Processed {total_comments} comments: "
            f"{pos_pct}% positive, {neg_pct}% negative, {mix_pct}% mixed, {neu_pct}% neutral."
        ),
    )

    stored_content = raw_content.strip() if raw_content and raw_content.strip() else combined_text

    return {
        "title": _generate_title(stored_content, "multiple_comments", title),
        "type": "multiple_comments",
        "source": source,
        "content": stored_content,
        "sentiment": overall_sentiment,
        "polarity": avg_polarity,
        "confidence": avg_confidence,
        "sentiment_breakdown": {
            "positive": pos_pct,
            "negative": neg_pct,
            "neutral": neu_pct,
            "mixed": mix_pct,
        },
        "emotions": emotions,
        "dominant_emotion": dominant_emotion,
        "aspects": aspects,
        "keywords": keywords,
        "opinion_xray": [],
        "paragraphs": [],
        "comments": per_comment,
        "summary": summary,
        "metrics": {
            "total_comments": total_comments,
            "positive_count": counts["POSITIVE"],
            "negative_count": counts["NEGATIVE"],
            "neutral_count": counts["NEUTRAL"],
            "mixed_count": counts["MIXED"],
            "character_count": len(stored_content),
        },
    }
