import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from "react-router-dom";
import { LangProvider } from "./i18n";
import Home from "./pages/Home";
import Book from "./pages/Book";
import Privacy from "./pages/Privacy";
import Admin from "./pages/Admin";
import "./styles.css";

// В демо (одна страница без сервера) адреса страниц хранятся в памяти
const Router = import.meta.env.VITE_DEMO === "1" ? MemoryRouter : BrowserRouter;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/book" element={<Book />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/master" element={<Admin />} />
          <Route path="/master/:slug" element={<Admin />} />
          <Route path="/admin" element={<Navigate to="/master" replace />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </Router>
    </LangProvider>
  </StrictMode>,
);
