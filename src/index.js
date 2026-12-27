import dns from "node:dns";
import dotenv from "dotenv"
import connectDB from "./DB/Db.js";
import seedAdmin from "./DB/seedAdmin.js";
import seedCategories from "./DB/seedCategories.js";
import { app } from "./app.js";

// Avoid intermittent IPv6/NAT64 ETIMEDOUT & AggregateError on Windows
dns.setDefaultResultOrder("ipv4first");

dotenv.config();

const PORT = process.env.PORT || 5050;
await connectDB();
await seedAdmin();
await seedCategories();


app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
}); 