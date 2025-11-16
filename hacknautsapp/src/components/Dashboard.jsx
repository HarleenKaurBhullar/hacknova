import React, { useState } from "react";
import {
  MessageCircle,
  Upload,
  History,
  Star,
  Menu,
  X,
  Send,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import PDFSummary from "../components/pdfsummary"; // Make sure this exists
import { chatAPI } from "../services/api";

export default function PDFChatbotUI() {
  const [activeSection, setActiveSection] = useState("chat");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [messages, setMessages] = useState([
    { type: "bot", text: "Hello! You can chat with PDFs or ask general questions." },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [currentFileId, setCurrentFileId] = useState(null);
  const [uploadedPDFs, setUploadedPDFs] = useState([]);

  const navigation = [
    { id: "chat", name: "Chat with PDFs", icon: MessageCircle },
    { id: "upload", name: "Upload & Chat", icon: Upload },
    { id: "summary", name: "PDF Summary", icon: Sparkles },
    { id: "history", name: "Chat History", icon: History },
    { id: "faq", name: "FAQ", icon: HelpCircle },
    { id: "feedback", name: "Feedback", icon: Star },
  ];

  // Render markdown-like formatting
  const renderMarkdown = (text) => {
    const html = text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
    return <div dangerouslySetInnerHTML={{ __html: html }} className="prose max-w-none" />;
  };

  // Handle sending a chat message
  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue("");
    setIsLoading(true);

    // Add user message
    setMessages((prev) => [...prev, { type: "user", text: userMessage }]);

    try {
      let response;

      if (currentFileId) {
        // Chatting with uploaded PDF
        response = await chatAPI.chatWithPDF(currentFileId, userMessage);
      } else {
        // General chat
        response = await chatAPI.generalChat(userMessage);
      }

      // Ensure response exists
      const botText = response.response || response.summary || "No response from server";

      setMessages((prev) => [...prev, { type: "bot", text: botText }]);
    } catch (error) {
      setMessages((prev) => [...prev, { type: "bot", text: `❌ Error: ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle PDF upload for chat section
  const handleUpload = async (file) => {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setIsLoading(true);
    try {
      const res = await chatAPI.uploadPDF(formData);
      setCurrentFileId(res.file_id);

      const newUploadedPDF = {
        file_id: res.file_id,
        filename: res.filename,
        uploadTime: new Date().toLocaleString(),
      };
      setUploadedPDFs((prev) => [newUploadedPDF, ...prev]);

      setMessages((prev) => [
        ...prev,
        { type: "bot", text: `✅ Uploaded "${res.filename}" successfully! Now you can chat about this PDF.` },
      ]);
      setActiveSection("chat");
    } catch (err) {
      setMessages((prev) => [...prev, { type: "bot", text: `❌ Upload failed: ${err.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Render individual chat messages
  const renderMessage = (msg, idx) => (
    <div key={idx} className={`flex ${msg.type === "user" ? "justify-end" : "justify-start"} mb-2`}>
      <div className={`max-w-2xl px-4 py-3 rounded-2xl ${msg.type === "user" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-800"}`}>
        <div className="whitespace-pre-wrap">{msg.text}</div>
      </div>
    </div>
  );

  // Render main content based on active section
  const renderContent = () => {
    switch (activeSection) {
      case "chat":
        return (
          <div className="flex flex-col h-full">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map(renderMessage)}
              {isLoading && <div className="text-gray-500">Thinking...</div>}
            </div>
            <div className="flex gap-2 border-t border-gray-200 p-4 bg-white">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder={currentFileId ? "Ask about uploaded PDF..." : "Ask a general question..."}
                className="flex-1 px-4 py-2 border rounded-lg"
                disabled={isLoading}
              />
              <button onClick={handleSend} disabled={isLoading} className="bg-blue-600 text-white px-4 py-2 rounded-lg">
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        );

      case "upload":
        return (
          <div className="p-8 max-w-3xl mx-auto">
            <label htmlFor="pdfFile" className="border-2 border-dashed p-12 text-center block cursor-pointer hover:border-blue-500">
              <Upload className="w-16 h-16 mx-auto mb-4" />
              <p>Drop PDF here or click to browse</p>
            </label>
            <input
              id="pdfFile"
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => handleUpload(e.target.files[0])}
            />
            {uploadedPDFs.length > 0 && (
              <div className="mt-8">
                <h3 className="text-lg font-semibold mb-3">Recently Uploaded PDFs</h3>
                <ul className="space-y-2">
                  {uploadedPDFs.map((pdf) => (
                    <li key={pdf.file_id} className={`p-3 border rounded-lg flex justify-between items-center ${pdf.file_id === currentFileId ? "bg-blue-100 border-blue-400" : "bg-white"}`}>
                      <span>{pdf.filename}</span>
                      <button
                        onClick={() => setCurrentFileId(pdf.file_id)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        {pdf.file_id === currentFileId ? "Selected" : "Select"}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );

      case "summary":
        return (
          <PDFSummary
            uploadedPDFs={uploadedPDFs}
            currentFileId={currentFileId}
            setCurrentFileId={setCurrentFileId}
          />
        );

      default:
        return (
          <div className="p-8 text-center text-gray-500">
            <p>Select a navigation item to begin.</p>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? "w-64" : "w-0"} transition-all bg-gray-900 text-white flex flex-col overflow-hidden`}>
        <div className="p-4 border-b border-gray-800 flex items-center gap-2">
          <MessageCircle className="w-6 h-6" />
          <h1 className="font-bold text-xl">PDF ChatBot</h1>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${activeSection === item.id ? "bg-blue-600 text-white" : "text-gray-300 hover:bg-gray-800"}`}
              >
                <Icon className="w-5 h-5" />
                {item.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="border-b border-gray-200 bg-white px-6 py-4 flex items-center gap-4">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 hover:bg-gray-100 rounded-lg">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <h2 className="text-xl font-semibold">{navigation.find((n) => n.id === activeSection)?.name}</h2>
        </header>
        <main className="flex-1 overflow-auto bg-gray-50">{renderContent()}</main>
      </div>
    </div>
  );
}
