from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import uuid
import shutil
from pypdf import PdfReader
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = "uploaded_pdfs"
CHROMA_ROOT = "./chroma_user"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(CHROMA_ROOT, exist_ok=True)

# ---------- LLM Initialization ----------
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("WARNING: GEMINI_API_KEY not found in environment variables.")

llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    api_key=api_key,
    temperature=0.1
)

# ---------- Embedding Model ----------
embedder = HuggingFaceEmbeddings(model_name="BAAI/bge-small-en-v1.5")

# Session-based vectorstores
user_vectorstores = {}

# ---------- Extract text from PDF ----------
def extract_text(pdf_path):
    reader = PdfReader(pdf_path)
    full_text = ""

    for page in reader.pages:
        txt = page.extract_text()
        if txt:
            full_text += txt + "\n"

    return full_text

# ---------- Chunk text ----------
def chunk_text(text, size=300):
    words = text.split()
    return [" ".join(words[i:i + size]) for i in range(0, len(words), size)]

# ---------- UPLOAD PDF ----------
@app.route("/upload_pdf", methods=["POST"])
def upload_pdf():
    if "file" not in request.files:
        return jsonify({"error": "No PDF uploaded"}), 400

    file = request.files["file"]

    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    if not file.filename.lower().endswith('.pdf'):
        return jsonify({"error": "File must be a PDF"}), 400

    file_id = str(uuid.uuid4())
    pdf_path = os.path.join(UPLOAD_FOLDER, f"{file_id}.pdf")
    chroma_dir = os.path.join(CHROMA_ROOT, file_id)

    file.save(pdf_path)

    try:
        # Extract & chunk text
        text = extract_text(pdf_path)
        if not text.strip():
            return jsonify({"error": "Could not extract text from PDF"}), 400

        chunks = chunk_text(text)

        # Create Chroma store
        vectordb = Chroma(
            collection_name=f"user_pdf_{file_id}",
            embedding_function=embedder,
            persist_directory=chroma_dir
        )

        vectordb.add_texts(chunks)
        user_vectorstores[file_id] = vectordb

        return jsonify({
            "message": "PDF uploaded & processed successfully",
            "file_id": file_id,
            "chunks": len(chunks),
            "filename": file.filename
        })

    except Exception as e:
        if os.path.exists(pdf_path):
            os.remove(pdf_path)
        if os.path.exists(chroma_dir):
            shutil.rmtree(chroma_dir)
        return jsonify({"error": f"Processing failed: {str(e)}"}), 500


# ---------- SUMMARIZE PDF ----------
# ---------- SUMMARIZE PDF FROM UPLOADED FILE ----------
@app.route("/summarize_pdf", methods=["POST"])
def summarize_pdf():
    if "file" not in request.files:
        return jsonify({"success": False, "error": "No PDF uploaded"}), 400

    file = request.files["file"]

    if file.filename == "":
        return jsonify({"success": False, "error": "Empty filename"}), 400

    if not file.filename.lower().endswith(".pdf"):
        return jsonify({"success": False, "error": "File must be a PDF"}), 400

    # Save PDF temporarily
    temp_file_id = str(uuid.uuid4())
    temp_pdf_path = os.path.join(UPLOAD_FOLDER, f"{temp_file_id}.pdf")
    temp_chroma_dir = os.path.join(CHROMA_ROOT, temp_file_id)
    os.makedirs(temp_chroma_dir, exist_ok=True)
    file.save(temp_pdf_path)

    try:
        # Extract & chunk text
        text = extract_text(temp_pdf_path)
        if not text.strip():
            return jsonify({"success": False, "error": "Could not extract text from PDF"}), 400

        chunks = chunk_text(text)

        # Create a temporary Chroma vector store
        vectordb = Chroma(
            collection_name=f"temp_summary_{temp_file_id}",
            embedding_function=embedder,
            persist_directory=temp_chroma_dir
        )
        vectordb.add_texts(chunks)

        # Retrieve all chunks for summarization
        results = vectordb.similarity_search(
            "Please summarize all content in this document",
            k=min(1000, len(chunks))
        )
        full_context = "\n".join([doc.page_content for doc in results])

        if not full_context.strip():
            return jsonify({"success": False, "error": "Could not retrieve content"}), 400

        system_instruction = (
            "You are a highly skilled summarization assistant. "
            "Provide a concise, accurate, single-paragraph summary."
        )

        prompt = f"""
--- START OF DOCUMENT ---
{full_context}
--- END OF DOCUMENT ---

Provide a complete summary.
"""

        response = llm.invoke(
            [HumanMessage(content=prompt)],
            system_instruction=system_instruction
        )

        # Cleanup temporary files
        if os.path.exists(temp_pdf_path):
            os.remove(temp_pdf_path)
        if os.path.exists(temp_chroma_dir):
            shutil.rmtree(temp_chroma_dir)

        return jsonify({
            "success": True,
            "summary": response.content,
            "filename": file.filename
        })

    except Exception as e:
        # Cleanup on error
        if os.path.exists(temp_pdf_path):
            os.remove(temp_pdf_path)
        if os.path.exists(temp_chroma_dir):
            shutil.rmtree(temp_chroma_dir)
        return jsonify({"success": False, "error": f"Summarization failed: {str(e)}"}), 500


# ---------- CHAT WITH PDF ----------
@app.route("/chat_uploaded", methods=["POST"])
def chat_uploaded():
    data = request.get_json()
    query = data.get("query")
    file_id = data.get("file_id")

    if not query or not file_id:
        return jsonify({"error": "Missing query or file_id"}), 400

    if file_id not in user_vectorstores:
        return jsonify({"error": "Invalid file_id"}), 400

    vectordb = user_vectorstores[file_id]

    try:
        results = vectordb.similarity_search(query, k=5)
        context = "\n".join([doc.page_content for doc in results])

        prompt = f"""
Use ONLY the following PDF content:

--- PDF CONTENT ---
{context}
-------------------

Question: {query}
"""

        answer = llm.invoke([HumanMessage(content=prompt)]).content

        return jsonify({"response": answer})

    except Exception as e:
        print(f"Chat error: {e}")
        return jsonify({"error": f"Chat failed: {str(e)}"}), 500


# ---------- NORMAL CHAT ----------
@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    query = data.get("query")

    if not query:
        return jsonify({"error": "Missing query"}), 400

    try:
        prompt = f"Question: {query}\nPlease provide a helpful response."
        answer = llm.invoke([HumanMessage(content=prompt)]).content
        return jsonify({"response": answer})
    except Exception as e:
        return jsonify({"error": f"Chat failed: {str(e)}"}), 500


# ---------- MAIN ----------
if __name__ == "__main__":
    # Reset folders on startup
    if os.path.exists(UPLOAD_FOLDER):
        shutil.rmtree(UPLOAD_FOLDER)
    if os.path.exists(CHROMA_ROOT):
        shutil.rmtree(CHROMA_ROOT)

    os.makedirs(UPLOAD_FOLDER, exist_ok=True)
    os.makedirs(CHROMA_ROOT, exist_ok=True)

    print("Starting Flask server on http://127.0.0.1:5002")
    print("Ensure .env contains GEMINI_API_KEY")
    app.run(port=5002, debug=True)
