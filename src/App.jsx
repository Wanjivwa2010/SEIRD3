import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import { RequireAuth, RequireAdmin } from './components/RouteGuards.jsx'

import Landing from './pages/Landing.jsx'
import AboutUs from './pages/AboutUs.jsx'
import Login from './pages/Login.jsx'
import Signup from './pages/Signup.jsx'
import Simulate from './pages/Simulate.jsx'
import SpatialMap from './pages/SpatialMap.jsx'
import History from './pages/History.jsx'
import RunDetail from './pages/RunDetail.jsx'
import Subscribe from './pages/Subscribe.jsx'
import MockPay from './pages/MockPay.jsx'
import Redeem from './pages/Redeem.jsx'
import Support from './pages/Support.jsx'
import SupportThread from './pages/SupportThread.jsx'
import AdminConsole from './pages/AdminConsole.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/map" element={<SpatialMap />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route path="/simulate" element={<RequireAuth><Simulate /></RequireAuth>} />
          <Route path="/history" element={<RequireAuth><History /></RequireAuth>} />
          <Route path="/history/:id" element={<RequireAuth><RunDetail /></RequireAuth>} />
          <Route path="/subscribe" element={<RequireAuth><Subscribe /></RequireAuth>} />
          <Route path="/subscribe/pay" element={<RequireAuth><MockPay /></RequireAuth>} />
          <Route path="/redeem" element={<RequireAuth><Redeem /></RequireAuth>} />
          <Route path="/support" element={<RequireAuth><Support /></RequireAuth>} />
          <Route path="/support/:id" element={<RequireAuth><SupportThread /></RequireAuth>} />

          <Route path="/admin" element={<RequireAdmin><AdminConsole /></RequireAdmin>} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </div>
  )
}
