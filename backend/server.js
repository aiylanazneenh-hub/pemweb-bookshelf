import "dotenv/config";
import express from "express";
import cors from "cors";
import chatRouter from "./routes/chat.js";
import booksRouter from "./routes/books.js";
import katalogRouter from "./routes/katalog.js";
import bookDetailRouter from "./routes/bookDetail.js";
import authRouter from "./routes/auth.js";
import wishlistRouter from "./routes/wishlist.js";
import bookViewsRouter from "./routes/bookViews.js";
import reviewsRouter from "./routes/reviews.js";
import adminStatsRouter from "./routes/adminStats.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "5mb"}));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/chat", chatRouter);
app.use("/api/auth", authRouter);
app.use("/api/wishlist", wishlistRouter);
app.use("/api/book-views", bookViewsRouter);
app.use("/api/admin", adminStatsRouter);
app.use("/api", katalogRouter);
app.use("/api", bookDetailRouter);
app.use("/api", booksRouter);
app.use("/api", reviewsRouter);


app.use("/api", (req, res) => {
  res.status(404).json({ pesan: "Endpoint tidak ditemukan" });
});

app.use((err, req, res, next) => {
  console.error(err);
  res
    .status(err.status || 500)
    .json({ pesan: err.message || "Terjadi kesalahan pada server" });
});

// Di Vercel server dijalankan sebagai serverless function, jadi tidak perlu listen()
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

export default app;