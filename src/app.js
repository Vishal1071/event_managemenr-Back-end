import router from "./Router/UserRouter.js"
import contactRouter from "./Router/ContactRouter.js"
import AdminRouter from "./Router/AdminRouter.js"
import eventRouter from "./Router/EventRouter.js"
import categoryRouter from "./Router/CategoryRouter.js"
import bookingRouter from "./Router/BookingRouter.js"
import express from "express"
import cors from 'cors'


const app = express();

app.use(cors({
  origin: [
    'https://evnetmanagement.netlify.app',
    'http://localhost:5173', // add your new origin here
  ],
  credentials: true,
}));


app.use(express.json());
app.use("/api/user", router);
app.use("/api/user", contactRouter);
app.use("/api/gallery", AdminRouter);
app.use("/api/event", eventRouter);
app.use("/api/category", categoryRouter);
app.use("/api/booking", bookingRouter);

// Global error handler (Multer file errors, invalid JSON, etc.)
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({
      success: false,
      message: "Image file must be 5 MB or smaller",
    });
  }
  if (err.message === "only image files are allowed!") {
    return res.status(400).json({
      success: false,
      message: "Only image files are allowed",
    });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload",
    });
  }
  console.error("Unhandled Express error:", err);
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || "Server error",
  });
});

export {app}