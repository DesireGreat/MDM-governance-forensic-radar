import pdfplumber
import docx
from fuzzywuzzy import process
from rules import GOVERNANCE_RULES

def extract_text(file):
    text = ""
    if file.name.endswith('.pdf'):
        with pdfplumber.open(file) as pdf:
            for page in pdf.pages:
                text += page.extract_text() + "\n"
    elif file.name.endswith('.docx'):
        doc = docx.Document(file)
        text = "\n".join([para.text for para in doc.paragraphs])
    else:
        text = file.read().decode('utf-8')
    return text

def ai_parse_text(text, master_type):
    """
    Uses fuzzy matching to find Label: Value pairs in unstructured text.
    """
    extracted = {}
    catalog = GOVERNANCE_RULES[master_type]
    field_names = {v['name']: k for k, v in catalog.items()}
    
    lines = text.split('\n')
    for line in lines:
        if ':' in line:
            label, value = line.split(':', 1)
            # Find best match for the label among catalog field names
            match, score = process.extractOne(label.strip(), field_names.keys())
            if score > 85: # Confidence threshold
                fid = field_names[match]
                extracted[fid] = value.strip()
    return extracted