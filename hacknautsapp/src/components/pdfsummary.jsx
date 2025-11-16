import React, { useState } from "react";
import { Upload } from "lucide-react";

export default function PDFSummary() {
  const [isLoading, setIsLoading] = useState(false);
  const [summaryResult, setSummaryResult] = useState(null);

  // Handle file upload and summary generation
  const handleUploadAndGenerate = async (file) => {
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setIsLoading(true);
    setSummaryResult(null);

    try {
      // Send PDF to Flask backend port 5002
      const res = await fetch("http://127.0.0.1:5002/summarize_pdf", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (data.success) {
        setSummaryResult({
          status: "success",
          text: data.summary,
          filename: data.filename,
        });
      } else {
        setSummaryResult({
          status: "error",
          text: data.error || "Unknown error",
        });
      }
    } catch (err) {
      setSummaryResult({ status: "error", text: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  // Optional: Render markdown-like formatting
  const renderMarkdown = (text) => {
    const html = text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
    return <div dangerouslySetInnerHTML={{ __html: html }} />;
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h3 className="text-xl font-semibold mb-4">PDF Summary Generator</h3>

      {/* Upload Box */}
      <label
        htmlFor="pdfFileSummary"
        className="border-2 border-dashed p-12 text-center block cursor-pointer hover:border-blue-500"
      >
        <Upload className="w-16 h-16 mx-auto mb-4" />
        <p>Drop PDF here or click to browse</p>
      </label>
      <input
        id="pdfFileSummary"
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => handleUploadAndGenerate(e.target.files[0])}
        disabled={isLoading}
      />

      {/* Loading Indicator */}
      {isLoading && <p className="mt-4 text-gray-500">Generating summary...</p>}

      {/* Summary Result Box */}
      {summaryResult && (
        <div
          className={`mt-6 p-6 rounded-lg border ${
            summaryResult.status === "error"
              ? "border-red-400 bg-red-50"
              : "border-green-400 bg-green-50"
          }`}
        >
          <h3 className="font-bold mb-3">{summaryResult.filename || "Document Summary"}</h3>
          {summaryResult.status === "success"
            ? renderMarkdown(summaryResult.text)
            : <p>{summaryResult.text}</p>}
        </div>
      )}
    </div>
  );
}
