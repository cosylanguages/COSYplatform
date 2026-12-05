#!/usr/bin/env python3
"""Align spoken English curricula to the delivered roadmaps.

The roadmaps are the delivered syllabus: every entry has a lesson file and a
title. The older curricula described a different, partly unbuilt syllabus, so
the audit reported two syllabi. This script rewrites each spoken curriculum
from its roadmap, preserving metadata for lessons whose title or slug matches
an old curriculum entry and archiving the old file under curriculums/_archive.
"""
import json
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LEVELS = ["A1", "B1", "B2", "C1"]
WRITE = "--write" in sys.argv


def normalize(value):
    return re.sub(r"[^a-z0-9]+", " ", str(value or "").lower()).strip()


def slugify(value):
    text = str(value or "").lower().replace("&", " and ")
    return re.sub(r"^-+|-+$", "", re.sub(r"[^a-z0-9]+", "-", text)) or "lesson"


def old_lesson_maps(curriculum):
    by_title, by_slug = {}, {}
    for unit in curriculum.get("units", []):
        for lesson in unit.get("lessons", []):
            by_title.setdefault(normalize(lesson.get("title")), lesson)
            by_slug.setdefault(slugify(lesson.get("title")), lesson)
            if lesson.get("slug"):
                by_slug.setdefault(lesson["slug"], lesson)
    return by_title, by_slug


def lesson_metadata(entry):
    """Read the delivered deck for the fields a curriculum can carry."""
    path = entry.get("lessonFile")
    if not path:
        return {}
    file = ROOT / path
    if not file.exists() or file.suffix != ".json":
        return {}
    data = json.loads(file.read_text(encoding="utf-8"))
    meta = {}
    if data.get("canDo"):
        meta["teacher_notes"] = f'cando: "{data["canDo"]}"'
    if data.get("objectives"):
        meta["objectives"] = data["objectives"]
    if data.get("defaultDuration"):
        meta["duration_minutes"] = data["defaultDuration"]
    return meta


def build_curriculum(level, roadmap, old):
    by_title, by_slug = old_lesson_maps(old)
    groups = []
    for entry in roadmap.get("sequence", []):
        unit_name = entry.get("unit") or entry.get("module") or "Course"
        if not groups or groups[-1][0] != unit_name:
            groups.append((unit_name, []))
        groups[-1][1].append(entry)

    units = []
    reused = 0
    for unit_number, (unit_name, entries) in enumerate(groups, 1):
        lessons = []
        for lesson_number, entry in enumerate(entries, 1):
            title = entry.get("title") or entry.get("id") or "Lesson"
            source = by_title.get(normalize(title)) or by_slug.get(slugify(title))
            if source:
                lesson = json.loads(json.dumps(source))
                reused += 1
            else:
                lesson = lesson_metadata(entry)
            lesson["lesson"] = lesson_number
            lesson["title"] = title
            lesson["type"] = entry.get("type") or lesson.get("type") or "spoken"
            duration = entry.get("duration_minutes") or lesson.get("duration_minutes")
            if duration:
                lesson["duration_minutes"] = duration
            if entry.get("speaking_percent") is not None:
                lesson["speaking_percent"] = entry["speaking_percent"]
            lessons.append(lesson)
        units.append({"unit": unit_number, "title": unit_name, "lessons": lessons})

    return {
        "language": old.get("language", "en"),
        "course_type": old.get("course_type", "spoken"),
        "level": level,
        "units": units,
        "totalLessons": sum(len(unit["lessons"]) for unit in units),
    }, reused


def main():
    total_reused = 0
    for level in LEVELS:
        curriculum_path = ROOT / "curriculums" / "en" / "spoken" / f"{level}.json"
        roadmap_path = ROOT / "roadmaps" / f"spoken-en-{level.lower()}.json"
        legacy_path = ROOT / "curriculums" / "_archive" / "en" / "spoken" / f"{level}.json"

        old = json.loads(curriculum_path.read_text(encoding="utf-8"))
        roadmap = json.loads(roadmap_path.read_text(encoding="utf-8"))
        new, reused = build_curriculum(level, roadmap, old)
        total_reused += reused
        print(
            f"{level}: roadmap {len(roadmap.get('sequence', []))}, "
            f"old curriculum {sum(len(u.get('lessons', [])) for u in old.get('units', []))}, "
            f"new curriculum {new['totalLessons']}, reused metadata {reused}"
        )
        if not WRITE:
            continue

        legacy_path.parent.mkdir(parents=True, exist_ok=True)
        if not legacy_path.exists():
            shutil.copy2(curriculum_path, legacy_path)
        curriculum_path.write_text(
            json.dumps(new, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )
        print(f"  wrote {curriculum_path.relative_to(ROOT)}")
    print(f"Total reused lesson records: {total_reused}")
    if not WRITE:
        print("Dry run. Add --write to rewrite the curricula.")


if __name__ == "__main__":
    main()
