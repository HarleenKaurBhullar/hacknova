from flask import Flask, render_template, request, jsonify, send_file, abort
from flask_cors import CORS
import os
from dotenv import load_dotenv
import google.generativeai as genai
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
import chromadb
import uuid
import hashlib
import pytesseract
from pdf2image import convert_from_path
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage
from rapidfuzz import fuzz
import json
from flask_cors import CORS

app = Flask(__name__, static_folder="static", template_folder="templates")
# Allow Vite's default port 5173
CORS(app, origins=["http://localhost:5173", "http://127.0.0.1:5173"])
# -----------------------------
# Basic setup
# -----------------------------
app = Flask(__name__, static_folder="static", template_folder="templates")
CORS(app)  # allow frontend on different origin during dev

load_dotenv()

# -----------------------------
# Gemini / LLM setup (optional)
# -----------------------------
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)
    llm = ChatGoogleGenerativeAI(
        model="gemini-flash-latest",
        api_key=api_key,
        temperature=0.1
    )
else:
    llm = None
    print("⚠️ GEMINI_API_KEY not set — RAG answers will be stubbed where LLM is used.")

# -----------------------------
# Embedding model and Chroma
# -----------------------------
embedder = HuggingFaceEmbeddings(model_name="BAAI/bge-small-en-v1.5")

vectordb = Chroma(
    collection_name="pdf_chunks",
    persist_directory="./chroma_store",
    embedding_function=embedder
)
collection = vectordb._collection

# -----------------------------
# FORMS DICTIONARY (only these files can be downloaded)
# Update the file paths to your real locations
# -----------------------------
forms_dict = {
    "bonafide": "/home/harleen/Downloads/BCFCNew.pdf",
    "bonafide application": "/home/harleen/Downloads/BCFCNew.pdf",
    "character certificate": "/home/harleen/Downloads/BCFCNew.pdf",
    "cgpa conversion": "/home/harleen/Downloads/BCFCNew.pdf",
    "mentoring non engineering": "/home/harleen/Downloads/PMDP_Non_Engg.pdf",
    "mentoring engineering": "/home/harleen/Downloads/MPDP_BT24.pdf",
    "detainee": "/home/harleen/Downloads/DetaineeForm_130723.pdf",
    "bus pass": "/home/harleen/Downloads/prtc.doc",
    "migration certificate": "/home/harleen/Downloads/MIGAF.pdf"
}
# Normalize keys to lowercase
forms_dict = {k.lower(): v for k, v in forms_dict.items()}

# -----------------------------
# Utility functions
# -----------------------------
def compute_pdf_hash(pdf_path):
    sha = hashlib.sha256()
    with open(pdf_path, "rb") as f:
        while chunk := f.read(8192):
            sha.update(chunk)
    return sha.hexdigest()

def extract_text_mixed_pdf(pdf_path):
    reader = PdfReader(pdf_path)
    text = ""
    images = None

    for i, page in enumerate(reader.pages):
        page_text = page.extract_text()
        if page_text and page_text.strip():
            text += page_text + "\n"
        else:
            # convert pages to images lazily once
            if images is None:
                images = convert_from_path(pdf_path, dpi=300)
            if i < len(images):
                ocr_text = pytesseract.image_to_string(images[i])
                text += ocr_text + "\n"
    return text

def chunk_text(text, max_tokens=300):
    words = text.split()
    return [" ".join(words[i:i + max_tokens]) for i in range(0, len(words), max_tokens)]

def embed_chunks_local(chunks):
    return embedder.embed_documents(chunks)

def add_pdf(pdf_path, category=None, year=None):
    print(f"\n📄 Checking PDF: {pdf_path}")

    if not os.path.exists(pdf_path):
        print("❌ File not found:", pdf_path)
        return

    pdf_hash = compute_pdf_hash(pdf_path)

    existing = collection.get(where={"pdf_hash": pdf_hash})
    if existing and len(existing.get("ids", [])) > 0:
        print("⏩ SKIPPED (already processed)")
        return

    print("📄 New or updated PDF found → Processing")
    text = extract_text_mixed_pdf(pdf_path)
    chunks = chunk_text(text)
    embeddings = embed_chunks_local(chunks)

    ids = [str(uuid.uuid4()) for _ in chunks]
    metadata = [{
        "source": pdf_path,
        "category": category,
        "year": year,
        "chunk": i,
        "pdf_hash": pdf_hash
    } for i in range(len(chunks))]

    collection.add(
        ids=ids,
        documents=chunks,
        embeddings=embeddings,
        metadatas=metadata
    )

    print(f"✅ Stored {len(chunks)} chunks")

