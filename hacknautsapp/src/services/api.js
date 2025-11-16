// // src/services/api.js
// // Base URL for your uploaded PDF/RAG service (Flask app on uploadchat.py)
// const RAG_API_BASE_URL = "http://127.0.0.1:5001"; 

// // Base URL for your existing/pre-loaded knowledge base (Flask app on general section)
// const PRELOADED_API_BASE_URL = 'http://localhost:5000';

// export const chatAPI = {
//   // --- UPLOAD & CHAT FUNCTIONS (using 5001) ---

//   uploadPDF: async (formData) => {
//     const response = await fetch(`${RAG_API_BASE_URL}/upload_pdf`, {
//       method: "POST",
//       body: formData,
//     });
//     if (!response.ok) {
//       const errorData = await response.json();
//       throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
//     }
//     return response.json();
//   },

//   chatWithPDF: async (fileId, query) => {
//     const response = await fetch(`${RAG_API_BASE_URL}/chat_uploaded`, {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ file_id: fileId, query: query }),
//     });
//     if (!response.ok) {
//       const errorData = await response.json();
//       throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
//     }
//     return response.json();
//   },
  
//   // --- GENERAL CHAT (FOR PRE-LOADED PDFs / FORMS: PORT 5000) ---
//   // Sends request to the backend running on port 5000 (general section).
//   generalChat: async (query) => {
//     const response = await fetch(`${PRELOADED_API_BASE_URL}/chat`, {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ message: query }), // Note: uses 'message' key
//     });
//     if (!response.ok) {
//       const errorData = await response.json();
//       throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
//     }
//     // The 5000 backend returns objects with 'response' and 'type' keys.
//     return response.json(); 
//   },

//   // --- PDF SUMMARY (using 5001) ---
//   generateSummary: async (fileId, uploadedPDFs) => {
//     // You didn't include the implementation for this, so I'm stubbing it out
//     // based on the usage in dashboard.jsx. You need to implement this on port 5001.
//     return { success: true, summary: "Summary functionality is not yet fully implemented in the API, but the connection logic is updated." };
//   },

//   // --- DOWNLOAD FORM FUNCTION (using 5000) ---
//   downloadForm: async (formKey) => {
//     try {
//       const response = await fetch(
//         `${PRELOADED_API_BASE_URL}/download?key=${encodeURIComponent(formKey)}` 
//       );
      
//       if (!response.ok) {
//         throw new Error(`Download failed! status: ${response.status}`);
//       }
      
//       const blob = await response.blob();
//       const url = window.URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       // Assuming the backend sends the correct filename header, but using key as fallback
//       a.download = `${formKey}.pdf`; 
//       document.body.appendChild(a);
//       a.click();
//       window.URL.revokeObjectURL(url);
//       document.body.removeChild(a);
      
//       return { success: true };
//     } catch (error) {
//       console.error('Download error:', error);
//       throw error;
//     }
//   }
// };

// Base URLs
const RAG_API_BASE_URL = "http://127.0.0.1:5001"; // existing RAG / Upload & Chat
const PRELOADED_API_BASE_URL = "http://localhost:5000"; // general chat
const SUMMARY_API_BASE_URL = "http://127.0.0.1:5002"; // new summary backend

export const chatAPI = {
  // --- UPLOAD & CHAT FUNCTIONS (using 5001) ---
  uploadPDF: async (formData) => {
    const response = await fetch(`${RAG_API_BASE_URL}/upload_pdf`, {
      method: "POST",
      body: formData,
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
    }
    return response.json();
  },

  chatWithPDF: async (fileId, query) => {
    const response = await fetch(`${RAG_API_BASE_URL}/chat_uploaded`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ file_id: fileId, query: query }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
    }
    return response.json();
  },

  // --- GENERAL CHAT (using 5000) ---
  generalChat: async (query) => {
    const response = await fetch(`${PRELOADED_API_BASE_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: query }),
    });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
    }
    return response.json();
  },

  // --- PDF SUMMARY (NEW: using 5002) ---
  generateSummary: async (fileId) => {
    if (!fileId) throw new Error("No file selected for summary");

    const response = await fetch(`${SUMMARY_API_BASE_URL}/summarize_pdf`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ file_id: fileId }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      return { success: false, error: data.error };
    }

    return { success: true, summary: data.summary };
  },

  // --- DOWNLOAD FORM (5000) ---
  downloadForm: async (formKey) => {
    try {
      const response = await fetch(`${PRELOADED_API_BASE_URL}/download?key=${encodeURIComponent(formKey)}`);
      if (!response.ok) {
        throw new Error(`Download failed! status: ${response.status}`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${formKey}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      return { success: true };
    } catch (error) {
      console.error('Download error:', error);
      throw error;
    }
  }
};
