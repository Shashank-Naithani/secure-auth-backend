import app from "./src/app.js";
import connectDB from "./src/config/db.js";
import envConfig from "./src/config/envConfig.js";

// Connect to DB
await connectDB();

// Start the server
const PORT = envConfig.PORT || 5000;
app.listen(PORT, () => {
  console.log("Server is running");
});
