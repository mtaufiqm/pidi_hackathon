import type { JSX } from "react";
import { Route, Routes } from "react-router-dom";
import { DashboardPage } from "./pages/DashboardPage";

export default function App(): JSX.Element {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage/>} />
      <Route path="*" />
    </Routes>
  )
}
