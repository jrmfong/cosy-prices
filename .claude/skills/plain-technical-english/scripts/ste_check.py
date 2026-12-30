#!/usr/bin/env python3
"""Find common plain-technical-English problems in a text (an aid only: it does not check the STE dictionary).

  ste_check.py FILE [--mode procedure|description]
  ste_check.py - < text.txt

Reports long sentences (20 words in procedures, 25 in descriptions), paragraphs of more than six
sentences, "-ing" forms, possible passive verbs, contractions, and words that often have a simpler
alternative. Code blocks, inline code, URLs and Markdown tables are skipped.
"""
import argparse, re, sys

LIMITS = {"procedure": 20, "description": 25}
MAX_SENTENCES = 6
# words ending in -ing that are not verb forms (or are commonly accepted)
ING_OK = {"during", "something", "nothing", "anything", "everything", "thing", "things", "string", "strings",
          "ring", "rings", "spring", "springs", "king", "bring", "sing", "wing", "wings", "ceiling", "morning",
          "evening", "opening", "openings", "building", "buildings", "warning", "warnings", "heading",
          "headings", "setting", "settings", "remaining", "following", "missing", "existing", "pending",
          "padding", "spacing", "logging", "mapping", "routing", "bearing", "bearings", "housing", "fitting",
          "fittings", "coupling", "wiring", "tubing", "timing", "lighting", "seating", "rating", "ratings"}
SIMPLER = {"utilize": "use", "utilise": "use", "commence": "start", "initiate": "start", "begin": "start",
           "terminate": "stop", "accomplish": "do", "perform": "do", "ensure": "make sure",
           "prior to": "before", "subsequent to": "after", "in order to": "to", "in the event that": "if",
           "numerous": "many", "sufficient": "enough", "additional": "more",
           "assist": "help", "obtain": "get", "require": "need", "via": "through", "e.g.": "for example",
           "i.e.": "that is", "etc.": "(give the full list)"}
BE = r"(?:is|are|was|were|be|been|being)"
PASSIVE = re.compile(rf"\b{BE}\s+(?:\w+ly\s+)?(\w+(?:ed|en)|done|made|set|put|sent|kept|held|built|found|given|"
                     rf"known|shown|taken|seen|written|run|cut|read|left|lost)\b", re.I)
CONTRACTION = re.compile(r"\b\w+(?:n't|'re|'ll|'ve|'d|'m)\b|\b(?:it|that|there|what|here)'s\b", re.I)


def clean(text):
    text = re.sub(r"```.*?```", " ", text, flags=re.S)           # code blocks
    text = re.sub(r"`[^`\n]*`", "CODE", text)                     # inline code counts as one word
    text = re.sub(r"https?://\S+", "URL", text)
    text = re.sub(r"^\s*\|.*\|\s*$", "", text, flags=re.M)        # Markdown tables
    text = re.sub(r"^\s*(?:#+|[-*+]|\d+[.)])\s+", "\n\n", text, flags=re.M)   # each heading or list item on its own
    return text


def sentences(par):
    par = re.sub(r"\b(e\.g|i\.e|etc|vs|approx|No|Fig)\.", lambda m: m.group(1) + "<dot>", par)
    parts = re.split(r"(?<=[.!?:;])\s+(?=[A-Z0-9\"'(])", par.strip())
    return [p.replace("<dot>", ".").strip() for p in parts if p.strip()]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file")
    ap.add_argument("--mode", choices=LIMITS, default="description")
    a = ap.parse_args()
    raw = sys.stdin.read() if a.file == "-" else open(a.file, encoding="utf-8").read()
    limit, findings, total = LIMITS[a.mode], 0, 0
    for pn, par in enumerate(re.split(r"\n\s*\n", clean(raw)), 1):
        par = " ".join(par.split())
        if not par:
            continue
        sents = sentences(par)
        total += len(sents)
        if len(sents) > MAX_SENTENCES:
            findings += 1
            print(f"paragraph {pn}: {len(sents)} sentences (more than {MAX_SENTENCES}): {par[:70]}...")
        for s in sents:
            words = re.findall(r"[\w'’-]+", s)
            notes = []
            if len(words) > limit:
                notes.append(f"{len(words)} words (more than {limit})")
            ing = sorted({w for w in words if w.lower().endswith("ing") and len(w) > 4 and w.lower() not in ING_OK})
            if ing:
                notes.append("-ing: " + ", ".join(ing))
            pas = [m.group(0) for m in PASSIVE.finditer(s)]
            if pas:
                notes.append("passive?: " + ", ".join(pas))
            con = CONTRACTION.findall(s)
            if con:
                notes.append("contraction: " + ", ".join(con))
            low = " " + s.lower() + " "
            simp = [f"{w} -> {r}" if r else f"{w} (use the exact value, or 'approximately' only for numbers)"
                    for w, r in SIMPLER.items() if re.search(rf"(?<![\w-]){re.escape(w)}(?![\w-])", low)]
            if simp:
                notes.append("simpler word: " + "; ".join(simp))
            if notes:
                findings += 1
                print(f"paragraph {pn}: {s[:90]}{'...' if len(s) > 90 else ''}\n    " + "\n    ".join(notes))
    print(f"\n{total} sentences checked ({a.mode} mode, limit {limit} words); {findings} with findings.")


if __name__ == "__main__":
    main()