def initialize_pdfs():
    pdf_files = [
        ("/home/harleen/Downloads/feestructure.pdf", "fees", 2025),
        ("/home/harleen/Downloads/attendance_eligibility_criterion.pdf", "attendance", 2024),
        ("/home/harleen/Downloads/InfoBrochure.pdf", "rules", 2024),
        ("/home/harleen/Downloads/Scholarship.pdf", "scholarship", 2024),
        ("/home/harleen/Downloads/HostelRules_24.pdf", "hostel", 2024),
        ("/home/harleen/Downloads/Hosteladditionalinfo.pdf", "hostel", 2024),
        ("/home/harleen/Downloads/Makeup.pdf", "makeup", 2024),
        ("/home/harleen/Downloads/academiccalendar.pdf", "calendar", 2024),
        ("/home/harleen/Downloads/ProgramsAndSocities.pdf", "societies", 2024)
    ]

    for pdf_path, category, year in pdf_files:
        if os.path.exists(pdf_path):
            add_pdf(pdf_path, category, year)
        else:
            print("PDF not found (skipped):", pdf_path)

# Initialize PDFs on startup (optional; comment out if slow)
try:
    initialize_pdfs()
except Exception as e:
    print("Error during PDF initialization:", e)

# -----------------------------
# Fuzzy form detection
# Returns (best_key, filepath) or (None, None)
# -----------------------------
def detect_form_request(query, threshold=70):
    if not query:
        return None, None
    q = query.lower()
    best_key = None
    best_score = 0
    for key in forms_dict.keys():
        score = fuzz.partial_ratio(q, key)
        if score > best_score and score >= threshold:
            best_score = score
            best_key = key
    if best_key:
        return best_key, forms_dict[best_key]
    return None, None

# -----------------------------
# Routes
# -----------------------------
@app.route('/')
def home():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'Invalid JSON'}), 400
            
        query = data.get('message', '').strip()
        if not query:
            return jsonify({'error': 'No message provided'}), 400

        # 1) Check for form request
        form_key, form_path = detect_form_request(query)
        if form_key and form_path:
            filename = os.path.basename(form_path)
            # Return simple response format
            return jsonify({
                "response": f"📄 I found a form that matches your request: {form_key}",
                "type": "form",
                "form_key": form_key,
                "filename": filename
            })

        # 2) Otherwise perform RAG search using Chroma + LLM
        query_embedding = embedder.embed_query(query)
        response = collection.query(
            query_embeddings=[query_embedding],
            n_results=8
        )

        docs = response.get("documents", [[]])[0]
        context = "\n\n".join(docs) if docs else ""

        prompt = f"""
Use ONLY the provided context to answer.
If user needs a form, DO NOT answer — tell them which form they should ask for.

--------------------
Context:
{context}
--------------------

Question: {query}

Answer:
"""

        if llm:
            result = llm.invoke([HumanMessage(content=prompt)])
            answer = result.content
        else:
            answer = "I couldn't access the LLM (GEMINI_API_KEY missing). Here is relevant context I found:\n\n" + (context[:2000] if context else "No relevant context found.")

        # Return simple response format
        return jsonify({
            'response': answer,
            'type': 'answer'
        })

    except Exception as e:
        print(f"Error in /chat: {str(e)}")
        return jsonify({'error': str(e)}), 500
@app.route('/download', methods=['GET'])
def download():
    """
    Download endpoint that only serves files explicitly listed in forms_dict.
    Client must pass ?key=<form_key>
    """
    key = request.args.get('key', '').lower()
    if not key:
        return jsonify({"error": "Missing 'key' parameter"}), 400

    if key not in forms_dict:
        return jsonify({"error": "Form not found"}), 404

    file_path = forms_dict[key]
    if not os.path.exists(file_path):
        return jsonify({"error": "File not available on server"}), 404

    # send file as attachment
    try:
        return send_file(file_path, as_attachment=True)
    except Exception as e:
        return jsonify({"error": f"Failed to send file: {str(e)}"}), 500

# -----------------------------
# Run app
# -----------------------------
if __name__ == '__main__':
    # debug True for development only
    app.run(debug=True, port=5000)