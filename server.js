const express = require("express");
const cors = require("cors");
const GROQ_API_KEY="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";
const app = express();

app.use(cors());
app.use(express.json());

app.post("/ai", async (req, res) => {
  const userText = req.body.text;

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
  model: "llama3-70b-8192",
  messages: [
    {
      role: "user",
      content: `Extract task and time in JSON format from: ${userText}`
    }
  ]
})
    });

    const data = await response.json();
    res.json(data);

  } catch (err) {
    console.log(err);
    res.status(500).send("Error");
  }
});

app.listen(5000, () => console.log("Server running on port 5000"));