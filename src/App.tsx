import { Routes, Route } from 'react-router'
import { Layout } from '@/components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import NotFound from './pages/NotFound'
import SkillsInput from './pages/SkillsInput'
import Profile from './pages/Profile'
import RiskAssessment from './pages/RiskAssessment'
import Opportunities from './pages/Opportunities'
import AdminDashboard from './pages/AdminDashboard'
import DataUpload from './pages/DataUpload'
import ConfigPage from './pages/ConfigPage'
import ApiDocs from './pages/ApiDocs'
import Dashboard from './pages/Dashboard'
import PolicymakerDashboard from './pages/PolicymakerDashboard'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/skills" element={<SkillsInput />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/risk" element={<RiskAssessment />} />
        <Route path="/opportunities" element={<Opportunities />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/policymaker" element={<PolicymakerDashboard />} />
        <Route path="/data-upload" element={<DataUpload />} />
        <Route path="/config" element={<ConfigPage />} />
        <Route path="/api-docs" element={<ApiDocs />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  )
}
