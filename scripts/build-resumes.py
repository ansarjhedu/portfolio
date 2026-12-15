"""Typeset the portfolio's standalone PDF resumes and complete CV.

Run with the Python runtime returned by load_workspace_dependencies.
Content is kept separately in resume-content.json for future factual updates.
These documents are authored with ReportLab, not printed from website pages.
"""

from __future__ import annotations

import json
from html import escape
from pathlib import Path

from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate, Frame, KeepTogether, PageBreak, PageTemplate, Paragraph, Spacer,
)
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
CONTENT = json.loads((Path(__file__).with_name("resume-content.json")).read_text(encoding="utf-8"))
OUTPUT = ROOT / "public" / "downloads"
AUDIT = ROOT.parent / "portfolio-audits" / "resume-documents"
OUTPUT.mkdir(parents=True, exist_ok=True)
AUDIT.mkdir(parents=True, exist_ok=True)

FONTS = Path("C:/Windows/Fonts")
pdfmetrics.registerFont(TTFont("ResumeArial", str(FONTS / "arial.ttf")))
pdfmetrics.registerFont(TTFont("ResumeArialBold", str(FONTS / "arialbd.ttf")))
pdfmetrics.registerFontFamily("ResumeArial", normal="ResumeArial", bold="ResumeArialBold")

STYLES = {
    "name": ParagraphStyle("Name", fontName="ResumeArialBold", fontSize=23, leading=27, spaceAfter=3),
    "role": ParagraphStyle("Role", fontName="ResumeArial", fontSize=12, leading=15, spaceAfter=7),
    "contact": ParagraphStyle("Contact", fontName="ResumeArial", fontSize=10, leading=13, spaceAfter=2),
    "body": ParagraphStyle("Body", fontName="ResumeArial", fontSize=10.5, leading=13.7, spaceAfter=4, alignment=TA_LEFT),
    "heading": ParagraphStyle("Heading", fontName="ResumeArialBold", fontSize=11, leading=14, spaceBefore=10, spaceAfter=5, keepWithNext=True),
    "entry": ParagraphStyle("Entry", fontName="ResumeArialBold", fontSize=10.5, leading=13.7, spaceBefore=5, spaceAfter=2, keepWithNext=True),
    "meta": ParagraphStyle("Meta", fontName="ResumeArial", fontSize=10, leading=13, spaceAfter=3, keepWithNext=True),
    "skill": ParagraphStyle("Skill", fontName="ResumeArial", fontSize=10.5, leading=13.7, spaceAfter=2),
    "bullet": ParagraphStyle("Bullet", fontName="ResumeArial", fontSize=10.5, leading=13.7, leftIndent=10, firstLineIndent=0, bulletIndent=0, spaceAfter=2),
    "pageTitle": ParagraphStyle("PageTitle", fontName="ResumeArialBold", fontSize=16, leading=20, spaceAfter=10, keepWithNext=True),
}


def p(text: str, style: str = "body") -> Paragraph:
    return Paragraph(text, STYLES[style])


def link(label: str, url: str) -> str:
    return f'<link href="{escape(url, quote=True)}" color="#000000"><u>{escape(label)}</u></link>'


def header(role: str) -> list:
    person = CONTENT["person"]
    return [
        p(escape(person["name"]), "name"),
        p(escape(role), "role"),
        p(" | ".join([escape(person["location"]), link(person["email"], "mailto:" + person["email"]), link(person["phone"], person["phoneUrl"])]), "contact"),
        p(" | ".join([link("linkedin.com/in/ansar-jhedu", person["linkedin"]), link("github.com/ansarjhedu", person["github"])]), "contact"),
        Spacer(1, 3),
    ]


def skills(lines: list) -> list:
    return [p("Technical skills", "heading")] + [p(f"<b>{escape(label)}:</b> {escape(value)}", "skill") for label, value in lines]


def experience(compact: bool = False) -> list:
    out = [p("Experience", "heading")]
    for company in CONTENT["experience"]:
        out.append(p(escape(company["company"]) + " | " + escape(company["location"]), "entry"))
        for role in company["roles"]:
            out.append(p(f'<b>{escape(role["title"])}</b> | {escape(role["dates"])}', "meta"))
            bullets = role["bullets"][:1] if compact and role["title"] == "Associate Web Developer" else role["bullets"]
            for text in bullets:
                out.append(Paragraph(escape(text), STYLES["bullet"], bulletText="\u2022"))
    return out


