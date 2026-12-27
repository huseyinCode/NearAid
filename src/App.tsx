import { useEffect, useState, type FormEvent } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import { AuthProvider } from './auth/AuthContext'
import { RequireAuth } from './components/RequireAuth'
import { SiteLayout } from './components/SiteLayout'
import { AccountPage } from './pages/AccountPage'
import { AdminPage } from './pages/AdminPage'
import { CampaignDetailPage } from './pages/CampaignDetailPage'
import { DashboardPage } from './pages/DashboardPage'
import { HomePage } from './pages/HomePage'
import { HowItWorksPage } from './pages/HowItWorksPage'
import { InstitutionsPage } from './pages/InstitutionsPage'
import { LoginPage } from './pages/LoginPage'
import { NewCampaignPage } from './pages/NewCampaignPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'
import { MessageCircle, X, Send } from "lucide-react";

/** Scrolls to top on page change; scrolls to `#section` when the URL has a hash. */
function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)))
      if (target) {
        target.scrollIntoView({ behavior: 'instant', block: 'start' })
        return
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}

export default function App() {
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState<Array<{ text: string; sender: 'bot' | 'user' }>>([
    { text: 'How can I help you?', sender: 'bot' },
  ])

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = message.trim()
    if (!text) return

    setMessages((current) => [...current, { text, sender: 'user' }])
    setMessage('')
  }

  return (
    <>
    <BrowserRouter>
      <AuthProvider>
        <ScrollManager />
        <Routes>
          <Route element={<SiteLayout />}>
            <Route index element={<HomePage />} />
            <Route path="how-it-works" element={<HowItWorksPage />} />
            <Route path="institutions" element={<InstitutionsPage />} />
            <Route path="open-call/:id" element={<CampaignDetailPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route
              path="open-call"
              element={
                <RequireAuth>
                  <NewCampaignPage />
                </RequireAuth>
              }
            />
            <Route
              path="dashboard"
              element={
                <RequireAuth>
                  <DashboardPage />
                </RequireAuth>
              }
            />
            <Route
              path="account"
              element={
                <RequireAuth>
                  <AccountPage />
                </RequireAuth>
              }
            />

            <Route path="admin" element={<AdminPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
    <div className="chatbot-container">

          {isOpen && (
            <div className="chatbot-window">

              <div className="chatbot-header">
                <h3>Support Chat</h3>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close chatbot"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="chatbot-messages" aria-live="polite">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={`chat-message ${msg.sender}`}
                  >
                    {msg.text}
                  </div>
                ))}
              </div>

              <form className="chatbot-input" onSubmit={sendMessage}>
                <input
                  type="text"
                  placeholder="Type your message..."
                  aria-label="Type your message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />

                <button type="submit" aria-label="Send message">
                  <Send size={20} />
                </button>
              </form>

            </div>
          )}

          <button
            type="button"
            className="chatbot-button"
            onClick={() => setIsOpen(prev => !prev)}
            aria-label={isOpen ? 'Close chatbot' : 'Open chatbot'}
            aria-expanded={isOpen}
          >
            {isOpen ? <X size={28} /> : <MessageCircle size={28} />}
          </button>

        </div>

    </>
  )
}
