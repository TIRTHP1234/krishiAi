const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const Feedback = require("./models/Feedback");

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect("mongodb://localhost:27017/feed_db", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// API endpoint to submit feedback
app.post("/api/feedback", async (req, res) => {
  try {
    const { name, email, message } = req.body;
    const feedback = new Feedback({ name, email, message });
    await feedback.save();
    res.status(201).json({ message: "Feedback submitted successfully" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// API endpoint to get all feedback (optional)
app.get("/api/feedback", async (req, res) => {
  try {
    const feedbackList = await Feedback.find();
    res.status(200).json(feedbackList);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(5000, () => console.log("Server running on http://localhost:5000"));
