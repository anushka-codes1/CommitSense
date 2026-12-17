const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("CommitSense Backend is running!");
});

app.get("/api/test", (req, res) => {
    res.json({
        message: "Frontend and Backend are ready!",
        success: true
    });
});

const PORT = 5001;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
