import express from 'express'
import path from 'path'
import { GoogleGenAI } from '@google/genai'

async function startServer() {
  const app = express()
  const PORT = 3000

  app.use(express.json())

  // Lazy initialize Gemini client
  let genAI = null
  function getGenAI() {
    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not set.')
    }
    if (!genAI) {
      genAI = new GoogleGenAI({ apiKey })
    }
    return genAI
  }

  // Health endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  })

  // Gemini AI Chat Endpoint
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { messages, role = 'epidemiologist', modelType = 'general', simulationContext } = req.body

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Messages array is required' })
      }

      // Map model type according to guidelines
      // gemini-3.7-flash for general and complex reasoning
      // gemini-3.1-flash-lite for fast tasks
      let selectedModel = 'gemini-3.7-flash'
      if (modelType === 'fast') {
        selectedModel = 'gemini-3.1-flash-lite'
      } else {
        selectedModel = 'gemini-3.7-flash'
      }

      let systemInstruction = `You are Sentinel's expert Epidemiology & Disease Modeling Assistant.
You specialize in SEIRD (Susceptible-Exposed-Infected-Recovered-Deceased) compartmental mathematical models, outbreak response strategies for schools/communities, basic reproduction number (R0), herd immunity, vaccination campaigns, non-pharmaceutical interventions (NPIs), and numerical integration methods (Euler & Runge-Kutta 4).

Your tone is professional, insightful, scientifically rigorous, yet accessible to public health officers, school administrators, and students. Provide structured analyses, actionable recommendations, and clear mathematical explanations when requested.`

      if (role === 'policy_advisor') {
        systemInstruction = `You are Sentinel's Senior Public Health Policy & Outbreak Strategy Advisor.
You guide school districts, universities, and municipal authorities in evaluating quarantine protocols, mask mandates, localized closures, vaccination mandates, and resource allocation based on SEIRD simulation projections.`
      } else if (role === 'math_educator') {
        systemInstruction = `You are Sentinel's Mathematical Epidemiology Educator.
You explain the differential equations behind SEIRD (dS/dt, dE/dt, dI/dt, dR/dt, dD/dt), transmission rates (beta), incubation periods (1/sigma), recovery rates (gamma), infection fatality rates (mu), density adjustments, and Runge-Kutta 4 approximation in clear, intuitive terms.`
      }

      if (simulationContext) {
        systemInstruction += `\n\nCURRENT SIMULATION CONTEXT:\n${JSON.stringify(simulationContext, null, 2)}`
      }

      const ai = getGenAI()

      // Convert messages to Gemini format
      const contents = messages.map((m) => ({
        role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.content || m.text || '' }],
      }))

      // Candidate models for resilience against temporary high-demand (503/429) spikes
      const candidateModels = modelType === 'fast'
        ? ['gemini-3.1-flash-lite', 'gemini-3.7-flash', 'gemini-flash-latest']
        : ['gemini-3.7-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest']

      let lastError: any = null
      let responseText: string | null = null
      let usedModel = selectedModel

      for (const modelName of candidateModels) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction,
              temperature: 0.7,
            },
          })
          if (response && response.text) {
            responseText = response.text
            usedModel = modelName
            break
          }
        } catch (err: any) {
          console.warn(`Model ${modelName} encountered error (will try fallback if available):`, err?.message || err)
          lastError = err
          // Brief pause before trying fallback candidate
          await new Promise((r) => setTimeout(r, 400))
        }
      }

      if (!responseText) {
        throw lastError || new Error('Failed to obtain a response from Gemini service.')
      }

      res.json({ reply: responseText, model: usedModel })
    } catch (error: any) {
      console.error('Gemini Chat Error:', error)
      res.status(500).json({ error: error?.message || 'Internal AI Server Error' })
    }
  })

  // Payment Gateway Checkout API Simulation / Webhook Handler
  app.post('/api/billing/checkout', express.json(), (req, res) => {
    try {
      const { plan, cycle, amount, currency, cardDetails, userEmail, userId } = req.body
      if (!plan || !amount) {
        return res.status(400).json({ success: false, error: 'Missing plan or transaction amount.' })
      }

      const txId = `TX-CARD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
      res.json({
        success: true,
        transactionId: txId,
        status: 'authorized',
        message: 'Payment approved by gateway.',
        details: {
          plan,
          cycle,
          amount,
          currency: currency || 'ZMW',
          userEmail,
          userId,
          timestamp: new Date().toISOString(),
        },
      })
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Payment processor exception.' })
    }
  })

  // Mobile Money Direct Push Prompt API (MTN / Airtel Zambia)
  app.post('/api/billing/momo-initiate', express.json(), (req, res) => {
    try {
      const { phone, provider, plan, amount, reference } = req.body
      if (!phone || !amount) {
        return res.status(400).json({ success: false, error: 'Phone number and amount are required.' })
      }

      const txId = reference || `MOMO-${Date.now().toString().slice(-6)}`
      res.json({
        success: true,
        transactionId: txId,
        status: 'prompt_sent',
        message: `Direct USSD push prompt dispatched to ${phone} via ${provider || 'Mobile Money Gateway'}.`,
        amount,
        phone,
      })
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'MoMo gateway timeout.' })
    }
  })

  // Vite middleware in dev or static files in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: 3000 },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  } else {
    const distPath = path.join(process.cwd(), 'dist')
    app.use(express.static(distPath))
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'))
    })
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sentinel Server running on http://0.0.0.0:${PORT}`)
  })
}

startServer().catch((err) => {
  console.error('Failed to start server:', err)
})
