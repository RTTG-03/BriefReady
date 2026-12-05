import json
from dotenv import load_dotenv
from adaption import Adaption
from flask import Flask, request, jsonify, send_file
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.colors import HexColor
from reportlab.lib.units import mm
from io import BytesIO
from xml.sax.saxutils import escape
from flask import render_template

app = Flask(__name__)
load_dotenv()
client = Adaption()
VAGUE_WORDS = [
    "modern", "attractive", "beautiful", "user-friendly",
    "smoothly", "quickly", "good", "better", "easy",
    "professional", "as soon as possible"
]

# Information areas to check in a client request
REQUIREMENT_CHECKS = {
    "Target audience": [
        "target audience", "customers", "users",
        "students", "buyers", "visitors"
    ],
    "Budget": [
        "budget", "cost", "price", "rupees", "dollars", "₹", "$"
    ],
    "Deadline": [
        "deadline", "due date", "within", "weeks",
        "days", "months", "by "
    ],
    "Design preferences": [
        "design reference", "colour scheme", "color scheme",
        "brand colours", "brand colors", "figma"
    ],
    "Core features": [
        "login", "payment", "booking", "search",
        "dashboard", "cart", "registration"
    ],
    "Platform": [
        "website", "web app", "mobile app",
        "android", "ios", "desktop"
    ]
}



def analyse_request(text):

    prompt = f"""
You are BriefReady, an expert project requirement analyst.

Analyse this client's project request:

{text}

Return ONLY valid JSON with these exact keys:

{{
  "confirmed": [
    {{
      "requirement": "",
      "evidence": "",
      "reason": ""
    }}
  ],
  "unclear": [
    {{
      "requirement": "",
      "evidence": "",
      "reason": "",
      "question": ""
    }}
  ],
  "missing": [
    {{
      "requirement": "",
      "evidence": "",
      "reason": ""
    }}
  ],
  "questions": [],
  "deliverables": [],
  "brief": {{
    "overview": "",
    "scope": [],
    "pending": [],
    "next_steps": []
  }}
}}

Identify confirmed, unclear and missing requirements.
Never invent information not provided by the client.
STRICT ANALYSIS RULES:

1. Never classify vague adjectives like beautiful,
modern, attractive, professional, smooth or easy
as confirmed requirements.

2. Put vague or subjective statements in unclear.

3. Only mark requirements as confirmed when
the client explicitly provides specific information.

4. Never assume a budget, deadline, feature,
platform or technology.

5. Separate confirmed facts from assumptions.

6. Do not invent project requirements or deliverables.

7. Generate clarification questions only for
unclear and missing information.

8. Keep all analysis specific to the client's
actual request.
STRICT OUTPUT RULES:

1. If the client asks for a website, "Website Development"
   can be confirmed.

2. Never treat vague words like beautiful, modern,
   professional, smooth or easy as specific requirements.

3. Put vague design, performance and usability goals
   under unclear requirements.

4. Every unclear requirement must have a useful
   clarification question.

5. The brief.overview must contain a short summary.

6. The brief.scope must contain only confirmed
   requirements. If none exist, return an empty array.

7. The brief.pending must list unresolved requirements.

8. The brief.next_steps must contain practical actions
   based on the available information.

9. Deliverables must contain practical project
preparation actions based on the request and
clarifications needed. Do not invent completed work.

10. Checklist must contain actionable preparation
tasks, not just project labels. Tasks may include
requirements confirmation, content collection,
design approval and scope review.

11. Suggested next steps must have at least
3 useful actions when appropriate.

12. Never leave next_steps empty if meaningful
preparation actions can be suggested.

13. Never claim a website, payment integration,
or feature has already been built.
Ask useful clarification questions.
Return valid JSON only.
"""

    response = client.responses.create(
        model="qwen3.5-397b",
        input=prompt
    )
    try:
        result = json.loads(response.output_text)
    except Exception as e:
        print("AI RAW OUTPUT:", response.output_text)
        raise ValueError(f"AI returned invalid JSON: {e}")
    result["checklist"] = [
        {"task": task, "completed": False}
        for task in result["deliverables"]
    ]
    
    return result


def add_page_footer(canvas, doc):
    canvas.saveState()

    canvas.setFont("Helvetica", 9)
    canvas.setFillColor(HexColor("#777777"))

    canvas.drawString(
        20 * mm,
        12 * mm,
        "BriefReady | Clear Projects Start Here"
    )

    canvas.drawRightString(
        A4[0] - 20 * mm,
        12 * mm,
        f"Page {doc.page}"
    )

    canvas.restoreState()
@app.route("/download-pdf", methods=["POST"])
def download_pdf():
    try:
        data = request.get_json(silent=True)

        if not data:
            return jsonify({"error": "No analysis data received"}), 400

        pdf_buffer = BytesIO()

        doc = SimpleDocTemplate(
            pdf_buffer,
            pagesize=A4,
            rightMargin=20 * mm,
            leftMargin=20 * mm,
            topMargin=20 * mm,
            bottomMargin=25 * mm
        )

        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            "CustomTitle",
            parent=styles["Title"],
            textColor=HexColor("#2563eb"),
            spaceAfter=18
        )

        heading_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Heading2"],
            textColor=HexColor("#2563eb"),
            spaceBefore=12,
            spaceAfter=6
        )

        story = []

        story.append(Paragraph("BriefReady Analysis Report", title_style))
        story.append(Spacer(1, 10))

        def add_content(value, heading=None):

            if heading:
                story.append(
                    Paragraph(escape(str(heading)), heading_style)
                )

            if isinstance(value, dict):

                for key, val in value.items():
                    add_content(val, key)

            elif isinstance(value, list):

                for item in value:
                    if isinstance(item, dict):
                        add_content(item)
                    else:
                        story.append(
                            Paragraph(
                                "&#8226; " + escape(str(item)),
                                styles["BodyText"]
                            )
                        )
                        story.append(Spacer(1, 5))

            elif value is not None:

                story.append(
                    Paragraph(
                        escape(str(value)),
                        styles["BodyText"]
                    )
                )
                story.append(Spacer(1, 6))

        add_content(data)

        
        doc.build(
            story,
            onFirstPage=add_page_footer,
            onLaterPages=add_page_footer
        )

        pdf_buffer.seek(0)

        return send_file(
            pdf_buffer,
            mimetype="application/pdf",
            as_attachment=True,
            download_name="BriefReady_Report.pdf"
        )

    except Exception as e:
        print("PDF ERROR:", repr(e))

        return jsonify({
            "error": str(e)
        }), 500
@app.route("/")
def home():
    return render_template("index.html")


@app.route("/analyze", methods=["POST"])
def analyze():

    data = request.get_json(silent=True) or {}

    project_text = data.get("request", "").strip()

    if len(project_text) < 20:
        return jsonify({
            "error": "Please enter at least 20 characters."
        }), 400

    if len(project_text) > 5000:
        return jsonify({
            "error": "Request must be under 5000 characters."
        }), 400
    try:
        result = analyse_request(project_text)
        return jsonify(result)
    except Exception as e:
        app.logger.exception("Analysis failed")
    return jsonify({
        "error": str(e)
    }), 500



if __name__ == "__main__":
    app.run(debug=True)
