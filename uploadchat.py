from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os
import uuid
from pypdf import PdfReader
from sentence_transformers import SentenceTransformer
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
# Enable CORS for all routes and origins
CORS(app, origins=["http://localhost:3000", "http://127.0.0.1:3000"])  # Add your React app's URL

# ... rest of your backend code remains the same

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = "uploaded_pdfs"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# ---------- LLM ----------
api_key = os.getenv("GEMINI_API_KEY")
llm = ChatGoogleGenerativeAI(
    model="gemini-flash-latest",
    api_key=api_key,
    temperature=0.1
)

# ---------- Embedding Model ----------
embedder = HuggingFaceEmbeddings(model_name="BAAI/bge-small-en-v1.5")

# Session-based vectorstores (one per uploaded PDF)
user_vectorstores = {}

# ---------- Helper: Extract text ----------
def extract_text(pdf_path):
    reader = PdfReader(pdf_path)
    full_text = ""
    for page in reader.pages:
        txt = page.extract_text()
        if txt:
            full_text += txt + "\n"
    return full_text

# ---------- Helper: Chunk text ----------
def chunk_text(text, size=300):
    words = text.split()
    return [" ".join(words[i:i+size]) for i in range(0, len(words), size)]

# ---------- UPLOAD PDF ----------
@app.route("/upload_pdf", methods=["POST"])
def upload_pdf():
    if "file" not in request.files:
        return jsonify({"error": "No PDF uploaded"}), 400

    file = request.files["file"]
    
    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    # Validate PDF
    if not file.filename.lower().endswith('.pdf'):
        return jsonify({"error": "File must be a PDF"}), 400

    # Save PDF
    file_id = str(uuid.uuid4())
    pdf_path = os.path.join(UPLOAD_FOLDER, f"{file_id}.pdf")
    file.save(pdf_path)

    try:
        # Extract + chunk text
        text = extract_text(pdf_path)
        if not text.strip():
            return jsonify({"error": "Could not extract text from PDF"}), 400
            
        chunks = chunk_text(text)

        # Create unique vectorstore for this uploaded PDF
        vectordb = Chroma(
            collection_name=f"user_pdf_{file_id}",
            embedding_function=embedder,
            persist_directory=f"./chroma_user/{file_id}"
        )

        vectordb.add_texts(chunks)

        # Save reference for chat
        user_vectorstores[file_id] = vectordb

        return jsonify({
            "message": "PDF uploaded & processed successfully",
            "file_id": file_id,
            "chunks": len(chunks),
            "filename": file.filename
        })
    except Exception as e:
        # Clean up on error
        if os.path.exists(pdf_path):
            os.remove(pdf_path)
        return jsonify({"error": f"Processing failed: {str(e)}"}), 500

# ---------- CHAT WITH UPLOADED PDF ----------
@app.route("/chat_uploaded", methods=["POST"])
def chat_uploaded():
    data = request.get_json()
    query = data.get("query")
    file_id = data.get("file_id")

    if not query or not file_id:
        return jsonify({"error": "Missing query or file_id"}), 400

    if file_id not in user_vectorstores:
        return jsonify({"error": "Invalid file_id or PDF not processed"}), 400

    vectordb = user_vectorstores[file_id]

    try:
        # Vector search
        results = vectordb.similarity_search(query, k=5)
        context = "\n".join([doc.page_content for doc in results])

        prompt = f"""
Use ONLY the following PDF content to answer:

--- PDF Content ---
{context}
-------------------

Question: {query}
"""

        answer = llm.invoke([HumanMessage(content=prompt)]).content

        return jsonify({"response": answer})
    except Exception as e:
        return jsonify({"error": f"Chat failed: {str(e)}"}), 500

# ---------- REGULAR CHAT (for pre-loaded PDFs) ----------
@app.route("/chat", methods=["POST"])
def chat():
    data = request.get_json()
    query = data.get("query")
    
    if not query:
        return jsonify({"error": "Missing query"}), 400

    try:
        # For now, just use the LLM without context
        # You can add your pre-loaded PDF logic here
        prompt = f"Question: {query}\n\nPlease provide a helpful response."
        answer = llm.invoke([HumanMessage(content=prompt)]).content

        return jsonify({"response": answer})
    except Exception as e:
        return jsonify({"error": f"Chat failed: {str(e)}"}), 500

if __name__ == "__main__":
    app.run(port=5001, debug=True)