"""Group pre-aggregated library rows without mixing identically named subskills across categories."""


def summarize_library(rows):
    groups = {}
    total = subskills = 0
    for row in rows:
        name = row["main_skill"]
        category = groups.setdefault(name, {"name": name or "Uncategorized", "count": 0, "subskills": []})
        category["count"] += row["size"]
        category["subskills"].append({
            "name": row["subskill"] or "No subcategory",
            "count": row["size"],
            "example": row["example"],
        })
        total += row["size"]
        if name and row["subskill"]:
            subskills += 1

    # Missing labels stay visible in the chart without inflating the taxonomy totals.
    uncategorized = groups.pop(None, None)
    categories = sorted(groups.values(), key=lambda group: (-group["count"], group["name"]))
    if uncategorized:
        categories.append(uncategorized)
    return {
        "total": total,
        "category_count": len(groups),
        "subskill_count": subskills,
        "uncategorized_count": uncategorized["count"] if uncategorized else 0,
        "categories": categories,
    }
