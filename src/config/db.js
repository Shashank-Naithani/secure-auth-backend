import mongoose from "mongoose";
import envConfig from "./envConfig.js";

// Connect to MongoDB
const connectDB = async () => {
  try {
    if (!envConfig.MONGO_URI) {
      throw new Error("MONGO_URI is not defined.");
    }

    const conn = await mongoose.connect(envConfig.MONGO_URI, {
      dbName: "SecureAuth",
    });

    console.log(`DB Connected: ${conn.connection.host}`);
  } catch (error) {
    if (envConfig.NODE_ENV !== "production") {
      console.error("DB Error:", error.message);
    }

    process.exit(1);
  }
};

export default connectDB;
