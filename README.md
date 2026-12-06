
# BriefReady
https://briefready-panr.onrender.com

**AI-Powered Project Requirement Analysis Tool**

BriefReady is an AI-powered web application that helps analyse client project requests and convert vague ideas into structured project requirements.

## Features

- AI-powered project requirement analysis
- Identifies confirmed requirements
- Highlights unclear requirements
- Detects missing project information
- Generates client clarification questions
- Creates project scope and next steps
- Generates a project checklist
- Copy, download and print analysis reports

## Tech Stack

- Python
- Flask
- HTML
- CSS
- JavaScript
- Adaption API (Qwen model)

## Project Structure

```text
BriefReady/
├── app.py
├── requirements.txt
├── templates/
│   └── index.html
├── static/
│   ├── style.css
│   └── script.js
├── .gitignore
└── README.md
```

## Installation and Setup

1. Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

2. Open the project folder:

```bash
cd BriefReady
```

3. Create a virtual environment:

```bash
python -m venv .venv
```

4. Activate it (Windows):

```bash
.venv\Scripts\activate
```

5. Install dependencies:

```bash
pip install -r requirements.txt
```

6. Create a `.env` file in the project root:

```env
ADAPTION_API_KEY=your_api_key_here
```

7. Run the application:

```bash
python app.py
```

8. Open in your browser:

```text
https://briefready-panr.onrender.com
```

## Environment Variables

The application requires an Adaption API key.

Never upload your `.env` file or expose your API key publicly.

## Author

BriefReady Project