def education() -> list:
    person = CONTENT["person"]
    return [
        p("Education", "heading"),
        p(escape(person["degree"]), "entry"),
        p(escape(person["university"])),
        p(escape(person["educationDates"])),
    ]


def project(entry: dict) -> KeepTogether:
    title = link(entry["title"], entry["url"]) if entry.get("url") else escape(entry["title"])
    if entry.get("descriptor"):
        title += " | " + escape(entry["descriptor"])
    items = [p(title, "entry")]
    if entry.get("stack"):
        items.append(p(escape(entry["stack"]), "meta"))
    items.append(p(escape(entry["body"])))
    return KeepTogether(items)


class ResumeDocument(BaseDocTemplate):
    def __init__(self, path: Path, title: str, cv: bool = False):
        super().__init__(
            str(path), pagesize=letter,
            leftMargin=43, rightMargin=43, topMargin=34, bottomMargin=34,
            title=f'Muhammad Ansar {title}', author="Muhammad Ansar",
            subject=title, creator="Muhammad Ansar",
            pageCompression=1, allowSplitting=1,
        )
        self.cv = cv
        self.title_text = title
        frame = Frame(self.leftMargin, self.bottomMargin, self.width, self.height, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        self.addPageTemplates([PageTemplate(id="Resume", frames=[frame], onPage=self.page_decorations)])

    def page_decorations(self, canvas, doc):
        if self.cv:
            canvas.saveState()
            canvas.setFillColorRGB(0, 0, 0)
            canvas.setFont("ResumeArial", 9)
            canvas.drawString(self.leftMargin, 18, "Muhammad Ansar | Curriculum Vitae")
            canvas.drawRightString(letter[0] - self.rightMargin, 18, str(doc.page))
            canvas.restoreState()


def build_resume(entry: dict) -> dict:
    story = header(entry["title"])
    story += [p("Profile", "heading"), p(escape(entry["summary"]))]
    story += skills(entry["skills"])
    story += experience(compact=entry.get("compactExperience", False))
    story += [p(entry["projectHeading"], "heading")]
    if entry.get("projectNote"):
        story += [p(escape(entry["projectNote"]))]
    story += [project(item) for item in entry["projects"]]
    story += education()
    path = OUTPUT / entry["filename"]
    ResumeDocument(path, entry["title"] + " Resume").build(story)
    pages = len(PdfReader(path).pages)
    if pages != 1:
        raise RuntimeError(f'{path.name} has {pages} pages; re-edit content or spacing rather than shipping an accidental extra page.')
    return {"filename": path.name, "pages": pages, "bytes": path.stat().st_size}


def build_cv() -> dict:
    cv = CONTENT["cv"]
    story = header(cv["title"])
    story += [p("Profile", "heading"), p(escape(cv["summary"]))]
    story += experience() + education() + skills(cv["skills"])
    story += [PageBreak(), p("Major projects", "pageTitle")]
    story += [project(item) for item in cv["majorProjects"]]
    story += [p("Additional software projects", "heading")]
    story += [project(item) for item in cv["additionalProjects"]]
    story += [PageBreak(), p("Client websites", "pageTitle")]
    story += [p("WordPress and Shopify development contributions at Encoders Studio.")]
    story += [p("Shopify development", "heading"), p("Experience across 10+ Shopify themes, including the following storefronts.")]
    story += [project(item) for item in cv["shopifyProjects"]]
    story += [p("WordPress development", "heading")]
    story += [project(item) for item in cv["wordpressProjects"]]
    story += [p("Personal selected projects", "heading")]
    story += [project(item) for item in cv["personalProjects"]]
    path = OUTPUT / cv["filename"]
    ResumeDocument(path, "Curriculum Vitae", cv=True).build(story)
    pages = len(PdfReader(path).pages)
    if pages != 3:
        raise RuntimeError(f'CV has {pages} pages; review pagination before delivery.')
    return {"filename": path.name, "pages": pages, "bytes": path.stat().st_size, "projects": sum(len(cv[key]) for key in ["majorProjects", "additionalProjects", "shopifyProjects", "wordpressProjects", "personalProjects"])}


if __name__ == "__main__":
    results = [build_resume(entry) for entry in CONTENT["documents"]]
    results.append(build_cv())
    (AUDIT / "build-report.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps(results, indent=2))
