"""Validate final PDF content and render every page for manual visual review."""

import hashlib
import json
import shutil
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pdfplumber
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads(Path(__file__).with_name("resume-content.json").read_text(encoding="utf-8"))
OUTPUT = ROOT.parent / "portfolio-audits" / "resume-documents"
OUTPUT.mkdir(parents=True, exist_ok=True)
POPLER = shutil.which("pdftoppm")
assert POPLER, "The bundled Poppler renderer is required."


def check(entry):
    filename = entry["filename"]
    path = ROOT / "public" / "downloads" / filename
    reader = PdfReader(path)
    pages = len(reader.pages)
    assert pages == (3 if filename.endswith("-cv.pdf") else 1), filename
    texts = [page.extract_text() for page in reader.pages]
    text = "\n".join(texts)
    for phrase in ["Muhammad Ansar", "ansarjhedu@gmail.com", "+92 329 3535553", "2023 - 2027", "April or May 2027", "University of Education, Lahore", "Associate Web Developer", "Web Development Intern", "Freelance Web Developer", "December 1, 2025 - March 1, 2026", "March 1, 2026 - Present", "PetFood"]:
        assert phrase in text, (filename, phrase)
    for forbidden in ["MaxOpp", "ansar-codex/", "localhost", "chatgpt.site", "graduated", "Lorem ipsum", "[insert", "�"]:
        assert forbidden.lower() not in text.lower(), (filename, forbidden)
    if pages == 3:
        names = [project["title"] for key in ["majorProjects", "additionalProjects", "shopifyProjects", "wordpressProjects", "personalProjects"] for project in DATA["cv"][key]]
        assert len(names) == 18
        assert all(name in text for name in names)
        assert "Major projects" in texts[1]
        for title in ["EchoStream", "LeadStride", "AetherTrace", "AegisGuard"]:
            assert title in texts[1]
        assert text.index("AegisGuard") < text.index("PICS Fee Desk")
        assert "Quick Recipes" in texts[2]
        assert "Client websites" in texts[2]
        assert "Proficient Air" in texts[2]
        assert "Personal selected projects" in texts[2]
        assert texts[2].index("Proficient Air") < texts[2].index("Personal selected projects")
    links = []
    font_files = set()
    for page in reader.pages:
        for annotation in page.get("/Annots", []):
            action = annotation.get_object().get("/A", {})
            if action.get("/URI"):
                uri = str(action["/URI"])
                assert uri.startswith(("https://", "mailto:", "tel:")), uri
                links.append(uri)
        for font in page["/Resources"].get("/Font", {}).values():
            font = font.get_object()
            if font.get("/FontDescriptor"):
                descriptor = font["/FontDescriptor"].get_object()
                assert "/FontFile2" in descriptor
                font_files.add(str(font.get("/BaseFont")))
    assert DATA["person"]["phoneUrl"] in links
    assert "mailto:" + DATA["person"]["email"] in links
    assert len(font_files) == 2
    bounds = []
    with pdfplumber.open(path) as document:
        for page in document.pages:
            assert page.width == 612 and page.height == 792
            assert not page.images, "PDF must contain native text, not page screenshots."
            chars = page.chars
            assert min(c["x0"] for c in chars) >= 40
            assert max(c["x1"] for c in chars) <= 572
            assert min(c["top"] for c in chars) >= 30
            assert max(c["bottom"] for c in chars) <= 780
            bounds.append({"text_top": round(min(c["top"] for c in chars), 1), "text_bottom": round(max(c["bottom"] for c in chars), 1)})
    folder = OUTPUT / path.stem
    folder.mkdir(exist_ok=True)
    subprocess.run([POPLER, "-r", "120", "-png", str(path), str(folder / "page")], check=True, capture_output=True)
    (folder / "text.txt").write_text(text, encoding="utf-8")
    return {"file": filename, "pages": pages, "sha256": hashlib.sha256(path.read_bytes()).hexdigest(), "nativeText": True, "embeddedFonts": sorted(font_files), "links": len(links), "bounds": bounds, "rendered": sorted(str(item) for item in folder.glob("page-*.png"))}


if __name__ == "__main__":
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = list(pool.map(check, DATA["documents"] + [DATA["cv"]]))
    (OUTPUT / "validation-report.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2))
