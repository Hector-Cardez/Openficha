import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { Toaster } from "@/components/ui/sonner"

import { BoardPage } from "@/pages/admin/BoardPage"
import { DetailPage } from "@/pages/admin/DetailPage"
import { LoginPage } from "@/pages/admin/LoginPage"
import { ClientFormPage } from "@/pages/client/ClientFormPage"
import { ClientPage } from "@/pages/client/ClientPage"
import { GraciasPage } from "@/pages/GraciasPage"
import { HomePage } from "@/pages/HomePage"

import "@/css/styles.css"

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/gracias" element={<GraciasPage />} />
        <Route path="/server" element={<Navigate to="/admin" replace />} />
        <Route path="/admin" element={<BoardPage />} />
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin/:id" element={<DetailPage />} />
        <Route path="/:username/form" element={<ClientFormPage />} />
        <Route path="/:username" element={<ClientPage />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  )
}
