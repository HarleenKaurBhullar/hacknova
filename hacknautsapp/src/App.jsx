import React from "react";
import { useState } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import "./App.css";
import Home_page from "./components/Home_page";
import Dashboard from "./components/Dashboard";
import Login from "./components/Login";
import Register_page from "./components/Register";
export default function App() {
  return (
    <>
      <Router>
        <Routes>
          <Route path="/" element={<Home_page />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register_page />} />
        </Routes>
      </Router>
    </>
  );
}
