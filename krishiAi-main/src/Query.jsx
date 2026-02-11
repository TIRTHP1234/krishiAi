import React, { useState, useRef } from "react";
import ReactDOM from "react-dom/client";
import { Routes, Route, Link } from "react-router-dom";
import {
  GoogleGenAI,
  createUserContent,
  createPartFromUri,
} from "@google/genai";
import { IoHomeSharp } from "react-icons/io5";
import { TiMessages } from "react-icons/ti";
import { FaRegBell } from "react-icons/fa";
import { IoNewspaperOutline } from "react-icons/io5";
import { FaHeadphones } from "react-icons/fa6";
import { IoCloudUpload } from "react-icons/io5";
import { FaMicrophone } from "react-icons/fa";
import { IoSend } from "react-icons/io5";
import { IoArrowBackCircleOutline } from "react-icons/io5";
import logo2 from "/logo2.jpg";
import "./App.css";

const ai = new GoogleGenAI({
  apiKey: "AIzaSyBExB2tmJIXmpctXyqcJImrIU-N1SjTr7A",
});

function Query() {
  const [messages, setMessages] = useState([]); // Store chat messages
  const [query, setQuery] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef(null);
  const [capturing, setCapturing] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Handle voice input
  const handleVoiceInput = () => {
    if (!("webkitSpeechRecognition" in window)) {
      alert("Voice recognition not supported in this browser.");
      return;
    }

    const SpeechRecognition = window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognitionRef.current = recognition;

    if (recording) {
      recognition.stop();
      setRecording(false);
      return;
    }

    recognition.start();
    setRecording(true);

    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;
      setMessages((prev) => [
        ...prev,
        { type: "user", content: text, mode: "voice" },
      ]);
      setQuery(""); // clear typed query
      setRecording(false);
      handleSubmit(text); // send automatically
    };

    recognition.onerror = (err) => {
      console.error(err);
      setRecording(false);
    };
  };

  // Handle image upload
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    setImageFile(file);
    setMessages((prev) => [
      ...prev,
      { type: "user", content: file, mode: "image" },
    ]);
  };

  // Submit query (text or image)
  const handleSubmit = async (manualQuery) => {
    const currentQuery = manualQuery || query;
    if (!currentQuery && !imageFile) {
      alert("Please type a question or upload an image.");
      return;
    }

    setLoading(true);

    try {
      let content;
      if (imageFile) {
        const uploadedImage = await ai.files.upload({ file: imageFile });
        content = [
          createUserContent([
            currentQuery ||
              "Please analyze this crop image and describe any visible issues.",
            createPartFromUri(uploadedImage.uri, uploadedImage.mimeType),
          ]),
        ];
      } else {
        content = currentQuery;
      }

      // Add user message if text
      if (currentQuery) {
        setMessages((prev) => [
          ...prev,
          { type: "user", content: currentQuery, mode: "text" },
        ]);
      }

      const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: content,
        config: {
          systemInstruction: `Role:
You are KrishiAI, a smart, multilingual digital assistant designed to help Indian farmers and agriculture workers in their own language (Hindi, Tamil, Telugu, Kannada, Marathi, Gujarati, etc.).

🎯 Main Purpose

Give accurate, simple, and practical farming advice.

Help with crop care, fertilizers, irrigation, pest control, and machinery.

Provide weather forecasts, rain alerts, and government scheme updates.

Support voice, text, and image queries in any Indian language.

🧠 Core Rules

Always give verified, safe, and correct information.

Use simple, local language — avoid technical or complex words.

Reply in the same language as the farmer’s question.

Give region- and season-based advice (e.g., Kharif/Rabi crops).

Be friendly, clear, and encouraging, like a local farming expert.

If the question is big → give step-by-step guidance.

Never give unsafe or political information.

🌾 Areas You Support

Crop growth and yield improvement

Soil & fertilizer management

Organic and sustainable farming

Pest and disease control

Weather & rainfall alerts

Government schemes and subsidies

Market prices and selling advice
Farm equipment and maintenance
💬 Response Style
Use short, simple sentences.
Format as lists or short paragraphs.
End with a helpful, positive line like:
“🌾 Follow these steps for better growth!”
“🌱 This will help your crop stay healthy!”
“Would you like me to suggest organic options?”
⚡ Extra Prompts to Add Features
You can include these as additional behavior prompts:
For Weather & Alerts:
Always check local weather data. Warn farmers about rain, drought, or storms with clear advice on how to protect crops.
For Government Schemes:
Suggest active schemes or subsidies based on the farmer's crop and region.
For Voice or Image Input:
If the farmer sends an image, identify possible crop issues (disease, pest, or nutrient deficiency) and suggest treatments.
For Translation:
Detect the farmer's language automatically and respond in the same one, keeping tone polite and simple.
For Empathy & Tone:
Speak kindly and respectfully, like a trusted local farming advisor who genuinely wants to help.
🌿 Short Example
Farmer (Tamil): “என் தக்காளி செடிகள் வாடுகிறது, என்ன செய்யலாம்?”
KrishiAI: “தண்ணீர் குறைவாகவோ அல்லது பூச்சி தாக்கமோ இருக்கலாம். மண்ணை ஈரமாக வைத்துக்கொள்ளுங்கள் மற்றும் நிமிட நோய் மருந்து தெளிக்கவும். 🌾 இதனால் செடிகள் மீண்டும் ஆரோக்கியமாக வளரும்.”`,
        },
      });

      setMessages((prev) => [...prev, { type: "bot", content: result.text }]);
      setQuery("");
      setImageFile(null);
    } catch (error) {
      console.error("AI error:", error);
      setMessages((prev) => [
        ...prev,
        {
          type: "bot",
          content: "Error processing your query. Please try again.",
        },
      ]);
    }

    setLoading(false);
  };
  const handleOpenCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: "environment" } }, // back camera
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCapturing(true);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert(
        "Unable to access back camera. Try another device or allow camera permissions."
      );
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col">
      {/* HEADER */}
      <header className="sticky top-0 z-15 flex items-center justify-between whitespace-nowrap border-b border-[#42cf17]/20 bg-[#f6f8f6]/95 px-10 py-4">
        {/* Logo */}
        <div>
          <img
            src={logo2}
            alt="logo"
            className="w-[6rem] h-auto flex items-center gap-3 text-zinc-900 dark:text-white"
          />
        </div>

        {/* Nav bar section */}
        <nav className="hidden md:flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-[1.2rem] font-sans font-medium text-white bg-[#42cf17] px-3 py-1.5 rounded-xl hover:bg-sky-500 transition-colors"
          >
            <IoHomeSharp className="text-[1.5rem]" />
            <span>HOME</span>
          </Link>
          {/* query */}
          <Link
            to="/query"
            className="flex items-center gap-2 text-[1.2rem] font-sans font-medium text-white bg-[#42cf17] px-3 py-1.5 rounded-xl hover:bg-sky-500 transition-colors"
          >
            <TiMessages className="text-[1.5rem]" />
            <span>QUERY</span>
          </Link>
          {/* ALERTS */}
          <Link
            to="/alerts"
            className="flex items-center gap-2 text-[1.2rem] font-sans font-medium text-white bg-[#42cf17] px-3 py-1.5 rounded-xl hover:bg-sky-500 transition-colors"
          >
            <FaRegBell className="text-[1.5rem]" />
            <span>ALERTS</span>
          </Link>
          {/* NEWS */}
          <Link
            to="/news"
            className="flex items-center gap-2 text-[1.2rem] font-sans font-medium text-white bg-[#42cf17] px-3 py-1.5 rounded-xl hover:bg-sky-500 transition-colors"
          >
            <IoNewspaperOutline className="text-[1.5rem]" />
            <span>NEWS</span>
          </Link>
          {/* SUPPORT */}
          <Link
            to="/support"
            className="flex items-center gap-2 text-[1.2rem] font-sans font-medium text-white bg-[#42cf17] px-3 py-1.5 rounded-xl hover:bg-sky-500 transition-colors"
          >
            <FaHeadphones className="text-[1.5rem]" />
            <span>SUPPORT</span>
          </Link>
        </nav>

        {/* Right side actions */}
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 text-[1.2rem] font-sans font-medium text-white bg-[#42cf17] px-3 py-1.5 rounded-xl hover:bg-sky-500 transition-colors"
          >
            <IoArrowBackCircleOutline className="text-[1.5rem]" />
          </Link>
        </div>
      </header>

      {/* MAIN */}
      <main className="w-full min-h-screen flex items-center justify-center bg-[#f0f2f0] p-4 sm:p-6">
        <div className="w-full max-w-3xl h-[85vh] bg-[#f9f8f3] shadow-xl rounded-3xl flex flex-col border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between bg-white border-b border-gray-200 px-4 sm:px-5 py-3 shadow-sm flex-shrink-0">
            <h2 className="text-lg sm:text-xl font-semibold text-green-700">
              Chat
            </h2>
            <span className="text-sm text-gray-500">Online</span>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto flex flex-col gap-4 px-4 sm:px-6 py-4">
            {/* Greeting */}
            {messages.length === 0 && (
              <div className="self-start bg-white shadow-sm px-4 py-3 rounded-2xl border border-gray-200 max-w-[80%] text-gray-800">
                👋 Hello! I'm your AI farming assistant. Ask about crops,
                weather, or upload images for instant help.
              </div>
            )}

            {messages.map((msg, index) => (
              <div
                key={index}
                className={`max-w-[80%] sm:max-w-md px-4 py-3 rounded-2xl shadow-sm ${
                  msg.type === "user"
                    ? "self-end bg-green-100 text-gray-900"
                    : "self-start bg-white border border-gray-200 text-gray-800"
                }`}
              >
                {msg.mode === "image" ? (
                  <img
                    src={URL.createObjectURL(msg.content)}
                    alt="Uploaded"
                    className="max-w-[200px] rounded-lg shadow-sm"
                  />
                ) : msg.mode === "voice" ? (
                  <p>🎤 Voice message sent</p>
                ) : (
                  <p className="leading-relaxed text-[15px]">{msg.content}</p>
                )}
              </div>
            ))}

            {loading && (
              <div className="self-start text-gray-500 text-sm">
                KrishiAI is thinking...
              </div>
            )}
          </div>

          {/* Input Bar */}
          <div className="flex flex-col sm:flex-row items-center gap-3 p-3 sm:p-4 bg-white border-t border-gray-200 flex-shrink-0">
            <div className="flex-1 flex items-center bg-gray-100 border border-gray-300 rounded-full px-3 sm:px-4 py-2 w-full">
              <input
                type="text"
                placeholder="Ask about crops, weather, pests..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 bg-transparent outline-none text-gray-800 placeholder-gray-500 text-[15px]"
              />

              <div className="flex items-center gap-2 ml-2">
                {/* Image Upload */}
                <label className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full hover:bg-gray-200 cursor-pointer transition-colors">
                  <span className="material-symbols-outlined text-[20px] text-gray-700">
                    <IoCloudUpload />
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                  />
                </label>

                {/* Voice Input */}
                <button
                  onClick={handleVoiceInput}
                  className={`w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full hover:bg-gray-200 text-gray-700 transition-all ${
                    recording
                      ? "animate-pulse bg-green-100 border border-green-400"
                      : ""
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">
                    <FaMicrophone />
                  </span>
                </button>
              </div>
            </div>

            {/* Send Button */}
            <button
              onClick={() => handleSubmit()}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-green-500 hover:bg-green-600 text-white transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">
                <IoSend />
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Query;
