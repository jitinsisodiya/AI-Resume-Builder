// const express = require("express");
// const cors = require("cors");
// const dotenv = require("dotenv");
// const aiRoutes = require("./routes/ai");

// dotenv.config();

// const app = express();
// app.use(cors());
// app.use(express.json());

// // Mount the AI route
// app.use("/api/ai", aiRoutes);

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => {
//   console.log(`Server running on port ${PORT}`);
// });

// server.js
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

// 1. Load environment variables first
dotenv.config();

// 2. Import routes after dotenv.config()
const aiRoutes = require("./routes/ai");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/ai", aiRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});