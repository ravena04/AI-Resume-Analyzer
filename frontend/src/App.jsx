import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Analyzer from "./pages/Analyzer";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { Navigate } from "react-router-dom";

function App() {

return (

<BrowserRouter>

<div className="min-h-screen bg-slate-950 text-slate-100">
  <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
    <div className="absolute -top-28 left-1/2 h-[28rem] w-[64rem] -translate-x-1/2 rounded-full bg-indigo-500/20 blur-3xl" />
    <div className="absolute -bottom-40 right-0 h-[26rem] w-[26rem] rounded-full bg-emerald-400/15 blur-3xl" />
    <div className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(to_right,rgba(255,255,255,0.22)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.22)_1px,transparent_1px)] [background-size:56px_56px]" />
  </div>

  <Navbar />

<Routes>

<Route
  path="/"
  element={
    <Home />
  }
/>
<Route path="/login" element={<Login/>} />
<Route path="/register" element={<Register/>} />
<Route path="/dashboard" element={<ProtectedRoute><Dashboard/></ProtectedRoute>} />
<Route path="/analyzer" element={<ProtectedRoute><Analyzer/></ProtectedRoute>} />
<Route path="*" element={<Navigate to="/" replace />} />

</Routes>

</div>

</BrowserRouter>

);

}

export default App;
