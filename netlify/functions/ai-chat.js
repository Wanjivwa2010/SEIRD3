import { GoogleGenAI } from '@google/genai'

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

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) }
  }

  try {
    const { messages, role = 'epidemiologist', modelType = 'general', simulationContext } = JSON.parse(event.body || '{}')

    if (!messages || !Array.isArray(messages)) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Messages array is required' }) }
    }

    let selectedModel = 'gemini-3.7-flash'
    if (modelType === 'fast') {
      selectedModel = 'gemini-3.1-flash-lite'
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

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.content || m.text || '' }],
    }))

    const candidateModels = modelType === 'fast'
      ? ['gemini-3.1-flash-lite', 'gemini-3.7-flash', 'gemini-flash-latest']
      : ['gemini-3.7-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest']

    let lastError = null
    let responseText = null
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
      } catch (err) {
        console.warn(`Model ${modelName} encountered error (will try fallback if available):`, err?.message || err)
        lastError = err
        await new Promise((r) => setTimeout(r, 400))
      }
    }

    if (!responseText) {
      throw lastError || new Error('Failed to obtain a response from Gemini service.')
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: responseText, model: usedModel }),
    }
  } catch (error) {
    console.error('Gemini Chat Error:', error)
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: error?.message || 'Internal AI Server Error' }),
    }
  }
}
