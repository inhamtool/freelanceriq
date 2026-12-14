"""Local, explainable profile checks. No market assumptions or generated credentials."""

import re
import unicodedata


def clean_overview(text):
    """Normalize stylized lettering and collapse an exact repeated multi-line ending."""
    text = unicodedata.normalize("NFKC", text or "").strip()
    lines = text.splitlines()
    keys = [line.strip() for line in lines]
    for size in range(min(len(lines) // 2, 120), 1, -1):
        if keys[-size:] == keys[-2*size:-size] and len("".join(keys[-size:])) >= 30:
            return "\n".join(lines[:-size]).rstrip(), True
    return text, False


def _mentions(text, term):
    return bool(re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", text, re.I))


def _detail(row):
    if isinstance(row, str):
        return row
    return " ".join(str(row.get(k) or "") for k in ("description", "text", "summary", "feedbackDescription")).strip()


def _label(row):
    if isinstance(row, str):
        return row.splitlines()[0][:80]
    return str(row.get("title") or row.get("name") or row.get("role") or "")[:80]


def profile_checks(evidence, linkedin=False):
    """A section score is the fraction of its checks passed. Missing sections have no score."""
    headline = evidence["headline"]
    overview = evidence["overview"]
    skills = evidence["skills"]
    projects = evidence.get("portfolio", [])
    history = evidence.get("work_history", [])
    sections, actions, strengths = {}, [], []
    section_name = "About" if linkedin else "overview"

    def assess(key, fact, checks, action, target):
        passed = [label for label, ok in checks if ok]
        missed = [label for label, ok in checks if not ok]
        score = round(100 * len(passed) / len(checks))
        reason = f"{fact} Passed {len(passed)} of {len(checks)} checks."
        if missed:
            reason += " Review " + ", ".join(missed) + "."
            actions.append({"action": action, "current": fact, "target": target,
                            "justification": "This addresses " + ", ".join(missed) + ".",
                            "impact": "High" if score <= 50 else "Medium"})
        if score >= 75:
            strengths.append(fact)
        sections[key] = {"score": score, "reason": reason, "passed": passed, "missed": missed}

    if headline:
        terms = [s for s in skills if _mentions(headline, s)]
        checks = [("at least three words", len(headline.split()) >= 3),
                  ("concise length", len(headline) <= (220 if linkedin else 70)),
                  ("clean spacing", not re.search(r"\s[,;]|[,;]\S| {2}", headline)),
                  ("focused wording", headline.count(",") <= 2)]
        if skills:
            checks.append(("a listed skill in the headline", bool(terms)))
        assess("headline", f"{len(headline)} characters. " + (f"Includes {', '.join(terms[:3])}." if terms else "No exact skill match."),
               checks, "Focus the headline on one service",
               f"Lead with {headline.split('|')[0].strip()[:60]} and one relevant specialty.")
    if overview:
        words = overview.split()
        intro = overview.split("\n")[0]
        checks = [("a short opening paragraph", len(intro.split()) <= 60),
                  ("a clear next step", bool(re.search(r"\b(contact|message|send|reach out|connect|let.s|discuss|schedule|email)\b", overview, re.I))),
                  ("scannable paragraphs", len(overview.splitlines()) >= 2),
                  ("a focused length of 60–350 words", 60 <= len(words) <= 350),
                  ("a single closing section", not evidence.get("duplicate_ending"))]
        if skills:
            checks.append(("a listed skill in the first 75 words", any(_mentions(" ".join(words[:75]), s) for s in skills)))
        fact = f"The {section_name} has {len(words)} words after cleanup."
        if evidence.get("duplicate_ending"):
            fact += " The captured ending repeats."
        assess("about" if linkedin else "overview", fact, checks, f"Edit the {section_name} for a quick first read",
               ("Remove the repeated ending. " if evidence.get("duplicate_ending") else "") +
               "Open with the problem you solve, show one example and end with a specific invitation.")
    if skills:
        supporting_copy = " ".join([headline, overview, *(_detail(row) for row in projects + history)])
        supported = [s for s in skills if _mentions(supporting_copy, s)]
        checks = [("at least five distinct tags", len({s.casefold() for s in skills}) >= 5)]
        if supporting_copy.strip():
            checks.extend([("examples for at least half the tags", len(supported) * 2 >= len(skills)),
                           ("support for the first tag", skills[0] in supported)])
        fact = f"{len(skills)} skills listed. {len(supported)} also appear by name in the captured copy."
        example = next((s for s in skills if s not in supported), skills[0])
        assess("skills", fact, checks, "Connect skills to deliverables",
               f"Show how you used {example} in a specific project or move a better supported tag first.")
    for key, rows, noun in [("portfolio", projects, "projects"),
                            ("experience" if linkedin else "work_history", history, "roles" if linkedin else "contracts")]:
        if not rows:
            continue
        described = sum(len(_detail(row).split()) >= 12 for row in rows)
        named = sum(bool(_label(row)) for row in rows)
        sample = next((row for row in rows if len(_detail(row).split()) < 12), rows[0])
        checks = [("titles on every entry", named == len(rows)),
                  ("at least 12 words of detail per entry", described == len(rows)),
                  ("a description on at least one entry", any(_detail(row) for row in rows))]
        if skills:
            checks.append(("a listed skill in the details", any(_mentions(_detail(r), s) for r in rows for s in skills)))
        assess(key, f"Reviewed {len(rows)} {noun if len(rows) != 1 else noun[:-1]}. Found at least 12 words of detail in {described}.", checks,
               "Make project evidence specific" if key == "portfolio" else "Show an example from your work",
               f"Explain your role, delivery and a verified outcome for “{_label(sample) or noun}”.")
    actions.sort(key=lambda a: a["impact"] != "High")
    for rank, action in enumerate(actions, 1):
        action["rank"] = rank
    return sections, strengths, actions


def portfolio_review(evidence):
    """Show how a buyer could verify the skills from each captured project."""
    reviews = []
    for row in evidence["portfolio"]:
        fields = row if isinstance(row, dict) else {}
        title = _label(row)
        description = _detail(row)
        text = " ".join([title, description, fields.get("role", ""), *fields.get("skills", [])])
        skills = [skill for skill in evidence["skills"] if _mentions(text, skill)]
        if not description or len(description.split()) < 12:
            tip = "Describe the original problem and the specific deliverable a buyer can inspect."
        elif not skills:
            tip = "Name the skill you used to produce this deliverable if it matches one of your profile tags."
        elif not fields.get("role"):
            tip = f"Clarify which part you delivered with {skills[0]} and what the client contributed."
        else:
            tip = f"Show how {skills[0]} shaped the result. Link a sample or include a verified before-and-after example."
        reviews.append({"title": title or f"Project {len(reviews) + 1}", "skills": skills, "tip": tip})
    return reviews


def linkedin_review(profile):
    sections, strengths, actions = profile_checks({
        "headline": profile.get("headline") or "", "overview": profile.get("summary") or "",
        "skills": [s for s in profile.get("skills", []) if isinstance(s, str) and s],
        "work_history": profile.get("experience", [])[:10],
    }, linkedin=True)
    return {"mode": "local", "score_breakdown": {k: item["score"] for k, item in sections.items()},
            "criteria": sections, "strengths": strengths, "recommendations": actions}


def suggested_tags(evidence):
    """Use captured project tags and explicit tool mentions as candidates."""
    candidates = []
    for row in evidence["portfolio"]:
        if isinstance(row, dict):
            for name in row.get("skills", []):
                candidates.append({"name": name, "reason": f"Listed on the portfolio project “{_label(row)}”."})
    tools = ("FastAPI", "LlamaIndex", "Weaviate", "Ollama", "Chroma", "CrewAI", "vLLM",
             "LangChain", "Pinecone", "Python", "React", "Node.js", "TypeScript", "SQL", "PostgreSQL",
             "Figma", "Adobe Illustrator", "Adobe Photoshop", "WordPress", "Shopify", "Webflow",
             "Google Analytics", "Excel", "Power BI", "Docker", "AWS", "TensorFlow", "PyTorch")
    for name in tools:
        if _mentions(evidence["overview"], name):
            candidates.append({"name": name, "reason": f"Your overview mentions {name}. Link it to a deliverable before adding it."})
    return candidates


def copy_edits(evidence):
    headline = re.sub(r"\s*,\s*", ", ", evidence["headline"])
    parts = [s.strip() for s in headline.split("|")]
    if len(parts) > 1 and headline.count(",") > 2:
        headline = " | ".join([parts[0], ", ".join(parts[1].split(",")[:2])])
    paragraphs = [p.strip() for p in evidence["overview"].splitlines() if p.strip()]
    opening = next((p for p in paragraphs[:3] if len(p.split()) >= 8), "")
    # Quote the original service sentence where possible. Never invent a result.
    sentences = re.split(r"(?<=[.!?])\s+", opening)
    lead = next((s for s in sentences if re.match(r"I (build|help|design|create|develop|deliver|specialize)\b", s, re.I)), "")
    return {"headline": headline if headline != evidence["headline"] else "",
            "overview": lead if lead and lead != opening else ""}
